// =========================================================================
// МОДУЛИ «КОМАНДА»: график смен, табель, задачи, посты, зарплата, сводка
// Подключается после app.js и пользуется его общими функциями
// (state, render, navigateTo, esc, showToast, openSheet, Store …).
// Данные — через Store.listRecords / saveRecord / deleteRecord / get|setSetting.
// =========================================================================

// ---------- Роли, события ----------
Object.assign(ROLE_LABELS, { mechanic: 'Механик', staff: 'Сотрудник' });
Object.assign(EVENT_META, {
  task_assigned: { icon: '📌', label: 'Новая задача' },
  task_done: { icon: '☑️', label: 'Задача выполнена' },
  schedule_published: { icon: '📅', label: 'График опубликован' },
  request_created: { icon: '🙋', label: 'Заявка по графику' },
  request_decided: { icon: '📨', label: 'Решение по заявке' },
  post_assigned: { icon: '🔧', label: 'Авто поставлено на пост' },
  post_freed: { icon: '🅿️', label: 'Пост освобождён' },
  payroll_closed: { icon: '💰', label: 'Ведомость закрыта' },
  shift_in: { icon: '🟢', label: 'Начал смену', silent: true },
  shift_out: { icon: '⚪', label: 'Закончил смену', silent: true },
});
FEED_FILTERS.push(['team', 'Команда', ['task_assigned', 'task_done', 'schedule_published', 'request_created', 'request_decided', 'post_assigned', 'post_freed', 'payroll_closed']]);
FEED_FILTERS.find((f) => f[0] === 'shifts')?.[2].push('shift_in', 'shift_out');

// Управлять командой (график, табель, зарплата, сотрудники) могут руководитель и директор
const canManageTeam = () => ['admin', 'director'].includes(state.currentUser?.role);
// Ставить машины на посты — приёмщики и руководство
const canDispatch = () => ['admin', 'director', 'advisor'].includes(state.currentUser?.role);

const TEAM_VIEWS = ['schedule', 'tasks', 'posts', 'more', 'timesheet', 'payroll', 'summary', 'team', 'staffcard'];
const TEAM_DEFAULTS = {
  minStaff: { advisor: 1, mechanic: 2 },
  posts: [
    { id: 'p1', name: 'Пост 1 · подъёмник' },
    { id: 'p2', name: 'Пост 2 · подъёмник' },
    { id: 'p3', name: 'Пост 3 · подъёмник' },
    { id: 'p4', name: 'Пост 4 · шиномонтаж' },
    { id: 'p5', name: 'Пост 5 · развал-схождение' },
  ],
  lateGraceMin: 10,
};

const SHIFT_PATTERNS = {
  '5/2': { label: '5/2 · пн–пт' },
  '6/1': { label: '6/1 · вс выходной' },
  '2/2': { label: '2/2', cycle: [1, 1, 0, 0] },
  '3/3': { label: '3/3', cycle: [1, 1, 1, 0, 0, 0] },
  '1/3': { label: 'сутки через трое', cycle: [1, 0, 0, 0] },
  none: { label: 'без графика' },
};
const CELL = {
  W: { label: 'Смена', cls: 'bg-emerald-500/25 text-emerald-100', solid: 'bg-emerald-500' },
  O: { label: 'Выходной', cls: 'bg-slate-900 text-slate-600', solid: 'bg-slate-700' },
  V: { label: 'Отпуск', short: 'О', cls: 'bg-sky-500/30 text-sky-100', solid: 'bg-sky-500' },
  S: { label: 'Больничный', short: 'Б', cls: 'bg-rose-500/30 text-rose-100', solid: 'bg-rose-500' },
  D: { label: 'Отгул', short: 'Г', cls: 'bg-amber-500/30 text-amber-100', solid: 'bg-amber-500' },
};
const PAY_TYPES = {
  salary: 'Оклад в месяц (пропорционально сменам)',
  shift: 'Ставка за смену',
  hourly: 'Ставка за час (по табелю)',
  none: 'Только процент / не задано',
};
const ADJ_TYPES = { bonus: ['Премия', 'text-emerald-300'], fine: ['Штраф', 'text-rose-300'], advance: ['Аванс', 'text-sky-300'] };
const TASK_REPEAT = { none: 'не повторять', daily: 'каждый день', weekly: 'каждую неделю', monthly: 'каждый месяц' };
const WD = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];

// ---------- Данные модуля ----------
const team = {
  loaded: false,
  settings: { ...TEAM_DEFAULTS },
  profiles: {}, // staffId -> профиль (график, оплата, документы)
  schedules: {}, // 'YYYY-MM' -> { status, cells: { staffId: { day: code } } }
  attendance: [], // отметки прихода/ухода
  tasks: [],
  requests: [], // заявки: выходной / отпуск / подмена
  posts: {}, // postId -> { orderId, mechanicId, since }
  adjustments: [], // премии / штрафы / авансы
  outputs: {}, // `${staffId}_${month}` -> { amount } — выработка для процента
  payrolls: {}, // month -> { closed }
};
const ui = {
  month: null,
  schedTab: 'my',
  taskTab: null, // по умолчанию: руководителю — «Все», остальным — «Мне»
  tsStaff: null,
  staffCardId: null,
};

async function loadTeam() {
  if (!Store.listRecords) return;
  const kinds = ['profile', 'schedule', 'attendance', 'task', 'request', 'post', 'payadj', 'output', 'payroll'];
  const [profiles, schedules, attendance, tasks, requests, posts, adjustments, outputs, payrolls] = await Promise.all(kinds.map((k) => Store.listRecords(k)));
  const settings = await Store.getSetting('team', null);
  team.settings = { ...TEAM_DEFAULTS, ...(settings || {}) };
  team.profiles = Object.fromEntries(profiles.map((p) => [p.id, p]));
  team.schedules = Object.fromEntries(schedules.map((s) => [s.id, s]));
  team.attendance = attendance;
  team.tasks = tasks;
  team.requests = requests;
  team.posts = Object.fromEntries(posts.map((p) => [p.id, p]));
  team.adjustments = adjustments;
  team.outputs = Object.fromEntries(outputs.map((o) => [o.id, o]));
  team.payrolls = Object.fromEntries(payrolls.map((p) => [p.id, p]));
  team.loaded = true;
}

async function saveRec(kind, rec) {
  try {
    return await Store.saveRecord(kind, rec);
  } catch (e) {
    console.error('Ошибка сохранения', kind, e);
    showToast('Ошибка сохранения, попробуйте ещё раз', '⚠️');
    throw e;
  }
}

// ---------- Даты ----------
const pad2 = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const monthOf = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
const todayStr = () => ymd(new Date());
const parseYmd = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const daysIn = (mk) => {
  const [y, m] = mk.split('-').map(Number);
  return new Date(y, m, 0).getDate();
};
const dateIn = (mk, day) => `${mk}-${pad2(day)}`;
const monthTitle = (mk) => {
  const [y, m] = mk.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};
const shiftMonth = (mk, delta) => {
  const [y, m] = mk.split('-').map(Number);
  return monthOf(new Date(y, m - 1 + delta, 1));
};
const hm = (iso) => (iso ? new Date(iso).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : '—');
const atTime = (dateS, timeS) => {
  const d = parseYmd(dateS);
  const [h, m] = (timeS || '09:00').split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d;
};
const rub = (n) => `${Math.round(Number(n) || 0).toLocaleString('ru-RU')} ₽`;
const fmtHours = (h) => `${(Math.round(h * 4) / 4).toLocaleString('ru-RU')} ч`;
const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const dayLabel = (s) => {
  const d = parseYmd(s);
  return `${WD[d.getDay()]}, ${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`;
};
const curMonth = () => ui.month || (ui.month = monthOf(new Date()));

// ---------- Сотрудники ----------
const activeStaff = () => state.staff.filter((s) => s.active !== false);
const staffById = (id) => state.staff.find((s) => s.id === id);
const staffName = (id) => staffById(id)?.name || '—';
const ROLE_ORDER = ['admin', 'director', 'advisor', 'mechanic', 'staff'];
const sortedStaff = () => [...activeStaff()].sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role) || a.name.localeCompare(b.name, 'ru'));
function profileOf(id) {
  const p = team.profiles[id] || { id };
  p.schedule = { pattern: 'none', anchor: monthOf(new Date()) + '-01', start: '09:00', end: '18:00', ...(p.schedule || {}) };
  p.pay = { type: 'none', salary: 0, shiftRate: 0, hourly: 0, percent: 0, ...(p.pay || {}) };
  p.docs = p.docs || [];
  return p;
}

// ---------- График ----------
function patternWorks(prof, dateS) {
  const pat = prof.schedule.pattern;
  const d = parseYmd(dateS);
  if (pat === '5/2') return d.getDay() >= 1 && d.getDay() <= 5;
  if (pat === '6/1') return d.getDay() !== 0;
  const cyc = SHIFT_PATTERNS[pat]?.cycle;
  if (!cyc) return false;
  const diff = Math.round((d - parseYmd(prof.schedule.anchor || dateS)) / 86400000);
  return cyc[((diff % cyc.length) + cyc.length) % cyc.length] === 1;
}
function cellOf(staffId, dateS) {
  const mk = dateS.slice(0, 7);
  const day = String(Number(dateS.slice(8)));
  const over = team.schedules[mk]?.cells?.[staffId]?.[day];
  if (over) return over;
  return patternWorks(profileOf(staffId), dateS) ? 'W' : 'O';
}
const isPublished = (mk) => team.schedules[mk]?.status === 'published';
const plannedShifts = (staffId, mk) => {
  let n = 0;
  for (let d = 1; d <= daysIn(mk); d++) if (cellOf(staffId, dateIn(mk, d)) === 'W') n++;
  return n;
};
function staffingWarnings(mk) {
  const res = {};
  const min = team.settings.minStaff || {};
  for (let d = 1; d <= daysIn(mk); d++) {
    const ds = dateIn(mk, d);
    const msgs = [];
    for (const [role, need] of Object.entries(min)) {
      const have = activeStaff().filter((s) => s.role === role && cellOf(s.id, ds) === 'W').length;
      if (have < need) msgs.push(`${ROLE_LABELS[role]}: ${have} из ${need}`);
    }
    if (msgs.length) res[d] = msgs;
  }
  return res;
}
const onShiftToday = () => activeStaff().filter((s) => cellOf(s.id, todayStr()) === 'W');

// ---------- Табель ----------
const attId = (staffId, dateS) => `${staffId}_${dateS}`;
const attOf = (staffId, dateS) => team.attendance.find((a) => a.id === attId(staffId, dateS));
function lateMinutes(a) {
  if (!a?.in) return 0;
  const plan = atTime(a.date, profileOf(a.staffId).schedule.start);
  const diff = Math.round((new Date(a.in) - plan) / 60000);
  return diff > (team.settings.lateGraceMin || 0) ? diff : 0;
}
function hoursOf(a) {
  if (!a?.in) return 0;
  let end = a.out ? new Date(a.out) : null;
  if (!end) end = a.date === todayStr() ? new Date() : atTime(a.date, profileOf(a.staffId).schedule.end);
  return Math.max(0, Math.round(((end - new Date(a.in)) / 3600000) * 4) / 4);
}
function monthAttendance(staffId, mk) {
  return team.attendance.filter((a) => a.staffId === staffId && a.date.startsWith(mk) && a.in).sort((a, b) => a.date.localeCompare(b.date));
}
function absences(staffId, mk) {
  const res = [];
  const today = todayStr();
  for (let d = 1; d <= daysIn(mk); d++) {
    const ds = dateIn(mk, d);
    if (ds >= today) break;
    if (cellOf(staffId, ds) === 'W' && !attOf(staffId, ds)?.in) res.push(ds);
  }
  return res;
}

async function startMyShift() {
  const u = state.currentUser;
  const ds = todayStr();
  if (attOf(u.id, ds)?.in) return;
  const rec = await saveRec('attendance', { id: attId(u.id, ds), staffId: u.id, date: ds, in: new Date().toISOString(), source: DEMO ? 'demo' : 'app' });
  team.attendance.push(rec);
  await emitEvent('shift_in', null, u.name);
  const late = lateMinutes(rec);
  showToast(late ? `Смена начата. Опоздание ${late} мин` : 'Смена начата, хорошего дня!', late ? '⏰' : '🟢');
  render();
}
async function endMyShift() {
  const u = state.currentUser;
  const a = attOf(u.id, todayStr());
  if (!a || a.out) return;
  if (!confirm('Закончить смену?')) return;
  a.out = new Date().toISOString();
  Object.assign(a, await saveRec('attendance', a));
  await emitEvent('shift_out', null, u.name);
  showToast(`Смена закрыта: ${fmtHours(hoursOf(a))}`, '⚪');
  render();
}
function myShiftCardHtml() {
  const u = state.currentUser;
  if (!u || !team.loaded) return '';
  const ds = todayStr();
  const a = attOf(u.id, ds);
  const planned = cellOf(u.id, ds);
  const prof = profileOf(u.id);
  const planText = planned === 'W' ? `по графику ${prof.schedule.start}–${prof.schedule.end}` : `по графику: ${CELL[planned].label.toLowerCase()}`;
  if (a?.in && a.out) {
    return `<div class="flex items-center gap-3 bg-slate-900 border border-slate-800 rounded-2xl px-3.5 py-2.5">
      <span class="w-2.5 h-2.5 rounded-full bg-slate-500 shrink-0"></span>
      <div class="flex-1 text-xs text-slate-300">Смена закрыта · ${hm(a.in)}–${hm(a.out)} · <b class="text-white">${fmtHours(hoursOf(a))}</b></div>
    </div>`;
  }
  if (a?.in) {
    const late = lateMinutes(a);
    return `<div class="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/40 rounded-2xl px-3.5 py-2.5">
      <span class="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
      <div class="flex-1 min-w-0">
        <div class="text-xs font-extrabold text-white">Смена идёт с ${hm(a.in)}</div>
        <div class="text-[11px] ${late ? 'text-amber-300' : 'text-emerald-300/80'}">${late ? `опоздание ${late} мин · ` : ''}${fmtHours(hoursOf(a))} на работе</div>
      </div>
      <button onclick="endMyShift()" class="h-9 px-3 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 font-bold text-[11px] shrink-0">Закончить</button>
    </div>`;
  }
  return `<div class="flex items-center gap-3 bg-slate-900 border ${planned === 'W' ? 'border-amber-500/50' : 'border-slate-800'} rounded-2xl px-3.5 py-2.5">
    <span class="w-2.5 h-2.5 rounded-full ${planned === 'W' ? 'bg-amber-400' : 'bg-slate-600'} shrink-0"></span>
    <div class="flex-1 min-w-0">
      <div class="text-xs font-extrabold text-white">Смена не начата</div>
      <div class="text-[11px] text-slate-400">${planText}</div>
    </div>
    <button onclick="startMyShift()" class="h-9 px-3 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-[11px] shrink-0">▶ Начать смену</button>
  </div>`;
}

// ---------- Общие элементы интерфейса ----------
function pageHeader(title, sub = '', right = '') {
  return `<div class="flex items-end justify-between gap-3">
    <div class="min-w-0">
      <h1 class="text-lg font-extrabold text-white leading-tight">${title}</h1>
      ${sub ? `<div class="text-[11px] text-slate-400 mt-0.5">${sub}</div>` : ''}
    </div>
    ${right}
  </div>`;
}
function monthSwitcher(onchange) {
  return `<div class="flex items-center gap-1.5">
    <button onclick="${onchange}(-1)" class="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 font-bold">‹</button>
    <div class="min-w-[118px] text-center text-xs font-extrabold text-white">${monthTitle(curMonth())}</div>
    <button onclick="${onchange}(1)" class="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 font-bold">›</button>
  </div>`;
}
function changeMonth(delta) {
  ui.month = shiftMonth(curMonth(), delta);
  render();
}
function segTabs(items, active, fn) {
  return `<div class="flex gap-1 p-1 bg-slate-900 border border-slate-800 rounded-2xl">
    ${items
      .map(
        ([key, label]) => `<button onclick="${fn}('${key}')" class="flex-1 h-9 rounded-xl text-[11px] font-bold transition ${
          active === key ? 'bg-amber-500 text-slate-950' : 'text-slate-400'
        }">${label}</button>`
      )
      .join('')}
  </div>`;
}
function avatar(id, size = 'w-8 h-8 text-[11px]') {
  const s = staffById(id);
  const colors = { admin: 'bg-amber-500 text-slate-950', director: 'bg-sky-500/25 text-sky-200', advisor: 'bg-emerald-500/20 text-emerald-300', mechanic: 'bg-orange-500/20 text-orange-300', staff: 'bg-slate-700 text-slate-200' };
  return `<span class="${size} rounded-xl ${colors[s?.role] || colors.staff} font-extrabold flex items-center justify-center shrink-0">${esc(getInitials(s?.name || '?'))}</span>`;
}
function staffOptions(selected, filter = () => true, withEmpty = '') {
  return `${withEmpty ? `<option value="">${withEmpty}</option>` : ''}${sortedStaff()
    .filter(filter)
    .map((s) => `<option value="${s.id}" ${s.id === selected ? 'selected' : ''}>${esc(s.name)} · ${esc(ROLE_LABELS[s.role] || '')}</option>`)
    .join('')}`;
}
const fieldCls = 'w-full h-11 px-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-500';
const labelHtml = (t) => `<label class="block text-[11px] font-bold text-slate-400 mb-1">${t}</label>`;
const val = (id) => document.getElementById(id)?.value?.trim() ?? '';
const card = (inner, cls = '') => `<div class="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 ${cls}">${inner}</div>`;
const denied = () => `<div class="p-6 text-center text-sm text-slate-400">🔒 Раздел доступен руководителю и директору</div>`;

// =========================================================================
// ГРАФИК СМЕН
// =========================================================================
function setSchedTab(t) {
  ui.schedTab = t;
  render();
}
function renderSchedule() {
  const mk = curMonth();
  const pub = isPublished(mk);
  const mgr = canManageTeam();
  const pendingCount = team.requests.filter((r) => (mgr && r.status === 'pending') || (r.status === 'awaiting_colleague' && r.withId === state.currentUser.id)).length;
  const tabs = [['my', 'Мой'], ['all', 'Общий'], ['req', `Заявки${pendingCount ? ` · ${pendingCount}` : ''}`]];
  let body = '';
  if (ui.schedTab === 'all') body = renderScheduleGrid(mk);
  else if (ui.schedTab === 'req') body = renderRequests();
  else body = renderMySchedule(mk);
  return `<div class="p-4 space-y-4">
    ${pageHeader('График смен', pub ? '<span class="text-emerald-400 font-bold">● опубликован</span>' : `<span class="text-amber-400 font-bold">● черновик</span>${mgr ? '' : ' — может измениться'}`, monthSwitcher('changeMonth'))}
    ${myShiftCardHtml()}
    ${segTabs(tabs, ui.schedTab, 'setSchedTab')}
    ${body}
  </div>`;
}

function renderMySchedule(mk) {
  const u = state.currentUser;
  const prof = profileOf(u.id);
  const first = parseYmd(dateIn(mk, 1));
  const offset = (first.getDay() + 6) % 7; // понедельник — первый
  const today = todayStr();
  let cells = '';
  for (let i = 0; i < offset; i++) cells += '<div></div>';
  for (let d = 1; d <= daysIn(mk); d++) {
    const ds = dateIn(mk, d);
    const c = cellOf(u.id, ds);
    const a = attOf(u.id, ds);
    const late = lateMinutes(a);
    cells += `<div class="aspect-square rounded-xl ${CELL[c].cls} ${ds === today ? 'ring-2 ring-amber-400' : ''} flex flex-col items-center justify-center relative">
      <span class="text-sm font-extrabold">${d}</span>
      <span class="text-[8px] font-bold opacity-80 leading-none">${c === 'W' ? prof.schedule.start : CELL[c].short || ''}</span>
      ${a?.in ? `<span class="absolute top-1 right-1 w-1.5 h-1.5 rounded-full ${late ? 'bg-amber-300' : 'bg-white'}"></span>` : ''}
    </div>`;
  }
  const planned = plannedShifts(u.id, mk);
  const worked = monthAttendance(u.id, mk).length;
  const todayTeam = onShiftToday();
  return `
    ${card(`
      <div class="grid grid-cols-7 gap-1 text-center text-[9px] font-bold text-slate-500 mb-1">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((w) => `<div>${w}</div>`).join('')}</div>
      <div class="grid grid-cols-7 gap-1">${cells}</div>
      <div class="flex flex-wrap gap-x-3 gap-y-1 mt-3 text-[10px] text-slate-400">
        ${Object.entries(CELL).map(([k, c]) => `<span class="inline-flex items-center gap-1"><i class="w-2.5 h-2.5 rounded ${c.solid}"></i>${c.label}</span>`).join('')}
        <span class="inline-flex items-center gap-1"><i class="w-1.5 h-1.5 rounded-full bg-white"></i>отметка о приходе</span>
      </div>`)}
    <div class="grid grid-cols-3 gap-2">
      ${card(`<div class="text-[10px] text-slate-400">Смен по графику</div><div class="text-xl font-extrabold text-white">${planned}</div>`, 'p-3')}
      ${card(`<div class="text-[10px] text-slate-400">Отработано</div><div class="text-xl font-extrabold text-emerald-400">${worked}</div>`, 'p-3')}
      ${card(`<div class="text-[10px] text-slate-400">График</div><div class="text-xs font-extrabold text-white mt-1">${esc(SHIFT_PATTERNS[prof.schedule.pattern]?.label || '—')}</div>`, 'p-3')}
    </div>
    ${card(`
      <div class="text-xs font-extrabold text-white mb-2">Сегодня на смене · ${todayTeam.length}</div>
      <div class="space-y-1.5">
        ${todayTeam
          .map((s) => {
            const a = attOf(s.id, today);
            const st = a?.out ? '<span class="text-slate-500">ушёл</span>' : a?.in ? '<span class="text-emerald-400">на месте</span>' : '<span class="text-slate-500">ещё нет</span>';
            return `<div class="flex items-center gap-2.5 text-xs">${avatar(s.id, 'w-7 h-7 text-[10px]')}<span class="flex-1 text-slate-200">${esc(s.name)} <span class="text-slate-500">· ${esc(ROLE_LABELS[s.role] || '')}</span></span>${st}</div>`;
          })
          .join('') || '<div class="text-xs text-slate-500">По графику никого</div>'}
      </div>`)}
    <div class="grid grid-cols-2 gap-2">
      <button onclick="openRequestSheet('off')" class="h-12 rounded-2xl bg-slate-900 border border-slate-700 text-slate-200 font-bold text-xs">🙋 Выходной / отпуск</button>
      <button onclick="openRequestSheet('cover')" class="h-12 rounded-2xl bg-slate-900 border border-slate-700 text-slate-200 font-bold text-xs">🔁 Найти подмену</button>
    </div>`;
}

function renderScheduleGrid(mk) {
  const mgr = canManageTeam();
  const pub = isPublished(mk);
  if (!pub && !mgr) {
    return card('<div class="text-center text-xs text-slate-400 py-6">График на этот месяц ещё не опубликован</div>');
  }
  const n = daysIn(mk);
  const warn = staffingWarnings(mk);
  const today = todayStr();
  const people = sortedStaff().filter((s) => profileOf(s.id).schedule.pattern !== 'none' || Object.keys(team.schedules[mk]?.cells?.[s.id] || {}).length);
  const head = Array.from({ length: n }, (_, i) => {
    const ds = dateIn(mk, i + 1);
    const wd = parseYmd(ds).getDay();
    return `<th class="px-0 py-1 min-w-[26px] text-center font-bold ${wd === 0 || wd === 6 ? 'text-rose-300/80' : 'text-slate-400'} ${ds === today ? 'bg-amber-500/20' : ''}">
      <div class="text-[10px] text-white">${i + 1}</div><div class="text-[8px]">${WD[wd]}</div>
      ${warn[i + 1] ? '<div class="mx-auto w-1.5 h-1.5 rounded-full bg-rose-500 mt-0.5"></div>' : '<div class="h-2"></div>'}
    </th>`;
  }).join('');
  const rows = people
    .map((s) => {
      const tds = Array.from({ length: n }, (_, i) => {
        const ds = dateIn(mk, i + 1);
        const c = cellOf(s.id, ds);
        const over = team.schedules[mk]?.cells?.[s.id]?.[String(i + 1)];
        return `<td class="p-[1px]"><button ${mgr ? `onclick="openCellSheet('${s.id}','${ds}')"` : 'disabled'} class="w-[25px] h-7 rounded-md text-[9px] font-extrabold ${CELL[c].cls} ${over ? 'ring-1 ring-white/50' : ''}">${c === 'W' ? '' : CELL[c].short || ''}</button></td>`;
      }).join('');
      return `<tr>
        <td class="sticky left-0 z-10 bg-slate-900 pr-2 py-0.5 max-w-[104px]">
          <div class="text-[11px] font-bold text-white truncate">${esc(s.name)}</div>
          <div class="text-[9px] text-slate-500 truncate">${esc(ROLE_LABELS[s.role] || '')} · ${plannedShifts(s.id, mk)} см.</div>
        </td>${tds}</tr>`;
    })
    .join('');
  const warnList = Object.entries(warn);
  if (!people.length) {
    return card(`<div class="text-center text-xs text-slate-400 py-5 leading-relaxed">Ни у кого не задан шаблон графика.<br/>Откройте <b class="text-slate-200">Ещё → Сотрудники</b> и выберите шаблон (5/2, 2/2…) в карточке каждого.</div>
      ${mgr ? `<button onclick="navigateTo('team')" class="w-full h-11 mt-1 rounded-2xl bg-amber-500 text-slate-950 font-extrabold text-xs">Перейти к сотрудникам</button>` : ''}`);
  }
  return `
    <div class="bg-slate-900 border border-slate-800 rounded-2xl p-2 overflow-x-auto no-scrollbar">
      <table class="border-separate border-spacing-0"><thead><tr><th class="sticky left-0 z-10 bg-slate-900"></th>${head}</tr></thead><tbody>${rows}</tbody></table>
    </div>
    <div class="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-400 px-1">
      ${Object.entries(CELL).map(([k, c]) => `<span class="inline-flex items-center gap-1"><i class="w-2.5 h-2.5 rounded ${c.solid}"></i>${c.label}</span>`).join('')}
      ${mgr ? '<span>· обведено — изменено вручную</span>' : ''}
    </div>
    ${
      warnList.length
        ? card(`<div class="text-xs font-extrabold text-rose-300 mb-1.5">⚠️ Не хватает людей · ${warnList.length} дн.</div>
            <div class="space-y-0.5 text-[11px] text-slate-300 max-h-40 overflow-y-auto">${warnList
              .map(([d, msgs]) => `<div><b class="text-white">${dayLabel(dateIn(mk, Number(d)))}</b> — ${esc(msgs.join(', '))}</div>`)
              .join('')}</div>`, 'border-rose-500/40')
        : card('<div class="text-xs text-emerald-300">✓ Минимальный состав соблюдён во все дни</div>')
    }
    ${
      mgr
        ? `<div class="grid grid-cols-2 gap-2">
            <button onclick="resetMonthOverrides()" class="h-11 rounded-2xl bg-slate-900 border border-slate-700 text-slate-300 font-bold text-xs">↺ Заполнить по шаблонам</button>
            <button onclick="togglePublish()" class="h-11 rounded-2xl ${pub ? 'bg-slate-800 border border-slate-700 text-slate-300' : 'bg-emerald-500 text-slate-950'} font-extrabold text-xs">${pub ? 'Снять с публикации' : '✓ Опубликовать'}</button>
          </div>
          <button onclick="openStaffingSheet()" class="w-full h-10 rounded-2xl bg-slate-900 border border-slate-800 text-slate-400 font-bold text-[11px]">⚙️ Минимальный состав в смену</button>`
        : ''
    }`;
}

function scheduleRec(mk) {
  if (!team.schedules[mk]) team.schedules[mk] = { id: mk, status: 'draft', cells: {} };
  team.schedules[mk].cells = team.schedules[mk].cells || {};
  return team.schedules[mk];
}
async function setCell(staffId, dateS, code) {
  const mk = dateS.slice(0, 7);
  const rec = scheduleRec(mk);
  const day = String(Number(dateS.slice(8)));
  rec.cells[staffId] = rec.cells[staffId] || {};
  const base = patternWorks(profileOf(staffId), dateS) ? 'W' : 'O';
  if (!code || code === base) delete rec.cells[staffId][day];
  else rec.cells[staffId][day] = code;
  Object.assign(rec, await saveRec('schedule', rec));
}
function openCellSheet(staffId, dateS) {
  const c = cellOf(staffId, dateS);
  openSheet(`
    <div class="flex items-center justify-between">
      <div><div class="text-sm font-extrabold text-white">${esc(staffName(staffId))}</div><div class="text-[11px] text-slate-400">${dayLabel(dateS)}</div></div>
      <button onclick="closeSheet()" class="w-8 h-8 rounded-xl bg-slate-800 text-slate-400">✕</button>
    </div>
    <div class="grid grid-cols-2 gap-2">
      ${Object.entries(CELL)
        .map(([k, v]) => `<button onclick="pickCell('${staffId}','${dateS}','${k}')" class="h-12 rounded-xl ${v.cls} font-extrabold text-sm ${c === k ? 'ring-2 ring-amber-400' : ''}">${v.label}</button>`)
        .join('')}
      <button onclick="pickCell('${staffId}','${dateS}','')" class="h-12 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs">↺ Как в шаблоне</button>
    </div>`);
}
async function pickCell(staffId, dateS, code) {
  await setCell(staffId, dateS, code);
  closeSheet();
  render();
}
async function resetMonthOverrides() {
  const mk = curMonth();
  if (!confirm(`Сбросить ручные правки за ${monthTitle(mk)} и заполнить по шаблонам сотрудников?`)) return;
  const rec = scheduleRec(mk);
  rec.cells = {};
  Object.assign(rec, await saveRec('schedule', rec));
  showToast('График заполнен по шаблонам', '↺');
  render();
}
async function togglePublish() {
  const mk = curMonth();
  const rec = scheduleRec(mk);
  if (rec.status !== 'published') {
    const w = Object.keys(staffingWarnings(mk)).length;
    if (w && !confirm(`В ${w} дн. не хватает людей по минимальному составу. Всё равно опубликовать?`)) return;
  }
  rec.status = rec.status === 'published' ? 'draft' : 'published';
  rec.publishedAt = new Date().toISOString();
  rec.publishedBy = state.currentUser.id;
  Object.assign(rec, await saveRec('schedule', rec));
  if (rec.status === 'published') await emitEvent('schedule_published', null, monthTitle(mk));
  showToast(rec.status === 'published' ? 'График опубликован — сотрудники его видят' : 'График снят с публикации', '📅');
  render();
}
function openStaffingSheet() {
  const min = team.settings.minStaff || {};
  openSheet(`
    <div class="flex items-center justify-between"><h3 class="text-base font-extrabold text-white">Минимальный состав в смену</h3><button onclick="closeSheet()" class="w-8 h-8 rounded-xl bg-slate-800 text-slate-400">✕</button></div>
    <div class="text-[11px] text-slate-400">Если в какой-то день людей меньше — график подсветит этот день красным.</div>
    <div class="grid grid-cols-2 gap-3">
      ${['advisor', 'mechanic', 'staff'].map((r) => `<div>${labelHtml(ROLE_LABELS[r])}<input id="min-${r}" type="number" min="0" max="20" value="${min[r] || 0}" class="${fieldCls}" /></div>`).join('')}
    </div>
    <button onclick="saveStaffing()" class="w-full h-12 rounded-2xl bg-amber-500 text-slate-950 font-extrabold text-sm">Сохранить</button>`);
}
async function saveStaffing() {
  const minStaff = {};
  ['advisor', 'mechanic', 'staff'].forEach((r) => {
    const n = Number(val('min-' + r)) || 0;
    if (n > 0) minStaff[r] = n;
  });
  team.settings = await Store.setSetting('team', { ...team.settings, minStaff });
  closeSheet();
  render();
}

// ----- Заявки: выходной / отпуск / подмена -----
function openRequestSheet(kind) {
  const t = todayStr();
  if (kind === 'cover') {
    openSheet(`
      <div class="flex items-center justify-between"><h3 class="text-base font-extrabold text-white">🔁 Найти подмену</h3><button onclick="closeSheet()" class="w-8 h-8 rounded-xl bg-slate-800 text-slate-400">✕</button></div>
      <div class="text-[11px] text-slate-400">Коллега выходит вместо вас. Сначала соглашается он, потом одобряет руководитель.</div>
      <div>${labelHtml('Дата моей смены')}<input id="rq-from" type="date" value="${t}" class="${fieldCls}" /></div>
      <div>${labelHtml('Кто выйдет вместо меня')}<select id="rq-with" class="${fieldCls}">${staffOptions('', (s) => s.id !== state.currentUser.id && s.role === state.currentUser.role, 'Выберите коллегу')}${staffOptions('', (s) => s.id !== state.currentUser.id && s.role !== state.currentUser.role)}</select></div>
      <div>${labelHtml('Комментарий')}<input id="rq-comment" class="${fieldCls}" placeholder="Например: семейные обстоятельства" /></div>
      <button onclick="submitRequest('cover')" class="w-full h-12 rounded-2xl bg-amber-500 text-slate-950 font-extrabold text-sm">Отправить коллеге</button>`);
    return;
  }
  openSheet(`
    <div class="flex items-center justify-between"><h3 class="text-base font-extrabold text-white">🙋 Выходной / отпуск</h3><button onclick="closeSheet()" class="w-8 h-8 rounded-xl bg-slate-800 text-slate-400">✕</button></div>
    <div>${labelHtml('Что нужно')}<select id="rq-code" class="${fieldCls}"><option value="D">Отгул</option><option value="O">Выходной</option><option value="V">Отпуск</option><option value="S">Больничный</option></select></div>
    <div class="grid grid-cols-2 gap-2">
      <div>${labelHtml('С')}<input id="rq-from" type="date" value="${t}" class="${fieldCls}" /></div>
      <div>${labelHtml('По')}<input id="rq-to" type="date" value="${t}" class="${fieldCls}" /></div>
    </div>
    <div>${labelHtml('Комментарий')}<input id="rq-comment" class="${fieldCls}" placeholder="Причина (по желанию)" /></div>
    <button onclick="submitRequest('off')" class="w-full h-12 rounded-2xl bg-amber-500 text-slate-950 font-extrabold text-sm">Отправить руководителю</button>`);
}
async function submitRequest(kind) {
  const from = val('rq-from');
  if (!from) return showToast('Укажите дату', '⚠️');
  const rec = { kind, staffId: state.currentUser.id, from, comment: val('rq-comment'), createdAt: new Date().toISOString() };
  if (kind === 'cover') {
    rec.withId = val('rq-with');
    if (!rec.withId) return showToast('Выберите коллегу', '⚠️');
    if (cellOf(rec.staffId, from) !== 'W') return showToast('В этот день у вас нет смены по графику', '⚠️');
    rec.to = from;
    rec.code = 'O';
    rec.status = 'awaiting_colleague';
  } else {
    rec.to = val('rq-to') || from;
    if (rec.to < from) return showToast('Дата «по» раньше даты «с»', '⚠️');
    rec.code = val('rq-code');
    rec.status = 'pending';
  }
  team.requests.push(await saveRec('request', rec));
  await emitEvent('request_created', null, `${state.currentUser.name}: ${requestText(rec)}`);
  closeSheet();
  showToast(kind === 'cover' ? 'Заявка отправлена коллеге' : 'Заявка отправлена руководителю', '📨');
  ui.schedTab = 'req';
  render();
}
function requestText(r) {
  const period = r.from === r.to ? dayLabel(r.from) : `${dayLabel(r.from)} — ${dayLabel(r.to)}`;
  if (r.kind === 'cover') return `подмена ${period}: выйдет ${staffName(r.withId)}`;
  return `${CELL[r.code]?.label.toLowerCase()} ${period}`;
}
const REQ_STATUS = {
  awaiting_colleague: ['ждёт коллегу', 'bg-purple-500/15 text-purple-300'],
  pending: ['на рассмотрении', 'bg-amber-500/15 text-amber-300'],
  approved: ['одобрено', 'bg-emerald-500/15 text-emerald-300'],
  rejected: ['отклонено', 'bg-rose-500/15 text-rose-300'],
};
function renderRequests() {
  const u = state.currentUser;
  const mgr = canManageTeam();
  const list = team.requests
    .filter((r) => mgr || r.staffId === u.id || r.withId === u.id)
    .sort((a, b) => (a.status === 'pending' || a.status === 'awaiting_colleague' ? -1 : 1) - (b.status === 'pending' || b.status === 'awaiting_colleague' ? -1 : 1) || b.createdAt.localeCompare(a.createdAt));
  if (!list.length) return card('<div class="text-center text-xs text-slate-400 py-6">Заявок нет</div>');
  return list
    .map((r) => {
      const [stLabel, stCls] = REQ_STATUS[r.status] || ['', ''];
      let actions = '';
      if (r.status === 'awaiting_colleague' && r.withId === u.id) {
        actions = `<div class="grid grid-cols-2 gap-2 mt-2.5">
          <button onclick="colleagueAnswer('${r.id}', false)" class="h-10 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 font-bold text-xs">Не могу</button>
          <button onclick="colleagueAnswer('${r.id}', true)" class="h-10 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs">Выйду</button></div>`;
      } else if (r.status === 'pending' && mgr) {
        actions = `<div class="grid grid-cols-2 gap-2 mt-2.5">
          <button onclick="decideRequest('${r.id}', false)" class="h-10 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 font-bold text-xs">Отклонить</button>
          <button onclick="decideRequest('${r.id}', true)" class="h-10 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs">Одобрить</button></div>`;
      }
      return card(`
        <div class="flex items-start gap-2.5">
          ${avatar(r.staffId)}
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-2"><span class="text-xs font-extrabold text-white truncate">${esc(staffName(r.staffId))}</span><span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${stCls}">${stLabel}</span></div>
            <div class="text-[12px] text-slate-200 mt-0.5">${esc(requestText(r))}</div>
            ${r.comment ? `<div class="text-[11px] text-slate-400 mt-0.5">«${esc(r.comment)}»</div>` : ''}
            ${r.decidedBy ? `<div class="text-[10px] text-slate-500 mt-1">${esc(staffName(r.decidedBy))} · ${esc(fmtDate(r.decidedAt))}</div>` : ''}
          </div>
        </div>${actions}`);
    })
    .join('');
}
async function colleagueAnswer(id, yes) {
  const r = team.requests.find((x) => x.id === id);
  if (!r) return;
  r.status = yes ? 'pending' : 'rejected';
  if (!yes) {
    r.decidedBy = state.currentUser.id;
    r.decidedAt = new Date().toISOString();
  }
  Object.assign(r, await saveRec('request', r));
  showToast(yes ? 'Спасибо! Заявка ушла руководителю' : 'Вы отказались от подмены', yes ? '🤝' : '↩️');
  render();
}
async function decideRequest(id, approve) {
  const r = team.requests.find((x) => x.id === id);
  if (!r) return;
  r.status = approve ? 'approved' : 'rejected';
  r.decidedBy = state.currentUser.id;
  r.decidedAt = new Date().toISOString();
  if (approve) {
    for (let d = parseYmd(r.from); ymd(d) <= r.to; d.setDate(d.getDate() + 1)) {
      await setCell(r.staffId, ymd(d), r.code);
      if (r.kind === 'cover') await setCell(r.withId, ymd(d), 'W');
    }
  }
  Object.assign(r, await saveRec('request', r));
  await emitEvent('request_decided', null, `${approve ? 'Одобрено' : 'Отклонено'}: ${staffName(r.staffId)} — ${requestText(r)}`);
  showToast(approve ? 'Одобрено, график обновлён' : 'Заявка отклонена', approve ? '✅' : '⛔');
  render();
}

// =========================================================================
// ЗАДАЧИ
// =========================================================================
function setTaskTab(t) {
  ui.taskTab = t;
  render();
}
const isTaskOverdue = (t) => t.status === 'open' && t.due && new Date(t.due) < new Date();
function myOpenTasksCount() {
  const u = state.currentUser;
  return u ? team.tasks.filter((t) => t.status === 'open' && t.assigneeId === u.id).length : 0;
}
function renderTasks() {
  const u = state.currentUser;
  const mgr = canManageTeam();
  if (!ui.taskTab) ui.taskTab = mgr ? 'all' : 'mine';
  const tabs = [['mine', `Мне · ${myOpenTasksCount()}`], ['given', 'Поручил']];
  if (mgr) tabs.push(['all', 'Все']);
  tabs.push(['done', 'Готово']);
  let list = team.tasks;
  if (ui.taskTab === 'mine') list = list.filter((t) => t.assigneeId === u.id && t.status === 'open');
  else if (ui.taskTab === 'given') list = list.filter((t) => t.createdById === u.id && t.status === 'open');
  else if (ui.taskTab === 'all') list = list.filter((t) => t.status === 'open');
  else list = list.filter((t) => t.status !== 'open' && (mgr || t.assigneeId === u.id || t.createdById === u.id));
  list = [...list].sort((a, b) =>
    ui.taskTab === 'done' ? (b.doneAt || '').localeCompare(a.doneAt || '') : (b.priority === 'high') - (a.priority === 'high') || (a.due || '9').localeCompare(b.due || '9')
  );
  const overdue = team.tasks.filter(isTaskOverdue).length;
  return `<div class="p-4 space-y-4">
    ${pageHeader('Задачи', overdue ? `<span class="text-rose-400 font-bold">просрочено: ${overdue}</span>` : 'поручения и напоминания', `<button onclick="openTaskForm()" class="h-10 px-3.5 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs">＋ Задача</button>`)}
    ${segTabs(tabs, ui.taskTab, 'setTaskTab')}
    <div class="space-y-2.5">${list.map(taskCardHtml).join('') || card('<div class="text-center text-xs text-slate-400 py-6">Здесь пусто 👌</div>')}</div>
  </div>`;
}
function taskCardHtml(t) {
  const o = t.orderId ? findOrder(t.orderId) : null;
  const overdue = isTaskOverdue(t);
  return `<button onclick="openTaskSheet('${t.id}')" class="w-full text-left bg-slate-900 border ${overdue ? 'border-rose-500/50' : t.priority === 'high' ? 'border-amber-500/50' : 'border-slate-800'} rounded-2xl p-3.5 active:scale-[0.99] transition">
    <div class="flex items-start gap-3">
      <span class="mt-0.5 w-5 h-5 rounded-md shrink-0 flex items-center justify-center text-[11px] font-black ${t.status === 'done' ? 'bg-emerald-500 text-slate-950' : t.status === 'cancelled' ? 'bg-slate-700 text-slate-400' : 'border-2 border-slate-600'}">${t.status === 'done' ? '✓' : t.status === 'cancelled' ? '✕' : ''}</span>
      <div class="flex-1 min-w-0">
        <div class="text-[13px] font-bold ${t.status === 'open' ? 'text-white' : 'text-slate-400 line-through'} leading-snug">${t.priority === 'high' ? '🔥 ' : ''}${esc(t.title)}</div>
        <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[10.5px] text-slate-400">
          <span>👤 ${esc(staffName(t.assigneeId))}</span>
          ${t.due ? `<span class="${overdue ? 'text-rose-400 font-bold' : ''}">⏱ ${esc(fmtDate(t.due))}</span>` : ''}
          ${o ? `<span class="font-mono text-amber-300">🚗 ${esc(o.plate)}</span>` : ''}
          ${t.repeat && t.repeat !== 'none' ? `<span>🔁 ${TASK_REPEAT[t.repeat]}</span>` : ''}
          ${t.donePhoto ? '<span>📷</span>' : ''}
        </div>
      </div>
    </div>
  </button>`;
}
function openTaskForm(orderId = '') {
  const due = new Date();
  due.setHours(18, 0, 0, 0);
  if (due < new Date()) due.setDate(due.getDate() + 1);
  const cars = state.orders.filter((o) => o.status !== 'released');
  openSheet(`
    <div class="flex items-center justify-between"><h3 class="text-base font-extrabold text-white">Новая задача</h3><button onclick="closeSheet()" class="w-8 h-8 rounded-xl bg-slate-800 text-slate-400">✕</button></div>
    <div>${labelHtml('Что сделать *')}<input id="tk-title" class="${fieldCls}" placeholder="Например: заказать колодки на Camry" /></div>
    <div>${labelHtml('Подробности')}<textarea id="tk-details" rows="2" class="${fieldCls} h-auto py-2" placeholder="По желанию"></textarea></div>
    <div>${labelHtml('Исполнитель *')}<select id="tk-assignee" class="${fieldCls}">${staffOptions(state.currentUser.id)}</select></div>
    <div class="grid grid-cols-2 gap-2">
      <div>${labelHtml('Срок')}<input id="tk-due" type="datetime-local" value="${toLocalInput(due)}" class="${fieldCls} text-xs" /></div>
      <div>${labelHtml('Повтор')}<select id="tk-repeat" class="${fieldCls}">${Object.entries(TASK_REPEAT).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
    </div>
    <div>${labelHtml('Автомобиль')}<select id="tk-order" class="${fieldCls}"><option value="">— не привязывать —</option>${cars
      .map((o) => `<option value="${o.id}" ${o.id === orderId ? 'selected' : ''}>${esc(o.plate)} · ${esc(o.carModel)}</option>`)
      .join('')}</select></div>
    <label class="flex items-center gap-2.5 text-sm text-slate-200"><input id="tk-high" type="checkbox" class="w-5 h-5 accent-amber-500" /> 🔥 Срочно</label>
    <button onclick="submitTask()" class="w-full h-12 rounded-2xl bg-amber-500 text-slate-950 font-extrabold text-sm">Поставить задачу</button>`);
  setTimeout(() => document.getElementById('tk-title')?.focus(), 50);
}
async function submitTask() {
  const title = val('tk-title');
  if (!title) return showToast('Напишите, что нужно сделать', '⚠️');
  const dueRaw = val('tk-due');
  const t = {
    title,
    details: val('tk-details'),
    assigneeId: val('tk-assignee'),
    createdById: state.currentUser.id,
    due: dueRaw ? new Date(dueRaw).toISOString() : '',
    repeat: val('tk-repeat') || 'none',
    orderId: val('tk-order'),
    priority: document.getElementById('tk-high')?.checked ? 'high' : 'normal',
    status: 'open',
    createdAt: new Date().toISOString(),
  };
  team.tasks.push(await saveRec('task', t));
  if (t.assigneeId !== state.currentUser.id) await emitEvent('task_assigned', t.orderId ? findOrder(t.orderId) : null, `${staffName(t.assigneeId)}: ${title}`);
  closeSheet();
  showToast(t.assigneeId === state.currentUser.id ? 'Задача добавлена' : `Задача поставлена: ${staffName(t.assigneeId)}`, '📌');
  render();
}
function openTaskSheet(id) {
  const t = team.tasks.find((x) => x.id === id);
  if (!t) return;
  const u = state.currentUser;
  const o = t.orderId ? findOrder(t.orderId) : null;
  const canDo = t.status === 'open' && (t.assigneeId === u.id || canManageTeam() || t.createdById === u.id);
  const canCancel = t.status === 'open' && (t.createdById === u.id || canManageTeam());
  openSheet(`
    <div class="flex items-start justify-between gap-2">
      <h3 class="text-base font-extrabold text-white leading-snug">${t.priority === 'high' ? '🔥 ' : ''}${esc(t.title)}</h3>
      <button onclick="closeSheet()" class="w-8 h-8 rounded-xl bg-slate-800 text-slate-400 shrink-0">✕</button>
    </div>
    ${t.details ? `<div class="text-sm text-slate-300 whitespace-pre-line">${esc(t.details)}</div>` : ''}
    <div class="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-1.5 text-xs">
      <div class="flex justify-between"><span class="text-slate-400">Исполнитель</span><b class="text-white">${esc(staffName(t.assigneeId))}</b></div>
      <div class="flex justify-between"><span class="text-slate-400">Поставил</span><b class="text-white">${esc(staffName(t.createdById))}</b></div>
      ${t.due ? `<div class="flex justify-between"><span class="text-slate-400">Срок</span><b class="${isTaskOverdue(t) ? 'text-rose-400' : 'text-white'}">${esc(fmtDate(t.due))}</b></div>` : ''}
      ${t.repeat && t.repeat !== 'none' ? `<div class="flex justify-between"><span class="text-slate-400">Повтор</span><b class="text-white">${TASK_REPEAT[t.repeat]}</b></div>` : ''}
      ${o ? `<div class="flex justify-between"><span class="text-slate-400">Автомобиль</span><button onclick="closeSheet(); navigateTo('report','${o.id}')" class="font-bold text-amber-300">${esc(o.plate)} · ${esc(o.carModel)} →</button></div>` : ''}
      ${t.doneAt ? `<div class="flex justify-between"><span class="text-slate-400">${t.status === 'done' ? 'Выполнено' : 'Отменено'}</span><b class="text-white">${esc(fmtDate(t.doneAt))} · ${esc(staffName(t.doneById))}</b></div>` : ''}
    </div>
    ${t.doneComment ? `<div class="text-xs text-slate-300"><span class="text-slate-500">Комментарий:</span> ${esc(t.doneComment)}</div>` : ''}
    ${t.donePhoto ? `<img src="${t.donePhoto}" class="w-full rounded-xl border border-slate-700" />` : ''}
    ${
      canDo
        ? `<div class="space-y-2 pt-1">
            <input id="tk-done-comment" class="${fieldCls}" placeholder="Комментарий к выполнению (по желанию)" />
            <label class="flex items-center justify-center gap-2 h-11 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer">
              📷 <span id="tk-photo-label">Фото-отчёт (по желанию)</span>
              <input type="file" accept="image/*" capture="environment" class="hidden" onchange="attachTaskPhoto(event, '${t.id}')" />
            </label>
            <button onclick="completeTask('${t.id}')" class="w-full h-12 rounded-2xl bg-emerald-500 text-slate-950 font-extrabold text-sm">✓ Выполнено</button>
          </div>`
        : ''
    }
    ${canCancel ? `<button onclick="cancelTask('${t.id}')" class="w-full h-10 rounded-2xl bg-slate-900 border border-slate-800 text-slate-400 font-bold text-xs">Отменить задачу</button>` : ''}`);
}
let pendingTaskPhoto = null;
async function attachTaskPhoto(event, id) {
  const file = event.target.files?.[0];
  if (!file) return;
  const t = team.tasks.find((x) => x.id === id);
  const o = t?.orderId ? findOrder(t.orderId) : null;
  pendingTaskPhoto = await processPhoto(file, `Задача: ${t?.title || ''}`.slice(0, 40), o?.plate || '');
  const l = document.getElementById('tk-photo-label');
  if (l) l.textContent = 'Фото прикреплено ✓';
}
async function completeTask(id) {
  const t = team.tasks.find((x) => x.id === id);
  if (!t) return;
  t.status = 'done';
  t.doneAt = new Date().toISOString();
  t.doneById = state.currentUser.id;
  t.doneComment = val('tk-done-comment');
  if (pendingTaskPhoto) t.donePhoto = pendingTaskPhoto;
  pendingTaskPhoto = null;
  Object.assign(t, await saveRec('task', t));
  // Повторяющаяся задача — сразу создаём следующую
  if (t.repeat && t.repeat !== 'none') {
    const next = new Date(t.due || Date.now());
    if (t.repeat === 'daily') next.setDate(next.getDate() + 1);
    if (t.repeat === 'weekly') next.setDate(next.getDate() + 7);
    if (t.repeat === 'monthly') next.setMonth(next.getMonth() + 1);
    const { id: _id, status, doneAt, doneById, doneComment, donePhoto, updatedAt, ...rest } = t;
    team.tasks.push(await saveRec('task', { ...rest, due: next.toISOString(), status: 'open', createdAt: new Date().toISOString() }));
  }
  if (t.createdById !== state.currentUser.id || canManageTeam()) await emitEvent('task_done', t.orderId ? findOrder(t.orderId) : null, `${state.currentUser.name}: ${t.title}`);
  closeSheet();
  showToast('Задача выполнена', '☑️');
  render();
}
async function cancelTask(id) {
  const t = team.tasks.find((x) => x.id === id);
  if (!t || !confirm('Отменить задачу?')) return;
  t.status = 'cancelled';
  t.doneAt = new Date().toISOString();
  t.doneById = state.currentUser.id;
  Object.assign(t, await saveRec('task', t));
  closeSheet();
  render();
}

// =========================================================================
// ПОСТЫ
// =========================================================================
function postState(postId) {
  const p = team.posts[postId];
  if (!p || !p.orderId) return null;
  const o = findOrder(p.orderId);
  if (!o || o.status === 'released') return null; // авто выдано — пост свободен
  return { ...p, order: o };
}
function renderPosts() {
  const u = state.currentUser;
  const posts = team.settings.posts || [];
  const busy = posts.filter((p) => postState(p.id)).length;
  const mine = posts.filter((p) => postState(p.id)?.mechanicId === u.id);
  return `<div class="p-4 space-y-4">
    ${pageHeader('Посты', `занято <b class="text-white">${busy}</b> из ${posts.length}`, canManageTeam() ? `<button onclick="openPostsSettings()" class="h-10 px-3 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 font-bold text-xs">⚙️</button>` : '')}
    <div class="h-2 rounded-full bg-slate-800 overflow-hidden"><div class="h-full bg-gradient-to-r from-amber-500 to-orange-500" style="width: ${posts.length ? (busy / posts.length) * 100 : 0}%"></div></div>
    ${u.role === 'mechanic' ? myShiftCardHtml() : ''}
    ${mine.length ? `<div class="text-[11px] font-bold text-amber-300 uppercase tracking-wider">Мои машины · ${mine.length}</div>` : ''}
    <div class="space-y-2.5">${[...mine, ...posts.filter((p) => !mine.includes(p))].map(postCardHtml).join('')}</div>
  </div>`;
}
function postCardHtml(p) {
  const st = postState(p.id);
  const u = state.currentUser;
  if (!st) {
    return `<div class="bg-slate-900/60 border border-dashed border-slate-700 rounded-2xl p-3.5 flex items-center justify-between gap-3">
      <div><div class="text-xs font-extrabold text-slate-300">${esc(p.name)}</div><div class="text-[11px] text-emerald-400 mt-0.5">● свободен</div></div>
      ${canDispatch() ? `<button onclick="openAssignPost('${p.id}')" class="h-9 px-3 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-[11px]">＋ Поставить авто</button>` : ''}
    </div>`;
  }
  const o = st.order;
  const mineCls = st.mechanicId === u.id ? 'border-amber-500/60' : 'border-slate-800';
  const canFinish = st.mechanicId === u.id || canDispatch();
  return `<div class="bg-slate-900 border ${mineCls} rounded-2xl p-3.5 space-y-2.5">
    <div class="flex items-center justify-between gap-2">
      <span class="text-[11px] font-extrabold text-slate-400">${esc(p.name)}</span>
      ${statusBadge(o.status)}
    </div>
    <button onclick="navigateTo('report','${o.id}')" class="w-full flex items-center justify-between gap-3 text-left">
      <div class="min-w-0"><div class="text-sm font-extrabold text-white truncate">${esc(o.carModel)}</div><div class="text-[11px] text-slate-400 truncate">${esc(o.complaint || '')}</div></div>
      <span class="shrink-0 bg-white text-slate-950 font-mono font-extrabold text-[11px] px-2 py-1 rounded-lg border-2 border-slate-300">${esc(o.plate)}</span>
    </button>
    <div class="flex items-center gap-2 text-[11px] text-slate-300">
      ${st.mechanicId ? `${avatar(st.mechanicId, 'w-6 h-6 text-[9px]')}<span class="flex-1">${esc(staffName(st.mechanicId))}</span>` : '<span class="flex-1 text-slate-500">механик не назначен</span>'}
      <span class="text-slate-500">⏱ ${esc(fmtDuration(Date.now() - new Date(st.since)))}</span>
    </div>
    <div class="grid grid-cols-3 gap-1.5">
      ${canDispatch() ? `<button onclick="openAssignPost('${p.id}')" class="h-9 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 font-bold text-[10.5px]">Механик</button>` : '<span></span>'}
      ${canDispatch() ? `<button onclick="freePost('${p.id}', false)" class="h-9 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 font-bold text-[10.5px]">Снять</button>` : '<span></span>'}
      ${canFinish ? `<button onclick="freePost('${p.id}', true)" class="h-9 rounded-xl bg-teal-500 text-slate-950 font-extrabold text-[10.5px]">✓ Готово</button>` : ''}
    </div>
  </div>`;
}
function openAssignPost(postId) {
  const p = (team.settings.posts || []).find((x) => x.id === postId);
  const st = postState(postId);
  const busyOrders = new Set((team.settings.posts || []).map((x) => postState(x.id)?.orderId).filter(Boolean));
  const cars = state.orders.filter((o) => o.status !== 'released' && (!busyOrders.has(o.id) || o.id === st?.orderId));
  const onShift = new Set(onShiftToday().map((s) => s.id));
  const mechs = sortedStaff().filter((s) => s.role === 'mechanic');
  openSheet(`
    <div class="flex items-center justify-between"><h3 class="text-base font-extrabold text-white">${esc(p?.name || 'Пост')}</h3><button onclick="closeSheet()" class="w-8 h-8 rounded-xl bg-slate-800 text-slate-400">✕</button></div>
    <div>${labelHtml('Автомобиль')}<select id="ps-order" class="${fieldCls}">${cars.map((o) => `<option value="${o.id}" ${o.id === st?.orderId ? 'selected' : ''}>${esc(o.plate)} · ${esc(o.carModel)} · ${esc(STATUSES[o.status]?.label || '')}</option>`).join('') || '<option value="">Нет машин в техцентре</option>'}</select></div>
    <div>${labelHtml('Механик')}<select id="ps-mech" class="${fieldCls}"><option value="">— не назначен —</option>${mechs
      .map((s) => `<option value="${s.id}" ${s.id === st?.mechanicId ? 'selected' : ''}>${esc(s.name)}${onShift.has(s.id) ? ' · на смене' : ' · не по графику'}</option>`)
      .join('')}</select></div>
    <div class="text-[11px] text-slate-400">Статус акта «Принят» сменится на «В работе» автоматически.</div>
    <button onclick="assignPost('${postId}')" class="w-full h-12 rounded-2xl bg-amber-500 text-slate-950 font-extrabold text-sm">Поставить на пост</button>`);
}
async function setOrderStatusQuiet(order, status) {
  if (!order || order.status === status || order.status === 'released') return;
  const prev = order.status;
  order.status = status;
  addHistory(order, 'status', { from: prev, to: status });
  if (await persistOrder(order)) await emitEvent('status_changed', order, `${STATUSES[prev]?.label} → ${STATUSES[status].label}`);
}
async function assignPost(postId) {
  const orderId = val('ps-order');
  if (!orderId) return showToast('Выберите автомобиль', '⚠️');
  const mechanicId = val('ps-mech');
  const prev = postState(postId);
  const rec = { id: postId, orderId, mechanicId, since: prev && prev.orderId === orderId ? prev.since : new Date().toISOString() };
  team.posts[postId] = await saveRec('post', rec);
  const o = findOrder(orderId);
  if (o?.status === 'accepted') await setOrderStatusQuiet(o, 'in_work');
  await emitEvent('post_assigned', o, `${(team.settings.posts.find((x) => x.id === postId) || {}).name}${mechanicId ? ' · ' + staffName(mechanicId) : ''}`);
  closeSheet();
  showToast('Автомобиль на посту', '🔧');
  render();
}
async function freePost(postId, done) {
  const st = postState(postId);
  if (!st) return;
  if (done && !confirm(`Работы по ${st.order.plate} закончены? Статус станет «Готов к выдаче».`)) return;
  if (!done && !confirm('Снять автомобиль с поста?')) return;
  team.posts[postId] = await saveRec('post', { id: postId, orderId: '', mechanicId: '', since: '' });
  if (done) await setOrderStatusQuiet(st.order, 'ready');
  await emitEvent('post_freed', st.order, `${(team.settings.posts.find((x) => x.id === postId) || {}).name}${done ? ' · работы закончены' : ''}`);
  showToast(done ? 'Готово! Авто ждёт выдачи' : 'Пост освобождён', done ? '✅' : '🅿️');
  render();
}
function openPostsSettings() {
  openSheet(`
    <div class="flex items-center justify-between"><h3 class="text-base font-extrabold text-white">Посты техцентра</h3><button onclick="closeSheet()" class="w-8 h-8 rounded-xl bg-slate-800 text-slate-400">✕</button></div>
    <div class="text-[11px] text-slate-400">Каждый пост — с новой строки.</div>
    <textarea id="posts-list" rows="7" class="${fieldCls} h-auto py-2">${esc((team.settings.posts || []).map((p) => p.name).join('\n'))}</textarea>
    <button onclick="savePostsSettings()" class="w-full h-12 rounded-2xl bg-amber-500 text-slate-950 font-extrabold text-sm">Сохранить</button>`);
}
async function savePostsSettings() {
  const names = val('posts-list').split('\n').map((s) => s.trim()).filter(Boolean);
  if (!names.length) return showToast('Нужен хотя бы один пост', '⚠️');
  const old = team.settings.posts || [];
  const posts = names.map((name, i) => ({ id: old[i]?.id || 'p' + (Date.now() + i).toString(36), name }));
  team.settings = await Store.setSetting('team', { ...team.settings, posts });
  closeSheet();
  render();
}

// =========================================================================
// ТАБЕЛЬ
// =========================================================================
function renderTimesheet() {
  const mk = curMonth();
  const mgr = canManageTeam();
  if (!mgr || ui.tsStaff) return renderTimesheetPerson(mgr ? ui.tsStaff : state.currentUser.id, mk);
  const rows = sortedStaff()
    .map((s) => {
      const att = monthAttendance(s.id, mk);
      const late = att.filter((a) => lateMinutes(a) > 0);
      const abs = absences(s.id, mk);
      const hours = att.reduce((sum, a) => sum + hoursOf(a), 0);
      return `<button onclick="openTimesheetPerson('${s.id}')" class="w-full text-left bg-slate-900 border border-slate-800 rounded-2xl p-3 flex items-center gap-3">
        ${avatar(s.id)}
        <div class="flex-1 min-w-0">
          <div class="text-xs font-extrabold text-white truncate">${esc(s.name)}</div>
          <div class="text-[10.5px] text-slate-400">${att.length} из ${plannedShifts(s.id, mk)} смен · ${fmtHours(hours)}</div>
        </div>
        <div class="text-right text-[10.5px] leading-tight">
          ${late.length ? `<div class="text-amber-300 font-bold">⏰ ${late.length}</div>` : ''}
          ${abs.length ? `<div class="text-rose-400 font-bold">✕ ${abs.length}</div>` : ''}
          ${!late.length && !abs.length ? '<div class="text-emerald-400 font-bold">✓</div>' : ''}
        </div>
      </button>`;
    })
    .join('');
  return `<div class="p-4 space-y-4">
    ${pageHeader('Табель', 'приход и уход по отметкам', monthSwitcher('changeMonth'))}
    <div class="flex gap-3 text-[10.5px] text-slate-400 px-1"><span>⏰ опоздания</span><span>✕ не вышел по графику</span></div>
    <div class="space-y-2">${rows}</div>
    <button onclick="exportTimesheetCsv()" class="w-full h-11 rounded-2xl bg-slate-900 border border-slate-700 text-slate-200 font-bold text-xs">⬇️ Табель в Excel (CSV)</button>
    ${DEMO ? '<div class="text-[11px] text-slate-500 text-center">В боевой версии отметка — по QR-коду на стене и только из офисного Wi-Fi</div>' : ''}
  </div>`;
}
function openTimesheetPerson(id) {
  ui.tsStaff = id;
  render();
}
function renderTimesheetPerson(staffId, mk) {
  const mgr = canManageTeam();
  const today = todayStr();
  let rows = '';
  for (let d = 1; d <= daysIn(mk); d++) {
    const ds = dateIn(mk, d);
    const c = cellOf(staffId, ds);
    const a = attOf(staffId, ds);
    if (c !== 'W' && !a?.in) continue;
    const late = lateMinutes(a);
    const missed = c === 'W' && !a?.in && ds < today;
    const future = ds > today;
    rows += `<div class="flex items-center gap-3 py-2 border-b border-slate-800/80 text-xs">
      <div class="w-20 shrink-0 ${ds === today ? 'text-amber-300 font-bold' : 'text-slate-300'}">${WD[parseYmd(ds).getDay()]}, ${d}</div>
      <div class="flex-1">${
        a?.in
          ? `<b class="text-white">${hm(a.in)}–${a.out ? hm(a.out) : ds === today ? 'сейчас' : '<span class="text-amber-300">не закрыта</span>'}</b>${late ? ` <span class="text-amber-300">+${late} мин</span>` : ''}${a.note ? ` <span class="text-slate-500">· ${esc(a.note)}</span>` : ''}`
          : missed
          ? '<span class="text-rose-400 font-bold">не вышел</span>'
          : future
          ? '<span class="text-slate-600">по графику</span>'
          : '<span class="text-slate-500">—</span>'
      }</div>
      <div class="w-12 text-right text-slate-400">${a?.in ? fmtHours(hoursOf(a)) : ''}</div>
      ${mgr && !future ? `<button onclick="openAttEdit('${staffId}','${ds}')" class="w-7 h-7 rounded-lg bg-slate-800 text-slate-400 text-[11px]">✎</button>` : ''}
    </div>`;
  }
  const att = monthAttendance(staffId, mk);
  const hours = att.reduce((s, a) => s + hoursOf(a), 0);
  return `<div class="p-4 space-y-4">
    ${mgr ? `<button onclick="openTimesheetPerson(null)" class="h-9 px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300">← Все сотрудники</button>` : ''}
    ${pageHeader(mgr ? esc(staffName(staffId)) : 'Мой табель', `${att.length} из ${plannedShifts(staffId, mk)} смен · ${fmtHours(hours)}`, monthSwitcher('changeMonth'))}
    ${card(rows || '<div class="text-center text-xs text-slate-400 py-6">Нет смен в этом месяце</div>', 'py-1')}
  </div>`;
}
function openAttEdit(staffId, ds) {
  const a = attOf(staffId, ds) || {};
  const prof = profileOf(staffId);
  const t = (iso, def) => (iso ? hm(iso) : def);
  openSheet(`
    <div class="flex items-center justify-between"><div><h3 class="text-base font-extrabold text-white">Исправить отметку</h3><div class="text-[11px] text-slate-400">${esc(staffName(staffId))} · ${dayLabel(ds)}</div></div><button onclick="closeSheet()" class="w-8 h-8 rounded-xl bg-slate-800 text-slate-400">✕</button></div>
    <div class="grid grid-cols-2 gap-2">
      <div>${labelHtml('Пришёл')}<input id="at-in" type="time" value="${t(a.in, prof.schedule.start)}" class="${fieldCls}" /></div>
      <div>${labelHtml('Ушёл')}<input id="at-out" type="time" value="${t(a.out, prof.schedule.end)}" class="${fieldCls}" /></div>
    </div>
    <div>${labelHtml('Причина исправления *')}<input id="at-note" class="${fieldCls}" value="${esc(a.note || '')}" placeholder="Например: забыл отметиться" /></div>
    <div class="grid grid-cols-2 gap-2">
      ${a.in ? `<button onclick="saveAttEdit('${staffId}','${ds}', true)" class="h-12 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-300 font-bold text-xs">Удалить отметку</button>` : '<span></span>'}
      <button onclick="saveAttEdit('${staffId}','${ds}', false)" class="h-12 rounded-2xl bg-amber-500 text-slate-950 font-extrabold text-sm">Сохранить</button>
    </div>`);
}
async function saveAttEdit(staffId, ds, remove) {
  const note = val('at-note');
  if (!note) return showToast('Укажите причину исправления', '⚠️');
  const id = attId(staffId, ds);
  let a = attOf(staffId, ds);
  if (remove) {
    await Store.deleteRecord('attendance', id);
    team.attendance = team.attendance.filter((x) => x.id !== id);
  } else {
    const inT = val('at-in');
    const outT = val('at-out');
    if (!inT) return showToast('Укажите время прихода', '⚠️');
    const rec = { ...(a || {}), id, staffId, date: ds, in: atTime(ds, inT).toISOString(), out: outT ? atTime(ds, outT).toISOString() : '', note, editedBy: state.currentUser.id, editedAt: new Date().toISOString(), source: a?.source || 'manual' };
    const saved = await saveRec('attendance', rec);
    team.attendance = team.attendance.filter((x) => x.id !== id).concat(saved);
  }
  closeSheet();
  showToast('Табель исправлен', '✎');
  render();
}
function exportTimesheetCsv() {
  const mk = curMonth();
  const n = daysIn(mk);
  const head = ['Сотрудник', 'Должность', ...Array.from({ length: n }, (_, i) => String(i + 1)), 'Смен план', 'Смен факт', 'Часов', 'Опозданий', 'Пропусков'];
  const lines = [head];
  sortedStaff().forEach((s) => {
    const cells = Array.from({ length: n }, (_, i) => {
      const ds = dateIn(mk, i + 1);
      const a = attOf(s.id, ds);
      const c = cellOf(s.id, ds);
      return a?.in ? String(hoursOf(a)).replace('.', ',') : c === 'W' ? (ds < todayStr() ? 'НН' : '') : CELL[c].short || 'В';
    });
    const att = monthAttendance(s.id, mk);
    lines.push([s.name, s.position || '', ...cells, plannedShifts(s.id, mk), att.length, String(att.reduce((x, a) => x + hoursOf(a), 0)).replace('.', ','), att.filter((a) => lateMinutes(a)).length, absences(s.id, mk).length]);
  });
  downloadCsv(lines, `tabel-${mk}.csv`);
}
function downloadCsv(lines, filename) {
  const csv = '﻿' + lines.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), filename);
}

// =========================================================================
// ЗАРПЛАТА (расчёт для сотрудника и ведомость; не бухгалтерия)
// =========================================================================
const outputKey = (staffId, mk) => `${staffId}_${mk}`;
function payFor(staffId, mk) {
  const prof = profileOf(staffId);
  const pay = prof.pay;
  const planned = plannedShifts(staffId, mk);
  const att = monthAttendance(staffId, mk);
  const worked = att.length;
  const hours = att.reduce((s, a) => s + hoursOf(a), 0);
  let base = 0;
  let baseText = 'не задано';
  if (pay.type === 'salary') {
    base = planned ? (pay.salary * worked) / planned : 0;
    baseText = `оклад ${rub(pay.salary)} × ${worked}/${planned} смен`;
  } else if (pay.type === 'shift') {
    base = pay.shiftRate * worked;
    baseText = `${rub(pay.shiftRate)} × ${worked} смен`;
  } else if (pay.type === 'hourly') {
    base = pay.hourly * hours;
    baseText = `${rub(pay.hourly)} × ${fmtHours(hours)}`;
  }
  const output = Number(team.outputs[outputKey(staffId, mk)]?.amount || 0);
  const percentPart = (output * (Number(pay.percent) || 0)) / 100;
  const adj = team.adjustments.filter((a) => a.staffId === staffId && a.month === mk);
  const sum = (type) => adj.filter((a) => a.type === type).reduce((s, a) => s + Number(a.amount || 0), 0);
  const bonus = sum('bonus');
  const fine = sum('fine');
  const advance = sum('advance');
  const accrued = Math.round(base + percentPart + bonus - fine);
  return { prof, pay, planned, worked, hours, base: Math.round(base), baseText, output, percentPart: Math.round(percentPart), bonus, fine, advance, accrued, toPay: accrued - advance, adj };
}
function renderPayroll() {
  const mk = curMonth();
  const mgr = canManageTeam();
  if (!mgr) return renderMyPay(state.currentUser.id, mk);
  const closed = team.payrolls[mk]?.closed;
  const people = sortedStaff().map((s) => ({ s, p: payFor(s.id, mk) }));
  const total = people.reduce((x, r) => x + r.p.accrued, 0);
  const toPay = people.reduce((x, r) => x + r.p.toPay, 0);
  return `<div class="p-4 space-y-4">
    ${pageHeader('Зарплата', closed ? '<span class="text-emerald-400 font-bold">● ведомость закрыта</span>' : 'расчёт на сегодня, обновляется по табелю', monthSwitcher('changeMonth'))}
    <div class="grid grid-cols-2 gap-2">
      ${card(`<div class="text-[10px] text-slate-400">Начислено (ФОТ)</div><div class="text-lg font-extrabold text-white">${rub(total)}</div>`, 'p-3')}
      ${card(`<div class="text-[10px] text-slate-400">К выплате</div><div class="text-lg font-extrabold text-emerald-400">${rub(toPay)}</div>`, 'p-3')}
    </div>
    <div class="space-y-2">
      ${people
        .map(
          ({ s, p }) => `<button onclick="openPaySheet('${s.id}')" class="w-full text-left bg-slate-900 border border-slate-800 rounded-2xl p-3 flex items-center gap-3">
            ${avatar(s.id)}
            <div class="flex-1 min-w-0">
              <div class="text-xs font-extrabold text-white truncate">${esc(s.name)}</div>
              <div class="text-[10.5px] text-slate-400 truncate">${esc(p.pay.type === 'none' && !p.pay.percent ? 'условия оплаты не заданы' : p.baseText)}${p.pay.percent ? ` + ${p.pay.percent}% выработки` : ''}</div>
            </div>
            <div class="text-right"><div class="text-sm font-extrabold text-white">${rub(p.accrued)}</div>${p.advance ? `<div class="text-[10px] text-sky-300">аванс ${rub(p.advance)}</div>` : ''}</div>
          </button>`
        )
        .join('')}
    </div>
    <div class="grid grid-cols-2 gap-2">
      <button onclick="exportPayrollCsv()" class="h-11 rounded-2xl bg-slate-900 border border-slate-700 text-slate-200 font-bold text-xs">⬇️ Ведомость CSV</button>
      <button onclick="togglePayrollClosed()" class="h-11 rounded-2xl ${closed ? 'bg-slate-800 border border-slate-700 text-slate-300' : 'bg-emerald-500 text-slate-950'} font-extrabold text-xs">${closed ? 'Открыть ведомость' : '✓ Закрыть месяц'}</button>
    </div>
    <div class="text-[11px] text-slate-500 text-center leading-snug">Это расчёт для сотрудников и руководителя. Официальное начисление и налоги — в бухгалтерии. После интеграции с 1С выработка будет подтягиваться автоматически.</div>
  </div>`;
}
function payBreakdownHtml(p) {
  const line = (k, v, cls = 'text-white') => `<div class="flex justify-between gap-3 py-1.5 border-b border-slate-800/80 text-xs"><span class="text-slate-400">${k}</span><b class="${cls} text-right">${v}</b></div>`;
  return `
    ${line(`База: ${esc(p.baseText)}`, rub(p.base))}
    ${p.pay.percent ? line(`${p.pay.percent}% от выработки ${rub(p.output)}`, rub(p.percentPart)) : ''}
    ${p.bonus ? line('Премии', '+' + rub(p.bonus), 'text-emerald-300') : ''}
    ${p.fine ? line('Штрафы', '−' + rub(p.fine), 'text-rose-300') : ''}
    ${line('Начислено', rub(p.accrued), 'text-white text-sm')}
    ${p.advance ? line('Выдан аванс', '−' + rub(p.advance), 'text-sky-300') : ''}
    <div class="flex justify-between pt-2"><span class="text-sm font-extrabold text-white">К выплате</span><span class="text-lg font-extrabold text-emerald-400">${rub(p.toPay)}</span></div>`;
}
function adjListHtml(p, canDelete) {
  if (!p.adj.length) return '';
  return `<div class="space-y-1">${p.adj
    .sort((a, b) => (b.at || '').localeCompare(a.at || ''))
    .map((a) => {
      const [label, cls] = ADJ_TYPES[a.type] || ['', ''];
      return `<div class="flex items-center gap-2 text-[11px] py-1">
        <span class="${cls} font-bold w-14 shrink-0">${label}</span>
        <span class="flex-1 text-slate-300 truncate">${esc(a.comment || '')}</span>
        <b class="text-white">${rub(a.amount)}</b>
        ${canDelete ? `<button onclick="deleteAdj('${a.id}','${a.staffId}')" class="w-6 h-6 rounded-md bg-slate-800 text-slate-500">✕</button>` : ''}
      </div>`;
    })
    .join('')}</div>`;
}
function renderMyPay(staffId, mk) {
  const p = payFor(staffId, mk);
  const daysTotal = daysIn(mk);
  const dayNow = monthOf(new Date()) === mk ? new Date().getDate() : mk < monthOf(new Date()) ? daysTotal : 0;
  return `<div class="p-4 space-y-4">
    ${pageHeader('Моя зарплата', team.payrolls[mk]?.closed ? '<span class="text-emerald-400 font-bold">● месяц закрыт</span>' : 'расчёт на сегодня', monthSwitcher('changeMonth'))}
    <div class="bg-gradient-to-br from-emerald-500/20 to-slate-900 border border-emerald-500/40 rounded-3xl p-4">
      <div class="text-[11px] text-emerald-200/80">Начислено за ${monthTitle(mk).toLowerCase()}</div>
      <div class="text-3xl font-extrabold text-white mt-0.5">${rub(p.accrued)}</div>
      <div class="text-[11px] text-slate-300 mt-1">${p.worked} из ${p.planned} смен · ${fmtHours(p.hours)}</div>
      <div class="h-1.5 rounded-full bg-slate-800 mt-3 overflow-hidden"><div class="h-full bg-emerald-400" style="width: ${p.planned ? Math.min(100, (p.worked / p.planned) * 100) : 0}%"></div></div>
      <div class="text-[10px] text-slate-400 mt-1">прошло ${dayNow} из ${daysTotal} дней месяца</div>
    </div>
    ${card(payBreakdownHtml(p))}
    ${p.adj.length ? card(`<div class="text-xs font-extrabold text-white mb-1">Премии, штрафы, авансы</div>${adjListHtml(p, false)}`) : ''}
    <div class="text-[11px] text-slate-500 text-center">Вопросы по расчёту — к руководителю. Итог может измениться до закрытия месяца.</div>
  </div>`;
}
function openPaySheet(staffId) {
  const mk = curMonth();
  const p = payFor(staffId, mk);
  const closed = team.payrolls[mk]?.closed;
  openSheet(`
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-2.5 min-w-0">${avatar(staffId)}<div class="min-w-0"><div class="text-sm font-extrabold text-white truncate">${esc(staffName(staffId))}</div><div class="text-[11px] text-slate-400">${monthTitle(mk)} · ${p.worked}/${p.planned} смен · ${fmtHours(p.hours)}</div></div></div>
      <button onclick="closeSheet()" class="w-8 h-8 rounded-xl bg-slate-800 text-slate-400 shrink-0">✕</button>
    </div>
    <div class="bg-slate-950 border border-slate-800 rounded-xl p-3">${payBreakdownHtml(p)}</div>
    ${adjListHtml(p, !closed)}
    ${
      closed
        ? '<div class="text-[11px] text-slate-400 text-center">Ведомость закрыта — изменения недоступны</div>'
        : `${
            p.pay.percent
              ? `<div class="flex gap-2 items-end"><div class="flex-1">${labelHtml(`Выработка за месяц, ₽ (для ${p.pay.percent}%)`)}<input id="pay-output" type="number" inputmode="numeric" value="${p.output || ''}" class="${fieldCls}" /></div>
                 <button onclick="saveOutput('${staffId}')" class="h-11 px-3 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs">OK</button></div>`
              : ''
          }
          <div class="grid grid-cols-3 gap-1.5">
            ${Object.entries(ADJ_TYPES).map(([k, [l]]) => `<button id="adj-${k}" onclick="pickAdjType('${k}')" class="adj-type h-10 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 font-bold text-xs">${l}</button>`).join('')}
          </div>
          <div class="grid grid-cols-[1fr_1.6fr] gap-2">
            <input id="adj-amount" type="number" inputmode="numeric" placeholder="Сумма" class="${fieldCls}" />
            <input id="adj-comment" placeholder="За что" class="${fieldCls}" />
          </div>
          <button onclick="addAdj('${staffId}')" class="w-full h-12 rounded-2xl bg-amber-500 text-slate-950 font-extrabold text-sm">Добавить</button>
          <button onclick="closeSheet(); openStaffCard('${staffId}')" class="w-full h-10 rounded-2xl bg-slate-900 border border-slate-800 text-slate-400 font-bold text-xs">Условия оплаты в карточке сотрудника →</button>`
    }`);
  pickAdjType('bonus');
}
let adjType = 'bonus';
function pickAdjType(t) {
  adjType = t;
  document.querySelectorAll('.adj-type').forEach((b) => b.classList.remove('ring-2', 'ring-amber-400', 'text-white'));
  document.getElementById('adj-' + t)?.classList.add('ring-2', 'ring-amber-400', 'text-white');
}
async function addAdj(staffId) {
  const amount = Number(val('adj-amount'));
  if (!amount || amount < 0) return showToast('Укажите сумму', '⚠️');
  const comment = val('adj-comment');
  if (adjType === 'fine' && !comment) return showToast('Для штрафа укажите причину', '⚠️');
  team.adjustments.push(await saveRec('payadj', { staffId, month: curMonth(), type: adjType, amount, comment, byId: state.currentUser.id, at: new Date().toISOString() }));
  showToast(`${ADJ_TYPES[adjType][0]} добавлен(а)`, '💰');
  openPaySheet(staffId);
  render();
}
async function deleteAdj(id, staffId) {
  if (!confirm('Удалить запись?')) return;
  await Store.deleteRecord('payadj', id);
  team.adjustments = team.adjustments.filter((a) => a.id !== id);
  openPaySheet(staffId);
  render();
}
async function saveOutput(staffId) {
  const mk = curMonth();
  const id = outputKey(staffId, mk);
  team.outputs[id] = await saveRec('output', { id, staffId, month: mk, amount: Number(val('pay-output')) || 0 });
  showToast('Выработка сохранена', '💰');
  openPaySheet(staffId);
  render();
}
async function togglePayrollClosed() {
  const mk = curMonth();
  const closed = !team.payrolls[mk]?.closed;
  if (closed && !confirm(`Закрыть ведомость за ${monthTitle(mk)}? Премии, штрафы и авансы станут недоступны для изменения.`)) return;
  team.payrolls[mk] = await saveRec('payroll', { id: mk, closed, byId: state.currentUser.id, at: new Date().toISOString() });
  if (closed) await emitEvent('payroll_closed', null, monthTitle(mk));
  render();
}
function exportPayrollCsv() {
  const mk = curMonth();
  const lines = [['Сотрудник', 'Должность', 'Смен план', 'Смен факт', 'Часов', 'База', 'Выработка', '% выработки', 'Премии', 'Штрафы', 'Начислено', 'Аванс', 'К выплате']];
  sortedStaff().forEach((s) => {
    const p = payFor(s.id, mk);
    lines.push([s.name, s.position || '', p.planned, p.worked, String(p.hours).replace('.', ','), p.base, p.output, p.percentPart, p.bonus, p.fine, p.accrued, p.advance, p.toPay]);
  });
  downloadCsv(lines, `zarplata-${mk}.csv`);
}

// =========================================================================
// СОТРУДНИКИ И КАРТОЧКА
// =========================================================================
function docState(d) {
  if (!d.until) return ['', 'text-slate-400'];
  const days = Math.ceil((parseYmd(d.until) - parseYmd(todayStr())) / 86400000);
  if (days < 0) return [`просрочен`, 'text-rose-400 font-bold'];
  if (days <= 30) return [`истекает через ${days} дн.`, 'text-amber-300 font-bold'];
  return [`до ${d.until.split('-').reverse().join('.')}`, 'text-slate-400'];
}
function expiringDocs() {
  const res = [];
  activeStaff().forEach((s) =>
    profileOf(s.id).docs.forEach((d) => {
      const [t, cls] = docState(d);
      if (cls !== 'text-slate-400') res.push({ s, d, t, cls });
    })
  );
  return res;
}
function renderTeamList() {
  if (!canManageTeam()) return denied();
  const today = todayStr();
  return `<div class="p-4 space-y-4">
    ${pageHeader('Сотрудники', `${activeStaff().length} человек`, isAdmin() ? `<button onclick="openStaffFormModal()" class="h-10 px-3.5 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs">＋ Добавить</button>` : '')}
    <div class="space-y-2">
      ${sortedStaff()
        .map((s) => {
          const p = profileOf(s.id);
          const c = cellOf(s.id, today);
          const docsWarn = p.docs.some((d) => docState(d)[1] !== 'text-slate-400');
          return `<button onclick="openStaffCard('${s.id}')" class="w-full text-left bg-slate-900 border border-slate-800 rounded-2xl p-3 flex items-center gap-3">
            ${avatar(s.id, 'w-10 h-10 text-xs')}
            <div class="flex-1 min-w-0">
              <div class="text-xs font-extrabold text-white truncate">${esc(s.name)}</div>
              <div class="text-[10.5px] text-slate-400 truncate">${esc(s.position || ROLE_LABELS[s.role])} · ${esc(SHIFT_PATTERNS[p.schedule.pattern]?.label || '')}</div>
            </div>
            <div class="text-right text-[10px] leading-tight">
              <div class="${c === 'W' ? 'text-emerald-400' : 'text-slate-500'} font-bold">${c === 'W' ? 'сегодня смена' : CELL[c].label.toLowerCase()}</div>
              ${docsWarn ? '<div class="text-amber-300 font-bold mt-0.5">📄 документы</div>' : ''}
            </div>
          </button>`;
        })
        .join('')}
    </div>
  </div>`;
}
function openStaffCard(id) {
  ui.staffCardId = id;
  navigateTo('staffcard');
}
function renderStaffCard() {
  const id = ui.staffCardId || state.currentUser.id;
  const mgr = canManageTeam();
  if (!mgr && id !== state.currentUser.id) return denied();
  const s = staffById(id);
  if (!s) return renderTeamList();
  const p = profileOf(id);
  const dis = mgr ? '' : 'disabled';
  const docsHtml = p.docs
    .map((d, i) => {
      const [t, cls] = docState(d);
      return `<div class="flex items-center gap-2 py-1.5 border-b border-slate-800/80 text-xs">
        <span class="flex-1 text-slate-200">${esc(d.name)}</span><span class="${cls}">${t}</span>
        ${mgr ? `<button onclick="removeDoc('${id}', ${i})" class="w-6 h-6 rounded-md bg-slate-800 text-slate-500">✕</button>` : ''}
      </div>`;
    })
    .join('');
  return `<div class="p-4 space-y-4">
    ${mgr ? `<button onclick="navigateTo('team')" class="h-9 px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300">← Сотрудники</button>` : ''}
    <div class="flex items-center gap-3">
      ${avatar(id, 'w-14 h-14 text-base')}
      <div class="min-w-0 flex-1">
        <div class="text-lg font-extrabold text-white truncate">${esc(s.name)}</div>
        <div class="text-xs text-slate-400">${esc(s.position || '')} · ${esc(ROLE_LABELS[s.role] || '')}</div>
      </div>
      ${isAdmin() ? `<button onclick="openStaffFormModal('${id}')" class="h-9 px-3 rounded-xl bg-slate-900 border border-slate-700 text-[11px] font-bold text-slate-300">Роль / PIN</button>` : ''}
    </div>
    ${card(`
      <div class="text-xs font-extrabold text-white mb-2.5">📇 Контакты</div>
      <div class="grid grid-cols-2 gap-2">
        <div>${labelHtml('Телефон')}<input id="sc-phone" ${dis} type="tel" value="${esc(p.phone || '')}" class="${fieldCls}" placeholder="+7…" /></div>
        <div>${labelHtml('В компании с')}<input id="sc-hired" ${dis} type="date" value="${esc(p.hiredAt || '')}" class="${fieldCls} text-xs" /></div>
      </div>`)}
    ${card(`
      <div class="text-xs font-extrabold text-white mb-2.5">📅 График</div>
      <div class="grid grid-cols-2 gap-2">
        <div class="col-span-2">${labelHtml('Шаблон')}<select id="sc-pattern" ${dis} class="${fieldCls}">${Object.entries(SHIFT_PATTERNS).map(([k, v]) => `<option value="${k}" ${p.schedule.pattern === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>
        <div>${labelHtml('Начало смены')}<input id="sc-start" ${dis} type="time" value="${p.schedule.start}" class="${fieldCls}" /></div>
        <div>${labelHtml('Конец смены')}<input id="sc-end" ${dis} type="time" value="${p.schedule.end}" class="${fieldCls}" /></div>
        <div class="col-span-2">${labelHtml('Первый рабочий день цикла (для 2/2, 3/3, сутки/трое)')}<input id="sc-anchor" ${dis} type="date" value="${p.schedule.anchor}" class="${fieldCls} text-xs" /></div>
      </div>`)}
    ${card(`
      <div class="text-xs font-extrabold text-white mb-2.5">💰 Оплата</div>
      <div class="space-y-2">
        <div>${labelHtml('Как платим')}<select id="sc-paytype" ${dis} onchange="render()" class="${fieldCls}">${Object.entries(PAY_TYPES).map(([k, v]) => `<option value="${k}" ${p.pay.type === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
        <div class="grid grid-cols-2 gap-2">
          <div>${labelHtml('Оклад, ₽/мес')}<input id="sc-salary" ${dis} type="number" inputmode="numeric" value="${p.pay.salary || ''}" class="${fieldCls}" /></div>
          <div>${labelHtml('За смену, ₽')}<input id="sc-shiftrate" ${dis} type="number" inputmode="numeric" value="${p.pay.shiftRate || ''}" class="${fieldCls}" /></div>
          <div>${labelHtml('За час, ₽')}<input id="sc-hourly" ${dis} type="number" inputmode="numeric" value="${p.pay.hourly || ''}" class="${fieldCls}" /></div>
          <div>${labelHtml('% от выработки')}<input id="sc-percent" ${dis} type="number" inputmode="decimal" value="${p.pay.percent || ''}" class="${fieldCls}" /></div>
        </div>
        <div class="text-[10.5px] text-slate-500">Используется поле, выбранное в «Как платим», плюс процент (если указан).</div>
      </div>`)}
    ${card(`
      <div class="text-xs font-extrabold text-white mb-1.5">📄 Документы и допуски</div>
      ${docsHtml || '<div class="text-[11px] text-slate-500 py-1">Нет документов</div>'}
      ${
        mgr
          ? `<div class="grid grid-cols-[1.4fr_1fr_auto] gap-1.5 mt-2.5">
              <input id="sc-docname" class="${fieldCls} text-xs" placeholder="Медкнижка, права…" />
              <input id="sc-docuntil" type="date" class="${fieldCls} text-xs" />
              <button onclick="addDoc('${id}')" class="h-11 px-3 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs">＋</button>
            </div>
            <div class="text-[10.5px] text-slate-500 mt-1">За 30 дней до окончания — предупреждение в сводке.</div>`
          : ''
      }`)}
    ${mgr ? `<button onclick="saveStaffCard('${id}')" class="w-full h-12 rounded-2xl bg-amber-500 text-slate-950 font-extrabold text-sm">Сохранить карточку</button>` : ''}
  </div>`;
}
function readStaffCardForm(id) {
  const p = profileOf(id);
  return {
    ...p,
    phone: val('sc-phone'),
    hiredAt: val('sc-hired'),
    schedule: { pattern: val('sc-pattern'), start: val('sc-start') || '09:00', end: val('sc-end') || '18:00', anchor: val('sc-anchor') || p.schedule.anchor },
    pay: { type: val('sc-paytype'), salary: Number(val('sc-salary')) || 0, shiftRate: Number(val('sc-shiftrate')) || 0, hourly: Number(val('sc-hourly')) || 0, percent: Number(val('sc-percent')) || 0 },
  };
}
async function saveStaffCard(id) {
  team.profiles[id] = await saveRec('profile', { ...readStaffCardForm(id), id });
  showToast('Карточка сохранена', '✅');
  render();
}
async function addDoc(id) {
  const name = val('sc-docname');
  if (!name) return showToast('Название документа?', '⚠️');
  const p = readStaffCardForm(id); // не теряем несохранённые правки формы
  p.docs = [...p.docs, { name, until: val('sc-docuntil') }];
  team.profiles[id] = await saveRec('profile', { ...p, id });
  render();
}
async function removeDoc(id, i) {
  const p = readStaffCardForm(id);
  p.docs = p.docs.filter((_, k) => k !== i);
  team.profiles[id] = await saveRec('profile', { ...p, id });
  render();
}

// =========================================================================
// СВОДКА ДИРЕКТОРА
// =========================================================================
function renderSummary() {
  if (!canManageTeam()) return denied();
  const today = todayStr();
  const now = new Date();
  const planned = onShiftToday();
  const present = activeStaff().filter((s) => {
    const a = attOf(s.id, today);
    return a?.in && !a.out;
  });
  const late = activeStaff()
    .map((s) => ({ s, m: lateMinutes(attOf(s.id, today)) }))
    .filter((x) => x.m > 0);
  const missing = planned.filter((s) => !attOf(s.id, today)?.in && now > new Date(atTime(today, profileOf(s.id).schedule.start).getTime() + (team.settings.lateGraceMin || 0) * 60000));
  const isToday = (v) => v && ymd(new Date(v)) === today;
  const inside = state.orders.filter((o) => o.status !== 'released');
  const posts = team.settings.posts || [];
  const busy = posts.filter((p) => postState(p.id));
  const openTasks = team.tasks.filter((t) => t.status === 'open');
  const overdueTasks = openTasks.filter(isTaskOverdue);
  const pendingReq = team.requests.filter((r) => r.status === 'pending');
  const mk = monthOf(now);
  const fot = sortedStaff().reduce((s, x) => s + payFor(x.id, mk).accrued, 0);
  const docs = expiringDocs();
  const tile = (label, value, sub = '', onclick = '', cls = 'text-white') =>
    `<button ${onclick ? `onclick="${onclick}"` : 'disabled'} class="text-left bg-slate-900 border border-slate-800 rounded-2xl p-3">
      <div class="text-[10px] text-slate-400">${label}</div><div class="text-xl font-extrabold ${cls}">${value}</div>${sub ? `<div class="text-[10.5px] text-slate-400 mt-0.5 leading-snug">${sub}</div>` : ''}
    </button>`;
  return `<div class="p-4 space-y-4">
    ${pageHeader('Сводка', `${dayLabel(today)} · ${hm(now.toISOString())}`)}
    <div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Люди</div>
    <div class="grid grid-cols-2 gap-2">
      ${tile('На месте сейчас', `${present.length}<span class="text-sm text-slate-500"> / ${planned.length}</span>`, 'по графику сегодня', "navigateTo('timesheet')")}
      ${tile('Опоздали', late.length, late.map((x) => `${esc(x.s.name)} +${x.m}м`).join(', ') || 'никто', "navigateTo('timesheet')", late.length ? 'text-amber-300' : 'text-emerald-400')}
    </div>
    ${missing.length ? card(`<div class="text-xs font-extrabold text-rose-300">✕ Не отметились: ${missing.map((s) => esc(s.name)).join(', ')}</div>`, 'border-rose-500/40') : ''}
    <div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Автомобили</div>
    <div class="grid grid-cols-3 gap-2">
      ${tile('В техцентре', inside.length, '', "navigateTo('dashboard')")}
      ${tile('Принято', state.orders.filter((o) => isToday(inAt(o))).length, 'сегодня')}
      ${tile('Выдано', state.orders.filter((o) => isToday(outAt(o))).length, 'сегодня', '', 'text-emerald-400')}
    </div>
    <div class="grid grid-cols-2 gap-2">
      ${tile('Посты', `${busy.length}<span class="text-sm text-slate-500"> / ${posts.length}</span>`, 'занято', "navigateTo('posts')")}
      ${tile('Просрочено по сроку', inside.filter(isOverdue).length, 'плановая выдача прошла', "navigateTo('dashboard')", inside.filter(isOverdue).length ? 'text-rose-400' : 'text-emerald-400')}
    </div>
    <div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Задачи и заявки</div>
    <div class="grid grid-cols-2 gap-2">
      ${tile('Открытых задач', openTasks.length, overdueTasks.length ? `<span class="text-rose-400 font-bold">просрочено: ${overdueTasks.length}</span>` : 'без просрочек', "ui.taskTab='all'; navigateTo('tasks')")}
      ${tile('Заявки по графику', pendingReq.length, 'ждут решения', "ui.schedTab='req'; navigateTo('schedule')", pendingReq.length ? 'text-amber-300' : 'text-white')}
    </div>
    <div class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Деньги и документы</div>
    <div class="grid grid-cols-2 gap-2">
      ${tile('ФОТ за месяц', rub(fot), 'начислено на сегодня', "navigateTo('payroll')")}
      ${tile('Документы', docs.length, docs.map((x) => `${esc(x.s.name)}: ${esc(x.d.name)}`).slice(0, 2).join('<br/>') || 'всё в порядке', "navigateTo('team')", docs.length ? 'text-amber-300' : 'text-emerald-400')}
    </div>
    <div class="text-[11px] text-slate-500 text-center">В боевой версии эта сводка будет приходить в Telegram каждый день в 20:00</div>
  </div>`;
}

// =========================================================================
// «ЕЩЁ» — меню разделов
// =========================================================================
function renderMore() {
  const mgr = canManageTeam();
  const item = (icon, title, sub, onclick, badge = '') =>
    `<button onclick="${onclick}" class="w-full text-left bg-slate-900 border border-slate-800 rounded-2xl p-3.5 flex items-center gap-3 active:scale-[0.99] transition">
      <span class="text-xl w-8 text-center">${icon}</span>
      <div class="flex-1 min-w-0"><div class="text-sm font-extrabold text-white">${title}</div><div class="text-[11px] text-slate-400">${sub}</div></div>
      ${badge ? `<span class="min-w-[22px] h-[22px] px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-extrabold flex items-center justify-center">${badge}</span>` : ''}
      <span class="text-slate-600">›</span>
    </button>`;
  const pendingReq = team.requests.filter((r) => r.status === 'pending').length;
  return `<div class="p-4 space-y-2.5">
    ${pageHeader('Ещё', esc(state.currentUser.name))}
    <div class="h-1"></div>
    ${mgr ? item('📊', 'Сводка', 'люди, машины, посты, задачи, деньги — на одном экране', "navigateTo('summary')", pendingReq || '') : ''}
    ${item('🕘', mgr ? 'Табель' : 'Мой табель', mgr ? 'приход, уход, опоздания, пропуски' : 'мои смены и часы', "ui.tsStaff=null; navigateTo('timesheet')")}
    ${item('💰', mgr ? 'Зарплата' : 'Моя зарплата', mgr ? 'расчёт, премии, штрафы, авансы, ведомость' : 'сколько я заработал в этом месяце', "navigateTo('payroll')")}
    ${mgr ? item('👥', 'Сотрудники', 'карточки: график, оплата, документы', "navigateTo('team')") : item('📇', 'Моя карточка', 'контакты, график, условия оплаты', `openStaffCard('${state.currentUser.id}')`)}
    ${canSupervise() ? item('🔔', 'Лента событий и мастера', 'приёмки, выдачи, правки актов', "navigateTo('monitor')", unreadEvents().length || '') : ''}
    ${isAdmin() ? item('⚙️', 'Админ-панель', 'сотрудники, PIN, запросы на правку, данные', "navigateTo('admin')", pendingEditRequests().length || '') : ''}
    ${item('🔑', 'Сменить PIN-код', '', "navigateTo('changepin')")}
    ${item('🔒', 'Завершить сеанс', 'выйти и передать телефон', 'logoutStaff()')}
    <div class="text-center text-[10px] text-slate-600 pt-2">Версия ${esc(CFG.appVersion || '')}${CFG.isTest ? ' · тестовая' : ''}</div>
  </div>`;
}

// =========================================================================
// МАРШРУТИЗАЦИЯ И НИЖНЕЕ МЕНЮ
// =========================================================================
function renderTeamView(view) {
  if (!team.loaded) return `<div class="p-8 text-center text-sm text-slate-400">Загрузка…</div>`;
  if (view === 'schedule') return renderSchedule();
  if (view === 'tasks') return renderTasks();
  if (view === 'posts') return renderPosts();
  if (view === 'timesheet') return renderTimesheet();
  if (view === 'payroll') return renderPayroll();
  if (view === 'summary') return renderSummary();
  if (view === 'team') return renderTeamList();
  if (view === 'staffcard') return renderStaffCard();
  return renderMore();
}
const TAB_OF_VIEW = { dashboard: 'dashboard', report: 'dashboard', schedule: 'schedule', tasks: 'tasks', posts: 'posts' };
const TAB_VISIBLE_VIEWS = ['dashboard', 'report', 'monitor', 'admin', 'changepin', ...TEAM_VIEWS];
function updateTabBar() {
  const bar = document.getElementById('tab-bar');
  if (!bar) return;
  const u = state.currentUser;
  const show = Boolean(u && !u.mustChangePin && TAB_VISIBLE_VIEWS.includes(state.view));
  bar.classList.toggle('hidden', !show);
  const cta = document.getElementById('bottom-cta-bar');
  if (cta) cta.style.bottom = show ? '60px' : '0px';
  document.getElementById('main-content').style.paddingBottom = show ? (state.view === 'dashboard' && canWork() ? '170px' : '90px') : '';
  if (!show) return;
  const active = TAB_OF_VIEW[state.view] || 'more';
  bar.querySelectorAll('[data-tab]').forEach((b) => {
    const on = b.dataset.tab === active;
    b.classList.toggle('text-amber-400', on);
    b.classList.toggle('text-slate-500', !on);
  });
  const tb = document.getElementById('tab-badge-tasks');
  const n = myOpenTasksCount();
  tb.textContent = String(n);
  tb.classList.toggle('hidden', !n);
  const more = document.getElementById('tab-badge-more');
  const m = canManageTeam() ? team.requests.filter((r) => r.status === 'pending').length : 0;
  const cov = team.requests.filter((r) => r.status === 'awaiting_colleague' && r.withId === u.id).length;
  more.classList.toggle('hidden', !(m + (isAdmin() ? pendingEditRequests().length : 0)));
  const sb = document.getElementById('tab-badge-schedule');
  sb.classList.toggle('hidden', !(cov || m));
}
function goTab(tab) {
  if (tab === 'more') return navigateTo('more');
  navigateTo(tab);
}
// Стартовый экран после входа: механик — посты, остальные — автомобили
function homeViewFor(user) {
  return user?.role === 'mechanic' || user?.role === 'staff' ? (user.role === 'mechanic' ? 'posts' : 'tasks') : 'dashboard';
}

// =========================================================================
// ДЕМО-ДАННЫЕ КОМАНДЫ
// =========================================================================
async function ensureTeamDemo() {
  if (!DEMO || Store.mode !== 'local') return;
  const staff = await Store.listStaff();
  for (const s of CFG.demoStaff || []) {
    if (staff.some((x) => x.id === s.id)) continue;
    try {
      await Store.saveStaffMember({ id: s.id, name: s.name, position: s.position, role: s.role, active: true, mustChangePin: false }, s.pin);
    } catch (e) {}
  }
  if (await Store.getSetting('teamDemoSeeded', false)) return;
  await seedTeamDemo();
  await Store.setSetting('teamDemoSeeded', true);
}
async function seedTeamDemo() {
  const now = new Date();
  const mk = monthOf(now);
  const first = `${mk}-01`;
  const prof = (id, pattern, start, end, pay, extra = {}) => ({ id, schedule: { pattern, anchor: first, start, end }, pay, docs: [], ...extra });
  const soon = (days) => ymd(new Date(now.getTime() + days * 86400000));
  const profiles = [
    prof('stf_admin', '5/2', '09:00', '18:00', { type: 'salary', salary: 120000 }),
    prof('stf_dir', 'none', '10:00', '19:00', { type: 'none' }),
    prof('stf_1', '2/2', '08:00', '20:00', { type: 'shift', shiftRate: 3500, percent: 3 }, { phone: '+7 (900) 111-11-11', docs: [{ name: 'Водительское удостоверение', until: soon(18) }] }),
    prof('stf_2', '2/2', '08:00', '20:00', { type: 'shift', shiftRate: 3500, percent: 3 }),
    prof('stf_3', '5/2', '09:00', '18:00', { type: 'salary', salary: 70000, percent: 2 }),
    prof('stf_4', '5/2', '09:00', '18:00', { type: 'salary', salary: 65000 }),
    prof('stf_m1', '2/2', '08:00', '20:00', { type: 'shift', shiftRate: 2500, percent: 25 }, { docs: [{ name: 'Медкнижка', until: soon(-3) }, { name: 'Инструктаж по ОТ', until: soon(120) }] }),
    prof('stf_m2', '2/2', '08:00', '20:00', { type: 'shift', shiftRate: 2500, percent: 25 }),
    prof('stf_m3', '5/2', '09:00', '18:00', { type: 'hourly', hourly: 350, percent: 20 }),
    prof('stf_m4', '6/1', '09:00', '18:00', { type: 'shift', shiftRate: 2200, percent: 20 }),
    prof('stf_w1', '3/3', '09:00', '21:00', { type: 'shift', shiftRate: 2000 }),
  ];
  // Циклы 2/2 со сдвигом, чтобы смены перекрывали друг друга
  const shiftAnchor = (p, days) => (p.schedule.anchor = ymd(new Date(parseYmd(first).getTime() + days * 86400000)));
  shiftAnchor(profiles[3], 2);
  shiftAnchor(profiles[7], 2);
  for (const p of profiles) team.profiles[p.id] = await Store.saveRecord('profile', p);

  // График текущего месяца — опубликован, следующего — черновик; пара ручных отметок
  const day = now.getDate();
  const cells = { stf_4: { [String(Math.min(day + 3, daysIn(mk)))]: 'D' }, stf_m3: {} };
  for (let d = Math.min(day + 6, daysIn(mk)); d <= Math.min(day + 12, daysIn(mk)); d++) cells.stf_m3[String(d)] = 'V';
  await Store.saveRecord('schedule', { id: mk, status: 'published', cells, publishedAt: now.toISOString(), publishedBy: 'stf_admin' });
  await Store.saveRecord('schedule', { id: shiftMonth(mk, 1), status: 'draft', cells: {} });
  await loadTeam();

  // Табель за прошедшие дни месяца + сегодня (кто-то уже пришёл)
  const rnd = (seed) => {
    const x = Math.sin(seed) * 10000;
    return x - Math.floor(x);
  };
  let seed = 1;
  for (let d = 1; d <= day; d++) {
    const ds = dateIn(mk, d);
    for (const s of CFG.demoStaff || []) {
      if (cellOf(s.id, ds) !== 'W') continue;
      const p = profileOf(s.id);
      const r = rnd(seed++);
      if (d < day && r < 0.04) continue; // редкий прогул
      const lateMin = r > 0.85 ? Math.round(12 + r * 30) : Math.round(-10 + r * 12);
      const inT = new Date(atTime(ds, p.schedule.start).getTime() + lateMin * 60000);
      if (d === day) {
        if (inT > now || s.id === 'stf_admin' || r < 0.15) continue; // руководитель отмечается сам
        await Store.saveRecord('attendance', { id: attId(s.id, ds), staffId: s.id, date: ds, in: inT.toISOString(), source: 'demo' });
        continue;
      }
      const outT = new Date(atTime(ds, p.schedule.end).getTime() + Math.round(rnd(seed++) * 40 - 10) * 60000);
      await Store.saveRecord('attendance', { id: attId(s.id, ds), staffId: s.id, date: ds, in: inT.toISOString(), out: outT.toISOString(), source: 'demo' });
    }
  }

  // Задачи
  const H = 3600000;
  const iso = (ms) => new Date(now.getTime() + ms).toISOString();
  const orders = await Store.listOrders();
  const oid = (plate) => orders.find((o) => o.plate === plate)?.id || '';
  const tasks = [
    { title: 'Заказать передние колодки на Camry', assigneeId: 'stf_2', createdById: 'stf_admin', due: iso(5 * H), priority: 'high', orderId: oid('Е 412 КХ 199') },
    { title: 'Позвонить клиенту по Kia Rio — согласовать замену компрессора', assigneeId: 'stf_1', createdById: 'stf_admin', due: iso(-3 * H), orderId: oid('К 318 ОР 750') },
    { title: 'Проверить огнетушители в боксах', assigneeId: 'stf_m3', createdById: 'stf_admin', due: iso(48 * H), repeat: 'monthly' },
    { title: 'Уборка бокса и инструмента', assigneeId: 'stf_m1', createdById: 'stf_admin', due: iso(7 * H), repeat: 'weekly' },
    { title: 'Перегнать BMW X5 на мойку после ремонта', assigneeId: 'stf_w1', createdById: 'stf_1', due: iso(2 * H), orderId: oid('А 777 МР 77') },
    { title: 'Принять поставку масла и фильтров', assigneeId: 'stf_1', createdById: 'stf_dir', due: iso(26 * H) },
  ];
  for (const t of tasks) await Store.saveRecord('task', { details: '', repeat: 'none', priority: 'normal', status: 'open', createdAt: iso(-20 * H), ...t });
  await Store.saveRecord('task', { title: 'Обновить прайс на шиномонтаж', assigneeId: 'stf_3', createdById: 'stf_admin', due: iso(-30 * H), status: 'done', doneAt: iso(-26 * H), doneById: 'stf_3', doneComment: 'Готово, распечатал на стойку', repeat: 'none', priority: 'normal', createdAt: iso(-50 * H) });

  // Посты: две машины в работе
  const inWork = orders.filter((o) => o.status !== 'released');
  if (inWork[0]) await Store.saveRecord('post', { id: 'p1', orderId: inWork[0].id, mechanicId: 'stf_m1', since: iso(-3.5 * H) });
  if (inWork[2]) await Store.saveRecord('post', { id: 'p3', orderId: inWork[2].id, mechanicId: 'stf_m2', since: iso(-26 * H) });

  // Заявки
  await Store.saveRecord('request', { kind: 'off', staffId: 'stf_m2', from: soon(5), to: soon(5), code: 'D', comment: 'Нужно к врачу', status: 'pending', createdAt: iso(-5 * H) });
  const coverDay = (() => {
    for (let i = 1; i < 10; i++) if (cellOf('stf_m1', soon(i)) === 'W') return soon(i);
    return soon(2);
  })();
  await Store.saveRecord('request', { kind: 'cover', staffId: 'stf_m1', withId: 'stf_m4', from: coverDay, to: coverDay, code: 'O', comment: 'Свадьба у брата', status: 'awaiting_colleague', createdAt: iso(-2 * H) });

  // Выработка и корректировки по зарплате
  const outputs = { stf_m1: 182000, stf_m2: 156000, stf_m3: 98000, stf_m4: 121000, stf_1: 640000, stf_2: 520000, stf_3: 410000 };
  for (const [id, amount] of Object.entries(outputs)) await Store.saveRecord('output', { id: outputKey(id, mk), staffId: id, month: mk, amount: Math.round((amount * day) / daysIn(mk)) });
  const adj = [
    ['stf_m1', 'bonus', 5000, 'Сложный ремонт АКПП без возврата'],
    ['stf_m2', 'fine', 1000, 'Опоздание без предупреждения'],
    ['stf_m1', 'advance', 15000, 'Аванс 15 числа'],
    ['stf_m2', 'advance', 15000, 'Аванс 15 числа'],
    ['stf_1', 'bonus', 3000, 'Лучший отзыв клиента'],
  ];
  for (const [staffId, type, amount, comment] of adj) await Store.saveRecord('payadj', { staffId, month: mk, type, amount, comment, byId: 'stf_admin', at: iso(-24 * H) });
  await loadTeam();
}
