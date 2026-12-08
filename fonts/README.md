# Шрифты

* **RotondaC** (`RotondaC-Regular.woff2`) — основной шрифт интерфейса и акта. Сконвертирован из `rotondac.otf`, который прислал заказчик. В файле указано: © 1996, 1998 DoubleAlex Font Studio. Есть только начертание Regular, полужирное браузер достраивает сам.
  Если появится настоящий Bold: положите `RotondaC-Bold.woff2`, добавьте в `src/input.css` второй `@font-face` с `font-weight: 700`, добавьте файл в `ASSETS` в `sw.js`, поднимите `CACHE_VERSION` и пересоберите стили: `npm run build:css`.
* **Nunito** (SIL Open Font License 1.1) — запасной шрифт. Используется для символов, которых нет в RotondaC, и пока RotondaC загружается.
