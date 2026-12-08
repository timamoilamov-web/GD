# Контракт сервера (этап 2)

Фронтенд уже умеет работать с сервером: `js/store.js` → `ApiStore`. Включается через `storageMode: 'api'` в `js/config.js`. Сервер должен реализовать эти методы.

Все ответы в JSON. Авторизация: `Authorization: Bearer <token>`. Ответ 401 возвращает сотрудника на экран входа.
Ошибки: `{ "error": "КОД" }`. Коды, которые понимает приложение: `INVALID_PIN`, `PIN_TAKEN` (+ `ownerName`), `UNAUTHORIZED`, `FORBIDDEN`.

## Авторизация

| Метод | Путь | Тело / ответ |
|---|---|---|
| POST | `/api/auth/login` | `{pin}` → `{token, user}`. Неверный PIN → 401 `INVALID_PIN`. Блокировка после 5 попыток — на сервере. |
| GET | `/api/auth/me` | → `user` |
| POST | `/api/auth/logout` | → 204 |

`user` = `{id, name, position, role: 'advisor'|'director'|'admin', active, mustChangePin}`. Хеш PIN наружу не отдаётся.

## Сотрудники

| Метод | Путь | Кто | Описание |
|---|---|---|---|
| GET | `/api/staff` | все | список `user` |
| POST | `/api/staff` | admin | `{...user, newPin}` → `user` |
| PUT | `/api/staff/:id` | admin; сотрудник — только себе и только `newPin` | `{...user, newPin|null}` → `user` |
| DELETE | `/api/staff/:id` | admin | → 204 |

PIN хранить как хеш (bcrypt/argon2). Нельзя удалить или понизить последнего администратора.

## Акты

| Метод | Путь | Описание |
|---|---|---|
| GET | `/api/orders` | все акты (позже — с фильтрами `?from=&to=&status=`) |
| POST | `/api/orders` | новый акт; **сервер присваивает `number`** (ГД-000001…) и возвращает акт |
| PUT | `/api/orders/:id` | обновление акта (см. правила ниже) |

Структуру акта см. в `submitCheckIn()` в `js/app.js`. Основные поля: `id, number, status, plate, vin, carModel, color, year, sts, keysCount, complaint, requestedWorks, plannedAt, parkingSpot, order1c, client*, consent, checkIn{...}, checkOut{..., newDefects}, editRequests[], history[], version`.

### Правила, которые сервер обязан проверять при PUT (защита акта)

Приложение соблюдает эти правила само, но в боевой версии решает сервер:

1. **Приёмщик (advisor)** может без разрешения:
   - менять `status` в пределах `accepted|in_work|waiting_parts|ready`;
   - оформить выдачу: установить `checkOut` один раз и `status: released`;
   - добавить запись в `editRequests` со `status: pending`.
2. Любые другие изменения данных акта приёмщик может внести, только если в `editRequests` есть запись с его `byId`, `status: approved` и `validUntil` в будущем. После сохранения она становится `used`.
3. **Администратор** одобряет и отклоняет запросы, а также правит акт напрямую. Причина правки обязательна и попадает в `history`.
4. **Директор** только читает.
5. `history` только дополняется, старые записи не меняются и не удаляются. Сервер сам ставит `at` и `byId`.
6. Фото при приёмке и выдаче изменить или удалить нельзя.

## События (лента директора и push)

| Метод | Путь | Описание |
|---|---|---|
| GET | `/api/events?limit=300` | последние события |
| POST | `/api/events` | `{type, orderId, orderNumber, plate, carModel, text}` (позже сервер будет создавать их сам при изменениях акта) |
| POST | `/api/events/read` | `{ids}` — отметить прочитанными для текущего пользователя |

Типы: `checkin_created, checkout_done, status_changed, edit_requested, edit_approved, edit_rejected, act_edited, shift_start, shift_end` (последние два — «тихие»).

**Push на телефон директора.** Приложение раз в 30 секунд опрашивает `/api/events` и показывает системное уведомление. Чтобы уведомления приходили и при закрытом приложении, нужен Web Push (VAPID):
`POST /api/push/subscribe` с `PushSubscription` от браузера. Сервер шлёт push `{title, body, orderId, tag}`. Обработчик уже есть в `sw.js`. Кому слать: роли `director` и `admin`; `edit_requested` — только `admin`.

## Модули «Команда» (график, табель, задачи, посты, зарплата)

Универсальное хранилище записей. Вид записи (`kind`) и `id` вместе уникальны.

| Метод | Путь | Описание |
|---|---|---|
| GET | `/records/:kind` | все записи вида |
| POST | `/records/:kind` | создать (сервер выдаёт `id`) |
| PUT | `/records/:kind/:id` | создать или заменить запись с этим `id` |
| DELETE | `/records/:kind/:id` | удалить |
| GET | `/settings/:key` | `{ value }` или 404 |
| PUT | `/settings/:key` | тело `{ value }` |

Виды записей:

| kind | id | Содержимое |
|---|---|---|
| `profile` | staffId | телефон, дата приёма, `schedule {pattern, anchor, start, end}`, `pay {type, salary, shiftRate, hourly, percent}`, `docs [{name, until}]` |
| `schedule` | `YYYY-MM` | `status` (`draft`/`published`), `cells {staffId: {день: код}}` — только ручные отличия от шаблона. Коды: W смена, O выходной, V отпуск, S больничный, D отгул |
| `attendance` | `staffId_YYYY-MM-DD` | `in`, `out` (ISO), `source` (`app`/`qr`/`manual`), `note`, `editedBy` |
| `task` | — | `title, details, assigneeId, createdById, due, priority, repeat, orderId, status (open/done/cancelled), doneAt, doneById, doneComment, donePhoto` |
| `request` | — | `kind (off/cover), staffId, withId, from, to, code, comment, status (awaiting_colleague/pending/approved/rejected), decidedBy` |
| `post` | id поста | `orderId, mechanicId, since` |
| `payadj` | — | `staffId, month, type (bonus/fine/advance), amount, comment, byId` |
| `output` | `staffId_YYYY-MM` | `amount` — выработка для процента (позже — из 1С) |
| `payroll` | `YYYY-MM` | `closed` — месяц закрыт |

Настройки (`/settings/team`): `minStaff {role: число}`, `posts [{id, name}]`, `lateGraceMin`.

Что сервер обязан проверять:
- зарплату (`profile.pay`, `payadj`, `output`, `payroll`) видят и меняют только `admin` и `director`; сотрудник получает только свои записи;
- в закрытом месяце (`payroll.closed`) изменения `payadj` и `output` запрещены;
- отметку `attendance` сотрудник может создать только для себя и только на сегодня; время ставит сервер, а не телефон. В боевой версии — по QR-коду или из офисной сети;
- исправлять чужие отметки могут только `admin` и `director`, с обязательной причиной (`note`);
- график (`schedule`) меняют только `admin` и `director`; черновик (`draft`) остальным не отдаётся.

## Резервная копия и перенос

| Метод | Путь | Описание |
|---|---|---|
| GET | `/api/export` | тот же формат, что «Скачать копию» в админ-панели |
| POST | `/api/import` | приём файла `glavnaya-detal-backup` (слияние по `id`) |

Формат: `{format: 'glavnaya-detal-backup', version: 2, actSeq, staff[], orders[], events[]}`. У сотрудников из локальной версии поля `pinSalt` и `pinHash` (SHA-256 от `salt:pin:glavnaya-detal`) — при импорте сервер может перенести их как есть или потребовать сменить PIN (`mustChangePin: true`).

## Фото

Сейчас фото хранятся внутри акта как JPEG в base64 (до ~250 КБ каждое). На сервере их лучше сразу выносить в файловое или S3-хранилище, а в акте хранить ссылки. Тогда понадобится `POST /api/photos` → `{url}`. Отображение в приложении уже работает с любым `src`.

## Отложено: интеграция с 1С:Альфа-Авто

Отложена по решению заказчика. Задел уже есть:
- поля `order1c` (номер заказ-наряда), `vin`, `sts`, госномер, клиент и контакты;
- текстовая выгрузка «📋 1С» на экране акта;
- CSV-выгрузка актов за период (экран «Контроль»).

Следующий шаг: HTTP-сервис или OData в 1С. Сервер приложения будет подтягивать клиента и авто по госномеру или VIN, а закрытый акт и PDF выгружать в заказ-наряд.
