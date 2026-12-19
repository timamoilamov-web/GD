// «Смена»: данные и правила (без интерфейса).
'use strict';

// ---------- Даты и время ----------
const pad = (n) => String(n).padStart(2, '0');
const nowMs = () => Date.now();
const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const ymOf = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const parseYm = (ym) => { const [y, m] = ym.split('-').map(Number); return { y, m }; };
const daysIn = (ym) => { const { y, m } = parseYm(ym); return new Date(y, m, 0).getDate(); };
const addMonths = (ym, k) => { const { y, m } = parseYm(ym); return ymOf(new Date(y, m - 1 + k, 1)); };
const dateOf = (ym, day) => `${ym}-${pad(day)}`;
const dowOf = (ym, day) => { const { y, m } = parseYm(ym); return new Date(y, m - 1, day).getDay(); };
const toMin = (hhmm) => { const [h, m] = String(hhmm || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
const fromMin = (min) => `${pad(Math.floor(min / 60) % 24)}:${pad(min % 60)}`;
const minOfDay = (ms = nowMs()) => { const d = new Date(ms); return d.getHours() * 60 + d.getMinutes(); };
const msAt = (dateStr, hhmm) => { const [y, m, d] = dateStr.split('-').map(Number); const t = toMin(hhmm); return new Date(y, m - 1, d, Math.floor(t / 60), t % 60).getTime(); };
const hhmm = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const DOW = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const MONTHS_PREP = ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const monthTitle = (ym) => { const { y, m } = parseYm(ym); return `${cap(MONTHS[m - 1])} ${y}`; };
const monthName = (ym) => MONTHS[parseYm(ym).m - 1];
const dayTitle = (dateStr) => { const [y, m, d] = dateStr.split('-').map(Number); return `${d} ${MONTHS_GEN[m - 1]}, ${DOW[new Date(y, m - 1, d).getDay()].toLowerCase()}`; };
const plural = (n, one, few, many) => { const a = Math.abs(n) % 100, b = a % 10; if (a > 10 && a < 20) return many; if (b > 1 && b < 5) return few; if (b === 1) return one; return many; };
const durText = (min) => { min = Math.max(0, Math.round(min)); const h = Math.floor(min / 60), m = min % 60; return h ? `${h} ч${m ? ' ' + m + ' мин' : ''}` : `${m} мин`; };
const uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---------- Справочники ----------
const ROLES = { director: 'Директор', manager: 'Управляющий', staff: 'Сотрудник' };
const POS = { manager: 'Управляющий', seller: 'Продавец', pickup: 'Выдача' };
const POS_PLURAL = { manager: 'Управляющие', seller: 'Продавцы', pickup: 'Выдача заказов' };
const POS_SHORT = { manager: 'Упр', seller: 'Прод', pickup: 'Выд' };
const POS_ORDER = ['manager', 'seller', 'pickup'];
const OFF = {
  off: { code: '', name: 'Выходной', bg: '#f8fafc', fg: '#94a3b8' },
  vac: { code: 'О', name: 'Отпуск', bg: '#d1fae5', fg: '#047857' },
  sick: { code: 'Б', name: 'Больничный', bg: '#fee2e2', fg: '#b91c1c' },
};
const BREAKS = { lunch: { name: 'Обед', icon: '🍽' }, smoke: { name: 'Перекур', icon: '☕' } };
const COLORS = ['#2563eb', '#0891b2', '#7c3aed', '#db2777', '#ea580c', '#16a34a', '#ca8a04', '#4f46e5', '#0d9488', '#9333ea'];

function defaultSettings() {
  return {
    storeName: 'Магазин электроники',
    open: '10:00',
    close: '22:00',
    deadlineDay: 25, // график на следующий месяц — до этого числа
    wishesDay: 20, // пожелания сотрудников — до этого числа
    templates: [
      { id: 't_d', code: 'Д', name: 'Полный день', start: '10:00', end: '22:00', color: '#2563eb' },
      { id: 't_u', code: 'У', name: 'Утро', start: '10:00', end: '17:00', color: '#0891b2' },
      { id: 't_s', code: 'С', name: 'Середина', start: '12:00', end: '20:00', color: '#7c3aed' },
      { id: 't_v', code: 'В', name: 'Вечер', start: '15:00', end: '22:00', color: '#db2777' },
    ],
    minStaff: { manager: 1, seller: 3, pickup: 1 },
    lunchMin: 60,
    lunchLimit: { manager: 1, seller: 1, pickup: 1 }, // сколько человек одной позиции одновременно на обеде
    smokeMin: 10,
    smokeLimit: { manager: 0, seller: 0, pickup: 0 }, // 0 — без ограничения
    lunchMinShiftH: 6, // обед положен при смене от N часов
    duties: [
      { id: 'orders', name: 'Сбор интернет-заказов', every: 60, from: '10:00', to: '21:00', pos: ['seller', 'pickup'], escalate: 10, active: true },
    ],
  };
}

// ---------- Состояние ----------
let S = null;
function emptyState() {
  return { v: 1, settings: defaultSettings(), staff: [], months: {}, wishes: {}, breaks: [], queue: [], tasks: [], rounds: [], log: [], seen: {} };
}
function save() { Store.save(S); }
const staffById = (id) => S.staff.find((s) => s.id === id);
const staffName = (id) => (staffById(id) || {}).name || '—';
const activeStaff = () => S.staff.filter((s) => s.active !== false);
const scheduleStaff = () => activeStaff().filter((s) => s.role !== 'director');
const canManage = (u) => !!u && (u.role === 'manager' || u.role === 'director');
const initials = (name) => name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();
const colorOf = (id) => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return COLORS[h % COLORS.length]; };

// ---------- График ----------
function monthRec(ym, create) {
  if (!S.months[ym] && create) S.months[ym] = { status: 'draft', cells: {}, changes: [] };
  return S.months[ym];
}
function rawCell(sid, dateStr) {
  const ym = dateStr.slice(0, 7), day = +dateStr.slice(8);
  const m = S.months[ym];
  return m && m.cells[sid] ? m.cells[sid][day] || null : null;
}
const tplById = (id) => S.settings.templates.find((t) => t.id === id);
// Смена сотрудника в конкретный день: {start, end, code, color, pos, tpl} | {off:'vac'|...} | null
function shiftOf(sid, dateStr) {
  const c = rawCell(sid, dateStr);
  if (!c) return null;
  if (c.off) return { off: c.off };
  const st = staffById(sid);
  const pos = c.p || (st ? st.pos : 'seller');
  if (c.t) {
    const t = tplById(c.t);
    if (!t) return null;
    return { start: t.start, end: t.end, code: t.code, color: t.color, pos, tpl: t.id };
  }
  if (c.s && c.e) return { start: c.s, end: c.e, code: '•', color: '#475569', pos, custom: true };
  return null;
}
const isWork = (sh) => !!(sh && !sh.off);
function shiftHours(sh) {
  if (!isWork(sh)) return 0;
  let min = toMin(sh.end) - toMin(sh.start);
  if (min <= 0) min += 24 * 60;
  if (min >= S.settings.lunchMinShiftH * 60) min -= S.settings.lunchMin;
  return min / 60;
}
function monthTotals(sid, ym) {
  let shifts = 0, hours = 0;
  for (let d = 1; d <= daysIn(ym); d++) {
    const sh = shiftOf(sid, dateOf(ym, d));
    if (isWork(sh)) { shifts++; hours += shiftHours(sh); }
  }
  return { shifts, hours: Math.round(hours * 10) / 10 };
}
function onShift(dateStr) {
  return scheduleStaff()
    .map((s) => ({ s, sh: shiftOf(s.id, dateStr) }))
    .filter((x) => isWork(x.sh))
    .sort((a, b) => POS_ORDER.indexOf(a.sh.pos) - POS_ORDER.indexOf(b.sh.pos) || toMin(a.sh.start) - toMin(b.sh.start));
}
// Покрытие по часам: где людей меньше минимума
function coverage(dateStr) {
  const st = S.settings, open = toMin(st.open), close = toMin(st.close);
  const list = onShift(dateStr);
  const hours = [];
  for (let t = open; t < close; t += 60) {
    const cnt = { manager: 0, seller: 0, pickup: 0 };
    for (const { sh } of list) if (toMin(sh.start) <= t && toMin(sh.end) >= t + 60) cnt[sh.pos]++;
    hours.push({ t, cnt });
  }
  const minByPos = {}, lacks = [];
  for (const p of POS_ORDER) {
    minByPos[p] = hours.length ? Math.min(...hours.map((h) => h.cnt[p])) : 0;
    const need = st.minStaff[p] || 0;
    let from = null;
    hours.forEach((h, i) => {
      const bad = h.cnt[p] < need;
      if (bad && from === null) from = h.t;
      if ((!bad || i === hours.length - 1) && from !== null) {
        const to = bad ? h.t + 60 : h.t;
        lacks.push({ pos: p, from, to, have: Math.min(...hours.filter((x) => x.t >= from && x.t < to).map((x) => x.cnt[p])), need });
        from = null;
      }
    });
  }
  return { hours, minByPos, lacks };
}
function monthWarnings(ym) {
  const out = [];
  for (let d = 1; d <= daysIn(ym); d++) {
    const c = coverage(dateOf(ym, d));
    if (c.lacks.length) out.push({ day: d, lacks: c.lacks });
  }
  return out;
}
// Срок графика: график на месяц ym должен быть готов до deadlineDay предыдущего месяца
function deadlineOf(ym) { return dateOf(addMonths(ym, -1), S.settings.deadlineDay); }
function wishesDeadlineOf(ym) { return dateOf(addMonths(ym, -1), S.settings.wishesDay); }
function daysUntil(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const t = new Date(); t.setHours(0, 0, 0, 0);
  return Math.round((new Date(y, m - 1, d) - t) / 86400000);
}
function wishesOpen(ym) {
  const m = S.months[ym];
  return (!m || m.status !== 'published') && daysUntil(wishesDeadlineOf(ym)) >= 0 && ym > ymOf();
}
function setCell(ym, sid, day, val, by, reason) {
  const m = monthRec(ym, true);
  m.cells[sid] = m.cells[sid] || {};
  const before = m.cells[sid][day] ? JSON.stringify(m.cells[sid][day]) : null;
  if (val) m.cells[sid][day] = val; else delete m.cells[sid][day];
  const after = val ? JSON.stringify(val) : null;
  if (before === after) return false;
  if (m.status === 'published') {
    const dateStr = dateOf(ym, day);
    const was = before ? cellText(JSON.parse(before), sid) : 'выходной';
    const now = val ? cellText(val, sid) : 'выходной';
    m.changes.push({ at: nowMs(), by: by.id, sid, day, was, now, reason });
    notify('schedule_change', `Изменение в графике: ${dayTitle(dateStr)} — ${was} → ${now}. ${reason ? 'Причина: ' + reason : ''}`, [sid], by.id);
  }
  return true;
}
function cellText(c, sid) {
  if (!c) return 'выходной';
  if (c.off) return OFF[c.off].name.toLowerCase();
  const st = staffById(sid);
  const p = c.p && st && c.p !== st.pos ? ` (${POS[c.p].toLowerCase()})` : '';
  if (c.t) { const t = tplById(c.t); return t ? `${t.code} ${t.start}–${t.end}${p}` : '?'; }
  return `${c.s}–${c.e}${p}`;
}
function publishMonth(ym, by) {
  const m = monthRec(ym, true);
  m.status = 'published';
  m.publishedAt = nowMs();
  m.publishedBy = by.id;
  notify('schedule_published', `График на ${monthName(ym)} опубликован. Проверьте свои смены.`, scheduleStaff().map((s) => s.id).filter((id) => id !== by.id), by.id);
  save();
}
function unpublishMonth(ym, by) {
  const m = monthRec(ym, true);
  m.status = 'draft';
  log('schedule_unpublished', `График на ${monthName(ym)} снят с публикации для правок`, by.id);
  save();
}

// ---------- Пожелания ----------
function wishOf(ym, sid) { return (S.wishes[ym] || {})[sid] || null; }
function saveWish(ym, sid, days, note) {
  S.wishes[ym] = S.wishes[ym] || {};
  const first = !S.wishes[ym][sid];
  S.wishes[ym][sid] = { days, note, at: nowMs() };
  const n = Object.keys(days).length;
  notify('wish', `${staffName(sid)} ${first ? 'отправил(а)' : 'обновил(а)'} пожелания на ${monthName(ym)}: ${n} ${plural(n, 'выходной', 'выходных', 'выходных')}${note ? ' — «' + note + '»' : ''}`, managerIds(), sid);
  save();
}
function applyWishes(ym, by) {
  let n = 0;
  for (const [sid, w] of Object.entries(S.wishes[ym] || {})) {
    for (const day of Object.keys(w.days)) {
      const c = rawCell(sid, dateOf(ym, +day));
      if (!c || !c.off) { setCell(ym, sid, +day, { off: 'off' }, by, 'пожелание сотрудника'); n++; }
    }
  }
  save();
  return n;
}

// ---------- Уведомления и журнал ----------
const managerIds = () => activeStaff().filter((s) => canManage(s)).map((s) => s.id);
function log(type, text, who, extra) {
  S.log.push(Object.assign({ id: uid('l'), at: nowMs(), type, text, who: who || null, to: [] }, extra || {}));
  if (S.log.length > 1500) S.log.splice(0, S.log.length - 1500);
}
function notify(type, text, to, who, extra) {
  log(type, text, who, Object.assign({ to: [...new Set(to)].filter(Boolean) }, extra || {}));
}
function inboxOf(uidv) { return S.log.filter((e) => e.to.includes(uidv)).sort((a, b) => b.at - a.at); }
function unreadOf(uidv) { const seen = S.seen[uidv] || 0; return inboxOf(uidv).filter((e) => e.at > seen && e.who !== uidv); }

// ---------- Перерывы ----------
function posToday(sid) { const sh = shiftOf(sid, ymd()); return isWork(sh) ? sh.pos : (staffById(sid) || {}).pos; }
const activeBreak = (sid) => S.breaks.find((b) => b.staffId === sid && !b.end);
const breaksToday = (sid) => S.breaks.filter((b) => b.date === ymd() && (!sid || b.staffId === sid));
const limitOf = (type, pos) => ((type === 'lunch' ? S.settings.lunchLimit : S.settings.smokeLimit) || {})[pos] || 0;
const durOf = (type) => (type === 'lunch' ? S.settings.lunchMin : S.settings.smokeMin);
function queueFor(type, pos) { return S.queue.filter((q) => q.type === type && q.pos === pos && q.date === ymd()).sort((a, b) => a.at - b.at); }
// Можно ли начать перерыв: {ok, reason, busy:[breaks], queue}
function breakCheck(sid, type) {
  const today = ymd();
  const sh = shiftOf(sid, today);
  if (!isWork(sh)) return { ok: false, reason: 'Сегодня не ваша смена' };
  const t = minOfDay();
  if (t < toMin(sh.start) || t >= toMin(sh.end)) return { ok: false, reason: `Ваша смена ${sh.start}–${sh.end}` };
  if (activeBreak(sid)) return { ok: false, reason: 'Вы уже на перерыве' };
  const myRound = S.rounds.find((r) => r.takenBy === sid && !r.doneAt && r.date === today);
  if (myRound) return { ok: false, reason: 'Сначала завершите сбор заказов' };
  if (type === 'lunch') {
    const had = breaksToday(sid).find((b) => b.type === 'lunch');
    if (had) return { ok: false, used: had, reason: `Обед уже был ${hhmm(had.start)}–${had.end ? hhmm(had.end) : '…'}` };
  }
  const pos = sh.pos;
  const lim = limitOf(type, pos);
  const busy = S.breaks.filter((b) => !b.end && b.type === type && b.pos === pos);
  const q = queueFor(type, pos);
  const inQ = q.findIndex((x) => x.staffId === sid);
  if (lim) {
    const free = lim - busy.length;
    if (free <= 0) return { ok: false, full: true, busy, queue: q, inQ, pos, reason: 'Занято' };
    // есть очередь — сначала идут те, кто встал раньше
    if (q.length && (inQ === -1 || inQ >= free)) return { ok: false, full: true, busy, queue: q, inQ, pos, reason: 'Очередь' };
  }
  return { ok: true, busy, queue: q, inQ, pos };
}
function startBreak(sid, type) {
  const c = breakCheck(sid, type);
  if (!c.ok) return c;
  S.queue = S.queue.filter((q) => !(q.staffId === sid && q.type === type));
  const b = { id: uid('b'), staffId: sid, type, pos: c.pos, date: ymd(), start: nowMs(), end: null };
  S.breaks.push(b);
  log('break_start', `${staffName(sid)}: ${BREAKS[type].name.toLowerCase()} — начало`, sid);
  save();
  return { ok: true, b };
}
function endBreak(sid) {
  const b = activeBreak(sid);
  if (!b) return null;
  b.end = nowMs();
  const min = (b.end - b.start) / 60000, lim = durOf(b.type);
  const over = Math.round(min - lim);
  b.over = over > 0 ? over : 0;
  log('break_end', `${staffName(sid)}: ${BREAKS[b.type].name.toLowerCase()} ${durText(min)}${over > 0 ? ` (сверх нормы +${over} мин)` : ''}`, sid);
  if (over > 0) notify('break_over', `${staffName(sid)} превысил(а) ${BREAKS[b.type].name.toLowerCase()} на ${over} мин`, managerIds().filter((id) => id !== sid), sid);
  // Следующему в очереди
  const next = queueFor(b.type, b.pos)[0];
  if (next) notify('break_your_turn', `${BREAKS[b.type].name} свободен — ваша очередь`, [next.staffId], sid);
  save();
  return b;
}
function joinQueue(sid, type) {
  if (S.queue.find((q) => q.staffId === sid && q.type === type && q.date === ymd())) return;
  S.queue.push({ staffId: sid, type, pos: posToday(sid), at: nowMs(), date: ymd() });
  save();
}
function leaveQueue(sid, type) { S.queue = S.queue.filter((q) => !(q.staffId === sid && q.type === type)); save(); }

// ---------- Поручения (сбор интернет-заказов и др.) ----------
function dutyById(id) { return S.settings.duties.find((d) => d.id === id); }
function dutySlots(duty) { const out = []; for (let t = toMin(duty.from); t <= toMin(duty.to); t += duty.every) out.push(fromMin(t)); return out; }
function eligibleFor(duty, dateStr) {
  return onShift(dateStr).filter(({ sh }) => sh.pos === 'manager' || duty.pos.includes(sh.pos)).map(({ s }) => s.id);
}
function roundState(r) {
  const duty = dutyById(r.duty);
  if (r.doneAt) return 'done';
  if (r.takenBy) return 'taken';
  const age = (nowMs() - r.at) / 60000;
  if (!r.manual && duty && age >= duty.every) return 'missed';
  if (duty && age >= duty.escalate) return 'late';
  return 'open';
}
// Вызывается по таймеру: создаёт очередной сбор и эскалирует просроченные
function dutyTick() {
  const today = ymd(), t = minOfDay();
  let changed = false;
  for (const duty of S.settings.duties) {
    if (!duty.active) continue;
    const people = eligibleFor(duty, today);
    if (!people.length) continue;
    const slots = dutySlots(duty).filter((s) => toMin(s) <= t && t < toMin(s) + duty.every);
    for (const slot of slots) {
      const id = `${duty.id}_${today}_${slot}`;
      if (!S.rounds.find((r) => r.id === id)) {
        S.rounds.push({ id, duty: duty.id, date: today, slot, at: msAt(today, slot), takenBy: null });
        notify('round_new', `${duty.name} (${slot}) — кто берёт? Нажмите «Беру в работу»`, people.filter((id2) => !activeBreak(id2)), null, { round: id });
        changed = true;
      }
    }
    for (const r of S.rounds) {
      if (r.duty !== duty.id || r.date !== today || r.takenBy || r.escalatedAt) continue;
      if (roundState(r) === 'late') {
        r.escalatedAt = nowMs();
        notify('round_late', `${duty.name} (${r.slot}): никто не взял за ${duty.escalate} мин`, managerIds(), null, { round: r.id });
        changed = true;
      }
    }
  }
  if (changed) save();
  return changed;
}
function currentRound(dutyId) {
  const today = ymd();
  const list = S.rounds.filter((r) => r.duty === dutyId && r.date === today).sort((a, b) => b.at - a.at);
  const active = list.find((r) => r.takenBy && !r.doneAt) || list.find((r) => ['open', 'late'].includes(roundState(r)));
  return active || null;
}
function nextSlot(duty) {
  const t = minOfDay();
  return dutySlots(duty).find((s) => toMin(s) > t) || null;
}
function takeRound(rid, sid) {
  const r = S.rounds.find((x) => x.id === rid);
  if (!r) return 'Сбор не найден';
  if (r.takenBy) return `Уже взял(а) ${staffName(r.takenBy)}`;
  if (activeBreak(sid)) return 'Вы на перерыве';
  r.takenBy = sid;
  r.takenAt = nowMs();
  const duty = dutyById(r.duty);
  notify('round_taken', `${duty.name} (${r.slot}) взял(а) ${staffName(sid)}`, eligibleFor(duty, r.date).concat(managerIds()).filter((x) => x !== sid), sid, { round: r.id });
  save();
  return null;
}
function finishRound(rid, sid, count, note) {
  const r = S.rounds.find((x) => x.id === rid);
  if (!r || r.takenBy !== sid) return;
  r.doneAt = nowMs();
  r.count = count;
  r.note = note || '';
  const duty = dutyById(r.duty);
  log('round_done', `${duty.name} (${r.slot}) собрано: ${count != null && count !== '' ? count + ' шт.' : 'готово'} — ${staffName(sid)}${note ? ' · ' + note : ''}`, sid, { round: r.id });
  save();
}
function releaseRound(rid, sid) {
  const r = S.rounds.find((x) => x.id === rid);
  if (!r || r.takenBy !== sid || r.doneAt) return;
  r.takenBy = null; r.takenAt = null; r.escalatedAt = null;
  r.at = nowMs(); r.manual = true;
  const duty = dutyById(r.duty);
  notify('round_new', `${duty.name} (${r.slot}): ${staffName(sid)} отказался(-ась) — нужен другой`, eligibleFor(duty, r.date).filter((x) => x !== sid && !activeBreak(x)), sid, { round: r.id });
  save();
}
function announceRound(dutyId, by) {
  const duty = dutyById(dutyId), today = ymd();
  const slot = hhmm(nowMs());
  const id = `${duty.id}_${today}_${slot}_m${Math.random().toString(36).slice(2, 5)}`;
  S.rounds.push({ id, duty: duty.id, date: today, slot, at: nowMs(), takenBy: null, manual: true, by: by.id });
  notify('round_new', `${duty.name} (${slot}, срочно) — кто берёт?`, eligibleFor(duty, today).filter((x) => x !== by.id && !activeBreak(x)), by.id, { round: id });
  save();
}
function dutyStats(dutyId, ym) {
  const by = {};
  for (const r of S.rounds) {
    if (r.duty !== dutyId || !r.date.startsWith(ym) || !r.takenBy) continue;
    const x = (by[r.takenBy] = by[r.takenBy] || { n: 0, react: 0, items: 0 });
    x.n++; x.react += (r.takenAt - r.at) / 60000; x.items += +r.count || 0;
  }
  const missed = S.rounds.filter((r) => r.duty === dutyId && r.date.startsWith(ym) && roundState(r) === 'missed').length;
  return { rows: Object.entries(by).map(([sid, x]) => ({ sid, n: x.n, avg: x.react / x.n, items: x.items })).sort((a, b) => b.n - a.n), missed };
}

// ---------- Задачи ----------
function createTask(t, by) {
  const ids = t.assignees;
  const created = [];
  for (const a of ids) {
    const task = { id: uid('t'), title: t.title, text: t.text || '', assignee: a, by: by.id, due: t.due || null, urgent: !!t.urgent, status: 'open', createdAt: nowMs() };
    S.tasks.push(task);
    created.push(task);
    notify('task_new', `Новая задача${task.urgent ? ' (срочно)' : ''}: ${task.title}${task.due ? ' · до ' + dueText(task.due) : ''}`, [a], by.id, { task: task.id });
  }
  save();
  return created;
}
function dueText(due) {
  const d = new Date(due);
  const today = ymd(), ds = ymd(d);
  const tm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (ds === today) return `сегодня ${tm}`;
  const tmr = new Date(); tmr.setDate(tmr.getDate() + 1);
  if (ds === ymd(tmr)) return `завтра ${tm}`;
  return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]} ${tm}`;
}
const taskOverdue = (t) => t.status === 'open' && t.due && new Date(t.due).getTime() < nowMs();
function completeTask(id, by, comment) {
  const t = S.tasks.find((x) => x.id === id);
  if (!t) return;
  t.status = 'done'; t.doneAt = nowMs(); t.doneComment = comment || '';
  notify('task_done', `Выполнено: ${t.title} — ${staffName(t.assignee)}${comment ? ' · ' + comment : ''}`, [t.by], by.id, { task: t.id });
  save();
}
function cancelTask(id, by) {
  const t = S.tasks.find((x) => x.id === id);
  if (!t) return;
  t.status = 'cancelled';
  notify('task_cancel', `Задача отменена: ${t.title}`, [t.assignee], by.id, { task: t.id });
  save();
}
function reopenTask(id, by) {
  const t = S.tasks.find((x) => x.id === id);
  if (!t) return;
  t.status = 'open'; t.doneAt = null;
  notify('task_new', `Задача возвращена в работу: ${t.title}`, [t.assignee], by.id, { task: t.id });
  save();
}
