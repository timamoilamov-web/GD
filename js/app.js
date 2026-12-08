// =========================================================================
// ГЛАВНАЯ ДЕТАЛЬ — учёт приёмки и выдачи автомобилей
// Данные читаются и пишутся только через Store (js/store.js).
// =========================================================================
const CFG = window.APP_CONFIG || {};

// -------------------------------------------------------------------------
// 1. СПРАВОЧНИКИ
// -------------------------------------------------------------------------
const LOGO_GEARS = `
  <g transform="translate(38 40)">
    <circle r="31" fill="none" stroke="#333333" stroke-width="8" stroke-dasharray="8.5 4.8" />
    <circle r="27" fill="#333333" />
    <circle r="21.5" fill="#D9381E" />
    <path d="M-19 5 Q-14 -7 -2 -7 L10 -6 Q16 -2 15 6 L-19 6 Z" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linejoin="round" />
    <path d="M-15 -1 L6 -1" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" />
    <ellipse cx="6.5" cy="2.5" rx="3.2" ry="1.8" fill="#ffffff" />
    <circle cx="1" cy="-14.5" r="1.5" fill="#ffffff" />
    <circle cx="7" cy="-13" r="1.5" fill="#ffffff" />
    <circle cx="12" cy="-10" r="1.5" fill="#ffffff" />
    <circle cx="15.5" cy="-5.5" r="1.5" fill="#ffffff" />
    <circle cx="17" cy="0" r="1.5" fill="#ffffff" />
    <circle cx="15.5" cy="5.5" r="1.5" fill="#ffffff" />
  </g>
  <g transform="translate(108 40)">
    <circle r="31" fill="none" stroke="#333333" stroke-width="8" stroke-dasharray="8.5 4.8" />
    <circle r="27" fill="#333333" />
    <circle r="21.5" fill="#D9381E" />
    <g transform="rotate(-45)">
      <rect x="-3.2" y="-5" width="6.4" height="19" rx="2.2" fill="#ffffff" />
      <circle cx="0" cy="-8.5" r="8.2" fill="#ffffff" />
      <rect x="-3.6" y="-17.5" width="7.2" height="9.5" rx="1" fill="#D9381E" />
    </g>
  </g>
  <g transform="translate(178 40)">
    <circle r="31" fill="none" stroke="#333333" stroke-width="8" stroke-dasharray="8.5 4.8" />
    <circle r="27" fill="#333333" />
    <circle r="21.5" fill="#D9381E" />
    <path d="M-3 -15 L8 -15 L5 -4 L-1 -4 Z" fill="#ffffff" />
    <rect x="-4" y="-17" width="13" height="2" rx="1" fill="#ffffff" />
    <rect x="-8" y="-3.5" width="18" height="4.8" rx="1.5" fill="#ffffff" />
    <path d="M3 1 L8 14 L3 14 L-0.5 1 Z" fill="#ffffff" />
    <line x1="-10.5" y1="-2.5" x2="-17" y2="-5.5" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" />
    <line x1="-10.5" y1="-1" x2="-18" y2="-1" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" />
    <line x1="-10.5" y1="0.5" x2="-17" y2="3.5" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" />
  </g>`;

const LOGO_FULL_TEXT = `
  <text x="108" y="104" font-family="Arial, sans-serif" font-size="21" font-weight="900" font-style="italic" text-anchor="middle" letter-spacing="0.3">
    <tspan fill="#1B3679">ГЛАВНАЯ </tspan><tspan fill="#D9381E">ДЕТАЛЬ</tspan>
  </text>
  <text x="108" y="123" font-family="Arial, sans-serif" font-size="8.6" font-weight="600" fill="#334155" text-anchor="middle">многофункциональный технический центр</text>`;

const CAR_ZONES = {
  front_bumper: { label: 'Передний бампер' },
  hood: { label: 'Капот' },
  windshield: { label: 'Лобовое стекло' },
  roof: { label: 'Крыша' },
  trunk: { label: 'Крышка багажника / Заднее стекло' },
  rear_bumper: { label: 'Задний бампер' },
  front_left_fender: { label: 'Переднее левое крыло' },
  front_right_fender: { label: 'Переднее правое крыло' },
  front_left_door: { label: 'Передняя левая дверь' },
  front_right_door: { label: 'Передняя правая дверь' },
  rear_left_door: { label: 'Задняя левая дверь' },
  rear_right_door: { label: 'Задняя правая дверь' },
  rear_left_fender: { label: 'Заднее левое крыло' },
  rear_right_fender: { label: 'Заднее правое крыло' },
  sill_left: { label: 'Левый порог' },
  sill_right: { label: 'Правый порог' },
  mirror_left: { label: 'Левое зеркало' },
  mirror_right: { label: 'Правое зеркало' },
  headlight_left: { label: 'Левая фара' },
  headlight_right: { label: 'Правая фара' },
  taillight_left: { label: 'Левый фонарь' },
  taillight_right: { label: 'Правый фонарь' },
  wheel_fl: { label: 'Колесо/диск переднее левое' },
  wheel_fr: { label: 'Колесо/диск переднее правое' },
  wheel_rl: { label: 'Колесо/диск заднее левое' },
  wheel_rr: { label: 'Колесо/диск заднее правое' },
};

const WARNING_LIGHTS = [
  { id: 'check_engine', label: 'Check Engine' },
  { id: 'abs', label: 'ABS / ESP' },
  { id: 'airbag', label: 'Airbag (SRS)' },
  { id: 'tpms', label: 'Давление шин' },
  { id: 'oil', label: 'Сервис / Масло' },
];

const INTERIOR_ITEMS = [
  { id: 'seats', label: 'Обивка, сиденья и руль' },
  { id: 'dashboard', label: 'Торпедо, консоль и пластик' },
  { id: 'valuables', label: 'Ценные вещи в салоне' },
  { id: 'trunk_kit', label: 'Багажник (запаска, домкрат, секретка)' },
];

const CHECKOUT_QUESTIONS = [
  { id: 'covers_removed', label: 'Сняты защитные чехлы с руля, сиденья и коврика' },
  { id: 'interior_clean', label: 'Салон чистый, следов масла и загрязнений нет' },
  { id: 'no_new_damage', label: 'Новых повреждений кузова не выявлено (сверено со схемой)' },
  { id: 'no_dash_errors', label: 'Новые ошибки на приборной панели отсутствуют' },
  { id: 'old_parts_packed', label: 'Старые запчасти упакованы и убраны в багажник' },
];

const EXTERIOR_SLOTS_IN = [
  { key: 'fl', label: 'Перед — Лево' },
  { key: 'fr', label: 'Перед — Право' },
  { key: 'rl', label: 'Зад — Лево' },
  { key: 'rr', label: 'Зад — Право' },
];
// Фото колёс и дисков при приёмке (частая причина споров)
const WHEEL_SLOTS = [
  { key: 'wfl', label: 'Колесо перед-лево' },
  { key: 'wfr', label: 'Колесо перед-право' },
  { key: 'wrl', label: 'Колесо зад-лево' },
  { key: 'wrr', label: 'Колесо зад-право' },
];

const EXTERIOR_SLOTS_OUT = [
  { key: 'front', label: 'Общий вид спереди' },
  { key: 'rear', label: 'Общий вид сзади' },
];

// Статусы автомобиля в техцентре
const STATUSES = {
  accepted: { label: 'Принят', cls: 'bg-sky-500/15 text-sky-300 border-sky-500/30', dot: 'bg-sky-400' },
  in_work: { label: 'В работе', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30', dot: 'bg-amber-400' },
  waiting_parts: { label: 'Ждёт запчасти', cls: 'bg-purple-500/15 text-purple-300 border-purple-500/30', dot: 'bg-purple-400' },
  ready: { label: 'Готов к выдаче', cls: 'bg-teal-500/15 text-teal-300 border-teal-500/30', dot: 'bg-teal-400' },
  released: { label: 'Выдан', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30', dot: 'bg-emerald-400' },
};
const WORK_STATUSES = ['accepted', 'in_work', 'waiting_parts', 'ready'];

const ROLE_LABELS = { admin: 'Админ', director: 'Директор', advisor: 'Приемщик' };

// Типы событий ленты (для директора и администратора)
const EVENT_META = {
  checkin_created: { icon: '🚗', label: 'Принят автомобиль' },
  checkout_done: { icon: '✅', label: 'Автомобиль выдан' },
  status_changed: { icon: '🔄', label: 'Смена статуса' },
  edit_requested: { icon: '✋', label: 'Запрос на изменение акта' },
  edit_approved: { icon: '👍', label: 'Изменение одобрено' },
  edit_rejected: { icon: '⛔', label: 'Изменение отклонено' },
  act_edited: { icon: '✏️', label: 'Акт изменён' },
  // «Тихие» события: в журнал пишутся, но не дают бейдж и уведомление
  shift_start: { icon: '🔓', label: 'Вход в систему', silent: true },
  shift_end: { icon: '🔒', label: 'Выход из системы', silent: true },
};

// Группы для фильтра ленты событий
const FEED_FILTERS = [
  ['all', 'Все', null],
  ['in', 'Приёмки', ['checkin_created']],
  ['out', 'Выдачи', ['checkout_done']],
  ['status', 'Статусы', ['status_changed']],
  ['edits', 'Правки', ['edit_requested', 'edit_approved', 'edit_rejected', 'act_edited']],
  ['shifts', 'Входы', ['shift_start', 'shift_end']],
];

const DEMO = Boolean(CFG.demoMode);

// Сколько часов действует разрешение администратора на правку акта
const EDIT_GRANT_HOURS = 24;

// -------------------------------------------------------------------------
// 2. СОСТОЯНИЕ
// -------------------------------------------------------------------------
let state = {
  view: 'loading',
  filter: 'active', // 'active' | 'ready' | 'released' | 'all'
  search: '',
  staff: [],
  currentUser: null,
  orders: [],
  events: [],
  knownEventIds: new Set(),
  pinBuffer: '',
  pinError: '',
  busy: false,
  editingStaffId: null,
  selectedOrderId: null,
  draftCheckIn: null,
  draftCheckOut: null,
  draftEdit: null,
  zoneTarget: 'checkin', // 'checkin' | 'edit'
  activeZoneId: null,
  activeDefectType: 'Царапина',
  activeZonePhoto: null,
  monitorTab: 'feed', // 'feed' | 'masters'
  monitorPeriod: '7d',
  monitorMaster: null,
  feedFilter: 'all',
  storageInfo: null,
};

// -------------------------------------------------------------------------
// 3. УТИЛИТЫ
// -------------------------------------------------------------------------
// Экранирование пользовательского ввода перед вставкой в HTML
function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const nowIso = () => new Date().toISOString();
const isAdmin = () => state.currentUser?.role === 'admin';
const canWork = () => ['admin', 'advisor'].includes(state.currentUser?.role);
const canSupervise = () => ['admin', 'director'].includes(state.currentUser?.role);
const orderNo = (o) => o?.number || o?.id || '';
const inAt = (o) => o?.checkIn?.at || o?.checkIn?.timestamp;
const outAt = (o) => o?.checkOut?.at || o?.checkOut?.timestamp;
const findOrder = (id) => state.orders.find((o) => o.id === id);

// Даты: новые акты хранят ISO, старые — строку «дд.мм.гггг, чч:мм»
function parseDate(v) {
  if (!v) return null;
  if (v instanceof Date) return isNaN(v) ? null : v;
  const s = String(v);
  const ru = s.match(/(\d{2})\.(\d{2})\.(\d{4}),?\s*(\d{2}):(\d{2})/);
  if (ru) return new Date(+ru[3], +ru[2] - 1, +ru[1], +ru[4], +ru[5]);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const d = new Date(s);
    return isNaN(d) ? null : d;
  }
  return null;
}

function fmtDate(v) {
  const d = parseDate(v);
  if (!d) return v ? String(v) : '—';
  return d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function fmtDuration(ms) {
  if (!ms || ms < 0) return '—';
  const h = Math.round(ms / 3600000);
  if (h < 24) return `${h} ч`;
  return `${Math.floor(h / 24)} д ${h % 24} ч`;
}

function getInitials(fullName) {
  if (!fullName) return '—';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function normalizePhoneDigits(raw) {
  if (!raw) return '';
  let digits = String(raw).replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('8')) digits = '7' + digits.slice(1);
  else if (digits.length === 10) digits = '7' + digits;
  return digits;
}

function formatPhoneForDial(raw) {
  const digits = normalizePhoneDigits(raw);
  return digits ? '+' + digits : '';
}

function consentText() {
  return String(CFG.consentText || '').replace(/\{company\}/g, CFG.companyLegalName || '');
}

function showToast(text, icon = '✅') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  document.getElementById('toast-text').textContent = text;
  document.getElementById('toast-icon').textContent = icon;
  toast.classList.remove('opacity-0', '-translate-y-2');
  toast.classList.add('opacity-100', 'translate-y-0');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => {
    toast.classList.add('opacity-0', '-translate-y-2');
    toast.classList.remove('opacity-100', 'translate-y-0');
  }, 3400);
}

function openModal(id) {
  const m = document.getElementById(id);
  m.classList.remove('hidden');
  m.classList.add('flex');
}
function closeModal(id) {
  const m = document.getElementById(id);
  m.classList.add('hidden');
  m.classList.remove('flex');
}
function openSheet(html) {
  document.getElementById('sheet-modal-body').innerHTML = html;
  openModal('sheet-modal');
}
function closeSheet() {
  closeModal('sheet-modal');
}

// Подсветка незаполненного обязательного блока и прокрутка к нему
function failField(elId, msg) {
  showToast(msg, '⚠️');
  const el = document.getElementById(elId);
  if (el) {
    el.classList.add('field-missing');
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => el.classList.remove('field-missing'), 2500);
  }
  return false;
}

function statusBadge(status) {
  const st = STATUSES[status] || STATUSES.accepted;
  return `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${st.cls}">
    <span class="w-1.5 h-1.5 rounded-full ${st.dot}"></span> ${st.label}
  </span>`;
}

// -------------------------------------------------------------------------
// 4. ФОТО: сжатие + штамп даты/времени/госномера (защита от подмены)
// -------------------------------------------------------------------------
function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });
}

async function processPhoto(file, label, plate) {
  const img = await loadImageFromFile(file);
  const maxSide = 1280;
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const W = Math.round(img.width * scale);
  const H = Math.round(img.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, W, H);

  // Штамп внизу кадра: дата и время съёмки, госномер, ракурс, сотрудник
  const fs = Math.max(14, Math.round(W * 0.026));
  const band = Math.round(fs * 3);
  ctx.fillStyle = 'rgba(0,0,0,0.62)';
  ctx.fillRect(0, H - band, W, band);
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${fs}px Arial, sans-serif`;
  ctx.fillText(`${fmtDate(new Date())}  •  ${plate || 'госномер не указан'}`, Math.round(fs * 0.6), H - band + Math.round(fs * 0.95));
  ctx.font = `${Math.round(fs * 0.82)}px Arial, sans-serif`;
  ctx.fillText(`${label}  •  ${state.currentUser?.name || ''}  •  ${CFG.companyShortName || ''}`, Math.round(fs * 0.6), H - band + Math.round(fs * 2.15));

  return canvas.toDataURL('image/jpeg', 0.75);
}

// Обработчик <input type=file>: проверка «свежести» снимка, сжатие, штамп
async function takePhoto(event, label, plate) {
  const input = event.target;
  const file = input.files && input.files[0];
  input.value = '';
  if (!file) return null;
  if (file.type && !file.type.startsWith('image/')) {
    showToast('Нужен файл изображения', '⚠️');
    return null;
  }
  const maxAge = DEMO ? 0 : Number(CFG.photoMaxAgeMinutes || 0);
  if (maxAge > 0 && file.lastModified && Date.now() - file.lastModified > maxAge * 60000) {
    showToast(`Снимок сделан раньше ${maxAge} мин назад. Сфотографируйте камерой заново`, '⚠️');
    return null;
  }
  try {
    return await processPhoto(file, label, plate);
  } catch (e) {
    console.error(e);
    showToast('Не удалось обработать фото', '⚠️');
    return null;
  }
}

// -------------------------------------------------------------------------
// 5. СОХРАНЕНИЕ, ИСТОРИЯ, СОБЫТИЯ
// -------------------------------------------------------------------------
async function persistOrder(order, isNew = false) {
  try {
    const saved = isNew ? await Store.createOrder(order) : await Store.updateOrder(order);
    if (saved) Object.assign(order, saved);
    return true;
  } catch (e) {
    console.error('Ошибка сохранения акта:', e);
    showToast('Ошибка сохранения! Данные НЕ записаны, попробуйте ещё раз', '⚠️');
    return false;
  }
}

function addHistory(order, action, details = {}) {
  order.history = order.history || [];
  order.history.push({
    at: nowIso(),
    byId: state.currentUser?.id || null,
    byName: state.currentUser?.name || '',
    action,
    ...details,
  });
}

async function emitEvent(type, order, text = '') {
  try {
    const e = await Store.addEvent({
      type,
      orderId: order?.id || null,
      orderNumber: order ? orderNo(order) : '',
      plate: order?.plate || '',
      carModel: order?.carModel || '',
      byId: state.currentUser?.id || null,
      byName: state.currentUser?.name || '',
      text,
    });
    if (e) {
      state.events.unshift(e);
      state.knownEventIds.add(e.id);
    }
    updateHeaderUser();
  } catch (err) {
    console.error('Не удалось записать событие:', err);
  }
}

function unreadEvents() {
  const uid = state.currentUser?.id;
  if (!uid) return [];
  return state.events.filter((e) => !EVENT_META[e.type]?.silent && e.byId !== uid && !(e.readBy || []).includes(uid));
}

function pendingEditRequests() {
  const list = [];
  state.orders.forEach((o) => {
    (o.editRequests || []).forEach((r) => {
      if (r.status === 'pending') list.push({ order: o, req: r });
    });
  });
  return list.sort((a, b) => String(a.req.at).localeCompare(String(b.req.at)));
}

// Действующее разрешение на правку для текущего сотрудника
function activeEditGrant(order) {
  const uid = state.currentUser?.id;
  return (order.editRequests || []).find(
    (r) => r.status === 'approved' && r.byId === uid && parseDate(r.validUntil) > new Date()
  );
}

// -------------------------------------------------------------------------
// 6. ЗАГРУЗКА ДАННЫХ И ПЕРЕНОС ИЗ СТАРОЙ ВЕРСИИ
// -------------------------------------------------------------------------
const LEGACY_ORDERS_KEY = 'autocheck_dvi_orders_v1';
const LEGACY_STAFF_KEY = 'glavnaya_detal_staff_v1';
const LEGACY_SESSION_KEY = 'glavnaya_detal_session_v1';
const LEGACY_SEED_IDS = ['ORD-1042', 'ORD-1043', 'ORD-1039'];
const PIN_LOCK_KEY = (CFG.storageNamespace || 'glavnaya_detal') + '_pin_lock_v1';

async function migrateLegacyLocalData() {
  if (CFG.isTest) return; // старые данные переносятся только в боевую версию
  if (Store.mode !== 'local') return;
  try {
    const rawStaff = localStorage.getItem(LEGACY_STAFF_KEY);
    if (rawStaff) {
      const list = JSON.parse(rawStaff);
      if (Array.isArray(list) && list.length) await Store._importLegacyStaff(list, !DEMO);
      localStorage.setItem(LEGACY_STAFF_KEY + '_migrated', rawStaff);
      localStorage.removeItem(LEGACY_STAFF_KEY);
    }
    localStorage.removeItem(LEGACY_SESSION_KEY);

    const rawOrders = localStorage.getItem(LEGACY_ORDERS_KEY);
    if (rawOrders) {
      const list = JSON.parse(rawOrders);
      for (const o of Array.isArray(list) ? list : []) {
        if (LEGACY_SEED_IDS.includes(o.id)) continue; // демо-данные не переносим
        const inDate = parseDate(o.checkIn?.timestamp);
        o.number = o.number || o.id;
        o.status = o.status === 'released' ? 'released' : 'accepted';
        o.createdAt = inDate ? inDate.toISOString() : nowIso();
        if (o.checkIn && inDate) o.checkIn.at = inDate.toISOString();
        if (o.checkOut) {
          const outDate = parseDate(o.checkOut.timestamp);
          if (outDate) o.checkOut.at = outDate.toISOString();
        }
        o.editRequests = o.editRequests || [];
        o.history = o.history || [{ at: nowIso(), byId: null, byName: 'Система', action: 'imported' }];
        await Store.updateOrder(o);
      }
      localStorage.setItem(LEGACY_ORDERS_KEY + '_migrated', rawOrders);
      localStorage.removeItem(LEGACY_ORDERS_KEY);
    }
  } catch (e) {
    console.error('Ошибка переноса данных старой версии:', e);
  }
}

// -------------------------------------------------------------------------
// 6.5. ДЕМО-РЕЖИМ (APP_CONFIG.demoMode). В боевой версии не используется.
// -------------------------------------------------------------------------
function createDemoPhotoDataUrl(title, subtitle, accent = '#f59e0b') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs>
    <rect width="640" height="420" fill="url(#bg)"/>
    <rect x="24" y="24" width="592" height="372" rx="18" fill="none" stroke="${accent}" stroke-width="3" stroke-dasharray="10 8" opacity="0.6"/>
    <circle cx="320" cy="175" r="44" fill="${accent}" opacity="0.18"/>
    <path d="M298 185l14-18 12 14 10-12 16 16H298z" fill="${accent}"/>
    <text x="320" y="255" font-family="sans-serif" font-size="24" font-weight="bold" fill="#f8fafc" text-anchor="middle">${esc(title)}</text>
    <text x="320" y="288" font-family="monospace" font-size="16" fill="#94a3b8" text-anchor="middle">${esc(subtitle)}</text>
    <text x="320" y="365" font-family="monospace" font-size="13" fill="${accent}" text-anchor="middle">ДЕМО-ФОТО • В БОЕВОЙ ВЕРСИИ ТОЛЬКО КАМЕРА</text>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function demoExterior(prefix, accent) {
  return Object.fromEntries(EXTERIOR_SLOTS_IN.map((s) => [s.key, createDemoPhotoDataUrl(`${prefix}: ${s.label.toUpperCase()}`, 'Обзор кузова', accent)]));
}
function demoWheels(accent) {
  return Object.fromEntries(WHEEL_SLOTS.map((s) => [s.key, createDemoPhotoDataUrl(s.label.toUpperCase(), 'Состояние диска и шины', accent)]));
}

async function seedDemoData() {
  for (const s of CFG.demoStaff || []) {
    await Store.saveStaffMember({ id: s.id, name: s.name, position: s.position, role: s.role, active: true, mustChangePin: false }, s.pin);
  }
  const H = 3600000;
  const now = Date.now();
  const iso = (msAgo) => new Date(now - msAgo).toISOString();
  const staff = Object.fromEntries((CFG.demoStaff || []).map((s) => [s.id, s]));
  const okInterior = () => ({
    seats: { status: 'ok', note: '' },
    dashboard: { status: 'ok', note: '' },
    valuables: { status: 'ok', note: '' },
    trunk_kit: { status: 'ok', note: '' },
  });
  const make = (o) => {
    const by = staff[o.inBy];
    const order = {
      id: o.id,
      number: o.number,
      status: o.status,
      createdAt: iso(o.inAgo),
      plate: o.plate,
      vin: o.vin,
      carModel: o.carModel,
      color: o.color,
      year: o.year,
      sts: o.sts || '',
      keysCount: o.keysCount || '1',
      complaint: o.complaint,
      requestedWorks: o.requestedWorks || '',
      plannedAt: o.plannedAt,
      parkingSpot: o.parkingSpot || '',
      order1c: o.order1c || '',
      clientName: o.clientName,
      clientPhone: o.clientPhone,
      clientWhatsapp: o.clientPhone,
      clientTelegram: o.clientTelegram || '',
      consent: { given: true, at: iso(o.inAgo), version: CFG.consentVersion, text: consentText() },
      checkIn: {
        at: iso(o.inAgo),
        advisor: by.name,
        advisorId: by.id,
        mileage: o.mileage,
        fuel: o.fuel,
        cleanliness: o.cleanliness || 'clean',
        warningLights: o.warningLights || [],
        odometerPhoto: createDemoPhotoDataUrl(`ОДОМЕТР: ${o.mileage.toLocaleString('ru-RU')} КМ`, 'Фиксация при приёмке'),
        exteriorPhotos: demoExterior('ВХОД', '#f59e0b'),
        wheelPhotos: demoWheels('#f59e0b'),
        defects: o.defects || {},
        interior: { ...okInterior(), ...(o.interior || {}) },
        signature: null,
      },
      checkOut: null,
      editRequests: o.editRequests || [],
      history: [{ at: iso(o.inAgo), byId: by.id, byName: by.name, action: 'created' }],
      version: 1,
    };
    if (o.out) {
      const ob = staff[o.out.by];
      order.checkOut = {
        at: iso(o.out.ago),
        advisor: ob.name,
        advisorId: ob.id,
        mileage: o.mileage + o.out.km,
        odometerPhoto: createDemoPhotoDataUrl(`ВЫХОД: ${(o.mileage + o.out.km).toLocaleString('ru-RU')} КМ`, 'Ошибок нет', '#10b981'),
        exteriorPhotos: {
          front: createDemoPhotoDataUrl('ВЫХОД: ВИД СПЕРЕДИ', 'Готов к выдаче', '#10b981'),
          rear: createDemoPhotoDataUrl('ВЫХОД: ВИД СЗАДИ', 'Готов к выдаче', '#10b981'),
        },
        newDefects: {},
        checklist: Object.fromEntries(CHECKOUT_QUESTIONS.map((q) => [q.id, true])),
        comment: o.out.comment || '',
        signature: null,
      };
      order.history.push({ at: iso(o.out.ago), byId: ob.id, byName: ob.name, action: 'released' });
    }
    return order;
  };

  const defectPhoto = (zone, type, accent) => createDemoPhotoDataUrl(`ДЕФЕКТ: ${CAR_ZONES[zone].label.toUpperCase()}`, type, accent);
  const orders = [
    make({
      id: 'ord_demo_1', number: 'ГД-000004', status: 'in_work', inBy: 'stf_1', inAgo: 3.5 * H,
      plate: 'А 777 МР 77', vin: 'WBACV61040LN12345', carModel: 'BMW X5 (G05) 30d', color: 'Чёрный', year: '2021', sts: '77 45 123456', keysCount: '2',
      complaint: 'Стук в передней подвеске на неровностях, горит датчик давления в шинах', requestedWorks: 'Диагностика ходовой, ТО-4',
      plannedAt: new Date(now + 20 * H).toISOString(), parkingSpot: 'Бокс 2',
      clientName: 'Игорь Николаевич', clientPhone: '+7 (916) 540-12-88', clientTelegram: '@igor_x5',
      mileage: 84210, fuel: '3/4', cleanliness: 'dirty', warningLights: ['tpms'],
      defects: {
        front_bumper: { type: 'Скол', comment: 'Мелкие сколы ЛКП по нижней губе', photo: defectPhoto('front_bumper', 'Скол', '#38bdf8') },
        rear_right_door: { type: 'Царапина', comment: 'Царапина лака ~8 см', photo: defectPhoto('rear_right_door', 'Царапина', '#f59e0b') },
        wheel_fl: { type: 'Царапина', comment: 'Бордюрный рез на диске', photo: defectPhoto('wheel_fl', 'Царапина', '#f59e0b') },
      },
      interior: { valuables: { status: 'warn', note: 'Видеорегистратор, зарядка в подлокотнике' } },
    }),
    make({
      id: 'ord_demo_2', number: 'ГД-000003', status: 'ready', inBy: 'stf_2', inAgo: 26 * H,
      plate: 'Е 412 КХ 199', vin: 'JTNB11HK103456789', carModel: 'Toyota Camry XV70 2.5', color: 'Белый', year: '2019', keysCount: '1',
      complaint: 'Плановое ТО-6, скрип тормозов', requestedWorks: 'ТО-6, замена передних колодок',
      plannedAt: new Date(now - 2 * H).toISOString(), parkingSpot: 'Стоянка 5',
      clientName: 'Елена Соколова', clientPhone: '+7 (903) 211-90-45',
      mileage: 112450, fuel: '1/2',
      defects: { windshield: { type: 'Трещина', comment: 'Скол с лучом в правом нижнем углу', photo: defectPhoto('windshield', 'Трещина', '#c084fc') } },
      editRequests: [
        { id: 'req_demo_1', at: iso(1 * H), byId: 'stf_2', byName: 'Дмитрий К.', reason: 'Ошибся в пробеге при приёмке: верно 112 540 км (см. фото одометра)', status: 'pending' },
      ],
    }),
    make({
      id: 'ord_demo_3', number: 'ГД-000002', status: 'released', inBy: 'stf_1', inAgo: 5 * H,
      plate: 'О 905 ТВ 799', vin: 'WVGZZZ5NZJW123456', carModel: 'Volkswagen Tiguan 2.0 TSI', color: 'Серый', year: '2018', keysCount: '2',
      complaint: 'Горит Check Engine, троит на холодную', requestedWorks: 'Диагностика двигателя',
      plannedAt: new Date(now - 1 * H).toISOString(),
      clientName: 'Максим Воронов', clientPhone: '+7 (926) 884-33-10', clientTelegram: '@max_voronov',
      mileage: 63890, fuel: '1/4', warningLights: ['check_engine'],
      out: { by: 'stf_4', ago: 0.5 * H, km: 3, comment: 'Заменена катушка зажигания 3-го цилиндра и свечи. Старые свечи в багажнике.' },
    }),
    make({
      id: 'ord_demo_4', number: 'ГД-000001', status: 'waiting_parts', inBy: 'stf_3', inAgo: 74 * H,
      plate: 'К 318 ОР 750', vin: 'Z94CB41AAGR123456', carModel: 'Kia Rio 1.6', color: 'Красный', year: '2016', keysCount: '1',
      complaint: 'Не работает кондиционер', requestedWorks: 'Диагностика и ремонт кондиционера',
      plannedAt: new Date(now - 26 * H).toISOString(), parkingSpot: 'Бокс 4',
      clientName: 'Ольга Кравец', clientPhone: '+7 (985) 300-17-62',
      mileage: 151020, fuel: '1/4',
    }),
  ];
  orders[2].status = 'released';

  const ev = (type, o, byId, ago, text) => ({
    id: `evt_demo_${type}_${o.id}`,
    at: iso(ago),
    type,
    orderId: o.id,
    orderNumber: o.number,
    plate: o.plate,
    carModel: o.carModel,
    byId,
    byName: staff[byId].name,
    text,
    readBy: [],
  });
  const events = [
    ev('checkin_created', orders[3], 'stf_3', 74 * H, '151 020 км, дефектов: 0'),
    ev('status_changed', orders[3], 'stf_3', 50 * H, 'В работе → Ждёт запчасти'),
    ev('checkin_created', orders[1], 'stf_2', 26 * H, '112 450 км, дефектов: 1, без подписи'),
    ev('checkin_created', orders[2], 'stf_1', 5 * H, '63 890 км, дефектов: 0, без подписи'),
    ev('checkin_created', orders[0], 'stf_1', 3.5 * H, '84 210 км, дефектов: 3, без подписи'),
    ev('status_changed', orders[1], 'stf_2', 2 * H, 'В работе → Готов к выдаче'),
    ev('edit_requested', orders[1], 'stf_2', 1 * H, orders[1].editRequests[0].reason),
    ev('checkout_done', orders[2], 'stf_4', 0.5 * H, '+3 км • без подписи'),
  ];
  await Store.importAll({ format: 'glavnaya-detal-backup', version: 2, actSeq: 4, staff: [], orders, events });
  if (typeof ensureTeamDemo === 'function') await ensureTeamDemo();
}

async function resetDemoData() {
  if (!DEMO) return;
  if (!confirm('Сбросить все данные и восстановить демо-набор?')) return;
  const keepId = state.currentUser?.id;
  await Store.clearAll();
  await seedDemoData();
  await reloadData();
  state.currentUser = state.staff.find((s) => s.id === keepId) || null;
  if (state.currentUser) await Store.login((CFG.demoStaff || []).find((s) => s.id === keepId)?.pin || '');
  showToast('Демо-данные восстановлены', '🔄');
  navigateTo(state.currentUser ? 'dashboard' : 'login');
}

function normalizeOrder(o) {
  if (o.status === 'in_service' || !STATUSES[o.status]) o.status = o.checkOut ? 'released' : 'accepted';
  o.editRequests = o.editRequests || [];
  o.history = o.history || [];
  return o;
}

async function reloadData() {
  state.staff = await Store.listStaff();
  state.orders = (await Store.listOrders()).map(normalizeOrder);
  try {
    state.events = await Store.listEvents();
  } catch (e) {
    state.events = [];
  }
  state.events.forEach((e) => state.knownEventIds.add(e.id));
  if (typeof loadTeam === 'function') await loadTeam();
}

// -------------------------------------------------------------------------
// 7. НАВИГАЦИЯ И ШАПКА
// -------------------------------------------------------------------------
function navigateTo(view, orderId = null) {
  const u = state.currentUser;
  if (!u && !['login', 'setup'].includes(view)) view = state.staff.length ? 'login' : 'setup';
  if (u && u.mustChangePin) view = 'changepin';
  if (view === 'admin' && !isAdmin()) {
    showToast('Доступ только для администратора', '🔒');
    return;
  }
  if (view === 'monitor' && !canSupervise()) return;
  if (['checkin', 'checkout', 'edit'].includes(view) && !canWork()) {
    showToast('Недостаточно прав', '🔒');
    return;
  }

  state.view = view;
  if (orderId) state.selectedOrderId = orderId;
  updateHeaderUser();
  window.scrollTo({ top: 0 });
  render();
}

// Выход с несохранённой формы — с подтверждением
function leaveForm() {
  if (confirm('Выйти без сохранения? Введённые данные будут потеряны.')) {
    state.draftCheckIn = null;
    state.draftCheckOut = null;
    state.draftEdit = null;
    navigateTo(state.view === 'checkin' ? 'dashboard' : 'report');
  }
}

function updateHeaderUser() {
  const headerEl = document.getElementById('app-header');
  const bottomBar = document.getElementById('bottom-cta-bar');
  const u = state.currentUser;
  const hideHeader = !u || ['login', 'setup', 'loading'].includes(state.view) || u.mustChangePin;

  headerEl.classList.toggle('hidden', hideHeader);
  bottomBar.classList.toggle('hidden', hideHeader || state.view !== 'dashboard' || !canWork());
  if (hideHeader) return;

  document.getElementById('header-logo').innerHTML = LOGO_GEARS;
  document.getElementById('advisor-name').textContent = u.name;
  document.getElementById('advisor-initials').textContent = getInitials(u.name);
  document.getElementById('advisor-role-badge').textContent = ROLE_LABELS[u.role] || '';

  const bell = document.getElementById('header-bell-btn');
  const bellBadge = document.getElementById('header-bell-badge');
  bell.classList.toggle('hidden', !canSupervise());
  bell.classList.toggle('flex', canSupervise());
  const unread = canSupervise() ? unreadEvents().length : 0;
  bellBadge.textContent = unread > 99 ? '99+' : String(unread);
  bellBadge.classList.toggle('hidden', unread === 0);

  const adminBtn = document.getElementById('header-admin-btn');
  const adminBadge = document.getElementById('header-admin-badge');
  adminBtn.classList.toggle('hidden', !isAdmin());
  adminBtn.classList.toggle('flex', isAdmin());
  const pending = isAdmin() ? pendingEditRequests().length : 0;
  adminBadge.textContent = String(pending);
  adminBadge.classList.toggle('hidden', pending === 0);
  if (typeof updateTabBar === 'function') updateTabBar();
}

function openProfileMenuModal() {
  const u = state.currentUser;
  if (!u) return;
  const roleCls =
    u.role === 'admin'
      ? 'bg-amber-500 text-slate-950'
      : u.role === 'director'
      ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
      : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40';
  document.getElementById('profile-install-btn')?.classList.toggle('hidden', isStandalone());
  document.getElementById('profile-modal-info').innerHTML = `
    <div class="w-11 h-11 rounded-2xl ${roleCls} font-extrabold text-sm flex items-center justify-center shrink-0">${esc(getInitials(u.name))}</div>
    <div class="min-w-0">
      <div class="font-bold text-sm text-white truncate">${esc(u.name)}</div>
      <div class="text-xs text-slate-400 truncate">${esc(u.position)}</div>
      <div class="mt-1 inline-flex text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-800 text-slate-300">Права: ${esc(ROLE_LABELS[u.role] || u.role)}</div>
    </div>`;
  document.getElementById('profile-admin-link').classList.toggle('hidden', !isAdmin());
  openModal('profile-modal');
}

function closeProfileMenuModal() {
  closeModal('profile-modal');
}

async function logoutStaff() {
  closeProfileMenuModal();
  if (state.currentUser) await emitEvent('shift_end', null, '');
  await Store.logout();
  state.currentUser = null;
  state.pinBuffer = '';
  state.pinError = '';
  navigateTo('login');
  showToast('Смена завершена', '🔒');
}

// -------------------------------------------------------------------------
// 8. ПЕРВИЧНАЯ НАСТРОЙКА, ВХОД ПО PIN, СМЕНА PIN
// -------------------------------------------------------------------------
function logoBlock() {
  return `
    <div class="text-center space-y-3">
      <div class="inline-flex bg-white rounded-2xl px-4 py-2.5 shadow-xl border border-slate-200">
        <svg class="w-[156px] h-[56px]" viewBox="0 0 216 80" xmlns="http://www.w3.org/2000/svg">${LOGO_GEARS}</svg>
      </div>
      <div>
        <div class="font-black italic text-xl tracking-tight leading-none">
          <span class="text-[#5c85e6]">ГЛАВНАЯ</span>
          <span class="text-[#f04e32]">ДЕТАЛЬ</span>
        </div>
        <p class="text-[11px] text-slate-400 mt-1">многофункциональный технический центр</p>
      </div>
    </div>`;
}

function isWeakPin(pin) {
  if (/^(\d)\1{3}$/.test(pin)) return true; // 0000, 1111 ...
  return ['0123', '1234', '2345', '3456', '4567', '5678', '6789', '9876', '4321', '1212', '1122'].includes(pin);
}

function renderSetup() {
  return `
    <div class="min-h-screen p-5 pt-8 space-y-6 bg-slate-950">
      ${logoBlock()}
      <div class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3">
        <h1 class="text-base font-extrabold text-white">Первичная настройка</h1>
        <p class="text-xs text-slate-400">Создайте учётную запись руководителя (администратора). Затем в админ-панели добавьте мастеров-приёмщиков и директора.</p>
        <div>
          <label class="block text-xs text-slate-400 mb-1">Имя и фамилия *</label>
          <input id="setup-name" type="text" class="w-full h-12 px-3.5 rounded-xl bg-slate-950 border border-slate-700 text-base text-white focus:outline-none focus:border-amber-500" />
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="block text-xs text-slate-400 mb-1">PIN (4 цифры) *</label>
            <input id="setup-pin" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" class="w-full h-12 px-3.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-lg tracking-widest text-amber-400 focus:outline-none focus:border-amber-500" />
          </div>
          <div>
            <label class="block text-xs text-slate-400 mb-1">Повторите PIN *</label>
            <input id="setup-pin2" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" class="w-full h-12 px-3.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-lg tracking-widest text-amber-400 focus:outline-none focus:border-amber-500" />
          </div>
        </div>
        <button type="button" onclick="submitSetup()" class="w-full h-12 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm">Создать и войти</button>
      </div>
    </div>`;
}

async function submitSetup() {
  const name = document.getElementById('setup-name').value.trim();
  const pin = document.getElementById('setup-pin').value.trim();
  const pin2 = document.getElementById('setup-pin2').value.trim();
  if (!name) return showToast('Укажите имя', '⚠️');
  if (!/^\d{4}$/.test(pin)) return showToast('PIN должен состоять из 4 цифр', '⚠️');
  if (pin !== pin2) return showToast('PIN-коды не совпадают', '⚠️');
  if (isWeakPin(pin)) return showToast('Слишком простой PIN, выберите другой', '⚠️');
  await Store.saveStaffMember({ name, position: 'Руководитель СТО', role: 'admin', active: true, mustChangePin: false }, pin);
  state.staff = await Store.listStaff();
  state.currentUser = await Store.login(pin);
  showToast('Учётная запись создана', '👑');
  navigateTo('dashboard');
}

function getPinLock() {
  try {
    return JSON.parse(localStorage.getItem(PIN_LOCK_KEY)) || { fails: 0, until: 0 };
  } catch (e) {
    return { fails: 0, until: 0 };
  }
}

function renderLogin() {
  const lock = getPinLock();
  const lockedSec = Math.ceil((lock.until - Date.now()) / 1000);
  const msg = lockedSec > 0 ? `Слишком много попыток. Повторите через ${lockedSec} сек.` : state.pinError;
  if (lockedSec > 0) {
    clearTimeout(window._lockTimer);
    window._lockTimer = setTimeout(() => state.view === 'login' && render(), 1000);
  }

  return `
    <div class="min-h-screen flex flex-col justify-between p-5 pt-7 pb-8 bg-slate-950">
      ${logoBlock()}
      <div class="my-5 space-y-5">
        <div class="text-center">
          <h1 class="text-base font-bold text-white">Вход для сотрудников</h1>
          <p class="text-xs ${msg ? 'text-rose-400 font-semibold' : 'text-slate-400'} mt-1">
            ${esc(msg || 'Введите персональный 4-значный PIN-код')}
          </p>
          <div class="flex justify-center gap-3.5 mt-4 ${state.pinError ? 'animate-shake' : ''}">
            ${[0, 1, 2, 3]
              .map((i) => {
                const filled = i < state.pinBuffer.length;
                return `<div class="w-4 h-4 rounded-full transition-all duration-150 ${
                  state.pinError ? 'bg-rose-500 scale-110' : filled ? 'bg-amber-400 scale-110 shadow-lg shadow-amber-400/40' : 'bg-slate-800 border border-slate-700'
                }"></div>`;
              })
              .join('')}
          </div>
        </div>
        <div class="grid grid-cols-3 gap-2.5 max-w-[280px] mx-auto">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9]
            .map(
              (num) => `<button type="button" onclick="pressPinDigit('${num}')" class="h-14 rounded-2xl bg-slate-900 hover:bg-slate-800 active:scale-95 active:bg-amber-500 active:text-slate-950 transition border border-slate-800 font-mono text-xl font-bold text-white shadow">${num}</button>`
            )
            .join('')}
          <button type="button" onclick="clearPinInput()" class="h-14 rounded-2xl bg-slate-900/60 hover:bg-slate-800 active:scale-95 transition border border-slate-800/80 text-xs font-bold text-slate-400">Сброс</button>
          <button type="button" onclick="pressPinDigit('0')" class="h-14 rounded-2xl bg-slate-900 hover:bg-slate-800 active:scale-95 active:bg-amber-500 active:text-slate-950 transition border border-slate-800 font-mono text-xl font-bold text-white shadow">0</button>
          <button type="button" onclick="backspacePinDigit()" class="h-14 rounded-2xl bg-slate-900/60 hover:bg-slate-800 active:scale-95 transition border border-slate-800/80 text-base font-bold text-slate-300">⌫</button>
        </div>
      </div>
      ${DEMO ? renderDemoPins() : '<p class="text-center text-[10px] text-slate-600">Забыли PIN? Обратитесь к администратору техцентра.</p>'}
      <p class="text-center text-[10px] text-slate-600 mt-3">Версия ${esc(CFG.appVersion || '')}</p>
      ${isStandalone() || CFG.isTest ? '' : `<button onclick="installApp()" class="mt-4 w-full h-11 rounded-2xl bg-slate-900 border border-slate-700 text-slate-200 font-bold text-xs">📲 Установить на телефон</button>`}
    </div>`;
}

// Подсказка с PIN для демонстрации (только при demoMode: true)
function renderDemoPins() {
  return `
    <div class="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-3 space-y-1.5">
      <div class="text-xs font-bold text-amber-300">🔑 Демо-режим: вход в 1 тап</div>
      ${(CFG.demoStaff || [])
        .map(
          (emp) => `<button type="button" onclick="quickLoginWithPin('${esc(emp.pin)}')" class="w-full px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 flex items-center justify-between gap-2 text-left">
            <div class="min-w-0">
              <span class="text-xs font-bold text-white">${esc(emp.name)}</span>
              <span class="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ml-1 ${emp.role === 'admin' ? 'bg-amber-500/20 text-amber-400' : emp.role === 'director' ? 'bg-sky-500/20 text-sky-300' : 'bg-emerald-500/15 text-emerald-400'}">${esc(ROLE_LABELS[emp.role])}</span>
            </div>
            <span class="font-mono text-xs font-extrabold px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-amber-400">${esc(emp.pin)} →</span>
          </button>`
        )
        .join('')}
    </div>`;
}

function quickLoginWithPin(pin) {
  state.pinBuffer = pin;
  state.pinError = '';
  render();
  setTimeout(() => verifyPinCode(pin), 100);
}

function pressPinDigit(digit) {
  if (state.busy || state.pinBuffer.length >= 4) return;
  state.pinError = '';
  state.pinBuffer += digit;
  render();
  if (state.pinBuffer.length === 4) setTimeout(() => verifyPinCode(state.pinBuffer), 120);
}

function backspacePinDigit() {
  state.pinError = '';
  state.pinBuffer = state.pinBuffer.slice(0, -1);
  render();
}

function clearPinInput() {
  state.pinError = '';
  state.pinBuffer = '';
  render();
}

async function verifyPinCode(pin) {
  const lock = getPinLock();
  if (lock.until > Date.now()) {
    state.pinBuffer = '';
    render();
    return;
  }
  state.busy = true;
  let user = null;
  try {
    user = await Store.login(pin);
  } catch (e) {
    console.error(e);
    state.busy = false;
    state.pinBuffer = '';
    state.pinError = 'Нет связи с сервером';
    render();
    return;
  }
  state.busy = false;
  state.pinBuffer = '';

  if (!user) {
    lock.fails = (lock.fails || 0) + 1;
    if (lock.fails >= (CFG.pinMaxAttempts || 5)) {
      lock.until = Date.now() + (CFG.pinLockSeconds || 60) * 1000;
      lock.fails = 0;
    }
    localStorage.setItem(PIN_LOCK_KEY, JSON.stringify(lock));
    state.pinError = 'Неверный PIN-код или доступ заблокирован';
    render();
    return;
  }

  localStorage.removeItem(PIN_LOCK_KEY);
  state.currentUser = user;
  state.pinError = '';
  await reloadData();
  await emitEvent('shift_start', null, user.position || '');
  if (user.mustChangePin) {
    showToast('Установите свой личный PIN-код', '🔑');
    navigateTo('changepin');
    return;
  }
  showToast(`Добро пожаловать, ${user.name}!`, user.role === 'admin' ? '👑' : '👷');
  navigateTo(typeof homeViewFor === 'function' ? homeViewFor(user) : 'dashboard');
}

function renderChangePin() {
  const forced = state.currentUser?.mustChangePin;
  return `
    <div class="p-5 pt-8 space-y-5">
      ${forced ? logoBlock() : `<button onclick="navigateTo('dashboard')" class="h-10 px-3.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300">← Назад</button>`}
      <div class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3">
        <h1 class="text-base font-extrabold text-white">${forced ? 'Установите личный PIN-код' : 'Смена PIN-кода'}</h1>
        <p class="text-xs text-slate-400">${
          forced
            ? 'Вы вошли по временному PIN. Придумайте свой — его будете знать только вы.'
            : 'Новый PIN будет известен только вам.'
        }</p>
        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="block text-xs text-slate-400 mb-1">Новый PIN *</label>
            <input id="newpin-1" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" class="w-full h-12 px-3.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-lg tracking-widest text-amber-400 focus:outline-none focus:border-amber-500" />
          </div>
          <div>
            <label class="block text-xs text-slate-400 mb-1">Повторите *</label>
            <input id="newpin-2" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" class="w-full h-12 px-3.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-lg tracking-widest text-amber-400 focus:outline-none focus:border-amber-500" />
          </div>
        </div>
        <button type="button" onclick="submitChangePin()" class="w-full h-12 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm">Сохранить PIN</button>
        ${forced ? `<button type="button" onclick="logoutStaff()" class="w-full h-10 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold">Выйти</button>` : ''}
      </div>
    </div>`;
}

async function submitChangePin() {
  const p1 = document.getElementById('newpin-1').value.trim();
  const p2 = document.getElementById('newpin-2').value.trim();
  if (!/^\d{4}$/.test(p1)) return showToast('PIN должен состоять из 4 цифр', '⚠️');
  if (p1 !== p2) return showToast('PIN-коды не совпадают', '⚠️');
  if (isWeakPin(p1)) return showToast('Слишком простой PIN, выберите другой', '⚠️');
  try {
    const u = state.currentUser;
    const saved = await Store.saveStaffMember({ ...u, mustChangePin: false }, p1);
    state.currentUser = saved;
    state.staff = await Store.listStaff();
    showToast('PIN-код изменён', '✅');
    navigateTo('dashboard');
  } catch (e) {
    showToast(e.message === 'PIN_TAKEN' ? 'Этот PIN уже занят, выберите другой' : 'Не удалось сохранить PIN', '⚠️');
  }
}

// -------------------------------------------------------------------------
// 9. АДМИН-ПАНЕЛЬ: запросы на изменение, сотрудники, резервная копия
// -------------------------------------------------------------------------
function renderEditRequestCard(order, req, compact = false) {
  return `
    <div class="bg-slate-950 border border-amber-500/40 rounded-2xl p-3 space-y-2">
      <div class="flex items-center justify-between gap-2">
        <div class="min-w-0">
          ${
            compact
              ? ''
              : `<button onclick="navigateTo('report', '${order.id}')" class="text-xs font-extrabold text-amber-400 underline">Акт ${esc(orderNo(order))}</button>
                 <span class="text-[11px] text-slate-400"> • ${esc(order.plate)} • ${esc(order.carModel)}</span>`
          }
          <div class="text-[11px] text-slate-400">От: <b class="text-slate-200">${esc(req.byName)}</b> • ${esc(fmtDate(req.at))}</div>
        </div>
        <span class="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">Ждёт решения</span>
      </div>
      <div class="text-xs text-white bg-slate-900 rounded-xl p-2.5 border border-slate-800"><b>Что и почему изменить:</b> ${esc(req.reason)}</div>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick="openDecisionSheet('${order.id}', '${req.id}', false)" class="h-10 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-300 text-xs font-bold">Отклонить</button>
        <button type="button" onclick="openDecisionSheet('${order.id}', '${req.id}', true)" class="h-10 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold">Разрешить правку</button>
      </div>
    </div>`;
}

function renderAdminPanel() {
  if (!isAdmin()) return renderDashboard();
  const activeCount = state.staff.filter((s) => s.active).length;
  const pending = pendingEditRequests();
  const info = state.storageInfo;

  return `
    <div class="p-4 space-y-5">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5">
          <button onclick="navigateTo('dashboard')" class="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 active:scale-95">←</button>
          <div>
            <span class="text-[10px] font-bold uppercase tracking-wider text-amber-400">Админ-панель СТО</span>
            <h1 class="text-base font-extrabold text-white leading-tight">Управление</h1>
          </div>
        </div>
        <button onclick="navigateTo('monitor')" class="h-10 px-3 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200">📊 Контроль</button>
      </div>

      <!-- Запросы на изменение актов -->
      <section class="space-y-2.5">
        <h2 class="text-sm font-extrabold text-white flex items-center gap-2">
          ✋ Запросы на изменение актов
          ${pending.length ? `<span class="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-500 text-white">${pending.length}</span>` : ''}
        </h2>
        ${
          pending.length
            ? pending.map(({ order, req }) => renderEditRequestCard(order, req)).join('')
            : `<div class="text-xs text-slate-500 bg-slate-900/60 border border-dashed border-slate-800 rounded-2xl p-3 text-center">Новых запросов нет</div>`
        }
      </section>

      <!-- Сотрудники -->
      <section class="space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-extrabold text-white">👥 Сотрудники <span class="text-xs font-normal text-slate-500">(активных ${activeCount} из ${state.staff.length})</span></h2>
          <button onclick="openStaffFormModal(null)" class="h-9 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-95 transition text-slate-950 font-extrabold text-xs">+ Добавить</button>
        </div>
        ${state.staff
          .map((emp) => {
            const isSelf = emp.id === state.currentUser.id;
            const roleCls =
              emp.role === 'admin' ? 'bg-amber-500/15 text-amber-400' : emp.role === 'director' ? 'bg-sky-500/15 text-sky-300' : 'bg-slate-800 text-slate-300';
            return `
              <div class="bg-slate-900 border ${emp.active ? 'border-slate-800' : 'border-rose-500/30 opacity-75'} rounded-3xl p-4 space-y-3">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="w-11 h-11 rounded-2xl shrink-0 font-extrabold text-sm flex items-center justify-center ${
                    !emp.active ? 'bg-slate-800 text-slate-500' : emp.role === 'admin' ? 'bg-amber-500 text-slate-950' : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                  }">${esc(getInitials(emp.name))}</div>
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <span class="font-extrabold text-sm text-white truncate">${esc(emp.name)}</span>
                      ${isSelf ? '<span class="text-[9px] font-bold px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300">Вы</span>' : ''}
                    </div>
                    <div class="text-xs text-slate-400 truncate">${esc(emp.position)}</div>
                    <div class="mt-1 flex items-center gap-1.5 flex-wrap">
                      <span class="text-[10px] font-bold px-2 py-0.5 rounded-md ${roleCls}">${esc(ROLE_LABELS[emp.role] || emp.role)}</span>
                      <span class="text-[10px] font-bold px-2 py-0.5 rounded-md ${emp.active ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'}">${emp.active ? 'Активен' : 'Заблокирован'}</span>
                      ${emp.mustChangePin ? '<span class="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-800 text-amber-300">Временный PIN</span>' : ''}
                    </div>
                  </div>
                </div>
                <div class="flex gap-2">
                  <button type="button" onclick="openStaffFormModal('${emp.id}')" class="flex-1 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200">✎ Изменить / сбросить PIN</button>
                  <button type="button" onclick="toggleStaffActive('${emp.id}')" class="px-3 h-10 rounded-xl border text-xs font-bold ${
                    emp.active ? 'bg-slate-950 border-slate-700 text-amber-400' : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                  }">${emp.active ? 'Блок' : 'Разблок'}</button>
                  <button type="button" onclick="deleteStaffMember('${emp.id}')" title="Удалить" class="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold">🗑</button>
                </div>
              </div>`;
          })
          .join('')}
      </section>

      <!-- Данные: резервная копия и перенос на сервер -->
      <section class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3">
        <h2 class="text-sm font-extrabold text-white">💾 Данные и резервная копия</h2>
        <div class="text-xs text-slate-400 space-y-1">
          <div>Режим хранения: <b class="text-slate-200">${Store.mode === 'api' ? 'сервер (API)' : 'на этом устройстве'}</b></div>
          <div>Актов в базе: <b class="text-slate-200">${state.orders.length}</b> • событий: <b class="text-slate-200">${state.events.length}</b></div>
          ${
            info
              ? `<div>Занято: <b class="text-slate-200">${(info.usage / 1048576).toFixed(1)} МБ</b> из ${(info.quota / 1048576).toFixed(0)} МБ •
                 защита от очистки браузером: <b class="${info.persisted ? 'text-emerald-400' : 'text-amber-400'}">${info.persisted ? 'включена' : 'не подтверждена'}</b></div>`
              : ''
          }
        </div>
        ${
          Store.mode === 'local'
            ? `<div class="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl p-2.5">
                Данные хранятся только на этом устройстве. Регулярно скачивайте резервную копию. Этот же файл используется для переноса базы на сервер.
              </div>`
            : ''
        }
        <div class="grid grid-cols-2 gap-2">
          <button type="button" onclick="exportBackup()" class="h-11 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200">⬇ Скачать копию</button>
          <label class="h-11 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-slate-300 flex items-center justify-center cursor-pointer">
            ⬆ Загрузить копию
            <input type="file" accept="application/json,.json" class="hidden" onchange="importBackup(event)" />
          </label>
        </div>
        ${DEMO && Store.mode === 'local' ? `<button type="button" onclick="resetDemoData()" class="w-full h-10 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-bold text-rose-300">🔄 Сбросить демо-данные</button>` : ''}
      </section>
    </div>`;
}

function openStaffFormModal(staffId = null) {
  state.editingStaffId = staffId;
  const title = document.getElementById('staff-modal-title');
  const nameInput = document.getElementById('staff-input-name');
  const posInput = document.getElementById('staff-input-position');
  const roleInput = document.getElementById('staff-input-role');
  const pinInput = document.getElementById('staff-input-pin');
  const pinLabel = document.getElementById('staff-input-pin-label');
  pinInput.value = '';

  if (staffId) {
    const emp = state.staff.find((s) => s.id === staffId);
    if (!emp) return;
    title.textContent = 'Редактировать сотрудника';
    nameInput.value = emp.name;
    posInput.value = emp.position;
    roleInput.value = emp.role;
    pinLabel.textContent = 'Новый временный PIN (пусто — не менять)';
  } else {
    title.textContent = 'Новый сотрудник';
    nameInput.value = '';
    posInput.value = 'Мастер-приемщик';
    roleInput.value = 'advisor';
    pinLabel.textContent = 'Временный PIN-код (4 цифры) *';
  }
  openModal('staff-form-modal');
}

function closeStaffFormModal() {
  closeModal('staff-form-modal');
  state.editingStaffId = null;
}

async function saveStaffMember() {
  const name = document.getElementById('staff-input-name').value.trim();
  const position = document.getElementById('staff-input-position').value;
  const role = document.getElementById('staff-input-role').value;
  const pin = document.getElementById('staff-input-pin').value.trim();
  const editing = state.editingStaffId ? state.staff.find((s) => s.id === state.editingStaffId) : null;

  if (!name) return showToast('Укажите имя сотрудника', '⚠️');
  if ((!editing || pin) && !/^\d{4}$/.test(pin)) return showToast('PIN-код должен состоять ровно из 4 цифр', '⚠️');

  if (editing && editing.role === 'admin' && role !== 'admin') {
    const otherAdmins = state.staff.filter((s) => s.id !== editing.id && s.role === 'admin' && s.active);
    if (!otherAdmins.length) return showToast('Нельзя снять права у последнего администратора', '⚠️');
  }

  const isSelf = editing && editing.id === state.currentUser.id;
  const member = {
    ...(editing || {}),
    name,
    position,
    role,
    active: editing ? editing.active : true,
    // PIN, заданный администратором, — временный: сотрудник сменит его при входе
    mustChangePin: pin ? !isSelf : Boolean(editing?.mustChangePin),
  };

  try {
    const saved = await Store.saveStaffMember(member, pin || null);
    state.staff = await Store.listStaff();
    if (isSelf) state.currentUser = saved;
    closeStaffFormModal();
    showToast(editing ? 'Данные сотрудника обновлены' : `Сотрудник ${name} добавлен`, '✅');
    updateHeaderUser();
    render();
  } catch (e) {
    showToast(e.message === 'PIN_TAKEN' ? 'Этот PIN уже занят другим сотрудником' : 'Ошибка сохранения', '⚠️');
  }
}

async function toggleStaffActive(staffId) {
  const emp = state.staff.find((s) => s.id === staffId);
  if (!emp) return;
  if (emp.active) {
    if (emp.id === state.currentUser?.id) return showToast('Нельзя заблокировать самого себя', '⚠️');
    if (emp.role === 'admin' && !state.staff.some((s) => s.id !== emp.id && s.role === 'admin' && s.active)) {
      return showToast('Должен остаться хотя бы 1 активный админ', '⚠️');
    }
  }
  await Store.saveStaffMember({ ...emp, active: !emp.active }, null);
  state.staff = await Store.listStaff();
  showToast(emp.active ? `Сотрудник ${emp.name} заблокирован` : `Доступ для ${emp.name} открыт`, emp.active ? '🔒' : '✅');
  render();
}

async function deleteStaffMember(staffId) {
  const emp = state.staff.find((s) => s.id === staffId);
  if (!emp) return;
  if (emp.id === state.currentUser?.id) return showToast('Нельзя удалить текущую учетную запись', '⚠️');
  if (emp.role === 'admin' && !state.staff.some((s) => s.id !== emp.id && s.role === 'admin')) {
    return showToast('Нельзя удалить последнего администратора', '⚠️');
  }
  if (!confirm(`Удалить сотрудника «${emp.name}»? Его акты сохранятся. Обычно достаточно блокировки.`)) return;
  await Store.deleteStaffMember(staffId);
  state.staff = await Store.listStaff();
  showToast(`Сотрудник ${emp.name} удален`, '🗑');
  render();
}

async function exportBackup() {
  try {
    const data = await Store.exportAll();
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
    triggerDownload(blob, `glavnaya-detal-backup-${stamp}.json`);
    showToast('Резервная копия скачана', '💾');
  } catch (e) {
    console.error(e);
    showToast('Не удалось сформировать копию', '⚠️');
  }
}

async function importBackup(event) {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) return;
  if (!confirm('Загрузить данные из резервной копии? Акты и сотрудники с теми же номерами будут заменены версией из файла.')) return;
  try {
    const data = JSON.parse(await file.text());
    const r = await Store.importAll(data);
    await reloadData();
    showToast(`Загружено: актов ${r.orders}, сотрудников ${r.staff}`, '✅');
    render();
  } catch (e) {
    console.error(e);
    showToast('Файл не похож на резервную копию приложения', '⚠️');
  }
}

// Решение администратора по запросу на изменение акта
function openDecisionSheet(orderId, reqId, approve) {
  const order = findOrder(orderId);
  const req = order?.editRequests.find((r) => r.id === reqId);
  if (!order || !req) return;
  openSheet(`
    <div class="flex items-center justify-between">
      <span class="text-[11px] font-bold uppercase tracking-wider ${approve ? 'text-emerald-400' : 'text-rose-400'}">${approve ? 'Разрешить изменение' : 'Отклонить запрос'}</span>
      <button onclick="closeSheet()" class="w-8 h-8 rounded-xl bg-slate-800 text-slate-400">✕</button>
    </div>
    <div class="text-sm text-white font-bold">Акт ${esc(orderNo(order))} • ${esc(order.plate)}</div>
    <div class="text-xs text-slate-300 bg-slate-950 border border-slate-800 rounded-xl p-2.5"><b>${esc(req.byName)}:</b> ${esc(req.reason)}</div>
    ${
      approve
        ? `<p class="text-[11px] text-slate-400">Мастер сможет внести правку в течение ${EDIT_GRANT_HOURS} ч. Разрешение одноразовое. Все изменения попадут в историю акта со значениями «было → стало».</p>`
        : ''
    }
    <div>
      <label class="block text-xs text-slate-400 mb-1">Комментарий ${approve ? '(необязательно)' : '(причина отказа) *'}</label>
      <textarea id="decision-comment" rows="3" class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-500"></textarea>
    </div>
    <button onclick="submitDecision('${orderId}', '${reqId}', ${approve})" class="w-full h-12 rounded-2xl ${approve ? 'bg-emerald-500 text-slate-950' : 'bg-rose-500 text-white'} font-extrabold text-sm">
      ${approve ? 'Разрешить правку' : 'Отклонить'}
    </button>`);
}

async function submitDecision(orderId, reqId, approve) {
  const order = findOrder(orderId);
  const req = order?.editRequests.find((r) => r.id === reqId);
  if (!order || !req || req.status !== 'pending') return closeSheet();
  const comment = document.getElementById('decision-comment').value.trim();
  if (!approve && !comment) return showToast('Укажите причину отказа', '⚠️');

  req.status = approve ? 'approved' : 'rejected';
  req.decidedAt = nowIso();
  req.decidedById = state.currentUser.id;
  req.decidedByName = state.currentUser.name;
  req.decisionComment = comment;
  if (approve) req.validUntil = new Date(Date.now() + EDIT_GRANT_HOURS * 3600000).toISOString();
  addHistory(order, approve ? 'edit_approved' : 'edit_rejected', { requestId: req.id, comment });

  if (!(await persistOrder(order))) return;
  await emitEvent(approve ? 'edit_approved' : 'edit_rejected', order, `Запрос мастера ${req.byName}${comment ? ': ' + comment : ''}`);
  closeSheet();
  showToast(approve ? 'Правка разрешена' : 'Запрос отклонён', approve ? '👍' : '⛔');
  render();
}

// -------------------------------------------------------------------------
// 10. КОНТРОЛЬ (директор / администратор): лента событий и работа мастеров
// -------------------------------------------------------------------------
function periodStart(p) {
  const now = new Date();
  if (p === 'today') {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    return d;
  }
  if (p === '7d') return new Date(now.getTime() - 7 * 86400000);
  if (p === '30d') return new Date(now.getTime() - 30 * 86400000);
  return null;
}

function inPeriod(v, start) {
  if (!start) return true;
  const d = parseDate(v);
  return Boolean(d && d >= start);
}

// Ключ мастера: id сотрудника, а для старых актов — имя
const masterKeyIn = (o) => o.checkIn?.advisorId || 'name:' + (o.checkIn?.advisor || '—');
const masterKeyOut = (o) => o.checkOut?.advisorId || 'name:' + (o.checkOut?.advisor || '—');

function computeMasterStats() {
  const start = periodStart(state.monitorPeriod);
  const tol = Number(CFG.mileageToleranceKm || 15);
  const map = new Map();
  const get = (key, name) => {
    if (!map.has(key)) {
      const st = state.staff.find((s) => s.id === key);
      map.set(key, {
        key,
        name: st ? st.name : name,
        position: st ? st.position : 'нет в списке сотрудников',
        accepted: 0,
        released: 0,
        signed: 0,
        fullPhotos: 0,
        defects: 0,
        durations: [],
        mileageFlags: 0,
        editRequests: 0,
      });
    }
    return map.get(key);
  };
  state.staff.filter((s) => s.role !== 'director' && s.active).forEach((s) => get(s.id, s.name));

  state.orders.forEach((o) => {
    if (inPeriod(inAt(o), start)) {
      const m = get(masterKeyIn(o), o.checkIn?.advisor);
      m.accepted++;
      if (o.checkIn?.signature) m.signed++;
      const ex = o.checkIn?.exteriorPhotos || {};
      if (o.checkIn?.odometerPhoto && ex.fl && ex.fr && ex.rl && ex.rr) m.fullPhotos++;
      m.defects += Object.keys(o.checkIn?.defects || {}).length;
    }
    if (o.checkOut && inPeriod(outAt(o), start)) {
      const m = get(masterKeyOut(o), o.checkOut.advisor);
      m.released++;
      const a = parseDate(inAt(o));
      const b = parseDate(outAt(o));
      if (a && b) m.durations.push(b - a);
      if (Number(o.checkOut.mileage) - Number(o.checkIn.mileage) > tol) m.mileageFlags++;
    }
    (o.editRequests || []).forEach((r) => {
      if (inPeriod(r.at, start)) get(r.byId || 'name:' + r.byName, r.byName).editRequests++;
    });
  });

  return Array.from(map.values()).sort((a, b) => b.accepted + b.released - (a.accepted + a.released));
}

function renderMonitor() {
  if (!canSupervise()) return renderDashboard();
  const unread = unreadEvents();
  const notifSupported = 'Notification' in window;
  const notifGranted = notifSupported && Notification.permission === 'granted';

  const periods = [
    ['today', 'Сегодня'],
    ['7d', '7 дней'],
    ['30d', '30 дней'],
    ['all', 'Всё время'],
  ];

  const tabs = `
    <div class="grid grid-cols-2 gap-1.5 bg-slate-900 p-1.5 rounded-2xl border border-slate-800">
      <button onclick="state.monitorTab='feed'; render();" class="h-10 rounded-xl text-xs font-bold ${state.monitorTab === 'feed' ? 'bg-amber-500 text-slate-950' : 'text-slate-400'}">
        🔔 Лента событий ${unread.length ? `(${unread.length})` : ''}
      </button>
      <button onclick="state.monitorTab='masters'; render();" class="h-10 rounded-xl text-xs font-bold ${state.monitorTab === 'masters' ? 'bg-amber-500 text-slate-950' : 'text-slate-400'}">
        👷 Работа мастеров
      </button>
    </div>`;

  const periodChips = `
    <div class="flex gap-1.5 overflow-x-auto no-scrollbar">
      ${periods
        .map(
          ([k, l]) =>
            `<button onclick="state.monitorPeriod='${k}'; render();" class="px-3 h-8 rounded-lg text-[11px] font-bold whitespace-nowrap ${
              state.monitorPeriod === k ? 'bg-slate-100 text-slate-950' : 'bg-slate-900 text-slate-400 border border-slate-800'
            }">${l}</button>`
        )
        .join('')}
    </div>`;

  let body = '';
  if (state.monitorTab === 'feed') {
    const start = periodStart(state.monitorPeriod);
    const uid = state.currentUser.id;
    const ff = FEED_FILTERS.find((f) => f[0] === state.feedFilter) || FEED_FILTERS[0];
    const events = state.events.filter(
      (e) =>
        inPeriod(e.at, start) &&
        (!state.monitorMaster || e.byId === state.monitorMaster) &&
        (ff[2] ? ff[2].includes(e.type) : !EVENT_META[e.type]?.silent)
    );
    body = events.length
      ? events
          .map((e) => {
            const meta = EVENT_META[e.type] || { icon: '•', label: e.type };
            const isUnread = !meta.silent && e.byId !== uid && !(e.readBy || []).includes(uid);
            return `
              <div ${e.orderId ? `onclick="navigateTo('report', '${e.orderId}')"` : ''} class="cursor-pointer bg-slate-900 border ${isUnread ? 'border-amber-500/60' : 'border-slate-800'} rounded-2xl p-3 flex gap-3">
                <div class="w-9 h-9 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-base shrink-0">${meta.icon}</div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-extrabold text-white">${esc(meta.label)}</span>
                    <span class="text-[10px] text-slate-500 shrink-0">${esc(fmtDate(e.at))}</span>
                  </div>
                  ${e.orderId ? `<div class="text-[11px] text-slate-300 mt-0.5">${esc(e.orderNumber)} • ${esc(e.plate)} • ${esc(e.carModel)}</div>` : ''}
                  <div class="text-[11px] text-slate-400 mt-0.5">${esc(e.byName)}${e.text ? ' — ' + esc(e.text) : ''}</div>
                </div>
                ${isUnread ? '<span class="w-2 h-2 rounded-full bg-amber-400 mt-1 shrink-0"></span>' : ''}
              </div>`;
          })
          .join('')
      : `<div class="text-xs text-slate-500 text-center py-8 bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl">Событий за период нет</div>`;

    // Отмечаем события прочитанными после показа
    if (unread.length) {
      const ids = unread.map((e) => e.id);
      setTimeout(async () => {
        try {
          await Store.markEventsRead(uid, ids);
          state.events.forEach((e) => {
            if (ids.includes(e.id)) e.readBy = [...(e.readBy || []), uid];
          });
          updateHeaderUser();
        } catch (err) {}
      }, 1500);
    }
  } else {
    const stats = computeMasterStats();
    const tol = Number(CFG.mileageToleranceKm || 15);
    body = stats.length
      ? stats
          .map((m) => {
            const pct = (n) => (m.accepted ? Math.round((n / m.accepted) * 100) + '%' : '—');
            const avg = m.durations.length ? m.durations.reduce((a, b) => a + b, 0) / m.durations.length : 0;
            const selected = state.monitorMaster === m.key;
            return `
              <div class="bg-slate-900 border ${selected ? 'border-amber-500/70' : 'border-slate-800'} rounded-3xl p-4 space-y-3">
                <div onclick="toggleMonitorMaster('${esc(m.key)}')" class="cursor-pointer flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <div class="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-extrabold text-sm flex items-center justify-center shrink-0">${esc(getInitials(m.name))}</div>
                    <div class="min-w-0">
                      <div class="text-sm font-extrabold text-white truncate">${esc(m.name)}</div>
                      <div class="text-[11px] text-slate-400 truncate">${esc(m.position)}</div>
                    </div>
                  </div>
                  <span class="text-xs text-amber-400 font-bold">${selected ? 'Скрыть ▲' : 'Акты ▼'}</span>
                </div>
                <div class="grid grid-cols-3 gap-2 text-center">
                  <div class="bg-slate-950 rounded-xl p-2 border border-slate-800"><div class="text-[10px] text-slate-500">Принял</div><div class="text-base font-extrabold text-amber-400">${m.accepted}</div></div>
                  <div class="bg-slate-950 rounded-xl p-2 border border-slate-800"><div class="text-[10px] text-slate-500">Выдал</div><div class="text-base font-extrabold text-emerald-400">${m.released}</div></div>
                  <div class="bg-slate-950 rounded-xl p-2 border border-slate-800"><div class="text-[10px] text-slate-500">Ср. время в СТО</div><div class="text-xs font-extrabold text-white mt-1">${fmtDuration(avg)}</div></div>
                </div>
                <div class="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                  <div class="flex justify-between"><span class="text-slate-400">Полный фотокомплект</span><b class="text-white">${pct(m.fullPhotos)}</b></div>
                  <div class="flex justify-between"><span class="text-slate-400">С подписью клиента</span><b class="text-white">${pct(m.signed)}</b></div>
                  <div class="flex justify-between"><span class="text-slate-400">Отмечено дефектов</span><b class="text-white">${m.defects}</b></div>
                  <div class="flex justify-between"><span class="text-slate-400">Запросов на правку</span><b class="${m.editRequests ? 'text-amber-400' : 'text-white'}">${m.editRequests}</b></div>
                  <div class="flex justify-between col-span-2"><span class="text-slate-400">Выдач с пробегом &gt; ${tol} км</span><b class="${m.mileageFlags ? 'text-rose-400' : 'text-white'}">${m.mileageFlags}</b></div>
                </div>
                ${selected ? renderMasterOrders(m.key) : ''}
              </div>`;
          })
          .join('')
      : `<div class="text-xs text-slate-500 text-center py-8">Нет данных</div>`;
  }

  const masterName = state.monitorMaster ? state.staff.find((s) => s.id === state.monitorMaster)?.name : null;

  // Сводка по техцентру
  const pStart = periodStart(state.monitorPeriod);
  const inSto = state.orders.filter((o) => o.status !== 'released');
  const overdue = inSto.filter(isOverdue);
  const ready = inSto.filter((o) => o.status === 'ready');
  const acceptedP = state.orders.filter((o) => inPeriod(inAt(o), pStart)).length;
  const releasedList = state.orders.filter((o) => o.checkOut && inPeriod(outAt(o), pStart));
  const durs = releasedList.map((o) => parseDate(outAt(o)) - parseDate(inAt(o))).filter((x) => x > 0);
  const avgAll = durs.length ? durs.reduce((a, b) => a + b, 0) / durs.length : 0;
  const newDamageP = releasedList.filter((o) => Object.keys(o.checkOut.newDefects || {}).length).length;
  const tile = (label, value, cls, onclick = '') =>
    `<div ${onclick ? `onclick="${onclick}"` : ''} class="${onclick ? 'cursor-pointer' : ''} bg-slate-900 border border-slate-800 rounded-2xl p-2.5">
      <div class="text-[10px] text-slate-500 leading-tight">${label}</div>
      <div class="text-lg font-extrabold ${cls}">${value}</div>
    </div>`;
  const summary = `
    <div class="grid grid-cols-3 gap-2">
      ${tile('В СТО сейчас', inSto.length, 'text-amber-400', "state.filter='active'; navigateTo('dashboard')")}
      ${tile('Просрочено', overdue.length, overdue.length ? 'text-rose-400' : 'text-white', "state.filter='overdue'; navigateTo('dashboard')")}
      ${tile('Готовы, ждут клиента', ready.length, 'text-teal-300', "state.filter='ready'; navigateTo('dashboard')")}
      ${tile('Принято за период', acceptedP, 'text-white')}
      ${tile('Выдано за период', releasedList.length, 'text-emerald-400')}
      ${tile('Ср. время в СТО', `<span class="text-sm">${fmtDuration(avgAll)}</span>`, 'text-white')}
    </div>
    ${newDamageP ? `<div class="text-[11px] text-rose-200 bg-rose-500/10 border border-rose-500/40 rounded-xl p-2.5">🆕 Выдач с новыми повреждениями за период: <b>${newDamageP}</b></div>` : ''}
    <button onclick="exportOrdersCsv()" class="w-full h-10 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200">⬇ Выгрузить акты за период в Excel (CSV)</button>`;

  const feedChips =
    state.monitorTab === 'feed'
      ? `<div class="flex gap-1.5 overflow-x-auto no-scrollbar">
          ${FEED_FILTERS.map(
            ([k, l]) =>
              `<button onclick="state.feedFilter='${k}'; render();" class="px-3 h-8 rounded-lg text-[11px] font-bold whitespace-nowrap ${
                state.feedFilter === k ? 'bg-sky-400 text-slate-950' : 'bg-slate-900 text-slate-400 border border-slate-800'
              }">${l}</button>`
          ).join('')}
        </div>`
      : '';

  return `
    <div class="p-4 space-y-4">
      <div class="flex items-center gap-2.5">
        <button onclick="navigateTo('dashboard')" class="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300">←</button>
        <div>
          <span class="text-[10px] font-bold uppercase tracking-wider text-sky-300">Контроль работы техцентра</span>
          <h1 class="text-base font-extrabold text-white leading-tight">Приёмка и выдача</h1>
        </div>
      </div>
      ${
        Store.mode === 'local'
          ? `<div class="text-[11px] text-sky-200 bg-sky-500/10 border border-sky-500/30 rounded-xl p-2.5">
              Сейчас база хранится на одном устройстве: лента показывает события этого устройства. После переезда на сервер директор будет видеть все приёмки и получать уведомления на свой телефон.
            </div>`
          : ''
      }
      ${
        notifSupported && !notifGranted
          ? `<button onclick="enableNotifications()" class="w-full h-11 rounded-xl bg-sky-500/15 border border-sky-500/40 text-sky-300 text-xs font-bold">🔔 Включить уведомления на этом устройстве</button>`
          : ''
      }
      ${periodChips}
      ${summary}
      ${tabs}
      ${feedChips}
      ${
        state.monitorTab === 'feed' && masterName
          ? `<div class="text-[11px] text-slate-300 flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl px-3 py-2">Только события: <b>${esc(masterName)}</b><button onclick="state.monitorMaster=null; render();" class="text-amber-400 font-bold">Сбросить</button></div>`
          : ''
      }
      <div class="space-y-2.5">${body}</div>
    </div>`;
}

function renderMasterOrders(key) {
  const start = periodStart(state.monitorPeriod);
  const list = state.orders.filter(
    (o) => (masterKeyIn(o) === key && inPeriod(inAt(o), start)) || (o.checkOut && masterKeyOut(o) === key && inPeriod(outAt(o), start))
  );
  if (!list.length) return `<div class="text-[11px] text-slate-500 text-center">Актов за период нет</div>`;
  return `
    <div class="space-y-1.5 pt-2 border-t border-slate-800">
      ${list
        .map(
          (o) => `
        <button onclick="navigateTo('report', '${o.id}')" class="w-full text-left bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="text-[11px] font-bold text-white truncate">${esc(orderNo(o))} • ${esc(o.carModel)}</div>
            <div class="text-[10px] text-slate-500">${masterKeyIn(o) === key ? 'принял' : ''}${masterKeyIn(o) === key && o.checkOut && masterKeyOut(o) === key ? ' и ' : ''}${o.checkOut && masterKeyOut(o) === key ? 'выдал' : ''} • ${esc(fmtDate(inAt(o)))}</div>
          </div>
          <span class="shrink-0 bg-white text-slate-950 font-mono font-extrabold text-[10px] px-1.5 py-0.5 rounded">${esc(o.plate)}</span>
        </button>`
        )
        .join('')}
    </div>`;
}

// Выгрузка актов за период в CSV (открывается в Excel)
function exportOrdersCsv() {
  const start = periodStart(state.monitorPeriod);
  const list = state.orders.filter((o) => inPeriod(inAt(o), start) || (o.checkOut && inPeriod(outAt(o), start)));
  const head = [
    '№ акта', 'Статус', 'Госномер', 'Модель', 'VIN', 'Клиент', 'Телефон', 'Причина обращения', 'Заказ-наряд 1С',
    'Принят', 'Принял', 'Пробег вход', 'Плановая выдача', 'Просрочен', 'Выдан', 'Выдал', 'Пробег выход', 'Разница км',
    'Время в СТО, ч', 'Дефектов при приёмке', 'Новых повреждений', 'Подпись при приёмке', 'Подпись при выдаче', 'Правок акта',
  ];
  const rows = list.map((o) => {
    const a = parseDate(inAt(o));
    const b = parseDate(outAt(o));
    return [
      orderNo(o), STATUSES[o.status]?.label, o.plate, o.carModel, o.vin, o.clientName, o.clientPhone, o.complaint, o.order1c,
      fmtDate(inAt(o)), o.checkIn?.advisor, o.checkIn?.mileage, o.plannedAt ? fmtDate(o.plannedAt) : '', isOverdue(o) ? 'да' : '',
      o.checkOut ? fmtDate(outAt(o)) : '', o.checkOut?.advisor || '', o.checkOut?.mileage ?? '',
      o.checkOut ? o.checkOut.mileage - o.checkIn.mileage : '', a && b ? Math.round((b - a) / 360000) / 10 : '',
      Object.keys(o.checkIn?.defects || {}).length, Object.keys(o.checkOut?.newDefects || {}).length,
      o.checkIn?.signature ? 'да' : 'нет', o.checkOut ? (o.checkOut.signature ? 'да' : 'нет') : '',
      (o.history || []).filter((h) => h.action === 'edited').length,
    ];
  });
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = '\uFEFF' + [head, ...rows].map((r) => r.map(cell).join(';')).join('\r\n');
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `akty_${state.monitorPeriod}_${new Date().toISOString().slice(0, 10)}.csv`);
  showToast(`Выгружено актов: ${list.length}`, '⬇');
}

function toggleMonitorMaster(key) {
  state.monitorMaster = state.monitorMaster === key ? null : key;
  render();
}

async function enableNotifications() {
  if (!('Notification' in window)) return;
  const res = await Notification.requestPermission();
  showToast(res === 'granted' ? 'Уведомления включены' : 'Уведомления запрещены в настройках браузера', res === 'granted' ? '🔔' : '⚠️');
  render();
}

function systemNotify(e) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const meta = EVENT_META[e.type] || { icon: '', label: 'Событие' };
  const title = `${meta.icon} ${meta.label}`;
  const body = `${e.orderNumber} • ${e.plate} • ${e.carModel}\n${e.byName}${e.text ? ' — ' + e.text : ''}`;
  if (navigator.serviceWorker && navigator.serviceWorker.controller) {
    navigator.serviceWorker.ready.then((reg) => reg.showNotification(title, { body, tag: e.id, icon: 'icons/icon-192.png', data: { orderId: e.orderId } }));
  } else {
    try {
      new Notification(title, { body, tag: e.id });
    } catch (err) {}
  }
}

// Периодическое обновление: новые события → бейдж и системное уведомление
async function pollUpdates() {
  if (!state.currentUser || state.currentUser.mustChangePin) return;
  try {
    if (Store.mode === 'api') {
      state.orders = (await Store.listOrders()).map(normalizeOrder);
    }
    const events = await Store.listEvents();
    const fresh = events.filter((e) => !state.knownEventIds.has(e.id));
    state.events = events;
    events.forEach((e) => state.knownEventIds.add(e.id));
    if (canSupervise()) {
      fresh.filter((e) => e.byId !== state.currentUser.id && !EVENT_META[e.type]?.silent).slice(0, 3).forEach(systemNotify);
    }
    updateHeaderUser();
    if (fresh.length && state.view === 'monitor') render();
    if (Store.mode === 'api' && state.view === 'dashboard') updateOrdersList();
  } catch (e) {
    console.warn('Обновление не удалось:', e);
  }
}

// -------------------------------------------------------------------------
// 11. ГЛАВНЫЙ ЭКРАН: список автомобилей
// -------------------------------------------------------------------------
function filteredOrders() {
  const q = state.search.trim().toLowerCase().replace(/\s+/g, '');
  return state.orders.filter((o) => {
    const f = state.filter;
    const matchesFilter =
      f === 'all' ||
      (f === 'active' && o.status !== 'released') ||
      (f === 'ready' && o.status === 'ready') ||
      (f === 'overdue' && isOverdue(o)) ||
      (f === 'released' && o.status === 'released');
    if (!matchesFilter) return false;
    if (!q) return true;
    return [o.plate, o.carModel, orderNo(o), o.vin, o.clientName, o.order1c]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().replace(/\s+/g, '').includes(q));
  });
}

function renderOrdersListHtml() {
  const list = filteredOrders();
  return list.length
    ? list.map(renderOrderCard).join('')
    : `<div class="text-center py-12 bg-slate-900/50 border border-dashed border-slate-800 rounded-3xl">
        <div class="text-3xl mb-2">🚘</div>
        <div class="text-sm font-semibold text-slate-300">Автомобили не найдены</div>
        ${canWork() ? '<div class="text-xs text-slate-500 mt-1">Нажмите «Новая приемка» внизу экрана</div>' : ''}
      </div>`;
}

// Обновляем только список, чтобы поле поиска не теряло фокус
function updateOrdersList() {
  const el = document.getElementById('orders-list');
  if (el) el.innerHTML = renderOrdersListHtml();
}

function renderDashboard() {
  const activeCount = state.orders.filter((o) => o.status !== 'released').length;
  const readyCount = state.orders.filter((o) => o.status === 'ready').length;
  const releasedCount = state.orders.filter((o) => o.status === 'released').length;
  const overdueCount = state.orders.filter(isOverdue).length;
  const unread = canSupervise() ? unreadEvents().length : 0;
  const pending = isAdmin() ? pendingEditRequests().length : 0;

  // Мои разрешённые к правке акты (для мастера)
  const myGrants = canWork() && !isAdmin() ? state.orders.filter((o) => activeEditGrant(o)) : [];

  const filterBtn = (key, label, count, activeCls) =>
    `<button onclick="setFilter('${key}')" class="px-4 h-9 rounded-xl text-xs font-bold transition whitespace-nowrap ${
      state.filter === key ? activeCls : 'bg-slate-900 text-slate-400 border border-slate-800'
    }">${label} (${count})</button>`;

  return `
    <div class="p-4 space-y-4">
      ${DEMO ? `<div class="text-[10px] font-bold text-center text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl py-1.5">ДЕМО-РЕЖИМ • данные вымышленные</div>` : ''}
      ${installBannerHtml()}
      ${typeof myShiftCardHtml === 'function' ? myShiftCardHtml() : ''}
      ${
        canSupervise()
          ? `<div class="grid ${isAdmin() ? 'grid-cols-2' : 'grid-cols-1'} gap-2.5">
              <div onclick="navigateTo('monitor')" class="cursor-pointer bg-gradient-to-r from-sky-500/15 to-slate-900 border border-sky-500/35 rounded-2xl p-3 active:scale-[0.99] transition">
                <div class="text-xs font-extrabold text-white">🔔 Лента и мастера</div>
                <div class="text-[11px] text-sky-300/90 mt-0.5">${unread ? `Новых событий: ${unread}` : 'Новых событий нет'}</div>
              </div>
              ${
                isAdmin()
                  ? `<div onclick="navigateTo('admin')" class="cursor-pointer bg-gradient-to-r from-amber-500/15 to-slate-900 border ${pending ? 'border-rose-500/60' : 'border-amber-500/35'} rounded-2xl p-3 active:scale-[0.99] transition">
                      <div class="text-xs font-extrabold text-white">⚙️ Админ-панель</div>
                      <div class="text-[11px] ${pending ? 'text-rose-300 font-bold' : 'text-amber-300/90'} mt-0.5">${pending ? `Запросов на правку: ${pending}` : 'Сотрудники и данные'}</div>
                    </div>`
                  : ''
              }
            </div>`
          : ''
      }

      ${myGrants
        .map(
          (o) => `<div onclick="navigateTo('report', '${o.id}')" class="cursor-pointer bg-emerald-500/10 border border-emerald-500/40 rounded-2xl p-3 text-xs text-emerald-200">
            👍 Администратор разрешил изменить акт <b>${esc(orderNo(o))}</b> (${esc(o.plate)}) — до ${esc(fmtDate(activeEditGrant(o).validUntil))}. Открыть →
          </div>`
        )
        .join('')}

      <div class="grid grid-cols-2 gap-3">
        <div onclick="setFilter('active')" class="cursor-pointer bg-slate-900/90 border ${state.filter === 'active' ? 'border-amber-500/70' : 'border-slate-800'} rounded-2xl p-3.5 transition">
          <div class="flex items-center justify-between mb-1">
            <span class="text-xs font-medium text-slate-400">В техцентре</span>
            <span class="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
          </div>
          <div class="text-2xl font-extrabold text-white">${activeCount} <span class="text-xs font-normal text-slate-400">авто</span></div>
          ${readyCount ? `<div class="text-[11px] text-teal-300 mt-0.5">из них готовы: ${readyCount}</div>` : ''}
          ${overdueCount ? `<div class="text-[11px] text-rose-400 font-bold">просрочено: ${overdueCount}</div>` : ''}
        </div>
        <div onclick="setFilter('released')" class="cursor-pointer bg-slate-900/90 border ${state.filter === 'released' ? 'border-emerald-500/70' : 'border-slate-800'} rounded-2xl p-3.5 transition">
          <div class="flex items-center justify-between mb-1">
            <span class="text-xs font-medium text-slate-400">Выдано</span>
            <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
          </div>
          <div class="text-2xl font-extrabold text-white">${releasedCount} <span class="text-xs font-normal text-slate-400">авто</span></div>
        </div>
      </div>

      <div class="relative">
        <svg class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
        </svg>
        <input type="search" value="${esc(state.search)}" oninput="handleSearch(this.value)"
          placeholder="Госномер, модель, VIN, клиент, № акта…"
          class="w-full h-12 pl-10 pr-3 rounded-2xl bg-slate-900 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500" />
      </div>

      <div class="flex gap-2 overflow-x-auto no-scrollbar">
        ${filterBtn('active', 'В техцентре', activeCount, 'bg-amber-500 text-slate-950')}
        ${filterBtn('ready', 'Готовы', readyCount, 'bg-teal-500 text-slate-950')}
        ${overdueCount ? filterBtn('overdue', 'Просрочены', overdueCount, 'bg-rose-500 text-white') : ''}
        ${filterBtn('released', 'Выданы', releasedCount, 'bg-emerald-500 text-slate-950')}
        ${filterBtn('all', 'Все', state.orders.length, 'bg-slate-100 text-slate-950')}
      </div>

      <div id="orders-list" class="space-y-3">${renderOrdersListHtml()}</div>
    </div>`;
}

function renderOrderCard(order) {
  const isReleased = order.status === 'released';
  const defectCount = Object.keys(order.checkIn?.defects || {}).length;
  const warningCount = (order.checkIn?.warningLights || []).length;
  const hasPending = (order.editRequests || []).some((r) => r.status === 'pending');

  return `
    <div class="bg-slate-900 border border-slate-800 rounded-3xl p-4 shadow-lg space-y-3.5">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <span class="font-mono text-xs font-bold text-slate-300">${esc(orderNo(order))}</span>
          <span class="text-slate-700">•</span>
          <span class="text-xs text-slate-400 truncate">${esc(fmtDate(inAt(order)))}</span>
        </div>
        ${statusBadge(order.status)}
      </div>

      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <h3 class="text-base font-extrabold text-white leading-snug">${esc(order.carModel)}</h3>
          <p class="text-xs text-slate-400 mt-0.5">${esc(order.clientName || 'Частный клиент')} • Принял: ${esc(order.checkIn?.advisor)}</p>
          ${order.complaint ? `<p class="text-[11px] text-slate-500 mt-0.5 line-clamp-2">${esc(order.complaint)}</p>` : ''}
          ${
            order.plannedAt && order.status !== 'released'
              ? `<p class="text-[11px] mt-0.5 ${isOverdue(order) ? 'text-rose-400 font-bold' : 'text-slate-400'}">${isOverdue(order) ? '⏰ Просрочено: ' : '🗓 Выдача: '}${esc(fmtDate(order.plannedAt))}${order.parkingSpot ? ' • ' + esc(order.parkingSpot) : ''}</p>`
              : ''
          }
          ${hasPending ? '<p class="text-[11px] text-amber-400 font-bold mt-0.5">✋ Есть запрос на изменение</p>' : ''}
        </div>
        <div class="shrink-0 bg-white text-slate-950 font-mono font-extrabold text-xs px-2.5 py-1.5 rounded-lg border-2 border-slate-300 tracking-tight">${esc(order.plate)}</div>
      </div>

      <div class="grid grid-cols-3 gap-2 bg-slate-950/80 rounded-2xl p-2.5 border border-slate-800/80 text-center">
        <div>
          <div class="text-[10px] text-slate-500 uppercase">Пробег</div>
          <div class="font-mono text-xs font-bold text-slate-200 mt-0.5">${Number(order.checkIn?.mileage || 0).toLocaleString('ru-RU')} км</div>
        </div>
        <div class="border-x border-slate-800">
          <div class="text-[10px] text-slate-500 uppercase">Кузов</div>
          <div class="text-xs font-bold mt-0.5 ${defectCount > 0 ? 'text-amber-400' : 'text-emerald-400'}">${defectCount > 0 ? `${defectCount} отметок` : 'Без дефектов'}</div>
        </div>
        <div>
          <div class="text-[10px] text-slate-500 uppercase">Приборка</div>
          <div class="text-xs font-bold mt-0.5 ${warningCount > 0 ? 'text-rose-400' : 'text-emerald-400'}">${warningCount > 0 ? `${warningCount} ошибок` : 'ОК'}</div>
        </div>
      </div>

      <div class="flex gap-2 pt-0.5">
        <button onclick="navigateTo('report', '${order.id}')" class="flex-1 h-11 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-[0.98] transition text-xs font-bold text-slate-200">📄 Открыть акт</button>
        ${
          !isReleased && canWork()
            ? `<button onclick="startCheckOut('${order.id}')" class="flex-1 h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] transition text-xs font-extrabold text-slate-950 shadow-lg shadow-emerald-500/15">✓ Выдача (Выход)</button>`
            : ''
        }
      </div>
    </div>`;
}

function setFilter(filter) {
  state.filter = filter;
  render();
}

function handleSearch(val) {
  state.search = val;
  updateOrdersList();
}

// -------------------------------------------------------------------------
// 12. ПРИЁМКА (CHECK-IN)
// -------------------------------------------------------------------------
function startNewCheckIn() {
  if (!canWork()) return;
  state.draftCheckIn = {
    plate: '',
    vin: '',
    carModel: '',
    color: '',
    year: '',
    sts: '',
    keysCount: '1',
    complaint: '',
    requestedWorks: '',
    plannedAt: '',
    parkingSpot: '',
    order1c: '',
    clientName: '',
    clientPhone: '',
    clientTelegram: '',
    clientWhatsapp: '',
    mileage: '',
    fuel: '1/2',
    cleanliness: 'clean',
    warningLights: [],
    odometerPhoto: null,
    exteriorPhotos: { fl: null, fr: null, rl: null, rr: null },
    wheelPhotos: { wfl: null, wfr: null, wrl: null, wrr: null },
    defects: {},
    interior: {
      seats: { status: 'ok', note: '' },
      dashboard: { status: 'ok', note: '' },
      valuables: { status: 'ok', note: '' },
      trunk_kit: { status: 'ok', note: '' },
    },
    consent: false,
    signature: null,
  };
  navigateTo('checkin');
}

function handleDraftPhoneInput(val) {
  const d = state.draftCheckIn;
  d.clientPhone = val;
  const wa = document.getElementById('checkin-client-wa');
  if (wa && (!d.clientWhatsapp.trim() || d._waAuto)) {
    d.clientWhatsapp = val;
    d._waAuto = true;
    wa.value = val;
  }
}

function inputField({ label, value, oninput, placeholder = '', type = 'text', cls = '', labelCls = 'text-slate-400', id = '', extra = '' }) {
  return `
    <div>
      <label class="block text-xs ${labelCls} mb-1">${label}</label>
      <input ${id ? `id="${id}"` : ''} type="${type}" value="${esc(value)}" oninput="${oninput}" placeholder="${esc(placeholder)}" ${extra}
        class="w-full h-12 px-3.5 rounded-xl bg-slate-950 border border-slate-700 text-base text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 ${cls}" />
    </div>`;
}

function photoSlot(photo, label, onUpload, onClear = null) {
  return photo
    ? `<div class="relative h-24 rounded-2xl overflow-hidden border border-slate-700 bg-slate-950">
        <img src="${photo}" class="w-full h-full object-cover" />
        <span class="absolute top-1.5 left-1.5 bg-slate-950/85 text-[10px] font-bold text-white px-2 py-0.5 rounded-md">${label}</span>
        ${onClear ? `<button type="button" onclick="${onClear}" class="absolute top-1.5 right-1.5 h-6 px-2 rounded-lg bg-slate-950/90 text-amber-300 text-[10px] font-bold">Переснять</button>` : ''}
      </div>`
    : `<label class="h-24 rounded-2xl bg-slate-950 hover:bg-slate-800/80 border border-dashed border-slate-600 flex flex-col items-center justify-center gap-1 cursor-pointer p-2 text-center">
        <span class="text-base">📸</span>
        <span class="text-[11px] font-semibold text-slate-300">${label} *</span>
        <input type="file" accept="image/*" capture="environment" class="hidden" onchange="${onUpload}" />
      </label>`;
}

function renderCheckIn() {
  const d = state.draftCheckIn;
  if (!d) return renderDashboard();
  const defectEntries = Object.entries(d.defects);

  return `
    <div class="p-4 space-y-5">
      <div class="flex items-center gap-3">
        <button onclick="leaveForm()" class="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300 active:scale-95">←</button>
        <div>
          <span class="text-[11px] font-bold uppercase tracking-wider text-amber-400">Этап 1 • Входной контроль</span>
          <h1 class="text-lg font-extrabold text-white leading-tight">Акт приемки автомобиля</h1>
        </div>
      </div>

      <!-- 1. АВТОМОБИЛЬ И КЛИЕНТ -->
      <section id="sec-car" class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-sm font-bold text-white flex items-center gap-2">
            <span class="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-400 text-xs font-extrabold flex items-center justify-center">1</span>
            Автомобиль и клиент
          </h2>
          ${DEMO ? `<button type="button" onclick="fillQuickDemoCar()" class="text-[11px] font-semibold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/25">⚡ Демо-данные</button>` : ''}
        </div>
        <div>
          <label class="block text-xs text-slate-400 mb-1">Госномер автомобиля *</label>
          <input id="checkin-plate" type="text" value="${esc(d.plate)}" oninput="state.draftCheckIn.plate = this.value.toUpperCase()" placeholder="А 123 ВС 777"
            class="w-full h-12 px-4 rounded-xl bg-white text-slate-950 font-mono font-extrabold text-base uppercase tracking-wider border-2 border-slate-300 focus:outline-none focus:border-amber-500" />
        </div>
        ${inputField({ label: 'Марка и модель *', id: 'checkin-model', value: d.carModel, oninput: 'state.draftCheckIn.carModel = this.value', placeholder: 'Например: Kia Sportage 2.0 AWD' })}
        <div class="grid grid-cols-2 gap-2.5">
          ${inputField({ label: 'Цвет', value: d.color, oninput: 'state.draftCheckIn.color = this.value', placeholder: 'Белый' })}
          ${inputField({ label: 'Год выпуска', type: 'number', value: d.year, oninput: 'state.draftCheckIn.year = this.value', placeholder: '2020', extra: 'inputmode="numeric"' })}
        </div>
        ${inputField({ label: 'VIN', value: d.vin, oninput: 'state.draftCheckIn.vin = this.value.toUpperCase()', placeholder: '17 символов', cls: 'font-mono text-sm uppercase', extra: 'maxlength="17"' })}
        <div class="grid grid-cols-2 gap-2.5">
          ${inputField({ label: 'СТС (серия, номер)', value: d.sts, oninput: 'state.draftCheckIn.sts = this.value', placeholder: '77 45 123456', cls: 'font-mono text-sm' })}
          <div>
            <label class="block text-xs text-slate-400 mb-1">Ключей передано</label>
            <div class="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-700 h-12">
              ${['1', '2', '3+']
                .map((k) => `<button type="button" onclick="state.draftCheckIn.keysCount = '${k}'; render();" class="rounded-lg text-sm font-bold ${d.keysCount === k ? 'bg-amber-500 text-slate-950' : 'text-slate-400'}">${k}</button>`)
                .join('')}
            </div>
          </div>
        </div>
        ${inputField({ label: '№ заказ-наряда 1С', value: d.order1c, oninput: 'state.draftCheckIn.order1c = this.value', placeholder: 'если уже создан в 1С', cls: 'font-mono text-sm' })}
        ${inputField({ label: 'Имя клиента', value: d.clientName, oninput: 'state.draftCheckIn.clientName = this.value', placeholder: 'Иван Петров' })}
        ${inputField({ label: 'Телефон клиента (звонки / СМС)', type: 'tel', value: d.clientPhone, oninput: 'handleDraftPhoneInput(this.value)', placeholder: '+7 (999) 000-00-00', cls: 'font-mono' })}
        ${inputField({ label: 'WhatsApp клиента (PDF-акт)', id: 'checkin-client-wa', type: 'tel', value: d.clientWhatsapp, oninput: 'state.draftCheckIn.clientWhatsapp = this.value; state.draftCheckIn._waAuto = false', placeholder: '+7 (999) 000-00-00', cls: 'font-mono border-emerald-500/40', labelCls: 'text-emerald-400 font-medium' })}
        ${inputField({ label: 'Telegram клиента (PDF-акт)', value: d.clientTelegram, oninput: 'state.draftCheckIn.clientTelegram = this.value', placeholder: '@username или +7 (999) 000-00-00', cls: 'border-sky-500/40', labelCls: 'text-sky-400 font-medium' })}
      </section>

      <!-- 2. ОБРАЩЕНИЕ КЛИЕНТА -->
      <section class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3">
        <h2 class="text-sm font-bold text-white flex items-center gap-2">
          <span class="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-400 text-xs font-extrabold flex items-center justify-center">2</span>
          Обращение клиента
        </h2>
        <div>
          <label class="block text-xs text-slate-400 mb-1">Причина обращения / жалобы клиента *</label>
          <textarea id="checkin-complaint" rows="3" oninput="state.draftCheckIn.complaint = this.value" placeholder="Со слов клиента: стук спереди справа на неровностях, горит Check Engine…"
            class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-base text-white placeholder-slate-500 focus:outline-none focus:border-amber-500">${esc(d.complaint)}</textarea>
        </div>
        <div>
          <label class="block text-xs text-slate-400 mb-1">Запрошенные работы</label>
          <textarea rows="2" oninput="state.draftCheckIn.requestedWorks = this.value" placeholder="ТО-3, замена колодок, диагностика подвески…"
            class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-base text-white placeholder-slate-500 focus:outline-none focus:border-amber-500">${esc(d.requestedWorks)}</textarea>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          ${inputField({ label: 'Плановая выдача *', id: 'checkin-planned', type: 'datetime-local', value: d.plannedAt, oninput: 'state.draftCheckIn.plannedAt = this.value', cls: 'text-sm' })}
          ${inputField({ label: 'Место стоянки / бокс', value: d.parkingSpot, oninput: 'state.draftCheckIn.parkingSpot = this.value', placeholder: 'Бокс 2' })}
        </div>
      </section>

      <!-- 3. ПРОБЕГ, ТОПЛИВО, ИНДИКАТОРЫ -->
      <section class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-4">
        <h2 class="text-sm font-bold text-white flex items-center gap-2">
          <span class="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-400 text-xs font-extrabold flex items-center justify-center">3</span>
          Пробег, топливо и индикаторы
        </h2>
        ${inputField({ label: 'Текущий пробег (км) *', id: 'checkin-mileage', type: 'number', value: d.mileage, oninput: 'state.draftCheckIn.mileage = this.value', placeholder: 'Например: 74500', cls: 'font-mono font-bold', extra: 'inputmode="numeric"' })}
        <div id="sec-odometer">
          <label class="block text-xs text-slate-400 mb-1.5">Фото одометра и приборки на заведённом ДВС *</label>
          ${
            d.odometerPhoto
              ? `<div class="relative rounded-2xl overflow-hidden border border-slate-700 h-40 bg-slate-950">
                  <img src="${d.odometerPhoto}" class="w-full h-full object-cover" />
                  <button type="button" onclick="state.draftCheckIn.odometerPhoto = null; render();" class="absolute top-2 right-2 bg-slate-950/90 text-amber-300 text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-700">Переснять</button>
                </div>`
              : `<label class="h-12 rounded-xl bg-slate-950 hover:bg-slate-800 border border-dashed border-slate-600 flex items-center justify-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
                  <span>📷 Сфотографировать приборную панель</span>
                  <input type="file" accept="image/*" capture="environment" class="hidden" onchange="handleCheckInOdometerPhoto(event)" />
                </label>
                ${DEMO ? `<button type="button" onclick="demoFill('odometer')" class="mt-2 w-full h-9 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-semibold text-amber-400">+ Демо-фото приборки</button>` : ''}`
          }
        </div>
        <div>
          <label class="block text-xs text-slate-400 mb-1.5">Уровень топлива в баке</label>
          <div class="grid grid-cols-5 gap-1.5 bg-slate-950 p-1.5 rounded-2xl border border-slate-800">
            ${['Пусто', '1/4', '1/2', '3/4', 'Полный']
              .map(
                (lvl) => `<button type="button" onclick="state.draftCheckIn.fuel = '${lvl}'; render();" class="h-10 rounded-xl text-xs font-bold transition ${
                  d.fuel === lvl ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                }">${lvl}</button>`
              )
              .join('')}
          </div>
        </div>
        <div>
          <label class="block text-xs text-slate-400 mb-1.5">Горящие ошибки на приборной панели</label>
          <div class="flex flex-wrap gap-2">
            <button type="button" onclick="state.draftCheckIn.warningLights = []; render();" class="px-3 h-10 rounded-xl text-xs font-bold border transition ${
              d.warningLights.length === 0 ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300' : 'bg-slate-950 border-slate-800 text-slate-400'
            }">✓ Ошибок нет</button>
            ${WARNING_LIGHTS.map((item) => {
              const active = d.warningLights.includes(item.id);
              return `<button type="button" onclick="toggleWarningLight('${item.id}')" class="px-3 h-10 rounded-xl text-xs font-bold border transition ${
                active ? 'bg-rose-500/20 border-rose-500 text-rose-300' : 'bg-slate-950 border-slate-800 text-slate-400'
              }">${active ? '⚠ ' : ''}${item.label}</button>`;
            }).join('')}
          </div>
        </div>
      </section>

      <!-- 4. КУЗОВ -->
      <section class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-4">
        <h2 class="text-sm font-bold text-white flex items-center gap-2">
          <span class="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-400 text-xs font-extrabold flex items-center justify-center">4</span>
          Осмотр кузова и фотофиксация
        </h2>
        <div>
          <label class="block text-xs text-slate-400 mb-1.5">Чистота кузова при осмотре</label>
          <div class="grid grid-cols-2 gap-2">
            <button type="button" onclick="state.draftCheckIn.cleanliness = 'clean'; render();" class="h-12 rounded-xl border text-xs font-bold transition px-3 ${
              d.cleanliness === 'clean' ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300' : 'bg-slate-950 border-slate-800 text-slate-400'
            }">✨ Автомобиль чистый</button>
            <button type="button" onclick="state.draftCheckIn.cleanliness = 'dirty'; render();" class="h-12 rounded-xl border text-xs font-bold transition px-2 leading-tight ${
              d.cleanliness === 'dirty' ? 'bg-amber-500/20 border-amber-500 text-amber-300' : 'bg-slate-950 border-slate-800 text-slate-400'
            }">🌧 Грязный (осмотр ЛКП затруднен)</button>
          </div>
        </div>
        <div id="sec-exterior">
          <div class="flex items-center justify-between mb-1.5">
            <label class="text-xs text-slate-400">Обзорные фото по углам — 4 ракурса *</label>
            ${DEMO ? `<button type="button" onclick="demoFill('exterior')" class="text-[11px] font-semibold text-amber-400">+ Демо-фото</button>` : ''}
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            ${EXTERIOR_SLOTS_IN.map((s) =>
              photoSlot(d.exteriorPhotos[s.key], s.label, `handleExteriorSlotUpload(event, '${s.key}')`, `state.draftCheckIn.exteriorPhotos['${s.key}'] = null; render();`)
            ).join('')}
          </div>
        </div>
        <div id="sec-wheels">
          <div class="flex items-center justify-between mb-1.5">
            <label class="text-xs text-slate-400">Колёса и диски — 4 фото *</label>
            ${DEMO ? `<button type="button" onclick="demoFill('wheels')" class="text-[11px] font-semibold text-amber-400">+ Демо-фото</button>` : ''}
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            ${WHEEL_SLOTS.map((s) =>
              photoSlot(d.wheelPhotos[s.key], s.label, `handleWheelSlotUpload(event, '${s.key}')`, `state.draftCheckIn.wheelPhotos['${s.key}'] = null; render();`)
            ).join('')}
          </div>
        </div>
        <div class="bg-slate-950 border border-slate-800 rounded-2xl p-3.5">
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs font-bold text-slate-200">Схема повреждений кузова</span>
            <span class="text-[11px] text-amber-400">Нажмите на деталь</span>
          </div>
          <div class="flex justify-center py-2">${renderCarSvg(d.defects, true)}</div>
          ${renderDefectLegend()}
          ${renderDefectList(defectEntries)}
        </div>
      </section>

      <!-- 5. САЛОН -->
      <section class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3.5">
        <h2 class="text-sm font-bold text-white flex items-center gap-2">
          <span class="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-400 text-xs font-extrabold flex items-center justify-center">5</span>
          Салон и комплектация
        </h2>
        ${renderInteriorEditor('draftCheckIn')}
      </section>

      <!-- 6. СОГЛАСИЕ И ПОДПИСЬ -->
      <section class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3">
        <h2 class="text-sm font-bold text-white flex items-center gap-2">
          <span class="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-400 text-xs font-extrabold flex items-center justify-center">6</span>
          Согласие клиента и подпись
        </h2>
        <button id="sec-consent" type="button" onclick="state.draftCheckIn.consent = !state.draftCheckIn.consent; render();"
          class="w-full p-3 rounded-2xl border text-left flex items-start gap-3 transition ${d.consent ? 'bg-emerald-500/10 border-emerald-500/50' : 'bg-slate-950 border-slate-700'}">
          <div class="w-6 h-6 rounded-lg shrink-0 flex items-center justify-center font-bold text-xs mt-0.5 ${d.consent ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-transparent border border-slate-600'}">✓</div>
          <div>
            <div class="text-xs font-bold text-white">Клиент дал согласие на обработку персональных данных *</div>
            <div class="text-[10.5px] text-slate-400 mt-1 leading-snug">${esc(consentText())}</div>
          </div>
        </button>
        <div class="flex items-center justify-between pt-1">
          <span class="text-xs text-slate-300 font-semibold">Подпись клиента при сдаче авто <span class="text-slate-500 font-normal">(необязательно)</span></span>
          <button type="button" onclick="clearSignature('signature-canvas')" class="text-xs font-semibold text-slate-400 hover:text-white px-2 py-1 rounded-lg bg-slate-800">Очистить</button>
        </div>
        <p class="text-[11px] text-slate-400">Клиент подтверждает пробег, комплектацию и зафиксированное состояние кузова:</p>
        <div class="rounded-2xl overflow-hidden border border-slate-600 bg-white relative">
          <canvas id="signature-canvas" class="w-full h-32 block touch-none cursor-crosshair"></canvas>
          <div class="absolute bottom-2 left-3 text-[10px] text-slate-400 pointer-events-none">Распишитесь пальцем здесь</div>
        </div>
      </section>

      <button type="button" onclick="submitCheckIn()" class="w-full h-14 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 active:scale-[0.98] transition text-slate-950 font-extrabold text-base shadow-xl shadow-amber-500/20">
        Завершить приемку и сформировать акт →
      </button>
    </div>`;
}

function renderDefectLegend() {
  return `
    <div class="flex flex-wrap justify-center gap-3 text-[10px] text-slate-400 pt-2 border-t border-slate-800/80">
      <span class="flex items-center gap-1"><i class="w-2 h-2 rounded-full bg-amber-400 inline-block"></i> Царапина</span>
      <span class="flex items-center gap-1"><i class="w-2 h-2 rounded-full bg-rose-500 inline-block"></i> Вмятина</span>
      <span class="flex items-center gap-1"><i class="w-2 h-2 rounded-full bg-sky-400 inline-block"></i> Скол</span>
      <span class="flex items-center gap-1"><i class="w-2 h-2 rounded-full bg-purple-400 inline-block"></i> Трещина</span>
    </div>`;
}

function renderDefectList(defectEntries) {
  if (!defectEntries.length) return `<p class="text-center text-[11px] text-slate-500 mt-2">Повреждений на схеме не отмечено</p>`;
  return `
    <div class="mt-3 space-y-2 pt-3 border-t border-slate-800">
      ${defectEntries
        .map(([zoneId, info]) => {
          const zoneName = CAR_ZONES[zoneId]?.label || zoneId;
          return `
            <div onclick="openZoneModal('${zoneId}')" class="cursor-pointer bg-slate-900 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  <span class="text-xs font-bold text-amber-400">${esc(info.type)}</span>
                  <span class="text-xs font-semibold text-white truncate">— ${esc(zoneName)}</span>
                </div>
                ${info.comment ? `<p class="text-[11px] text-slate-400 truncate mt-0.5">${esc(info.comment)}</p>` : ''}
              </div>
              <div class="flex items-center gap-2 shrink-0">
                ${info.photo ? `<img src="${info.photo}" class="w-9 h-9 rounded-lg object-cover border border-slate-700" />` : ''}
                <span class="text-xs text-slate-400">✎</span>
              </div>
            </div>`;
        })
        .join('')}
    </div>`;
}

// Редактор «Салон и комплектация» (для приёмки и для правки акта)
function renderInteriorEditor(draftKey) {
  const draft = state[draftKey];
  return `<div class="space-y-3">
    ${INTERIOR_ITEMS.map((item) => {
      const current = draft.interior[item.id] || { status: 'ok', note: '' };
      return `
        <div class="bg-slate-950 border border-slate-800/90 rounded-2xl p-3 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-slate-200">${item.label}</span>
            <div class="flex gap-1.5 shrink-0">
              <button type="button" onclick="setInteriorStatus('${draftKey}', '${item.id}', 'ok')" class="px-3 h-8 rounded-lg text-xs font-bold transition ${
                current.status === 'ok' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900 text-slate-400 border border-slate-800'
              }">ОК</button>
              <button type="button" onclick="setInteriorStatus('${draftKey}', '${item.id}', 'warn')" class="px-3 h-8 rounded-lg text-xs font-bold transition ${
                current.status === 'warn' ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-slate-400 border border-slate-800'
              }">Замечание</button>
            </div>
          </div>
          ${
            current.status === 'warn'
              ? `<input type="text" value="${esc(current.note)}" oninput="state.${draftKey}.interior['${item.id}'].note = this.value"
                  placeholder="Опишите замечание или перечислите вещи..."
                  class="w-full h-10 px-3 rounded-xl bg-slate-900 border border-amber-500/40 text-sm text-white placeholder-slate-500 focus:outline-none" />`
              : ''
          }
        </div>`;
    }).join('')}
  </div>`;
}

function setInteriorStatus(draftKey, itemId, status) {
  const d = state[draftKey];
  d.interior[itemId] = d.interior[itemId] || { status: 'ok', note: '' };
  d.interior[itemId].status = status;
  render();
}

async function handleCheckInOdometerPhoto(event) {
  const photo = await takePhoto(event, 'Вход: одометр', state.draftCheckIn.plate);
  if (photo) {
    state.draftCheckIn.odometerPhoto = photo;
    render();
  }
}

async function handleExteriorSlotUpload(event, key) {
  const slot = EXTERIOR_SLOTS_IN.find((s) => s.key === key);
  const photo = await takePhoto(event, `Вход: ${slot?.label || key}`, state.draftCheckIn.plate);
  if (photo) {
    state.draftCheckIn.exteriorPhotos[key] = photo;
    render();
  }
}

async function handleWheelSlotUpload(event, key) {
  const slot = WHEEL_SLOTS.find((s) => s.key === key);
  const photo = await takePhoto(event, `Вход: ${slot?.label || key}`, state.draftCheckIn.plate);
  if (photo) {
    state.draftCheckIn.wheelPhotos[key] = photo;
    render();
  }
}

// Демо-заполнение (только при demoMode: true)
function fillQuickDemoCar() {
  if (!DEMO) return;
  Object.assign(state.draftCheckIn, {
    plate: 'М 550 УХ 799',
    carModel: 'Audi Q7 45 TDI',
    color: 'Синий',
    year: '2020',
    vin: 'WAUZZZ4M0LD012345',
    sts: '99 12 654321',
    keysCount: '2',
    clientName: 'Артем Лебедев',
    clientPhone: '+7 (915) 774-20-11',
    clientWhatsapp: '+7 (915) 774-20-11',
    clientTelegram: '@artem_q7',
    mileage: '91430',
    complaint: 'Вибрация руля на скорости 100+ км/ч, плановое ТО',
    requestedWorks: 'ТО-5, балансировка колёс',
    plannedAt: toLocalInput(new Date(Date.now() + 26 * 3600000)),
    parkingSpot: 'Бокс 1',
  });
  showToast('Данные авто и клиента заполнены', '⚡');
  render();
}

function demoFill(what) {
  if (!DEMO) return;
  const d = state.draftCheckIn;
  if (what === 'odometer') d.odometerPhoto = createDemoPhotoDataUrl(`ОДОМЕТР: ${Number(d.mileage || 74520).toLocaleString('ru-RU')} КМ`, 'Фиксация при приёмке');
  if (what === 'exterior') d.exteriorPhotos = demoExterior('ВХОД', '#f59e0b');
  if (what === 'wheels') d.wheelPhotos = demoWheels('#f59e0b');
  render();
}

// Date → значение для <input type="datetime-local">
function toLocalInput(date) {
  const d = parseDate(date);
  if (!d) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function isOverdue(o) {
  const p = parseDate(o.plannedAt);
  return o.status !== 'released' && p && p < new Date();
}

function toggleWarningLight(id) {
  const arr = state.draftCheckIn.warningLights;
  const idx = arr.indexOf(id);
  if (idx > -1) arr.splice(idx, 1);
  else arr.push(id);
  render();
}

async function submitCheckIn() {
  if (state.busy) return;
  const d = state.draftCheckIn;
  if (!d) return;

  if (!d.plate.trim()) return failField('checkin-plate', 'Укажите госномер автомобиля');
  if (!d.carModel.trim()) return failField('checkin-model', 'Укажите марку и модель');
  if (!d.complaint.trim()) return failField('checkin-complaint', 'Укажите причину обращения клиента');
  if (!d.plannedAt) return failField('checkin-planned', 'Укажите плановую дату выдачи');
  const km = Number(String(d.mileage).replace(/\s+/g, ''));
  if (!km || km <= 0) return failField('checkin-mileage', 'Введите корректный пробег');
  if (!d.odometerPhoto) return failField('sec-odometer', 'Сфотографируйте приборную панель');
  const missing = EXTERIOR_SLOTS_IN.filter((s) => !d.exteriorPhotos[s.key]);
  if (missing.length) return failField('sec-exterior', `Не хватает обзорных фото: ${missing.map((s) => s.label).join(', ')}`);
  const missingWheels = WHEEL_SLOTS.filter((s) => !d.wheelPhotos[s.key]);
  if (missingWheels.length) return failField('sec-wheels', `Не хватает фото колёс: ${missingWheels.map((s) => s.label).join(', ')}`);
  if (!d.consent) return failField('sec-consent', 'Нужно согласие клиента на обработку персональных данных');

  const now = nowIso();
  const user = state.currentUser;
  const order = {
    id: StoreUtils.randomId('ord_'),
    number: '',
    status: 'accepted',
    createdAt: now,
    plate: d.plate.trim(),
    vin: d.vin.trim(),
    carModel: d.carModel.trim(),
    color: d.color.trim(),
    year: d.year.trim(),
    sts: d.sts.trim(),
    keysCount: d.keysCount,
    complaint: d.complaint.trim(),
    requestedWorks: d.requestedWorks.trim(),
    plannedAt: parseDate(d.plannedAt) ? new Date(d.plannedAt).toISOString() : null,
    parkingSpot: d.parkingSpot.trim(),
    order1c: d.order1c.trim(),
    clientName: d.clientName.trim() || 'Частный клиент',
    clientPhone: d.clientPhone.trim() || d.clientWhatsapp.trim(),
    clientTelegram: d.clientTelegram.trim(),
    clientWhatsapp: d.clientWhatsapp.trim(),
    consent: { given: true, at: now, version: CFG.consentVersion, text: consentText() },
    checkIn: {
      at: now,
      advisor: user.name,
      advisorId: user.id,
      mileage: km,
      fuel: d.fuel,
      cleanliness: d.cleanliness,
      warningLights: [...d.warningLights],
      odometerPhoto: d.odometerPhoto,
      exteriorPhotos: { ...d.exteriorPhotos },
      wheelPhotos: { ...d.wheelPhotos },
      defects: JSON.parse(JSON.stringify(d.defects)),
      interior: JSON.parse(JSON.stringify(d.interior)),
      signature: d.signature || null,
    },
    checkOut: null,
    editRequests: [],
    history: [],
  };
  addHistory(order, 'created');

  state.busy = true;
  const ok = await persistOrder(order, true);
  state.busy = false;
  if (!ok) return;

  state.orders.unshift(order);
  state.draftCheckIn = null;
  const defects = Object.keys(order.checkIn.defects).length;
  await emitEvent('checkin_created', order, `${km.toLocaleString('ru-RU')} км, дефектов: ${defects}${order.checkIn.signature ? '' : ', без подписи'}`);
  showToast(`Акт ${orderNo(order)} сформирован`, '✅');
  navigateTo('report', order.id);
}

// -------------------------------------------------------------------------
// 13. СХЕМА КУЗОВА И ОКНО ДЕФЕКТА
// -------------------------------------------------------------------------
// newDefects — повреждения, обнаруженные при выдаче (выделяются красной обводкой)
// Цвета типов дефектов — одни и те же на схеме, в легенде и в таблицах акта
const DEFECT_COLORS = { Царапина: '#f59e0b', Вмятина: '#f43f5e', Скол: '#38bdf8', Трещина: '#c084fc' };
// Светлая палитра схемы для документа (акт на экране и в PDF)
const CAR_LIGHT_PALETTE = {
  '#1e293b': '#eef2f8', '#090d16': '#475569', '#334155': '#cbd5e1', '#0f172a': '#dbe4f0', '#cbd5e1': '#ffffff', '#7f1d1d': '#fecaca',
};

function renderCarSvg(defects = {}, interactive = true, newDefects = {}, opts = {}) {
  const light = opts.theme === 'light';
  const COLORS = DEFECT_COLORS;
  const fillFor = (zoneId, base = '#1e293b') => {
    const def = newDefects[zoneId] || defects[zoneId];
    return def ? COLORS[def.type] || '#f59e0b' : light ? CAR_LIGHT_PALETTE[base] || base : base;
  };
  const strokeFor = (zoneId, base = light ? '#94a3b8' : '#64748b') => (newDefects[zoneId] ? '#ef4444" stroke-dasharray="5 3' : base);
  const sw = (zoneId) => (newDefects[zoneId] ? 4 : light ? 1.5 : 2);
  const z = (zoneId, base) =>
    `${interactive ? `onclick="openZoneModal('${zoneId}')"` : ''} class="car-zone" fill="${fillFor(zoneId, base)}" stroke="${strokeFor(zoneId)}" stroke-width="${sw(zoneId)}"`;

  return `
    <svg viewBox="0 0 240 420" ${opts.style ? `style="${opts.style}"` : `class="${opts.cls || 'w-48 h-auto select-none drop-shadow-xl'}"`}>
      <rect ${z('wheel_fl', '#090d16')} x="18" y="68" width="14" height="52" rx="6"/>
      <rect ${z('wheel_fr', '#090d16')} x="208" y="68" width="14" height="52" rx="6"/>
      <rect ${z('wheel_rl', '#090d16')} x="18" y="295" width="14" height="52" rx="6"/>
      <rect ${z('wheel_rr', '#090d16')} x="208" y="295" width="14" height="52" rx="6"/>
      <path ${z('mirror_left', '#334155')} d="M32 135 L12 141 L14 156 L32 151 Z"/>
      <path ${z('mirror_right', '#334155')} d="M208 135 L228 141 L226 156 L208 151 Z"/>
      <path ${z('front_bumper')} d="M48 35 Q120 10 192 35 L186 58 Q120 44 54 58 Z"/>
      <path ${z('headlight_left', '#cbd5e1')} d="M50 36 Q62 28 78 26 L76 38 Q62 40 54 46 Z"/>
      <path ${z('headlight_right', '#cbd5e1')} d="M190 36 Q178 28 162 26 L164 38 Q178 40 186 46 Z"/>
      <path ${z('hood')} d="M56 62 Q120 48 184 62 L176 126 Q120 120 64 126 Z"/>
      <path ${z('windshield', '#0f172a')} d="M64 130 Q120 124 176 130 L168 172 Q120 168 72 172 Z"/>
      <rect ${z('roof')} x="72" y="176" width="96" height="106" rx="10"/>
      <path ${z('trunk')} d="M72 286 L168 286 L178 354 Q120 364 62 354 Z"/>
      <path ${z('rear_bumper')} d="M54 358 Q120 368 186 358 L192 384 Q120 406 48 384 Z"/>
      <path ${z('taillight_left', '#7f1d1d')} d="M52 384 Q60 394 78 398 L80 388 Q66 385 56 376 Z"/>
      <path ${z('taillight_right', '#7f1d1d')} d="M188 384 Q180 394 162 398 L160 388 Q174 385 184 376 Z"/>
      <path ${z('front_left_fender')} d="M34 55 L52 62 L60 135 L34 135 Z"/>
      <path ${z('front_right_fender')} d="M206 55 L188 62 L180 135 L206 135 Z"/>
      <path ${z('front_left_door')} d="M34 140 L66 140 L66 212 L34 212 Z"/>
      <path ${z('front_right_door')} d="M206 140 L174 140 L174 212 L206 212 Z"/>
      <path ${z('rear_left_door')} d="M34 216 L66 216 L66 286 L34 286 Z"/>
      <path ${z('rear_right_door')} d="M206 216 L174 216 L174 286 L206 286 Z"/>
      <rect ${z('sill_left', '#334155')} x="25" y="140" width="7" height="146" rx="3"/>
      <rect ${z('sill_right', '#334155')} x="208" y="140" width="7" height="146" rx="3"/>
      <path ${z('rear_left_fender')} d="M34 290 L66 290 L56 355 L34 362 Z"/>
      <path ${z('rear_right_fender')} d="M206 290 L174 290 L184 355 L206 362 Z"/>
      <text x="9" y="220" font-size="9" fill="#64748b" font-family="RotondaC, Nunito, sans-serif" letter-spacing="1" transform="rotate(-90 9 220)" text-anchor="middle">ЛЕВАЯ СТОРОНА</text>
      <text x="231" y="220" font-size="9" fill="#64748b" font-family="RotondaC, Nunito, sans-serif" letter-spacing="1" transform="rotate(90 231 220)" text-anchor="middle">ПРАВАЯ СТОРОНА</text>
    </svg>`;
}

// Дефекты, с которыми работает окно: черновик приёмки или черновик правки
function zoneDefects() {
  if (state.zoneTarget === 'edit') return state.draftEdit.defects;
  if (state.zoneTarget === 'checkout') return state.draftCheckOut.newDefects;
  return state.draftCheckIn.defects;
}
function zonePlate() {
  if (state.zoneTarget === 'edit') return state.draftEdit.plate;
  if (state.zoneTarget === 'checkout') return findOrder(state.selectedOrderId)?.plate;
  return state.draftCheckIn.plate;
}

function openZoneModal(zoneId) {
  state.zoneTarget = state.view === 'edit' ? 'edit' : state.view === 'checkout' ? 'checkout' : 'checkin';
  state.activeZoneId = zoneId;
  const existing = zoneDefects()[zoneId];
  state.activeDefectType = existing ? existing.type : 'Царапина';
  state.activeZonePhoto = existing ? existing.photo : null;

  document.getElementById('zone-modal-title').textContent =
    (state.zoneTarget === 'checkout' ? 'НОВОЕ повреждение: ' : '') + (CAR_ZONES[zoneId]?.label || zoneId);
  document.getElementById('zone-demo-photo-btn')?.classList.toggle('hidden', !DEMO);
  document.getElementById('zone-comment-input').value = existing?.comment || '';

  // В режиме правки нельзя удалить дефект, зафиксированный при приёмке
  const original = state.zoneTarget === 'edit' ? findOrder(state.draftEdit.orderId)?.checkIn?.defects?.[zoneId] : null;
  document.getElementById('zone-delete-btn').classList.toggle('hidden', !existing || Boolean(original));

  updateZonePhotoUI();
  selectDefectType(state.activeDefectType);
  openModal('zone-modal');
}

function closeZoneModal() {
  closeModal('zone-modal');
}

function selectDefectType(type) {
  state.activeDefectType = type;
  document.querySelectorAll('.defect-type-btn').forEach((btn) => {
    const on = btn.dataset.type === type;
    btn.classList.toggle('border-amber-500', on);
    btn.classList.toggle('bg-amber-500/20', on);
    btn.classList.toggle('text-white', on);
    btn.classList.toggle('border-slate-700', !on);
    btn.classList.toggle('bg-slate-800/70', !on);
    btn.classList.toggle('text-slate-200', !on);
  });
}

function updateZonePhotoUI() {
  const has = Boolean(state.activeZonePhoto);
  document.getElementById('zone-photo-img').src = state.activeZonePhoto || '';
  document.getElementById('zone-photo-preview-wrap').classList.toggle('hidden', !has);
  document.getElementById('zone-photo-btn').classList.toggle('hidden', has);
}

async function handleZonePhotoUpload(event) {
  const zoneName = CAR_ZONES[state.activeZoneId]?.label || 'деталь';
  const prefix = { edit: 'Правка', checkout: 'Выход: новое' }[state.zoneTarget] || 'Вход';
  const photo = await takePhoto(event, `${prefix}: дефект — ${zoneName}`, zonePlate());
  if (photo) {
    state.activeZonePhoto = photo;
    updateZonePhotoUI();
  }
}

function attachDemoZonePhoto() {
  if (!DEMO) return;
  state.activeZonePhoto = createDemoPhotoDataUrl(`ДЕФЕКТ: ${(CAR_ZONES[state.activeZoneId]?.label || '').toUpperCase()}`, state.activeDefectType, '#f43f5e');
  updateZonePhotoUI();
}

function clearZonePhoto() {
  state.activeZonePhoto = null;
  updateZonePhotoUI();
}

function saveZoneDefect() {
  if (!state.activeZonePhoto) return showToast('Сфотографируйте повреждение крупным планом', '⚠️');
  zoneDefects()[state.activeZoneId] = {
    type: state.activeDefectType,
    comment: document.getElementById('zone-comment-input').value.trim(),
    photo: state.activeZonePhoto,
  };
  closeZoneModal();
  showToast('Отметка добавлена на схему', '📍');
  render();
}

function removeZoneDefect() {
  delete zoneDefects()[state.activeZoneId];
  closeZoneModal();
  showToast('Отметка удалена', '🗑');
  render();
}

// -------------------------------------------------------------------------
// 14. ПОДПИСЬ ПАЛЬЦЕМ (белый фон, тёмные чернила; не стирается при перерисовке)
// -------------------------------------------------------------------------
function initSignatureCanvas(canvasId, getDraft) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const ratio = 2;
  canvas.width = rect.width * ratio;
  canvas.height = rect.height * ratio;
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);

  const paintBg = () => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, rect.width, rect.height);
  };
  paintBg();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Восстанавливаем уже поставленную подпись после перерисовки экрана
  const existing = getDraft()?.signature;
  if (existing) {
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0, rect.width, rect.height);
    img.src = existing;
  }

  let drawing = false;
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    drawing = true;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (err) {}
    const p = pos(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + 0.1, p.y + 0.1);
    ctx.stroke();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    e.preventDefault();
    const p = pos(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  });
  const finish = () => {
    if (!drawing) return;
    drawing = false;
    const d = getDraft();
    if (d) d.signature = canvas.toDataURL('image/png');
  };
  canvas.addEventListener('pointerup', finish);
  canvas.addEventListener('pointercancel', finish);

  canvas._clear = () => {
    paintBg();
    const d = getDraft();
    if (d) d.signature = null;
  };
}

function clearSignature(canvasId) {
  document.getElementById(canvasId)?._clear?.();
}

// -------------------------------------------------------------------------
// 15. ВЫДАЧА (CHECK-OUT)
// -------------------------------------------------------------------------
function startCheckOut(orderId) {
  const order = findOrder(orderId);
  if (!order || order.status === 'released' || !canWork()) return;
  state.selectedOrderId = orderId;
  state.draftCheckOut = {
    mileage: String(order.checkIn.mileage),
    odometerPhoto: null,
    exteriorPhotos: { front: null, rear: null },
    newDefects: {},
    // Ничего не отмечено заранее: мастер подтверждает каждый пункт сам
    checklist: Object.fromEntries(CHECKOUT_QUESTIONS.map((q) => [q.id, false])),
    comment: '',
    signature: null,
  };
  navigateTo('checkout', orderId);
}

function mileageAlertHtml(order) {
  const out = state.draftCheckOut;
  if (out.mileage === '') return '';
  const inKm = Number(order.checkIn.mileage);
  const diff = Number(out.mileage || 0) - inKm;
  const tol = Number(CFG.mileageToleranceKm || 15);
  if (diff < 0) {
    return `<div class="mt-2 p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-300 font-semibold">⚠️ Пробег на выходе меньше входного (${inKm.toLocaleString('ru-RU')} км)!</div>`;
  }
  if (diff > tol) {
    return `<div class="mt-2 p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-xs text-amber-300 font-semibold">⚠️ Пробег вырос на +${diff} км — обязательно укажите причину в комментарии.</div>`;
  }
  return `<div class="mt-2 p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 font-semibold">✓ Изменение пробега: +${diff} км (в пределах нормы)</div>`;
}

function onCheckoutMileageInput(val) {
  state.draftCheckOut.mileage = val;
  const order = findOrder(state.selectedOrderId);
  const el = document.getElementById('checkout-mileage-alert');
  if (order && el) el.innerHTML = mileageAlertHtml(order);
}

function renderCheckOut() {
  const order = findOrder(state.selectedOrderId);
  const out = state.draftCheckOut;
  if (!order || !out) return renderDashboard();
  const inKm = Number(order.checkIn.mileage);
  const defectCount = Object.keys(order.checkIn.defects || {}).length;

  return `
    <div class="p-4 space-y-5">
      <div class="flex items-center gap-3">
        <button onclick="leaveForm()" class="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300">←</button>
        <div>
          <span class="text-[11px] font-bold uppercase tracking-wider text-emerald-400">Этап 2 • Выходной контроль</span>
          <h1 class="text-lg font-extrabold text-white leading-tight">Выдача: ${esc(order.plate)}</h1>
        </div>
      </div>

      <div class="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 space-y-2.5">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-slate-300">${esc(order.carModel)}</span>
          <span class="font-mono text-xs text-slate-400">${esc(orderNo(order))}</span>
        </div>
        <div class="grid grid-cols-2 gap-2 text-xs bg-slate-950 p-3 rounded-2xl border border-slate-800/80">
          <div>
            <span class="text-slate-500 block text-[10px] uppercase">Пробег при въезде</span>
            <span class="font-mono font-bold text-white">${inKm.toLocaleString('ru-RU')} км</span>
          </div>
          <div>
            <span class="text-slate-500 block text-[10px] uppercase">Дефекты при приеме</span>
            <span class="font-bold ${defectCount ? 'text-amber-400' : 'text-emerald-400'}">${defectCount ? `${defectCount} отмечено` : 'Кузов без дефектов'}</span>
          </div>
        </div>
        ${
          defectCount
            ? `<div class="text-[11px] text-slate-400 bg-slate-950/60 px-3 py-2 rounded-xl border border-slate-800/60">
                <span class="text-amber-400 font-semibold">Было при приеме:</span>
                ${Object.entries(order.checkIn.defects).map(([z, info]) => `${esc(CAR_ZONES[z]?.label || z)} (${esc(info.type)})`).join(', ')}
              </div>`
            : ''
        }
      </div>

      <section class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3">
        <h2 class="text-sm font-bold text-white">1. Фиксация пробега перед выдачей</h2>
        <div>
          <label class="block text-xs text-slate-400 mb-1">Пробег на выходе (км) *</label>
          <input id="checkout-mileage" type="number" inputmode="numeric" value="${esc(out.mileage)}" oninput="onCheckoutMileageInput(this.value)"
            class="w-full h-12 px-3.5 rounded-xl bg-slate-950 border border-slate-700 font-mono font-bold text-base text-white focus:outline-none focus:border-emerald-500" />
          <div id="checkout-mileage-alert">${mileageAlertHtml(order)}</div>
        </div>
        <div id="sec-out-odometer">
          <label class="block text-xs text-slate-400 mb-1.5">Контрольное фото приборной панели *</label>
          ${
            out.odometerPhoto
              ? `<div class="relative rounded-2xl overflow-hidden border border-slate-700 h-36 bg-slate-950">
                  <img src="${out.odometerPhoto}" class="w-full h-full object-cover" />
                  <button type="button" onclick="state.draftCheckOut.odometerPhoto = null; render();" class="absolute top-2 right-2 bg-slate-950/90 text-amber-300 text-xs font-bold px-2.5 py-1 rounded-lg">Переснять</button>
                </div>`
              : `<label class="h-11 rounded-xl bg-slate-950 border border-dashed border-slate-600 flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-200 cursor-pointer">
                  <span>📷 Сфотографировать приборную панель</span>
                  <input type="file" accept="image/*" capture="environment" class="hidden" onchange="handleCheckOutOdometer(event)" />
                </label>`
          }
        </div>
      </section>

      <section class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3">
        <h2 class="text-sm font-bold text-white">2. Сверка кузова со схемой приёмки</h2>
        <p class="text-[11px] text-slate-400">Обойдите автомобиль. Повреждения при приёмке уже закрашены. Если нашли <b class="text-rose-300">новое</b> повреждение, нажмите на деталь и сфотографируйте его.</p>
        <div class="bg-slate-950 border border-slate-800 rounded-2xl p-3">
          <div class="flex justify-center py-1">${renderCarSvg(order.checkIn.defects || {}, true, out.newDefects)}</div>
          ${renderDefectLegend()}
          ${
            Object.keys(out.newDefects).length
              ? `<div class="mt-2 space-y-1.5">${Object.entries(out.newDefects)
                  .map(
                    ([z, info]) => `<div onclick="openZoneModal('${z}')" class="cursor-pointer text-xs bg-rose-500/10 border border-rose-500/40 rounded-xl px-3 py-2 text-rose-200">
                      🆕 ${esc(CAR_ZONES[z]?.label || z)}: <b>${esc(info.type)}</b>${info.comment ? ' — ' + esc(info.comment) : ''}
                    </div>`
                  )
                  .join('')}</div>`
              : `<p class="text-center text-[11px] text-emerald-400 mt-2">Новых повреждений не отмечено</p>`
          }
        </div>
      </section>

      <section class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3">
        <h2 class="text-sm font-bold text-white">3. Контроль качества и салона</h2>
        <p class="text-[11px] text-slate-400">Отметьте каждый пункт после проверки. Неотмеченный пункт нужно пояснить в комментарии.</p>
        <div class="space-y-2">
          ${CHECKOUT_QUESTIONS.map((q) => {
            const checked = out.checklist[q.id];
            return `
              <button type="button" onclick="state.draftCheckOut.checklist['${q.id}'] = !state.draftCheckOut.checklist['${q.id}']; render();"
                class="w-full p-3 rounded-2xl border text-left flex items-center gap-3 transition ${checked ? 'bg-emerald-500/10 border-emerald-500/50 text-white' : 'bg-slate-950 border-slate-800 text-slate-400'}">
                <div class="w-6 h-6 rounded-lg shrink-0 flex items-center justify-center font-bold text-xs ${checked ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-transparent border border-slate-700'}">✓</div>
                <span class="text-xs font-semibold leading-snug">${q.label}</span>
              </button>`;
          }).join('')}
        </div>
      </section>

      <section class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-bold text-white">4. Фото авто перед выдачей</h2>
          ${DEMO ? `<button type="button" onclick="demoFillCheckout()" class="text-[11px] font-semibold text-emerald-400">+ Демо-фото</button>` : ''}
        </div>
        <div id="sec-out-exterior" class="grid grid-cols-2 gap-2.5">
          ${EXTERIOR_SLOTS_OUT.map((s) =>
            photoSlot(out.exteriorPhotos[s.key], s.label, `handleCheckOutPhoto(event, '${s.key}')`, `state.draftCheckOut.exteriorPhotos['${s.key}'] = null; render();`)
          ).join('')}
        </div>
        <div>
          <label class="block text-xs text-slate-400 mb-1">Комментарий при выдаче</label>
          <textarea id="checkout-comment" rows="2" oninput="state.draftCheckOut.comment = this.value"
            placeholder="Например: рекомендации по колодкам на следующее ТО"
            class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500">${esc(out.comment)}</textarea>
        </div>
      </section>

      <section class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-2.5">
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-bold text-white">5. Подпись клиента <span class="text-slate-500 font-normal text-xs">(необязательно)</span></h2>
          <button type="button" onclick="clearSignature('checkout-signature-canvas')" class="text-xs font-semibold text-slate-400 hover:text-white px-2 py-1 rounded-lg bg-slate-800">Очистить</button>
        </div>
        <p class="text-[11px] text-slate-400">Автомобиль получил, претензий по комплектации и внешнему виду не имею:</p>
        <div class="rounded-2xl overflow-hidden border border-slate-600 bg-white relative">
          <canvas id="checkout-signature-canvas" class="w-full h-28 block touch-none cursor-crosshair"></canvas>
          <div class="absolute bottom-2 left-3 text-[10px] text-slate-400 pointer-events-none">Распишитесь пальцем здесь</div>
        </div>
      </section>

      <button type="button" onclick="submitCheckOut()" class="w-full h-14 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 active:scale-[0.98] transition text-slate-950 font-extrabold text-base shadow-xl shadow-emerald-500/20">
        Подтвердить выдачу и закрыть акт ✓
      </button>
    </div>`;
}

function demoFillCheckout() {
  if (!DEMO) return;
  const out = state.draftCheckOut;
  out.odometerPhoto = createDemoPhotoDataUrl(`ВЫХОД: ${Number(out.mileage || 0).toLocaleString('ru-RU')} КМ`, 'Ошибок нет', '#10b981');
  out.exteriorPhotos = {
    front: createDemoPhotoDataUrl('ВЫХОД: ВИД СПЕРЕДИ', 'Проверено перед выдачей', '#10b981'),
    rear: createDemoPhotoDataUrl('ВЫХОД: ВИД СЗАДИ', 'Проверено перед выдачей', '#10b981'),
  };
  render();
}

async function handleCheckOutOdometer(event) {
  const order = findOrder(state.selectedOrderId);
  const photo = await takePhoto(event, 'Выход: одометр', order?.plate);
  if (photo) {
    state.draftCheckOut.odometerPhoto = photo;
    render();
  }
}

async function handleCheckOutPhoto(event, key) {
  const order = findOrder(state.selectedOrderId);
  const slot = EXTERIOR_SLOTS_OUT.find((s) => s.key === key);
  const photo = await takePhoto(event, `Выход: ${slot?.label || key}`, order?.plate);
  if (photo) {
    state.draftCheckOut.exteriorPhotos[key] = photo;
    render();
  }
}

async function submitCheckOut() {
  if (state.busy) return;
  const order = findOrder(state.selectedOrderId);
  const out = state.draftCheckOut;
  if (!order || !out || order.status === 'released') return;

  const inKm = Number(order.checkIn.mileage);
  const outKm = Number(out.mileage);
  const comment = out.comment.trim();
  const tol = Number(CFG.mileageToleranceKm || 15);
  const newDefectCount = Object.keys(out.newDefects || {}).length;
  // Новое повреждение не может сочетаться с галочкой «новых повреждений нет»
  if (newDefectCount) out.checklist.no_new_damage = false;
  const unchecked = CHECKOUT_QUESTIONS.filter((q) => !out.checklist[q.id]);

  if (!out.mileage || outKm < inKm) return failField('checkout-mileage', 'Пробег на выходе не может быть меньше входного');
  if (outKm - inKm > tol && !comment) return failField('checkout-comment', `Пробег вырос на ${outKm - inKm} км — укажите причину в комментарии`);
  if (!out.odometerPhoto) return failField('sec-out-odometer', 'Сфотографируйте приборную панель');
  if (!out.exteriorPhotos.front || !out.exteriorPhotos.rear) return failField('sec-out-exterior', 'Сделайте фото авто спереди и сзади');
  if (newDefectCount && !comment) return failField('checkout-comment', 'Отмечены новые повреждения — опишите обстоятельства в комментарии');
  if (unchecked.length && !comment) return failField('checkout-comment', 'Есть неотмеченные пункты чек-листа — поясните в комментарии');

  const user = state.currentUser;
  const prevStatus = order.status;
  order.status = 'released';
  order.checkOut = {
    at: nowIso(),
    advisor: user.name,
    advisorId: user.id,
    mileage: outKm,
    odometerPhoto: out.odometerPhoto,
    exteriorPhotos: { ...out.exteriorPhotos },
    newDefects: JSON.parse(JSON.stringify(out.newDefects || {})),
    checklist: { ...out.checklist },
    comment,
    signature: out.signature || null,
  };
  addHistory(order, 'released');

  state.busy = true;
  const ok = await persistOrder(order);
  state.busy = false;
  if (!ok) {
    order.status = prevStatus;
    order.checkOut = null;
    order.history.pop();
    return;
  }

  state.draftCheckOut = null;
  const notes = [];
  if (newDefectCount) notes.push(`НОВЫЕ ПОВРЕЖДЕНИЯ: ${newDefectCount}`);
  if (outKm - inKm > tol) notes.push(`пробег +${outKm - inKm} км`);
  if (unchecked.length) notes.push(`не отмечено пунктов: ${unchecked.length}`);
  if (!order.checkOut.signature) notes.push('без подписи');
  await emitEvent('checkout_done', order, `+${outKm - inKm} км${notes.length ? ' • ' + notes.join(', ') : ''}`);
  showToast('Автомобиль выдан!', '🎉');
  navigateTo('report', order.id);
  openContactSheet(order.id);
}

// -------------------------------------------------------------------------
// 16. СВЯЗЬ С КЛИЕНТОМ (звонок, СМС, WhatsApp, Telegram)
// -------------------------------------------------------------------------
function buildSmsLink(phoneRaw, text) {
  const dial = formatPhoneForDial(phoneRaw);
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  return `sms:${dial}${isIOS ? '&' : '?'}body=${encodeURIComponent(text)}`;
}

function clientMessageText(order) {
  const company = CFG.companyShortName || 'ГЛАВНАЯ ДЕТАЛЬ';
  if (order.status === 'released') {
    return `${company}: спасибо, что выбрали нас! Ваш автомобиль ${order.carModel} (${order.plate}) выдан. Акт № ${orderNo(order)}.`;
  }
  return `${company}: ваш автомобиль ${order.carModel} (${order.plate}) готов к выдаче! Акт № ${orderNo(order)}. Ждём вас в техцентре.`;
}

function openContactSheet(orderId) {
  const order = findOrder(orderId);
  if (!order) return;
  const phone = order.clientPhone || order.clientWhatsapp || '';
  const dial = formatPhoneForDial(phone);
  const waDigits = normalizePhoneDigits(order.clientWhatsapp || order.clientPhone || '');
  const text = clientMessageText(order);
  const isReleased = order.status === 'released';

  openSheet(`
    <div class="flex items-start justify-between gap-2">
      <div>
        <span class="text-[10px] font-bold uppercase tracking-wider ${isReleased ? 'text-emerald-400' : 'text-teal-300'}">
          ${isReleased ? `Акт № ${esc(orderNo(order))} закрыт` : 'Автомобиль готов к выдаче'}
        </span>
        <h3 class="text-base font-extrabold text-white leading-tight">Связаться с клиентом</h3>
      </div>
      <button type="button" onclick="closeSheet()" class="w-9 h-9 rounded-xl bg-slate-800 text-slate-400">✕</button>
    </div>
    <div class="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 space-y-1.5">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-bold text-white truncate">${esc(order.carModel)}</span>
        <span class="bg-white text-slate-950 font-mono font-extrabold text-[11px] px-2 py-0.5 rounded">${esc(order.plate)}</span>
      </div>
      <div class="text-xs text-slate-400">Клиент: <span class="text-slate-200 font-semibold">${esc(order.clientName)}</span></div>
      <div class="text-xs text-slate-400 font-mono">${dial ? esc(phone) : 'Телефон не указан'}</div>
      ${!dial ? '<div class="text-[11px] text-amber-300">Чтобы добавить телефон, запросите изменение акта у администратора.</div>' : ''}
    </div>
    <div class="grid grid-cols-2 gap-2">
      ${
        dial
          ? `<a href="tel:${dial}" class="h-12 rounded-xl bg-slate-800 border border-slate-700 text-white font-bold text-xs flex items-center justify-center gap-1.5">📞 Позвонить</a>
             <a href="${buildSmsLink(phone, text)}" class="h-12 rounded-xl bg-slate-800 border border-slate-700 text-white font-bold text-xs flex items-center justify-center gap-1.5">✉️ СМС</a>`
          : ''
      }
      ${
        waDigits
          ? `<a href="https://wa.me/${waDigits}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener noreferrer" class="h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/45 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5">💬 Сообщение WA</a>`
          : ''
      }
      <button type="button" onclick="closeSheet(); sendActPdfToChannel('${order.id}', 'whatsapp')" class="h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/45 text-emerald-300 font-extrabold text-xs">📄 PDF в WhatsApp</button>
      <button type="button" onclick="closeSheet(); sendActPdfToChannel('${order.id}', 'telegram')" class="h-12 rounded-xl bg-sky-500/15 border border-sky-500/45 text-sky-300 font-extrabold text-xs">📄 PDF в Telegram</button>
    </div>
    <button type="button" onclick="closeSheet()" class="w-full h-11 rounded-2xl bg-slate-800/80 text-slate-300 text-xs font-bold">Закрыть</button>`);
}

// -------------------------------------------------------------------------
// 17. СТАТУС АВТОМОБИЛЯ
// -------------------------------------------------------------------------
async function changeStatus(orderId, status) {
  const order = findOrder(orderId);
  if (!order || !canWork() || order.status === 'released' || order.status === status || !WORK_STATUSES.includes(status)) return;
  const prev = order.status;
  order.status = status;
  addHistory(order, 'status', { from: prev, to: status });
  if (!(await persistOrder(order))) {
    order.status = prev;
    order.history.pop();
    return;
  }
  await emitEvent('status_changed', order, `${STATUSES[prev]?.label} → ${STATUSES[status].label}`);
  showToast(`Статус: ${STATUSES[status].label}`, '🔄');
  render();
  if (status === 'ready') openContactSheet(orderId);
}

// -------------------------------------------------------------------------
// 18. ЗАПРОС НА ИЗМЕНЕНИЕ АКТА И ПРАВКА ПОСЛЕ ОДОБРЕНИЯ
// -------------------------------------------------------------------------
function openEditRequestSheet(orderId) {
  const order = findOrder(orderId);
  if (!order) return;
  openSheet(`
    <div class="flex items-center justify-between">
      <span class="text-[11px] font-bold uppercase tracking-wider text-amber-400">Запрос на изменение акта</span>
      <button onclick="closeSheet()" class="w-8 h-8 rounded-xl bg-slate-800 text-slate-400">✕</button>
    </div>
    <div class="text-sm text-white font-bold">Акт ${esc(orderNo(order))} • ${esc(order.plate)}</div>
    <p class="text-[11px] text-slate-400">Акт защищён от изменений. Опишите, что нужно исправить и почему. Администратор получит уведомление. После одобрения у вас будет ${EDIT_GRANT_HOURS} ч на правку. Все изменения сохранятся в истории акта.</p>
    <textarea id="edit-request-reason" rows="4" placeholder="Например: ошибка в госномере — указан А777МР77, верно А777МР777"
      class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"></textarea>
    <button onclick="submitEditRequest('${order.id}')" class="w-full h-12 rounded-2xl bg-amber-500 text-slate-950 font-extrabold text-sm">Отправить администратору</button>`);
}

async function submitEditRequest(orderId) {
  const order = findOrder(orderId);
  if (!order) return;
  const reason = document.getElementById('edit-request-reason').value.trim();
  if (reason.length < 5) return showToast('Опишите, что и почему нужно изменить', '⚠️');
  const req = {
    id: StoreUtils.randomId('req_'),
    at: nowIso(),
    byId: state.currentUser.id,
    byName: state.currentUser.name,
    reason,
    status: 'pending',
  };
  order.editRequests.push(req);
  addHistory(order, 'edit_requested', { requestId: req.id, reason });
  if (!(await persistOrder(order))) {
    order.editRequests.pop();
    order.history.pop();
    return;
  }
  await emitEvent('edit_requested', order, reason);
  closeSheet();
  showToast('Запрос отправлен администратору', '✋');
  render();
}

// Открыть форму правки: мастер — по одобренному запросу, админ — напрямую
function startEditAct(orderId) {
  const order = findOrder(orderId);
  if (!order) return;
  const grant = activeEditGrant(order);
  if (!isAdmin() && !grant) return showToast('Правка возможна только после одобрения администратора', '🔒');
  state.draftEdit = {
    orderId,
    requestId: grant?.id || null,
    reason: grant ? grant.reason : '',
    plate: order.plate || '',
    vin: order.vin || '',
    carModel: order.carModel || '',
    color: order.color || '',
    year: order.year || '',
    sts: order.sts || '',
    keysCount: order.keysCount || '',
    complaint: order.complaint || '',
    requestedWorks: order.requestedWorks || '',
    plannedAt: toLocalInput(order.plannedAt),
    parkingSpot: order.parkingSpot || '',
    order1c: order.order1c || '',
    clientName: order.clientName || '',
    clientPhone: order.clientPhone || '',
    clientWhatsapp: order.clientWhatsapp || '',
    clientTelegram: order.clientTelegram || '',
    inMileage: String(order.checkIn.mileage ?? ''),
    fuel: order.checkIn.fuel || '1/2',
    defects: JSON.parse(JSON.stringify(order.checkIn.defects || {})),
    interior: JSON.parse(JSON.stringify(order.checkIn.interior || {})),
    outMileage: order.checkOut ? String(order.checkOut.mileage ?? '') : '',
    outComment: order.checkOut?.comment || '',
  };
  navigateTo('edit', orderId);
}

function renderEditAct() {
  const e = state.draftEdit;
  const order = e && findOrder(e.orderId);
  if (!order) return renderDashboard();
  const v = (field) => `state.draftEdit.${field} = this.value`;

  return `
    <div class="p-4 space-y-5">
      <div class="flex items-center gap-3">
        <button onclick="leaveForm()" class="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-300">←</button>
        <div>
          <span class="text-[11px] font-bold uppercase tracking-wider text-amber-400">Изменение акта ${esc(orderNo(order))}</span>
          <h1 class="text-lg font-extrabold text-white leading-tight">${esc(order.carModel)}</h1>
        </div>
      </div>

      <div class="text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3">
        Все изменения попадут в историю акта со значениями «было → стало». Фото, сделанные при приёмке, изменить или удалить нельзя. Можно добавить новую отметку повреждения с фото.
      </div>

      <section class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3">
        <h2 class="text-sm font-bold text-white">Основание для правки *</h2>
        <textarea id="edit-reason" rows="2" oninput="${v('reason')}" placeholder="Что и почему исправляется"
          class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500">${esc(e.reason)}</textarea>
      </section>

      <section class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3">
        <h2 class="text-sm font-bold text-white">Автомобиль и клиент</h2>
        <div>
          <label class="block text-xs text-slate-400 mb-1">Госномер *</label>
          <input type="text" value="${esc(e.plate)}" oninput="state.draftEdit.plate = this.value.toUpperCase()"
            class="w-full h-12 px-4 rounded-xl bg-white text-slate-950 font-mono font-extrabold text-base uppercase tracking-wider border-2 border-slate-300 focus:outline-none" />
        </div>
        ${inputField({ label: 'Марка и модель *', value: e.carModel, oninput: v('carModel') })}
        <div class="grid grid-cols-2 gap-2.5">
          ${inputField({ label: 'Цвет', value: e.color, oninput: v('color') })}
          ${inputField({ label: 'Год выпуска', type: 'number', value: e.year, oninput: v('year') })}
          ${inputField({ label: 'СТС', value: e.sts, oninput: v('sts'), cls: 'font-mono text-sm' })}
          ${inputField({ label: 'Ключей', value: e.keysCount, oninput: v('keysCount') })}
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          ${inputField({ label: 'VIN', value: e.vin, oninput: 'state.draftEdit.vin = this.value.toUpperCase()', cls: 'font-mono text-sm uppercase', extra: 'maxlength="17"' })}
          ${inputField({ label: '№ заказ-наряда 1С', value: e.order1c, oninput: v('order1c'), cls: 'font-mono text-sm' })}
        </div>
        ${inputField({ label: 'Имя клиента', value: e.clientName, oninput: v('clientName') })}
        ${inputField({ label: 'Телефон', type: 'tel', value: e.clientPhone, oninput: v('clientPhone'), cls: 'font-mono' })}
        ${inputField({ label: 'WhatsApp', type: 'tel', value: e.clientWhatsapp, oninput: v('clientWhatsapp'), cls: 'font-mono', labelCls: 'text-emerald-400' })}
        ${inputField({ label: 'Telegram', value: e.clientTelegram, oninput: v('clientTelegram'), labelCls: 'text-sky-400' })}
      </section>

      <section class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3">
        <h2 class="text-sm font-bold text-white">Обращение клиента</h2>
        <div>
          <label class="block text-xs text-slate-400 mb-1">Причина обращения *</label>
          <textarea rows="2" oninput="${v('complaint')}" class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none">${esc(e.complaint)}</textarea>
        </div>
        <div>
          <label class="block text-xs text-slate-400 mb-1">Запрошенные работы</label>
          <textarea rows="2" oninput="${v('requestedWorks')}" class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none">${esc(e.requestedWorks)}</textarea>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          ${inputField({ label: 'Плановая выдача', type: 'datetime-local', value: e.plannedAt, oninput: v('plannedAt'), cls: 'text-sm' })}
          ${inputField({ label: 'Место стоянки', value: e.parkingSpot, oninput: v('parkingSpot') })}
        </div>
      </section>

      <section class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3">
        <h2 class="text-sm font-bold text-white">Приёмка</h2>
        ${inputField({ label: 'Пробег при приёмке (км) *', type: 'number', value: e.inMileage, oninput: v('inMileage'), cls: 'font-mono font-bold', extra: 'inputmode="numeric"' })}
        <div>
          <label class="block text-xs text-slate-400 mb-1.5">Топливо</label>
          <div class="grid grid-cols-5 gap-1.5 bg-slate-950 p-1.5 rounded-2xl border border-slate-800">
            ${['Пусто', '1/4', '1/2', '3/4', 'Полный']
              .map(
                (lvl) => `<button type="button" onclick="state.draftEdit.fuel = '${lvl}'; render();" class="h-10 rounded-xl text-xs font-bold ${
                  e.fuel === lvl ? 'bg-amber-500 text-slate-950' : 'text-slate-400'
                }">${lvl}</button>`
              )
              .join('')}
          </div>
        </div>
        <div class="bg-slate-950 border border-slate-800 rounded-2xl p-3.5">
          <div class="text-xs font-bold text-slate-200 mb-2">Повреждения кузова (нажмите на деталь)</div>
          <div class="flex justify-center py-2">${renderCarSvg(e.defects, true)}</div>
          ${renderDefectLegend()}
          ${renderDefectList(Object.entries(e.defects))}
        </div>
        ${renderInteriorEditor('draftEdit')}
      </section>

      ${
        order.checkOut
          ? `<section class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3">
              <h2 class="text-sm font-bold text-white">Выдача</h2>
              ${inputField({ label: 'Пробег при выдаче (км) *', type: 'number', value: e.outMileage, oninput: v('outMileage'), cls: 'font-mono font-bold', extra: 'inputmode="numeric"' })}
              <div>
                <label class="block text-xs text-slate-400 mb-1">Комментарий при выдаче</label>
                <textarea rows="2" oninput="${v('outComment')}" class="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none">${esc(e.outComment)}</textarea>
              </div>
            </section>`
          : ''
      }

      <button type="button" onclick="submitEditAct()" class="w-full h-14 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-base">Сохранить изменения</button>
    </div>`;
}

async function submitEditAct() {
  if (state.busy) return;
  const e = state.draftEdit;
  const order = e && findOrder(e.orderId);
  if (!order) return;
  const grant = e.requestId ? order.editRequests.find((r) => r.id === e.requestId) : null;
  if (!isAdmin() && !(grant && grant.status === 'approved' && parseDate(grant.validUntil) > new Date())) {
    return showToast('Срок разрешения истёк. Отправьте новый запрос', '🔒');
  }
  if (!e.reason.trim()) return failField('edit-reason', 'Укажите основание для правки');
  if (!e.plate.trim() || !e.carModel.trim()) return showToast('Госномер и модель обязательны', '⚠️');
  const inKm = Number(e.inMileage);
  if (!inKm || inKm <= 0) return showToast('Некорректный пробег при приёмке', '⚠️');
  const outKm = order.checkOut ? Number(e.outMileage) : null;
  if (order.checkOut && (!outKm || outKm < inKm)) return showToast('Пробег при выдаче не может быть меньше пробега при приёмке', '⚠️');

  // Собираем список изменений «было → стало»
  const changes = [];
  const cmp = (label, from, to, apply) => {
    if (String(from ?? '') !== String(to ?? '')) {
      changes.push({ field: label, from: String(from ?? ''), to: String(to ?? '') });
      apply(to);
    }
  };
  const snapshot = JSON.parse(JSON.stringify(order));
  cmp('Госномер', order.plate, e.plate.trim(), (v) => (order.plate = v));
  cmp('VIN', order.vin || '', e.vin.trim(), (v) => (order.vin = v));
  cmp('Марка и модель', order.carModel, e.carModel.trim(), (v) => (order.carModel = v));
  cmp('№ заказ-наряда 1С', order.order1c || '', e.order1c.trim(), (v) => (order.order1c = v));
  cmp('Цвет', order.color || '', e.color.trim(), (v) => (order.color = v));
  cmp('Год выпуска', order.year || '', String(e.year).trim(), (v) => (order.year = v));
  cmp('СТС', order.sts || '', e.sts.trim(), (v) => (order.sts = v));
  cmp('Ключей передано', order.keysCount || '', String(e.keysCount).trim(), (v) => (order.keysCount = v));
  cmp('Причина обращения', order.complaint || '', e.complaint.trim(), (v) => (order.complaint = v));
  cmp('Запрошенные работы', order.requestedWorks || '', e.requestedWorks.trim(), (v) => (order.requestedWorks = v));
  cmp('Место стоянки', order.parkingSpot || '', e.parkingSpot.trim(), (v) => (order.parkingSpot = v));
  const newPlanned = parseDate(e.plannedAt) ? new Date(e.plannedAt).toISOString() : null;
  if (toLocalInput(order.plannedAt) !== e.plannedAt) {
    changes.push({ field: 'Плановая выдача', from: order.plannedAt ? fmtDate(order.plannedAt) : '', to: newPlanned ? fmtDate(newPlanned) : '' });
    order.plannedAt = newPlanned;
  }
  cmp('Клиент', order.clientName, e.clientName.trim(), (v) => (order.clientName = v));
  cmp('Телефон', order.clientPhone || '', e.clientPhone.trim(), (v) => (order.clientPhone = v));
  cmp('WhatsApp', order.clientWhatsapp || '', e.clientWhatsapp.trim(), (v) => (order.clientWhatsapp = v));
  cmp('Telegram', order.clientTelegram || '', e.clientTelegram.trim(), (v) => (order.clientTelegram = v));
  cmp('Пробег при приёмке', order.checkIn.mileage, inKm, (v) => (order.checkIn.mileage = v));
  cmp('Топливо', order.checkIn.fuel, e.fuel, (v) => (order.checkIn.fuel = v));
  INTERIOR_ITEMS.forEach((item) => {
    const a = order.checkIn.interior?.[item.id] || { status: 'ok', note: '' };
    const b = e.interior[item.id] || { status: 'ok', note: '' };
    const fmt = (x) => (x.status === 'ok' ? 'ОК' : `Замечание: ${x.note || ''}`);
    cmp(item.label, fmt(a), fmt(b), () => {
      order.checkIn.interior = order.checkIn.interior || {};
      order.checkIn.interior[item.id] = { ...b };
    });
  });
  Object.entries(e.defects).forEach(([zone, d]) => {
    const old = order.checkIn.defects?.[zone];
    const label = `Дефект: ${CAR_ZONES[zone]?.label || zone}`;
    const fmt = (x) => (x ? `${x.type}${x.comment ? ' — ' + x.comment : ''}` : 'нет');
    if (!old || old.type !== d.type || (old.comment || '') !== (d.comment || '') || old.photo !== d.photo) {
      changes.push({ field: label, from: fmt(old), to: fmt(d) + (old && old.photo !== d.photo ? ' (новое фото)' : '') });
      order.checkIn.defects = order.checkIn.defects || {};
      order.checkIn.defects[zone] = { ...d, ...(old ? { previous: old } : { addedOnEdit: true }) };
    }
  });
  if (order.checkOut) {
    cmp('Пробег при выдаче', order.checkOut.mileage, outKm, (v) => (order.checkOut.mileage = v));
    cmp('Комментарий при выдаче', order.checkOut.comment || '', e.outComment.trim(), (v) => (order.checkOut.comment = v));
  }

  if (!changes.length) return showToast('Изменений нет', 'ℹ️');

  if (grant) {
    grant.status = 'used';
    grant.usedAt = nowIso();
  }
  order.version = (order.version || 1) + 1;
  addHistory(order, 'edited', { requestId: grant?.id || null, reason: e.reason.trim(), changes });

  state.busy = true;
  const ok = await persistOrder(order);
  state.busy = false;
  if (!ok) {
    Object.keys(order).forEach((k) => delete order[k]);
    Object.assign(order, snapshot);
    return;
  }
  state.draftEdit = null;
  await emitEvent('act_edited', order, `${changes.map((c) => c.field).join(', ')}. Основание: ${e.reason.trim()}`);
  showToast(`Акт изменён (${changes.length} изм.)`, '✏️');
  navigateTo('report', order.id);
}

// Блок «Изменение акта» на экране отчёта
function renderEditControls(order) {
  if (!canWork()) return '';
  const uid = state.currentUser.id;
  const reqs = order.editRequests || [];
  const myPending = reqs.find((r) => r.status === 'pending' && r.byId === uid);
  const grant = activeEditGrant(order);
  const myLastRejected = [...reqs].reverse().find((r) => r.byId === uid && r.status === 'rejected');
  const pendingForAdmin = isAdmin() ? reqs.filter((r) => r.status === 'pending') : [];

  let inner = '';
  if (isAdmin()) {
    inner = `
      ${pendingForAdmin.map((r) => renderEditRequestCard(order, r, true)).join('')}
      <button onclick="startEditAct('${order.id}')" class="w-full h-11 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold text-amber-300">✏️ Изменить акт (администратор)</button>`;
  } else if (grant) {
    inner = `
      <div class="text-[11px] text-emerald-200">👍 ${esc(grant.decidedByName)} разрешил правку до ${esc(fmtDate(grant.validUntil))}${grant.decisionComment ? ` — «${esc(grant.decisionComment)}»` : ''}</div>
      <button onclick="startEditAct('${order.id}')" class="w-full h-11 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold">✏️ Внести изменения в акт</button>`;
  } else if (myPending) {
    inner = `<div class="text-[11px] text-amber-200">⏳ Запрос от ${esc(fmtDate(myPending.at))} ожидает решения администратора: «${esc(myPending.reason)}»</div>`;
  } else {
    inner = `
      ${
        myLastRejected
          ? `<div class="text-[11px] text-rose-300">⛔ Последний запрос отклонён (${esc(myLastRejected.decidedByName)}): «${esc(myLastRejected.decisionComment)}»</div>`
          : ''
      }
      <button onclick="openEditRequestSheet('${order.id}')" class="w-full h-11 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200">✋ Запросить изменение акта</button>`;
  }

  return `
    <div class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-2.5 no-print">
      <div class="text-xs font-extrabold text-white">🔒 Изменение акта</div>
      ${inner}
    </div>`;
}

function historyLabel(h) {
  switch (h.action) {
    case 'created': return 'Акт создан (приёмка)';
    case 'imported': return 'Перенесён из старой версии приложения';
    case 'status': return `Статус: ${STATUSES[h.from]?.label || h.from} → ${STATUSES[h.to]?.label || h.to}`;
    case 'released': return 'Автомобиль выдан, акт закрыт';
    case 'edit_requested': return `Запрос на изменение: «${h.reason}»`;
    case 'edit_approved': return `Правка разрешена${h.comment ? ': ' + h.comment : ''}`;
    case 'edit_rejected': return `Правка отклонена: ${h.comment}`;
    case 'edited': return `Акт изменён. Основание: «${h.reason}»`;
    default: return h.action;
  }
}

function renderHistory(order) {
  const list = order.history || [];
  if (!list.length) return '';
  return `
    <section>
      ${actHeading('', 'История акта', `${list.length}`)}
      <div class="space-y-2.5">
      ${[...list]
        .reverse()
        .map(
          (h) => `
        <div class="text-[11px] border-l-2 ${h.action === 'edited' ? 'border-amber-500' : 'border-slate-200'} pl-2.5">
          <div class="text-slate-400 text-[10px]">${esc(fmtDate(h.at))} · ${esc(h.byName || '—')}</div>
          <div class="text-slate-800 font-semibold">${esc(historyLabel(h))}</div>
          ${
            h.changes
              ? `<div class="mt-0.5 space-y-0.5">${h.changes
                  .map((c) => `<div class="text-slate-500">${esc(c.field)}: <s class="text-slate-400">${esc(c.from || '—')}</s> → <b class="text-slate-800">${esc(c.to || '—')}</b></div>`)
                  .join('')}</div>`
              : ''
          }
        </div>`
        )
        .join('')}
      </div>
    </section>`;
}

// Заголовок раздела акта: «01  ОБРАЩЕНИЕ КЛИЕНТА ———— примечание»
function actHeading(num, title, extra = '') {
  return `<div class="flex items-center gap-2 mb-2.5">
    ${num ? `<span class="text-[10px] font-extrabold tracking-wider" style="color: ${ACT_C.red};">${num}</span>` : ''}
    <span class="text-[10px] font-extrabold tracking-[0.14em] uppercase" style="color: ${ACT_C.blue};">${title}</span>
    <span class="flex-1 h-px bg-slate-200"></span>
    ${extra ? `<span class="text-[10px] text-slate-400">${extra}</span>` : ''}
  </div>`;
}

// Строка «название ……… значение» для акта на экране
function actKv(k, v, cls = '') {
  return `<div class="flex justify-between gap-3 py-1.5 border-b border-slate-100 text-[11.5px]">
    <span class="text-slate-500">${k}</span><span class="font-bold text-right ${cls || 'text-slate-900'}">${v}</span>
  </div>`;
}

// -------------------------------------------------------------------------
// 19. ЭКРАН АКТА
// -------------------------------------------------------------------------
function collectPhotos(order) {
  const photos = [];
  const names = { fl: 'Вход: Перед-Лево', fr: 'Вход: Перед-Право', rl: 'Вход: Зад-Лево', rr: 'Вход: Зад-Право' };
  if (order.checkIn.odometerPhoto) photos.push({ label: 'Вход: Одометр', src: order.checkIn.odometerPhoto });
  Object.entries(order.checkIn.exteriorPhotos || {}).forEach(([k, src]) => src && photos.push({ label: names[k] || k, src }));
  WHEEL_SLOTS.forEach((w) => order.checkIn.wheelPhotos?.[w.key] && photos.push({ label: `Вход: ${w.label}`, src: order.checkIn.wheelPhotos[w.key] }));
  Object.entries(order.checkIn.defects || {}).forEach(([z, info]) => {
    if (info.previous?.photo) photos.push({ label: `Дефект (до правки): ${CAR_ZONES[z]?.label || z}`, src: info.previous.photo });
    if (info.photo) photos.push({ label: `Дефект${info.addedOnEdit ? ' (добавлен при правке)' : ''}: ${CAR_ZONES[z]?.label || z}`, src: info.photo });
  });
  if (order.checkOut) {
    if (order.checkOut.odometerPhoto) photos.push({ label: 'Выход: Одометр', src: order.checkOut.odometerPhoto });
    if (order.checkOut.exteriorPhotos?.front) photos.push({ label: 'Выход: Спереди', src: order.checkOut.exteriorPhotos.front });
    if (order.checkOut.exteriorPhotos?.rear) photos.push({ label: 'Выход: Сзади', src: order.checkOut.exteriorPhotos.rear });
    Object.entries(order.checkOut.newDefects || {}).forEach(([z, info]) => {
      if (info.photo) photos.push({ label: `НОВОЕ при выдаче: ${CAR_ZONES[z]?.label || z}`, src: info.photo });
    });
  }
  return photos;
}

function warningsText(order) {
  return order.checkIn.warningLights?.length
    ? order.checkIn.warningLights.map((id) => WARNING_LIGHTS.find((w) => w.id === id)?.label || id).join(', ')
    : 'Отсутствуют';
}

// Сведения об автомобиле и обращении — строки «название: значение»
function orderInfoRows(order) {
  const keys = { '1': '1', '2': '2', '3+': '3 и более' };
  return [
    ['Цвет / год', [order.color, order.year].filter(Boolean).join(', ')],
    ['VIN', order.vin],
    ['СТС', order.sts],
    ['Ключей передано', keys[order.keysCount] || order.keysCount],
    ['Заказ-наряд 1С', order.order1c],
    ['Место стоянки', order.parkingSpot],
    ['Плановая выдача', order.plannedAt ? fmtDate(order.plannedAt) + (isOverdue(order) ? ' — ПРОСРОЧЕНО' : '') : ''],
  ].filter(([, v]) => v);
}

function newDefectsOf(order) {
  return Object.entries(order.checkOut?.newDefects || {});
}

function renderReport() {
  const order = findOrder(state.selectedOrderId);
  if (!order) return renderDashboard();
  const isReleased = order.status === 'released' && order.checkOut;
  const defectEntries = Object.entries(order.checkIn.defects || {});
  const allPhotos = collectPhotos(order);
  const hasTg = Boolean((order.clientTelegram || '').trim());
  const hasWa = Boolean((order.clientWhatsapp || order.clientPhone || '').trim());

  return `
    <div class="p-4 space-y-4">
      <div class="flex items-center justify-between no-print">
        <button onclick="navigateTo('dashboard')" class="h-10 px-3.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300">← К списку</button>
        <div class="flex gap-1.5">
          <button onclick="copySummaryFor1C('${order.id}')" class="h-9 px-2.5 rounded-xl bg-slate-900 border border-slate-700 text-[11px] font-bold text-amber-400">📋 1С</button>
          <button onclick="downloadActPdf('${order.id}')" class="h-9 px-3 rounded-xl bg-slate-900 border border-slate-700 text-[11px] font-bold text-slate-200">📄 PDF</button>
        </div>
      </div>

      <!-- Статус автомобиля -->
      <div class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3 no-print">
        <div class="flex items-center justify-between">
          <span class="text-xs font-extrabold text-white">Статус автомобиля</span>
          ${statusBadge(order.status)}
        </div>
        ${
          !isReleased && canWork()
            ? `<div class="grid grid-cols-2 gap-1.5">
                ${WORK_STATUSES.map(
                  (s) => `<button onclick="changeStatus('${order.id}', '${s}')" class="h-10 rounded-xl text-[11px] font-bold border ${
                    order.status === s ? STATUSES[s].cls : 'bg-slate-950 border-slate-800 text-slate-400'
                  }">${STATUSES[s].label}</button>`
                ).join('')}
              </div>`
            : ''
        }
      </div>

      <!-- Клиент и отправка акта -->
      ${
        canWork()
          ? `<div class="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3 no-print">
              <div class="flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="text-xs font-extrabold text-white truncate">${esc(order.clientName)}</div>
                  <div class="text-[11px] text-slate-400 font-mono truncate">${esc(order.clientPhone || 'телефон не указан')}</div>
                </div>
                <button onclick="openContactSheet('${order.id}')" class="h-9 px-3 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-[11px] shrink-0">📞 Связь</button>
              </div>
              <div class="flex gap-1.5">
                ${hasWa ? `<button onclick="sendActPdfToChannel('${order.id}', 'whatsapp')" class="flex-1 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/45 text-emerald-300 font-bold text-[11px]">💬 PDF в WhatsApp</button>` : ''}
                ${hasTg ? `<button onclick="sendActPdfToChannel('${order.id}', 'telegram')" class="flex-1 h-9 rounded-xl bg-sky-500/15 border border-sky-500/45 text-sky-300 font-bold text-[11px]">✈️ PDF в Telegram</button>` : ''}
              </div>
            </div>`
          : ''
      }

      ${renderEditControls(order)}

      <!-- Документ: светлый «лист» с той же сеткой, что и PDF -->
      <div id="printable-act-document" class="bg-white text-slate-900 rounded-3xl overflow-hidden shadow-2xl shadow-black/40 print-card" style="font-family: ${ACT_FONT};">
        <div class="px-4 pt-4 pb-3">
          <div class="flex items-start justify-between gap-3">
            <svg class="w-[120px] h-[74px] shrink-0 -ml-1" viewBox="0 0 216 132" xmlns="http://www.w3.org/2000/svg">${LOGO_GEARS}${LOGO_FULL_TEXT}</svg>
            <div class="text-right min-w-0">
              <div class="text-[9px] font-extrabold tracking-[0.14em] uppercase text-slate-400">Акт приёма-передачи</div>
              <div class="text-xl font-extrabold leading-tight" style="color: ${ACT_C.blue};">№ ${esc(orderNo(order))}</div>
              <div class="text-[10px] text-slate-500 mt-0.5">от ${esc(fmtDate(inAt(order)).split(',')[0])}${order.version > 1 ? ` · ред. ${order.version}` : ''}</div>
            </div>
          </div>
          <div class="flex h-[3px] mt-3 rounded overflow-hidden"><i class="flex-[4]" style="background: ${ACT_C.blue};"></i><i class="flex-1" style="background: ${ACT_C.red};"></i></div>
        </div>

        <div class="mx-3 rounded-2xl p-4" style="background: ${ACT_C.paper};">
          <div class="text-[9px] font-bold tracking-[0.12em] uppercase text-slate-400">Автомобиль</div>
          <div class="flex items-center justify-between gap-3 mt-0.5">
            <h1 class="text-lg font-extrabold leading-tight min-w-0">${esc(order.carModel)}</h1>
            <div class="shrink-0">${plateHtml(order.plate, 0.78)}</div>
          </div>
          <div class="grid grid-cols-2 gap-x-4 gap-y-2.5 mt-3 pt-3 border-t border-slate-200">
            ${[['Клиент', order.clientName], ['Телефон', order.clientPhone], ...orderInfoRows(order)]
              .filter(([, v]) => v)
              .map(
                ([k, v]) => `<div class="min-w-0 ${k === 'VIN' ? 'col-span-2' : ''}">
                  <div class="text-[9px] font-bold tracking-[0.1em] uppercase text-slate-400">${k}</div>
                  <div class="text-[12px] font-bold break-all ${k === 'Плановая выдача' && isOverdue(order) ? 'text-rose-600' : ''}">${esc(v)}</div>
                </div>`
              )
              .join('')}
          </div>
        </div>

        <div class="px-4 py-4 space-y-5">
          ${
            order.complaint || order.requestedWorks
              ? `<section>
                  ${actHeading('01', 'Обращение клиента')}
                  ${order.complaint ? `<div class="text-[13px] leading-relaxed">${esc(order.complaint)}</div>` : ''}
                  ${order.requestedWorks ? `<div class="text-[11px] text-slate-600 mt-1.5"><span class="text-slate-400">Работы:</span> ${esc(order.requestedWorks)}</div>` : ''}
                </section>`
              : ''
          }

          <section>
            ${actHeading('02', 'Приёмка и выдача')}
            <div class="grid grid-cols-2 gap-2.5">
              <div class="rounded-2xl border border-slate-200 overflow-hidden">
                <div class="px-3 py-1.5 text-[9px] font-extrabold tracking-[0.14em] text-white" style="background: ${ACT_C.blue};">ВХОД</div>
                <div class="p-3">
                  <div class="text-lg font-extrabold leading-none">${Number(order.checkIn.mileage).toLocaleString('ru-RU')} <span class="text-[10px] text-slate-400">км</span></div>
                  <div class="mt-1.5 text-[10px] text-slate-500 flex items-center gap-1.5">${fuelGaugeHtml(order.checkIn.fuel, 0.9)} ${esc(order.checkIn.fuel)}</div>
                  <div class="mt-2 text-[10px] text-slate-500 leading-snug">${esc(fmtDate(inAt(order)))}<br/><b class="text-slate-800">${esc(order.checkIn.advisor)}</b></div>
                </div>
              </div>
              <div class="rounded-2xl border border-slate-200 overflow-hidden">
                <div class="px-3 py-1.5 text-[9px] font-extrabold tracking-[0.14em] ${isReleased ? 'text-white' : 'text-slate-500 bg-slate-100'}" ${isReleased ? `style="background: ${ACT_C.green};"` : ''}>ВЫХОД</div>
                <div class="p-3">
                  ${
                    isReleased
                      ? `<div class="text-lg font-extrabold leading-none">${Number(order.checkOut.mileage).toLocaleString('ru-RU')} <span class="text-[10px] text-slate-400">км</span></div>
                         <div class="mt-1.5 text-[10px] font-bold ${order.checkOut.mileage - order.checkIn.mileage > (CFG.mileageToleranceKm || 15) ? 'text-rose-600' : 'text-emerald-700'}">+${order.checkOut.mileage - order.checkIn.mileage} км за время на СТО</div>
                         <div class="mt-2 text-[10px] text-slate-500 leading-snug">${esc(fmtDate(outAt(order)))}<br/><b class="text-slate-800">${esc(order.checkOut.advisor)}</b></div>`
                      : `<div class="text-[11px] text-slate-500 leading-snug pt-1">Автомобиль<br/>в техцентре</div>`
                  }
                </div>
              </div>
            </div>
            <div class="mt-2.5">
              ${actKv('Кузов при приёмке', order.checkIn.cleanliness === 'clean' ? 'чистый' : 'грязный — осмотр затруднён', order.checkIn.cleanliness === 'clean' ? '' : 'text-amber-700')}
              ${actKv('Индикаторы на панели', esc(warningsText(order)), order.checkIn.warningLights?.length ? 'text-rose-600' : 'text-emerald-700')}
              ${actKv('Согласие на обработку ПДн', order.consent?.given ? `получено ${esc(fmtDate(order.consent.at))}` : 'не оформлялось', order.consent?.given ? 'text-emerald-700' : 'text-slate-400')}
            </div>
          </section>

          <section>
            ${actHeading('03', 'Состояние кузова', defectEntries.length ? `дефектов: ${defectEntries.length}` : '')}
            <div class="flex flex-col items-center">
              ${renderCarSvg(order.checkIn.defects, false, order.checkOut?.newDefects || {}, { theme: 'light', cls: 'w-40 h-auto select-none' })}
              <div class="mt-2">${defectLegendHtml(newDefectsOf(order).length > 0)}</div>
            </div>
            ${
              newDefectsOf(order).length
                ? `<div class="mt-3 p-3 rounded-r-xl bg-rose-50 border-l-[3px] border-rose-500 text-[11px] text-rose-900 space-y-0.5">
                    <div class="font-extrabold">Новые повреждения при выдаче (${newDefectsOf(order).length})</div>
                    ${newDefectsOf(order).map(([z, info]) => `<div>${esc(CAR_ZONES[z]?.label || z)} — ${esc(info.type)}${info.comment ? `: ${esc(info.comment)}` : ''}</div>`).join('')}
                  </div>`
                : ''
            }
            ${
              defectEntries.length
                ? `<div class="mt-3">
                    ${defectEntries
                      .map(
                        ([z, info], i) => `<div class="flex items-start gap-2.5 py-2 border-b border-slate-100 text-[11.5px]">
                          <span class="w-4 shrink-0 font-bold text-slate-300">${i + 1}</span>
                          <div class="min-w-0 flex-1">
                            <div class="flex items-center justify-between gap-2"><b>${esc(CAR_ZONES[z]?.label || z)}</b>${defectPill(info.type)}</div>
                            ${info.comment || info.addedOnEdit ? `<div class="text-[10.5px] text-slate-500 mt-0.5">${esc(info.comment || '')}${info.addedOnEdit ? ' <span class="text-amber-700">· добавлен при правке</span>' : ''}</div>` : ''}
                          </div>
                        </div>`
                      )
                      .join('')}
                  </div>`
                : `<div class="mt-3 p-3 rounded-xl bg-emerald-50 text-emerald-800 text-[11.5px] font-bold">Повреждений ЛКП при приёмке не зафиксировано</div>`
            }
          </section>

          <section>
            ${actHeading('04', 'Салон и комплектация')}
            ${INTERIOR_ITEMS.map((item) => {
              const st = order.checkIn.interior?.[item.id] || { status: 'ok', note: '' };
              return actKv(item.label, `<span class="inline-flex items-center gap-1.5"><i class="w-1.5 h-1.5 rounded-full bg-current"></i>${st.status === 'ok' ? 'в норме' : esc(st.note || 'замечание')}</span>`, st.status === 'ok' ? 'text-emerald-700' : 'text-amber-700');
            }).join('')}
          </section>

          ${
            isReleased
              ? `<section>
                  ${actHeading('05', 'Контроль при выдаче')}
                  ${CHECKOUT_QUESTIONS.map((q) => {
                    const ok = order.checkOut.checklist?.[q.id];
                    return `<div class="flex items-start gap-2.5 py-1.5 border-b border-slate-100 text-[11.5px] ${ok ? '' : 'text-rose-600'}">
                      <span class="mt-px w-4 h-4 shrink-0 rounded flex items-center justify-center text-[10px] font-black ${ok ? 'bg-emerald-700 text-white' : 'border-[1.5px] border-slate-300'}">${ok ? '✓' : ''}</span>
                      <span>${q.label}</span>
                    </div>`;
                  }).join('')}
                  ${order.checkOut.comment ? `<div class="text-[11px] text-slate-600 mt-2"><span class="text-slate-400">Комментарий мастера:</span> ${esc(order.checkOut.comment)}</div>` : ''}
                </section>`
              : ''
          }

          ${
            allPhotos.length
              ? `<section>
                  ${actHeading(isReleased ? '06' : '05', 'Фотофиксация', `${allPhotos.length} фото`)}
                  <div class="grid grid-cols-2 gap-2.5">
                    ${allPhotos
                      .map(
                        (p, i) => `<button type="button" onclick="openPhotoViewer(${i})" class="text-left">
                          <img src="${p.src}" class="w-full h-24 object-cover rounded-xl bg-slate-100 cursor-zoom-in" />
                          <div class="flex gap-1.5 mt-1 text-[10px] leading-tight"><b style="color: ${ACT_C.red};">${i + 1}</b><span class="font-semibold truncate ${/НОВОЕ/.test(p.label) ? 'text-rose-600' : 'text-slate-600'}">${esc(p.label)}</span></div>
                        </button>`
                      )
                      .join('')}
                  </div>
                </section>`
              : ''
          }

          <section>
            ${actHeading(String((isReleased ? 6 : 5) + (allPhotos.length ? 1 : 0)).padStart(2, '0'), 'Подписи клиента')}
            <div class="grid grid-cols-2 gap-4">
              ${[
                ['При приёмке', order.checkIn.signature, 'не ставилась'],
                ['При выдаче', order.checkOut?.signature, isReleased ? 'не ставилась' : '—'],
              ]
                .map(
                  ([t, src, empty]) => `<div>
                    <div class="text-[9px] font-bold tracking-[0.1em] uppercase text-slate-400">${t}</div>
                    <div class="h-16 border-b border-slate-800 flex items-end justify-center">${src ? `<img src="${src}" class="max-h-[60px]" />` : `<span class="text-[10px] text-slate-300 pb-1">${empty}</span>`}</div>
                    <div class="text-[9.5px] text-slate-400 mt-1 truncate">${esc(order.clientName)}</div>
                  </div>`
                )
                .join('')}
            </div>
          </section>

          ${renderHistory(order)}
        </div>
      </div>

      ${
        !isReleased && canWork()
          ? `<button onclick="startCheckOut('${order.id}')" class="w-full h-14 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-base shadow-xl shadow-emerald-500/20 no-print">Оформить выдачу автомобиля (Выход) →</button>`
          : ''
      }
    </div>`;
}

// Просмотр фото на весь экран
function openPhotoViewer(index) {
  const order = findOrder(state.selectedOrderId);
  const p = order && collectPhotos(order)[index];
  if (!p) return;
  openSheet(`
    <div class="flex items-center justify-between">
      <span class="text-xs font-bold text-white">${esc(p.label)}</span>
      <button onclick="closeSheet()" class="w-8 h-8 rounded-xl bg-slate-800 text-slate-400">✕</button>
    </div>
    <img src="${p.src}" class="w-full rounded-xl border border-slate-700" />`);
}

// -------------------------------------------------------------------------
// 20. PDF-АКТ, ОТПРАВКА, ТЕКСТ ДЛЯ 1С
// -------------------------------------------------------------------------
// ----- Общие элементы оформления акта (экран и PDF) -----
const ACT_FONT = "RotondaC, Nunito, 'Segoe UI', Roboto, Arial, sans-serif";
const ACT_C = {
  ink: '#0f172a', text: '#334155', muted: '#64748b', faint: '#94a3b8', line: '#e2e8f0', paper: '#f5f7fb',
  blue: '#1B3679', red: '#D9381E', green: '#0f7b4f', amber: '#b45309',
};
const STATUS_PDF = {
  accepted: ['#e0f2fe', '#075985'], in_work: ['#fef3c7', '#92400e'], waiting_parts: ['#f3e8ff', '#6b21a8'],
  ready: ['#ccfbf1', '#115e59'], released: ['#dcfce7', '#166534'],
};

// «А 777 МР 77» → { main: 'А 777 МР', region: '77' }
function plateParts(plate) {
  const v = String(plate || '').trim().toUpperCase();
  const m = v.match(/^(.*[A-ZА-ЯЁ])\s*(\d{2,3})$/);
  return m ? { main: m[1].trim(), region: m[2] } : { main: v || '—', region: '' };
}

// Госномер в виде настоящей таблички (инлайн-стили — одинаково на экране и в PDF)
function plateHtml(plate, size = 1) {
  const { main, region } = plateParts(plate);
  const px = (n) => `${Math.round(n * size * 10) / 10}px`;
  return `<div style="display: inline-flex; align-items: stretch; background: #ffffff; border: ${px(2)} solid #0f172a; border-radius: ${px(6)}; overflow: hidden; color: #0f172a; font-family: ${ACT_FONT}; line-height: 1.2; box-shadow: 0 1px 0 rgba(15,23,42,.08);">
    <div style="padding: ${px(4)} ${px(10)}; font-size: ${px(19)}; font-weight: 800; letter-spacing: ${px(1)}; display: flex; align-items: center; white-space: nowrap;">${esc(main)}</div>
    ${
      region
        ? `<div style="border-left: ${px(2)} solid #0f172a; padding: ${px(2)} ${px(7)}; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${px(1)};">
            <div style="font-size: ${px(14)}; font-weight: 800; line-height: 1.1;">${esc(region)}</div>
            <div style="display: flex; align-items: center; gap: ${px(2)}; line-height: 1.2; font-size: ${px(6.5)}; font-weight: 800; letter-spacing: ${px(0.5)};">RUS
              <svg width="${px(9)}" height="${px(6)}" viewBox="0 0 9 6" style="display: block;"><rect width="9" height="2" fill="#fff"/><rect y="2" width="9" height="2" fill="#1d4ed8"/><rect y="4" width="9" height="2" fill="#dc2626"/><rect width="9" height="6" fill="none" stroke="#94a3b8" stroke-width="0.6"/></svg>
            </div>
          </div>`
        : ''
    }
  </div>`;
}

// Индикатор топлива: «3/4» → 3 из 4 делений
function fuelGaugeHtml(fuel, size = 1) {
  const map = { 'Пусто': 0, '0': 0, '1/4': 1, '1/2': 2, '3/4': 3, 'Полный': 4, '1': 4 };
  const lvl = map[String(fuel).trim()];
  if (lvl === undefined) return '';
  const color = lvl <= 1 ? ACT_C.red : ACT_C.blue;
  return `<span style="display: inline-flex; gap: ${2 * size}px; vertical-align: middle;">${[0, 1, 2, 3]
    .map((i) => `<i style="display: inline-block; width: ${9 * size}px; height: ${6 * size}px; border-radius: 2px; background: ${i < lvl ? color : '#e2e8f0'};"></i>`)
    .join('')}</span>`;
}

// Маркер-точка SVG: html2canvas надёжно позиционирует SVG, в отличие от пустых inline-блоков
function dotSvg(color, size = 8, shape = 'circle') {
  const inner = shape === 'square' ? `<rect width="${size}" height="${size}" rx="2" fill="${color}"/>`
    : shape === 'dashed' ? `<rect x="0.75" y="0.75" width="${size + 0.5}" height="${size - 1.5}" rx="2" fill="none" stroke="${color}" stroke-width="1.5" stroke-dasharray="2.5 1.5"/>`
    : `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="${color}"/>`;
  const w = shape === 'dashed' ? size + 2 : size;
  return `<svg width="${w}" height="${size}" viewBox="0 0 ${w} ${size}" style="display: inline-block; vertical-align: middle; margin: 0 5px 2px 0;">${inner}</svg>`;
}

function defectPill(type) {
  const c = DEFECT_COLORS[type] || '#f59e0b';
  return `<span style="font-weight: 700; color: ${ACT_C.ink}; white-space: nowrap;">${dotSvg(c, 8)}${esc(type)}</span>`;
}

function defectLegendHtml(withNew) {
  const items = Object.entries(DEFECT_COLORS).map(
    ([k, c]) => `<span style="white-space: nowrap;">${dotSvg(c, 8, 'square')}${k}</span>`
  );
  if (withNew) items.push(`<span style="white-space: nowrap;">${dotSvg('#ef4444', 8, 'dashed')}Новое при выдаче</span>`);
  return `<div style="display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 10px; font-size: 9.5px; color: ${ACT_C.muted};">${items.join('')}</div>`;
}

// -------------------------------------------------------------------------
// PDF: документ А4 (794 px), оформлен по единой сетке
// -------------------------------------------------------------------------
function buildCleanA4PdfHtml(order) {
  const C = ACT_C;
  const isReleased = order.status === 'released' && order.checkOut;
  const defectEntries = Object.entries(order.checkIn.defects || {});
  const newDefects = newDefectsOf(order);
  const allPhotos = collectPhotos(order);
  const photoRows = [];
  for (let i = 0; i < allPhotos.length; i += 3) photoRows.push(allPhotos.slice(i, i + 3));
  const edits = (order.history || []).filter((h) => h.action === 'edited');
  const [stBg, stFg] = STATUS_PDF[order.status] || STATUS_PDF.accepted;
  const km = (v) => Number(v || 0).toLocaleString('ru-RU');
  let sec = 0;
  const heading = (title, extra = '') => {
    sec += 1;
    return `<div style="display: flex; align-items: baseline; gap: 10px; margin: 0 0 10px;">
      <span style="font-size: 11px; font-weight: 800; color: ${C.red}; letter-spacing: 1px;">${String(sec).padStart(2, '0')}</span>
      <span style="font-size: 11px; font-weight: 800; color: ${C.blue}; letter-spacing: 1.6px; text-transform: uppercase;">${title}</span>
      <span style="flex: 1; height: 1px; background: ${C.line}; align-self: center;"></span>
      ${extra ? `<span style="font-size: 10px; color: ${C.muted};">${extra}</span>` : ''}
    </div>`;
  };
  const label = (t) => `<div style="font-size: 8.5px; font-weight: 700; color: ${C.faint}; letter-spacing: 1.1px; text-transform: uppercase; margin-bottom: 3px;">${t}</div>`;
  const kv = (k, v, opts = {}) =>
    `<div style="display: flex; justify-content: space-between; gap: 12px; padding: 5px 0; border-bottom: 1px solid ${C.line}; font-size: 11px;">
      <span style="color: ${C.muted};">${k}</span><span style="font-weight: 700; color: ${opts.color || C.ink}; text-align: right;">${v}</span>
    </div>`;
  const box = (checked, color = C.green) =>
    `<span style="display: block; width: 14px; height: 14px; flex-shrink: 0; box-sizing: border-box; border-radius: 3px; border: 1.5px solid ${checked ? color : C.faint}; background: ${checked ? color : '#fff'}; margin-top: 1px;">${
      checked ? `<svg width="11" height="11" viewBox="0 0 12 12" style="display: block;"><path d="M2.5 6.2 L5 8.6 L9.6 3.4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>` : ''
    }</span>`;
  const sigCell = (role, name, src) => `
    <div>
      ${label(role)}
      <div style="height: 58px; border-bottom: 1px solid ${C.ink}; display: flex; align-items: flex-end; justify-content: center;">
        ${src ? `<img src="${src}" style="max-height: 56px; max-width: 100%;" />` : ''}
      </div>
      <div style="display: flex; justify-content: space-between; font-size: 9.5px; color: ${C.muted}; margin-top: 3px;"><span>подпись</span><span>${esc(name || '')}</span></div>
    </div>`;

  // Ключевые реквизиты в «паспорте» автомобиля
  const keys = { '1': '1', '2': '2', '3+': '3 и более' };
  const spec = [
    ['Клиент', order.clientName],
    ['Телефон', order.clientPhone],
    ['VIN', order.vin],
    ['СТС', order.sts],
    ['Цвет / год', [order.color, order.year].filter(Boolean).join(' · ')],
    ['Ключей передано', keys[order.keysCount] || order.keysCount],
    ['Заказ-наряд 1С', order.order1c],
    ['Место стоянки', order.parkingSpot],
  ].filter(([, v]) => v);

  return `
    <div style="width: 794px; background: #ffffff; color: ${C.ink}; font-family: ${ACT_FONT}; line-height: 1.4; padding: 34px 40px 30px; box-sizing: border-box;">

      <!-- Шапка -->
      <div class="pdf-block">
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 20px;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <svg width="96" height="36" viewBox="0 0 216 80" xmlns="http://www.w3.org/2000/svg">${LOGO_GEARS}</svg>
            <div>
              <div style="font-size: 20px; font-weight: 800; font-style: italic; line-height: 1; letter-spacing: 0.3px;"><span style="color: ${C.blue};">ГЛАВНАЯ</span> <span style="color: ${C.red};">ДЕТАЛЬ</span></div>
              <div style="font-size: 10px; color: ${C.muted}; margin-top: 4px; letter-spacing: 0.4px;">${esc(CFG.companyLegalName || 'многофункциональный технический центр')}</div>
            </div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 9px; font-weight: 800; color: ${C.muted}; letter-spacing: 1.6px; text-transform: uppercase;">Акт приёма-передачи и осмотра ТС</div>
            <div style="font-size: 24px; font-weight: 800; color: ${C.blue}; line-height: 1.15; margin-top: 2px;">№ ${esc(orderNo(order))}</div>
            <div style="display: flex; gap: 6px; justify-content: flex-end; align-items: center; margin-top: 4px; font-size: 10px; color: ${C.muted};">
              <span>от ${esc(fmtDate(inAt(order)).split(',')[0])}${order.version > 1 ? ` · ред. ${order.version}` : ''}</span>
              <span style="display: inline-block; background: ${stBg}; color: ${stFg}; font-weight: 800; padding: 1px 8px 2px; line-height: 1.4; border-radius: 999px;">${esc(STATUSES[order.status]?.label || '')}</span>
            </div>
          </div>
        </div>
        <div style="display: flex; height: 3px; margin: 14px 0 18px; border-radius: 2px; overflow: hidden;"><i style="flex: 4; background: ${C.blue};"></i><i style="flex: 1; background: ${C.red};"></i></div>
      </div>

      <!-- Паспорт автомобиля -->
      <div class="pdf-block" style="background: ${C.paper}; border-radius: 14px; padding: 18px 20px; margin-bottom: 22px;">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 16px;">
          <div style="min-width: 0;">
            ${label('Автомобиль')}
            <div style="font-size: 22px; font-weight: 800; line-height: 1.15;">${esc(order.carModel)}</div>
          </div>
          ${plateHtml(order.plate, 1.1)}
        </div>
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px 16px; margin-top: 14px; padding-top: 14px; border-top: 1px solid #dfe5ee;">
          ${spec
            .map(([k, v]) => `<div style="min-width: 0;">${label(k)}<div style="font-size: 11.5px; font-weight: 700; word-break: break-all;">${esc(v)}</div></div>`)
            .join('')}
        </div>
      </div>

      <!-- Обращение -->
      <div class="pdf-block" style="margin-bottom: 22px;">
        ${heading('Обращение клиента')}
        <div style="font-size: 13px; line-height: 1.5;">${esc(order.complaint || '—')}</div>
        ${order.requestedWorks ? `<div style="font-size: 11px; color: ${C.text}; margin-top: 6px;"><span style="color: ${C.muted};">Запрошенные работы:</span> ${esc(order.requestedWorks)}</div>` : ''}
        ${
          order.plannedAt
            ? `<div style="font-size: 11px; color: ${C.text}; margin-top: 4px;"><span style="color: ${C.muted};">Плановая выдача:</span> <b style="color: ${isOverdue(order) ? C.red : C.ink};">${esc(fmtDate(order.plannedAt))}${isOverdue(order) ? ' — просрочено' : ''}</b></div>`
            : ''
        }
      </div>

      <!-- Вход / выход -->
      <div class="pdf-block" style="margin-bottom: 22px;">
        ${heading('Приёмка и выдача')}
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
          <div style="border: 1px solid ${C.line}; border-radius: 12px; overflow: hidden;">
            <div style="background: ${C.blue}; color: #fff; padding: 7px 14px; font-size: 10px; font-weight: 800; letter-spacing: 1.4px;">ВХОД · ПРИЁМКА</div>
            <div style="padding: 12px 14px;">
              <div style="display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 6px;">
                <div>${label('Пробег')}<div style="font-size: 20px; font-weight: 800; line-height: 1;">${km(order.checkIn.mileage)} <span style="font-size: 11px; color: ${C.muted};">км</span></div></div>
                <div style="text-align: right;">${label('Топливо')}<div style="font-size: 11px; font-weight: 700;">${fuelGaugeHtml(order.checkIn.fuel)} <span style="margin-left: 4px;">${esc(order.checkIn.fuel)}</span></div></div>
              </div>
              ${kv('Дата и время', esc(fmtDate(inAt(order))))}
              ${kv('Мастер-приёмщик', esc(order.checkIn.advisor))}
              ${kv('Кузов', order.checkIn.cleanliness === 'clean' ? 'чистый' : 'грязный — осмотр ЛКП затруднён', { color: order.checkIn.cleanliness === 'clean' ? C.ink : C.amber })}
              ${kv('Индикаторы на панели', esc(warningsText(order)), { color: order.checkIn.warningLights?.length ? C.red : C.green })}
            </div>
          </div>
          <div style="border: 1px solid ${C.line}; border-radius: 12px; overflow: hidden;">
            <div style="background: ${isReleased ? C.green : '#e2e8f0'}; color: ${isReleased ? '#fff' : C.muted}; padding: 7px 14px; font-size: 10px; font-weight: 800; letter-spacing: 1.4px;">ВЫХОД · ВЫДАЧА</div>
            <div style="padding: 12px 14px;">
              ${
                isReleased
                  ? `<div style="display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 6px;">
                      <div>${label('Пробег')}<div style="font-size: 20px; font-weight: 800; line-height: 1;">${km(order.checkOut.mileage)} <span style="font-size: 11px; color: ${C.muted};">км</span></div></div>
                      <div style="text-align: right;">${label('Пробег на СТО')}<div style="font-size: 13px; font-weight: 800; color: ${order.checkOut.mileage - order.checkIn.mileage > (CFG.mileageToleranceKm || 15) ? C.red : C.green};">+${km(order.checkOut.mileage - order.checkIn.mileage)} км</div></div>
                    </div>
                    ${kv('Дата и время', esc(fmtDate(outAt(order))))}
                    ${kv('Выдал мастер', esc(order.checkOut.advisor))}
                    ${kv('Время на СТО', esc(fmtDuration(parseDate(outAt(order)) - parseDate(inAt(order)))))}
                    ${kv('Новые повреждения', newDefects.length ? `выявлено: ${newDefects.length}` : 'нет', { color: newDefects.length ? C.red : C.green })}`
                  : `<div style="height: 118px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; color: ${C.muted}; font-size: 11px;">
                      <div style="font-size: 12px; font-weight: 700; color: ${C.text};">Автомобиль в техническом центре</div>
                      ${order.plannedAt ? `<div style="margin-top: 4px;">плановая выдача ${esc(fmtDate(order.plannedAt))}</div>` : ''}
                    </div>`
              }
            </div>
          </div>
        </div>
      </div>

      <!-- Кузов -->
      <div class="pdf-block" style="margin-bottom: 22px;">
        ${heading('Состояние кузова', defectEntries.length ? `зафиксировано дефектов: ${defectEntries.length}` : '')}
        <div style="display: flex; gap: 22px; align-items: flex-start;">
          <div style="width: 150px; flex-shrink: 0;">
            ${renderCarSvg(order.checkIn.defects, false, order.checkOut?.newDefects || {}, { theme: 'light', style: 'width: 150px; height: auto; display: block;' })}
            <div style="margin-top: 8px;">${defectLegendHtml(newDefects.length > 0)}</div>
          </div>
          <div style="flex: 1; min-width: 0;">
            ${
              defectEntries.length
                ? `<table style="width: 100%; border-collapse: collapse; font-size: 11px;">
                    <thead><tr>
                      ${['№', 'Элемент', 'Дефект', 'Примечание']
                        .map((h, i) => `<th style="text-align: left; padding: 0 8px 6px ${i ? '8px' : '0'}; font-size: 8.5px; letter-spacing: 1.1px; text-transform: uppercase; color: ${C.faint}; border-bottom: 1.5px solid ${C.ink};">${h}</th>`)
                        .join('')}
                    </tr></thead>
                    <tbody>
                      ${defectEntries
                        .map(
                          ([z, info], i) => `<tr style="background: ${i % 2 ? C.paper : '#fff'};">
                            <td style="padding: 7px 8px 7px 0; color: ${C.faint}; font-weight: 700; width: 22px;">${i + 1}</td>
                            <td style="padding: 7px 8px; font-weight: 700;">${esc(CAR_ZONES[z]?.label || z)}</td>
                            <td style="padding: 7px 8px;">${defectPill(info.type)}</td>
                            <td style="padding: 7px 8px; color: ${C.text};">${esc(info.comment || '—')}${info.addedOnEdit ? ` <span style="color: ${C.amber};">· добавлен при правке</span>` : ''}</td>
                          </tr>`
                        )
                        .join('')}
                    </tbody>
                  </table>`
                : `<div style="padding: 14px 16px; background: #f0fdf4; border-radius: 10px; font-size: 11.5px; color: #166534; font-weight: 700;">Повреждений ЛКП и стёкол при приёмке не зафиксировано.</div>`
            }
            ${
              newDefects.length
                ? `<div style="margin-top: 12px; padding: 10px 12px; background: #fef2f2; border-left: 3px solid #ef4444; border-radius: 0 8px 8px 0; font-size: 11px; color: #7f1d1d;">
                    <div style="font-weight: 800; margin-bottom: 3px;">Новые повреждения, выявленные при выдаче</div>
                    ${newDefects.map(([z, info]) => `<div>${esc(CAR_ZONES[z]?.label || z)} — ${esc(info.type)}${info.comment ? `: ${esc(info.comment)}` : ''}</div>`).join('')}
                  </div>`
                : ''
            }
          </div>
        </div>
      </div>

      <!-- Салон / контроль качества -->
      <div class="pdf-block" style="display: grid; grid-template-columns: ${isReleased ? '1fr 1fr' : '1fr'}; gap: 22px; margin-bottom: 22px;">
        <div>
          ${heading('Салон и комплектация')}
          <div style="display: grid; grid-template-columns: ${isReleased ? '1fr' : '1fr 1fr'}; column-gap: 22px;">
            ${INTERIOR_ITEMS.map((item) => {
              const st = order.checkIn.interior?.[item.id] || { status: 'ok', note: '' };
              const ok = st.status === 'ok';
              return `<div style="display: flex; justify-content: space-between; gap: 10px; padding: 5px 0; border-bottom: 1px solid ${C.line}; font-size: 11px;">
                <span style="color: ${C.text};">${item.label}</span>
                <span style="font-weight: 700; color: ${ok ? C.green : C.amber}; text-align: right; white-space: nowrap;">${dotSvg(ok ? C.green : C.amber, 6)}${ok ? 'в норме' : esc(st.note || 'замечание')}</span>
              </div>`;
            }).join('')}
          </div>
        </div>
        ${
          isReleased
            ? `<div>
                ${heading('Контроль при выдаче')}
                ${CHECKOUT_QUESTIONS.map((q) => {
                  const ok = order.checkOut.checklist?.[q.id];
                  return `<div style="display: flex; gap: 8px; align-items: flex-start; padding: 5px 0; border-bottom: 1px solid ${C.line}; font-size: 11px; color: ${ok ? C.ink : C.red};">${box(ok)}<span>${q.label}</span></div>`;
                }).join('')}
                ${order.checkOut.comment ? `<div style="font-size: 11px; margin-top: 8px; color: ${C.text};"><span style="color: ${C.muted};">Комментарий мастера:</span> ${esc(order.checkOut.comment)}</div>` : ''}
              </div>`
            : ''
        }
      </div>

      ${
        edits.length
          ? `<div class="pdf-block" style="margin-bottom: 22px;">
              ${heading('Изменения акта', `всего: ${edits.length}`)}
              ${edits
                .map(
                  (h) => `<div style="font-size: 10.5px; color: ${C.text}; padding: 6px 0 6px 10px; border-left: 2px solid ${C.amber}; margin-bottom: 6px;">
                    <div style="color: ${C.muted};">${esc(fmtDate(h.at))} · ${esc(h.byName)} · ${esc(h.reason)}</div>
                    ${(h.changes || []).map((c) => `<div>${esc(c.field)}: <s style="color: ${C.faint};">${esc(c.from || '—')}</s> → <b>${esc(c.to || '—')}</b></div>`).join('')}
                  </div>`
                )
                .join('')}
            </div>`
          : ''
      }

      <!-- Согласие ПДн -->
      <div class="pdf-block" style="display: flex; gap: 10px; align-items: flex-start; margin-bottom: 22px; padding: 12px 14px; background: ${C.paper}; border-radius: 10px;">
        ${box(order.consent?.given, C.blue)}
        <div style="font-size: 9.5px; color: ${C.text}; line-height: 1.45;">
          <div style="font-size: 11px; font-weight: 800; color: ${C.ink}; margin-bottom: 2px;">
            ${order.consent?.given ? 'Согласие на обработку персональных данных получено' : 'Согласие на обработку персональных данных не оформлялось'}${
              order.consent?.given ? `<span style="font-weight: 600; color: ${C.muted};"> · ${esc(fmtDate(order.consent.at))} · ред. ${esc(order.consent.version || '')}</span>` : ''
            }
          </div>
          ${esc(order.consent?.text || consentText())}
        </div>
      </div>

      <!-- Подписи -->
      <div class="pdf-block" style="margin-bottom: 12px;">
        ${heading('Подписи сторон')}
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 28px;">
          <div>
            <div style="font-size: 10.5px; font-weight: 800; color: ${C.blue}; margin-bottom: 8px;">При приёмке</div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
              ${sigCell('Автомобиль сдал', order.clientName, order.checkIn.signature)}
              ${sigCell('Автомобиль принял', order.checkIn.advisor, '')}
            </div>
          </div>
          <div>
            <div style="font-size: 10.5px; font-weight: 800; color: ${C.green}; margin-bottom: 8px;">При выдаче <span style="font-weight: 600; color: ${C.muted};">· претензий к состоянию автомобиля не имею</span></div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px;">
              ${sigCell('Автомобиль выдал', order.checkOut?.advisor || '', '')}
              ${sigCell('Автомобиль получил', order.clientName, order.checkOut?.signature)}
            </div>
          </div>
        </div>
        <div style="margin-top: 14px; font-size: 9px; color: ${C.faint}; display: flex; justify-content: space-between;">
          <span>Фотографии содержат неизменяемый штамп даты, времени и госномера.</span>
          <span>Сформировано ${esc(fmtDate(new Date()))}</span>
        </div>
      </div>

      ${
        photoRows.length
          ? `<div style="margin-top: 18px;">
              <div class="pdf-block">${heading('Фотофиксация', `${allPhotos.length} фото`)}</div>
              ${photoRows
                .map(
                  (row, ri) => `<div class="pdf-block" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 12px;">
                    ${row
                      .map(
                        (p, ci) => `<div>
                          <img src="${p.src}" style="width: 100%; height: 160px; object-fit: cover; display: block; border-radius: 8px; background: ${C.paper};" />
                          <div style="display: flex; gap: 6px; align-items: baseline; margin-top: 5px; font-size: 10px;">
                            <span style="font-weight: 800; color: ${C.red};">${ri * 3 + ci + 1}</span>
                            <span style="font-weight: 700; color: ${/НОВОЕ/.test(p.label) ? C.red : C.text};">${esc(p.label)}</span>
                          </div>
                        </div>`
                      )
                      .join('')}
                  </div>`
                )
                .join('')}
            </div>`
          : ''
      }
    </div>`;
}

async function generateActPdfBlob(order) {
  if (!order || !window.html2canvas || !window.jspdf) return null;
  if (document.fonts && document.fonts.ready) {
    try {
      // Подгружаем нужные начертания шрифта до снимка документа
      await Promise.all(['400', '600', '700', '800'].map((w) => document.fonts.load(`${w} 12px RotondaC, Nunito`, 'АаZz')));
      await document.fonts.ready;
    } catch (e) {}
  }

  const wrapper = document.createElement('div');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-9999px';
  wrapper.style.top = '0';
  wrapper.style.width = '794px';
  wrapper.style.background = '#ffffff';
  wrapper.innerHTML = buildCleanA4PdfHtml(order);
  document.body.appendChild(wrapper);

  try {
    // Ждём загрузки всех изображений внутри документа
    await Promise.all(
      Array.from(wrapper.querySelectorAll('img')).map((img) =>
        img.complete ? null : new Promise((r) => ((img.onload = r), (img.onerror = r)))
      )
    );
    const rootEl = wrapper.firstElementChild;
    const containerRect = rootEl.getBoundingClientRect();
    const blockRects = Array.from(rootEl.querySelectorAll('.pdf-block')).map((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top - containerRect.top, bottom: r.bottom - containerRect.top };
    });

    // Tailwind preflight делает img блочными, и html2canvas, измеряя базовую линию шрифта
    // своим служебным <img> прямо в документе, сдвигает весь текст вниз. На время снимка возвращаем inline.
    const metricsFix = document.createElement('style');
    metricsFix.textContent = 'body > div > img { display: inline !important; }';
    document.head.appendChild(metricsFix);
    const canvas = await window.html2canvas(rootEl, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false }).finally(() => metricsFix.remove());
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 8;
    const contentWidthMm = pageWidth - margin * 2;
    const contentHeightMm = pageHeight - margin * 2;
    const pxToMm = contentWidthMm / containerRect.width;
    const pageHeightPx = contentHeightMm / pxToMm;
    const totalHeightPx = containerRect.height;

    // Разрывы страниц по границам блоков, чтобы ничего не резалось пополам
    const breaks = [0];
    let start = 0;
    while (start + pageHeightPx < totalHeightPx - 5) {
      const maxEnd = start + pageHeightPx;
      let safe = maxEnd;
      for (const b of blockRects) {
        if (b.top > start + 30 && b.top < maxEnd && b.bottom > maxEnd) {
          safe = b.top - 6;
          break;
        }
      }
      if (safe <= start + 40) safe = maxEnd;
      breaks.push(safe);
      start = safe;
    }
    breaks.push(totalHeightPx);

    const canvasScale = canvas.width / containerRect.width;
    for (let i = 0; i < breaks.length - 1; i++) {
      const topPx = breaks[i];
      const hPx = breaks[i + 1] - topPx;
      if (hPx <= 1) continue;
      const slice = document.createElement('canvas');
      slice.width = canvas.width;
      slice.height = Math.round(hPx * canvasScale);
      const sCtx = slice.getContext('2d');
      sCtx.fillStyle = '#ffffff';
      sCtx.fillRect(0, 0, slice.width, slice.height);
      sCtx.drawImage(canvas, 0, Math.round(topPx * canvasScale), canvas.width, slice.height, 0, 0, canvas.width, slice.height);
      if (i > 0) pdf.addPage();
      pdf.addImage(slice.toDataURL('image/jpeg', 0.92), 'JPEG', margin, margin, contentWidthMm, hPx * pxToMm);
    }
    // Номера страниц в нижнем поле (латиница/цифры — встроенный шрифт jsPDF)
    const pages = pdf.getNumberOfPages();
    for (let p = 1; p <= pages; p++) {
      pdf.setPage(p);
      pdf.setFontSize(7);
      pdf.setTextColor(148, 163, 184);
      pdf.text(`${p} / ${pages}`, pageWidth - margin, pageHeight - 3.5, { align: 'right' });
    }
    return pdf.output('blob');
  } finally {
    document.body.removeChild(wrapper);
  }
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 2500);
}

function pdfFileName(order) {
  return `Akt_${String(orderNo(order)).replace(/[^\wА-Яа-я-]+/g, '_')}_${order.plate.replace(/\s+/g, '_')}.pdf`;
}

async function downloadActPdf(orderId) {
  const order = findOrder(orderId);
  if (!order) return;
  showToast('Формируем PDF-файл акта...', '⏳');
  try {
    const blob = await generateActPdfBlob(order);
    if (!blob) return window.print();
    triggerDownload(blob, pdfFileName(order));
    showToast('PDF-акт сохранён', '📄');
  } catch (e) {
    console.error(e);
    showToast('Ошибка формирования PDF', '⚠️');
  }
}

async function sendActPdfToChannel(orderId, channel) {
  const order = findOrder(orderId);
  if (!order) return;
  showToast('Формируем PDF-акт для отправки...', '📄');
  let blob = null;
  try {
    blob = await generateActPdfBlob(order);
  } catch (e) {
    console.error(e);
  }
  const filename = pdfFileName(order);

  if (blob) {
    const file = new File([blob], filename, { type: 'application/pdf' });
    // На телефоне передаём сам PDF в системное меню «Поделиться»
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `Акт осмотра № ${orderNo(order)} (${order.plate})` });
        showToast('PDF-акт передан в мессенджер', '✅');
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    triggerDownload(blob, filename);
  }

  const hint = encodeURIComponent(`Здравствуйте! Направляем PDF-акт осмотра № ${orderNo(order)} по автомобилю ${order.carModel} (${order.plate}).`);
  if (channel === 'whatsapp') {
    const digits = normalizePhoneDigits(order.clientWhatsapp || order.clientPhone || '');
    window.open(digits ? `https://wa.me/${digits}?text=${hint}` : `https://wa.me/?text=${hint}`, '_blank', 'noopener,noreferrer');
    showToast('PDF скачан — прикрепите файл в открытом чате WhatsApp', '💬');
  } else {
    const tg = (order.clientTelegram || '').trim();
    if (tg.startsWith('@') || /^[a-zA-Z0-9_]{4,}$/.test(tg)) {
      const username = tg.replace(/^@/, '');
      window.open(`https://t.me/${encodeURIComponent(username)}?text=${hint}`, '_blank', 'noopener,noreferrer');
      showToast(`PDF скачан — прикрепите файл в чате @${username}`, '✈️');
    } else {
      window.open(`https://t.me/share/url?url=${encodeURIComponent('Акт №' + orderNo(order))}&text=${hint}`, '_blank', 'noopener,noreferrer');
      showToast('PDF скачан — выберите контакт в Telegram и прикрепите файл', '✈️');
    }
  }
}

function buildActTextSummary(order) {
  const defectsText = Object.entries(order.checkIn.defects || {})
    .map(([z, info]) => `- ${CAR_ZONES[z]?.label || z}: ${info.type}${info.comment ? ` (${info.comment})` : ''}`)
    .join('\n');
  const interiorNotes = INTERIOR_ITEMS.map((item) => {
    const st = order.checkIn.interior?.[item.id];
    return st && st.status !== 'ok' ? `- ${item.label}: ${st.note || 'Есть замечания'}` : null;
  })
    .filter(Boolean)
    .join('\n');

  const lines = [
    `${CFG.companyShortName || 'ГЛАВНАЯ ДЕТАЛЬ'} — многофункциональный технический центр`,
    `АКТ ПРИЕМА-ПЕРЕДАЧИ / ОСМОТРА ТС № ${orderNo(order)}`,
    `Автомобиль: ${order.carModel} | Госномер: ${order.plate}${order.vin ? ` | VIN: ${order.vin}` : ''}`,
    order.order1c ? `Заказ-наряд 1С: ${order.order1c}` : null,
    [order.color, order.year].filter(Boolean).length ? `Цвет/год: ${[order.color, order.year].filter(Boolean).join(', ')}` : null,
    order.sts ? `СТС: ${order.sts}` : null,
    `Клиент: ${order.clientName}${order.clientPhone ? ` (${order.clientPhone})` : ''}`,
    order.complaint ? `Причина обращения: ${order.complaint}` : null,
    order.requestedWorks ? `Запрошенные работы: ${order.requestedWorks}` : null,
    order.plannedAt ? `Плановая выдача: ${fmtDate(order.plannedAt)}` : null,
    order.keysCount ? `Ключей передано: ${order.keysCount}` : null,
    `--- ПРИЕМКА (ВХОД) ---`,
    `Дата/время: ${fmtDate(inAt(order))} | Приемщик: ${order.checkIn.advisor}`,
    `Пробег: ${Number(order.checkIn.mileage).toLocaleString('ru-RU')} км | Топливо: ${order.checkIn.fuel}`,
    `Кузов: ${order.checkIn.cleanliness === 'clean' ? 'Чистый' : 'Грязный (осмотр ЛКП затруднен)'}`,
    `Приборная панель: ${warningsText(order)}`,
    defectsText ? `Повреждения кузова:\n${defectsText}` : `Повреждения кузова: не выявлены`,
    interiorNotes ? `Замечания по салону:\n${interiorNotes}` : `Салон и комплектация: ОК`,
  ].filter(Boolean);

  if (order.checkOut) {
    lines.push(`--- ВЫДАЧА (ВЫХОД) ---`);
    lines.push(`Дата/время: ${fmtDate(outAt(order))} | Выдал: ${order.checkOut.advisor}`);
    lines.push(`Пробег на выходе: ${Number(order.checkOut.mileage).toLocaleString('ru-RU')} км (+${order.checkOut.mileage - order.checkIn.mileage} км)`);
    newDefectsOf(order).forEach(([z, info]) => lines.push(`НОВОЕ повреждение при выдаче — ${CAR_ZONES[z]?.label || z}: ${info.type}${info.comment ? ` (${info.comment})` : ''}`));
    if (order.checkOut.comment) lines.push(`Комментарий выдачи: ${order.checkOut.comment}`);
  }
  return lines.join('\n');
}

async function copySummaryFor1C(orderId) {
  const order = findOrder(orderId);
  if (!order) return;
  const text = buildActTextSummary(order);
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    showToast('Текст акта скопирован для 1С', '📋');
  } catch (e) {
    showToast('Не удалось скопировать текст', '⚠️');
  }
}

// -------------------------------------------------------------------------
// 21. РЕНДЕР И ЗАПУСК
// -------------------------------------------------------------------------
function render() {
  const container = document.getElementById('main-content');
  const u = state.currentUser;
  let html;
  if (state.view === 'loading') html = `<div class="p-8 text-center text-sm text-slate-400">Загрузка…</div>`;
  else if (state.view === 'setup') html = renderSetup();
  else if (!u || state.view === 'login') html = renderLogin();
  else if (state.view === 'changepin') html = renderChangePin();
  else if (state.view === 'admin') html = renderAdminPanel();
  else if (state.view === 'monitor') html = renderMonitor();
  else if (state.view === 'checkin') html = renderCheckIn();
  else if (state.view === 'checkout') html = renderCheckOut();
  else if (state.view === 'edit') html = renderEditAct();
  else if (state.view === 'report') html = renderReport();
  else if (typeof TEAM_VIEWS !== 'undefined' && TEAM_VIEWS.includes(state.view)) html = renderTeamView(state.view);
  else html = renderDashboard();
  container.innerHTML = html;
  if (typeof updateTabBar === 'function') updateTabBar();

  if (state.view === 'checkin') setTimeout(() => initSignatureCanvas('signature-canvas', () => state.draftCheckIn), 0);
  if (state.view === 'checkout') setTimeout(() => initSignatureCanvas('checkout-signature-canvas', () => state.draftCheckOut), 0);
  if (state.view === 'admin' && Store.storageInfo) {
    Store.storageInfo().then((info) => {
      const changed = JSON.stringify(info) !== JSON.stringify(state.storageInfo);
      state.storageInfo = info;
      if (changed && state.view === 'admin') render();
    });
  }
}

// -------------------------------------------------------------------------
// УСТАНОВКА НА РАБОЧИЙ СТОЛ (PWA)
// Chrome/Android сам показывает предложение редко и один раз — поэтому своя кнопка.
// iPhone (Safari) не предлагает установку никогда — показываем инструкцию.
// -------------------------------------------------------------------------
const INSTALL_HIDE_KEY = (CFG.storageNamespace || 'glavnaya_detal') + '_install_hidden_v1';
let deferredInstallPrompt = null;

function isStandalone() {
  return window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
}

function installPlatform() {
  const ua = navigator.userAgent || '';
  if (/Telegram|WhatsApp|Instagram|FBAN|FBAV|VKClient|OKApp|Viber/i.test(ua)) return 'inapp';
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios) return /CriOS|FxiOS|EdgiOS|YaBrowser|OPiOS/.test(ua) ? 'ios-other' : 'ios-safari';
  if (deferredInstallPrompt) return 'prompt';
  if (/Android/.test(ua)) return /SamsungBrowser/.test(ua) ? 'samsung' : /YaBrowser/.test(ua) ? 'yandex' : 'android';
  return 'desktop';
}

function installBannerHtml() {
  if (CFG.isTest || isStandalone() || localStorage.getItem(INSTALL_HIDE_KEY)) return '';
  return `<div class="flex items-center gap-3 bg-gradient-to-r from-blue-600/20 to-slate-900 border border-blue-500/40 rounded-2xl p-3">
    <div class="text-2xl shrink-0">📲</div>
    <div class="min-w-0 flex-1">
      <div class="text-xs font-extrabold text-white">Установите приложение</div>
      <div class="text-[11px] text-slate-400 leading-snug">Иконка на экране телефона, открывается без адресной строки</div>
    </div>
    <button onclick="installApp()" class="h-9 px-3 rounded-xl bg-blue-600 text-white font-extrabold text-[11px] shrink-0">Установить</button>
    <button onclick="hideInstallBanner()" class="w-7 h-7 rounded-lg text-slate-500 shrink-0" aria-label="Скрыть">✕</button>
  </div>`;
}

function hideInstallBanner() {
  localStorage.setItem(INSTALL_HIDE_KEY, '1');
  render();
  showToast('Установить можно позже: меню профиля → «Установить на телефон»');
}

function copyAppLink() {
  const link = location.origin + location.pathname;
  (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject())
    .then(() => showToast('Ссылка скопирована'))
    .catch(() => prompt('Скопируйте ссылку:', link));
}

async function installApp() {
  if (isStandalone()) return showToast('Приложение уже установлено');
  if (deferredInstallPrompt) {
    const p = deferredInstallPrompt;
    deferredInstallPrompt = null;
    p.prompt();
    try {
      const { outcome } = await p.userChoice;
      if (outcome === 'accepted') showToast('Готово! Иконка появится на рабочем столе');
    } catch (e) {}
    return;
  }
  const step = (n, html) => `<div class="flex gap-3 items-start"><span class="w-6 h-6 shrink-0 rounded-full bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center">${n}</span><div class="text-sm text-slate-200 leading-snug pt-0.5">${html}</div></div>`;
  const shareIcon = `<span class="inline-flex align-middle mx-0.5"><svg width="16" height="18" viewBox="0 0 16 18" fill="none" stroke="#60a5fa" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 11V1M4.5 4.5 8 1l3.5 3.5"/><path d="M5 7H2.5v9.5h11V7H11"/></svg></span>`;
  const copyBtn = `<button onclick="copyAppLink()" class="w-full h-11 rounded-2xl bg-slate-800 border border-slate-700 text-slate-200 font-bold text-sm">🔗 Скопировать ссылку</button>`;
  const variants = {
    'ios-safari': {
      title: 'Установка на iPhone',
      steps: [
        `Нажмите кнопку «Поделиться» ${shareIcon} внизу экрана`,
        'Пролистайте список и выберите <b>«На экран „Домой“»</b>',
        'Нажмите <b>«Добавить»</b> — иконка появится на рабочем столе',
      ],
      note: 'iPhone не предлагает установку сам — только так, вручную через Safari.',
    },
    'ios-other': {
      title: 'Установка на iPhone',
      steps: [
        'Откройте эту страницу в <b>Safari</b> — скопируйте ссылку кнопкой ниже и вставьте в Safari',
        `В Safari нажмите «Поделиться» ${shareIcon} → <b>«На экран „Домой“»</b>`,
        'Нажмите <b>«Добавить»</b>',
      ],
      note: 'В Chrome на iPhone тоже можно: значок «Поделиться» в адресной строке → «На экран „Домой“».',
      extra: copyBtn,
    },
    inapp: {
      title: 'Откройте в браузере',
      steps: [
        'Ссылка открыта внутри мессенджера — отсюда установить нельзя',
        'Нажмите <b>⋮</b> или <b>···</b> в углу → <b>«Открыть в браузере»</b> (или скопируйте ссылку и вставьте в Chrome / Safari)',
        'В браузере снова нажмите <b>«📲 Установить»</b>',
      ],
      extra: copyBtn,
    },
    android: {
      title: 'Установка на Android',
      steps: [
        'Откройте меню браузера Chrome <b>⋮</b> (справа вверху)',
        'Выберите <b>«Установить приложение»</b> или <b>«Добавить на главный экран»</b>',
        'Подтвердите — иконка появится на рабочем столе',
      ],
      note: 'Если пунктов нет — откройте ссылку именно в Google Chrome.',
      extra: copyBtn,
    },
    samsung: {
      title: 'Установка (Samsung Internet)',
      steps: ['Нажмите меню <b>≡</b> внизу экрана', 'Выберите <b>«Добавить страницу на»</b> → <b>«Главный экран»</b>', 'Подтвердите добавление'],
    },
    yandex: {
      title: 'Установка (Яндекс Браузер)',
      steps: ['Нажмите меню <b>⋮</b> рядом с адресной строкой', 'Выберите <b>«Добавить ярлык»</b> / <b>«На главный экран»</b>', 'Подтвердите добавление'],
      note: 'Надёжнее всего установка работает в Google Chrome.',
      extra: copyBtn,
    },
    desktop: {
      title: 'Установка на компьютер',
      steps: [
        'В Chrome или Edge нажмите значок установки <b>⊕</b> в правой части адресной строки',
        'Или меню <b>⋮</b> → <b>«Сохранить и поделиться» → «Установить страницу как приложение»</b>',
      ],
    },
  };
  const v = variants[installPlatform()] || variants.android;
  openSheet(`
    <div class="flex items-center justify-between">
      <h3 class="text-base font-extrabold text-white">📲 ${v.title}</h3>
      <button onclick="closeSheet()" class="w-8 h-8 rounded-xl bg-slate-800 text-slate-400">✕</button>
    </div>
    <div class="space-y-3">${v.steps.map((t, i) => step(i + 1, t)).join('')}</div>
    ${v.note ? `<div class="text-[11px] text-slate-400 bg-slate-950 border border-slate-800 rounded-xl p-2.5">${v.note}</div>` : ''}
    ${v.extra || ''}`);
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); // своё приглашение вместо системного мини-баннера
  deferredInstallPrompt = e;
});
window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  showToast('Приложение установлено');
  if (state.currentUser) render();
});

function registerServiceWorker() {
  const secure = location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  if ('serviceWorker' in navigator && secure) {
    navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW не зарегистрирован:', e));
    navigator.serviceWorker.addEventListener('message', (e) => {
      if (e.data?.type === 'open-order' && e.data.orderId && state.currentUser) navigateTo('report', e.data.orderId);
    });
  }
}

async function boot() {
  if (CFG.isTest) {
    document.title = '[ТЕСТ] ' + document.title;
    const bar = document.createElement('div');
    bar.textContent = 'ТЕСТОВАЯ ВЕРСИЯ · данные отдельно от боевой';
    bar.style.cssText = 'background:repeating-linear-gradient(45deg,#7c3aed,#7c3aed 12px,#6d28d9 12px,#6d28d9 24px);color:#fff;font:800 11px/1 RotondaC,Nunito,sans-serif;letter-spacing:.08em;text-align:center;padding:6px 8px;';
    document.getElementById('app-shell').prepend(bar);
    // Фиолетовая линия под шапкой остаётся видна при прокрутке
    document.getElementById('app-header').style.borderBottom = '3px solid #7c3aed';
  }
  if (!DEMO) document.getElementById('zone-demo-photo-btn')?.remove();
  try {
    await Store.init();
    await migrateLegacyLocalData();
    state.staff = await Store.listStaff();
    if (DEMO && !state.staff.length && Store.mode === 'local') {
      await seedDemoData();
      state.staff = await Store.listStaff();
    }
    // Демо модулей «Команда» для уже открывавшихся устройств: новые сотрудники и данные
    if (DEMO && typeof ensureTeamDemo === 'function') {
      await ensureTeamDemo();
      state.staff = await Store.listStaff();
    }
    state.currentUser = await Store.restoreSession();
    if (state.currentUser) await reloadData();
  } catch (e) {
    console.error('Ошибка запуска:', e);
    document.getElementById('main-content').innerHTML = `<div class="p-6 text-sm text-rose-300">Не удалось открыть базу данных: ${esc(e.message || e)}. Проверьте, что браузер не в режиме «инкогнито».</div>`;
    return;
  }

  if (!state.currentUser) navigateTo(state.staff.length ? 'login' : 'setup');
  else navigateTo(state.currentUser.mustChangePin ? 'changepin' : typeof homeViewFor === 'function' ? homeViewFor(state.currentUser) : 'dashboard');

  // Открытие акта по ссылке из уведомления: index.html#order=<id>
  const m = location.hash.match(/order=([^&]+)/);
  if (m && state.currentUser && findOrder(decodeURIComponent(m[1]))) navigateTo('report', decodeURIComponent(m[1]));

  setInterval(pollUpdates, 30000);
  registerServiceWorker();
}

window.addEventListener('DOMContentLoaded', boot);
