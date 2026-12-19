// «Смена»: интерфейс.
'use strict';

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shortName = (name) => { const p = String(name).split(/\s+/); return p.length > 1 ? `${p[0]} ${p[1][0]}.` : name; };
const sname = (id) => shortName(staffName(id));

const ICON = {
  today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  schedule: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 14h2M14 14h2M8 17h2"/></svg>',
  tasks: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8.5 9l1.5 1.5L13 7.5M8.5 15l1.5 1.5 3-3M15.5 9H16M15.5 15H16"/></svg>',
  duties: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7l9-4 9 4-9 4-9-4z"/><path d="M3 7v10l9 4 9-4V7M12 11v10"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 004 0"/></svg>',
  logo: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M8 15l2.5 2.5L16 13"/></svg>',
  chevL: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 6l-6 6 6 6"/></svg>',
  chevR: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg>',
};

let user = null;
let view = 'today';
const ui = { ym: null, schedTab: null, brush: null, editReason: {}, taskTab: null, taskShow: 'open', sub: null, wishDraft: null, pin: '' };
let lastNotifiedAt = 0;

// ---------- Запуск ----------
function boot() {
  S = Store.load();
  if (!S && SHOP.demo) seedDemo();
  if (!S) { S = emptyState(); save(); }
  // дополняем настройки, если в старых данных чего-то нет
  S.settings = Object.assign(defaultSettings(), S.settings);
  ['queue', 'rounds', 'tasks', 'breaks', 'log'].forEach((k) => (S[k] = S[k] || []));
  S.seen = S.seen || {};
  const sid = Store.getSession();
  user = sid ? staffById(sid) : null;
  if (user && user.active === false) user = null;
  if (user) afterLogin(false);
  render();
  setInterval(onTick, 10000);
  setInterval(updateTimers, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) onTick(); });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW:', e));
  }
}

function afterLogin(fresh) {
  ui.ym = ymOf();
  ui.taskTab = canManage(user) ? 'all' : 'mine';
  ui.schedTab = canManage(user) ? 'team' : 'my';
  lastNotifiedAt = nowMs();
  if (fresh) view = 'today';
  dutyTick();
}

function onTick() {
  if (!user) return;
  // данные могли измениться в другой вкладке
  const fresh = Store.load();
  if (fresh) S = Object.assign(S, fresh);
  const changed = dutyTick();
  notifyNew();
  const busy = !$('#sheet-wrap').hidden || (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName));
  if (!busy && (changed || ['today', 'duties'].includes(view))) render();
  else updateBadges();
}

// Новые уведомления для текущего пользователя: всплывашка, вибрация, звук, системное уведомление
function notifyNew() {
  const fresh = inboxOf(user.id).filter((e) => e.at > lastNotifiedAt && e.who !== user.id);
  if (!fresh.length) return;
  lastNotifiedAt = Math.max(...fresh.map((e) => e.at));
  const top = fresh[0];
  const important = fresh.some((e) => ['round_new', 'round_late', 'break_your_turn', 'task_new'].includes(e.type));
  toast(top.text + (fresh.length > 1 ? ` (+${fresh.length - 1})` : ''), important ? 'alert' : '');
  if (important) {
    try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
    beep();
  }
  if (document.hidden && 'Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) {
    navigator.serviceWorker.ready.then((reg) => reg.showNotification(S.settings.storeName, { body: top.text, tag: top.id, icon: 'icons/icon-192.png' })).catch(() => {});
  }
}
let audioCtx = null;
function beep() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.18].forEach((d) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination);
      g.gain.setValueAtTime(0.15, audioCtx.currentTime + d);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + d + 0.15);
      o.start(audioCtx.currentTime + d); o.stop(audioCtx.currentTime + d + 0.16);
    });
  } catch (e) {}
}
function toast(text, kind = '') {
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.innerHTML = `<div class="grow">${esc(text)}</div>`;
  el.onclick = () => el.remove();
  $('#toasts').appendChild(el);
  setTimeout(() => el.remove(), kind === 'alert' ? 7000 : 3500);
}

// ---------- Отрисовка ----------
function render() {
  const root = $('#root');
  if (!user) { root.innerHTML = loginHtml(); return; }
  const views = { today: todayHtml, schedule: scheduleHtml, tasks: tasksHtml, duties: dutiesHtml, more: moreHtml };
  const scroll = window.scrollY;
  const gridScroll = $('.gridwrap') ? $('.gridwrap').scrollLeft : null;
  root.innerHTML = `
    ${SHOP.isTest ? '<div class="testbar">ТЕСТОВАЯ ВЕРСИЯ</div>' : ''}
    <div class="app">
      ${headerHtml()}
      <main>${(views[view] || todayHtml)()}</main>
    </div>
    ${tabbarHtml()}`;
  if (ui.resetGrid) { ui.resetGrid = false; if ($('.gridwrap')) scrollGridToToday(); }
  else if (gridScroll != null && $('.gridwrap')) $('.gridwrap').scrollLeft = gridScroll;
  else if ($('.gridwrap') && view === 'schedule') scrollGridToToday();
  window.scrollTo(0, scroll);
  updateTimers();
}
function scrollGridToToday() {
  const th = $('.gridwrap th.today');
  $('.gridwrap').scrollLeft = th ? Math.max(0, th.offsetLeft - 160) : 0;
}
function headerHtml() {
  const unread = unreadOf(user.id).length;
  const titles = { today: S.settings.storeName, schedule: 'График работы', tasks: 'Задачи', duties: 'Поручения', more: 'Ещё' };
  const sub = view === 'today' ? `${dayTitle(ymd())} · ${esc(shortName(user.name))}` : `${esc(shortName(user.name))} · ${ROLES[user.role]}`;
  return `<header class="top">
    <div class="grow"><div class="t1 ellipsis">${esc(titles[view])}</div><div class="t2 ellipsis">${sub}</div></div>
    <button class="iconbtn" data-act="openInbox" aria-label="Уведомления">${ICON.bell}<span id="bell-badge" class="dot-badge" ${unread ? '' : 'hidden'}>${unread}</span></button>
  </header>`;
}
function tabbarHtml() {
  const tabs = [['today', 'Сегодня'], ['schedule', 'График'], ['tasks', 'Задачи'], ['duties', 'Поручения'], ['more', 'Ещё']];
  return `<nav class="tabbar"><div class="in">${tabs
    .map(([id, name]) => `<button class="tab ${view === id ? 'on' : ''}" data-act="go" data-v="${id}">${ICON[id]}<span>${name}</span><span class="dot-badge" id="tb-${id}" hidden></span></button>`)
    .join('')}</div></nav>`;
}
function updateBadges() {
  const b = $('#bell-badge');
  if (b) { const n = unreadOf(user.id).length; b.hidden = !n; b.textContent = n; }
  const set = (id, n) => { const el = $('#tb-' + id); if (el) { el.hidden = !n; el.textContent = n; } };
  set('tasks', S.tasks.filter((t) => t.assignee === user.id && t.status === 'open').length);
  const r = S.settings.duties.filter((d) => d.active).map((d) => currentRound(d.id)).filter((x) => x && !x.takenBy).length;
  set('duties', eligibleToday() ? r : 0);
  set('schedule', scheduleBadge());
}
function scheduleBadge() {
  const next = addMonths(ymOf(), 1);
  if (canManage(user)) { const m = S.months[next]; return (!m || m.status !== 'published') && daysUntil(deadlineOf(next)) <= 5 ? 1 : 0; }
  return wishesOpen(next) && !wishOf(next, user.id) ? 1 : 0;
}
function eligibleToday() { const sh = shiftOf(user.id, ymd()); return isWork(sh) || canManage(user); }
function updateTimers() {
  document.querySelectorAll('[data-since]').forEach((el) => {
    const since = +el.dataset.since, lim = +el.dataset.limit || 0;
    const sec = Math.max(0, Math.floor((nowMs() - since) / 1000));
    if (el.dataset.mode === 'min') { el.textContent = durText(sec / 60); return; }
    el.textContent = `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`;
    const box = el.closest('.timer');
    if (box && lim) box.classList.toggle('over', sec > lim * 60);
  });
  if (user) updateBadges();
}
const avatar = (id, size = 34) => `<span class="avatar" style="background:${colorOf(id)};width:${size}px;height:${size}px">${esc(initials(staffName(id)))}</span>`;

// ---------- Вход ----------
function loginHtml() {
  const today = ymd();
  const demo = SHOP.demo
    ? `<div class="demo-list"><div class="xs b" style="color:#94a3b8;margin-bottom:6px">ДЕМО-ДОСТУП · нажмите, чтобы войти</div>
      ${activeStaff()
        .map((s) => {
          const sh = shiftOf(s.id, today);
          const tag = isWork(sh) ? `<span class="chip ok">на смене ${sh.start}–${sh.end}</span>` : s.role === 'director' ? '' : '<span class="chip">выходной</span>';
          return `<div class="dl" data-act="demoLogin" data-id="${s.id}"><span>${esc(s.name)} · <span style="color:#94a3b8">${s.role === 'staff' ? POS[s.pos] : ROLES[s.role]}</span></span><span class="row gap6">${tag}<b>${s.pin}</b></span></div>`;
        })
        .join('')}</div>`
    : '';
  const dots = [0, 1, 2, 3].map((i) => `<i class="${ui.pin.length > i ? 'on' : ''}"></i>`).join('');
  return `${SHOP.isTest ? '<div class="testbar">ТЕСТОВАЯ ВЕРСИЯ</div>' : ''}<div class="login">
    <div class="logo">${ICON.logo}</div>
    <h1>Смена</h1>
    <div class="small" style="color:#94a3b8">${esc(S.settings.storeName)} · введите PIN-код</div>
    <div class="pins" id="pins">${dots}</div>
    <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-act="pin" data-d="${n}">${n}</button>`).join('')}
      <button class="nob"></button><button data-act="pin" data-d="0">0</button><button class="nob" data-act="pinDel">Стереть</button></div>
    ${demo}
    <div class="xs" style="color:#64748b;margin-top:18px">Версия ${SHOP.version}${SHOP.isTest ? ' · тестовая' : ''}</div>
  </div>`;
}
function tryPin() {
  const s = activeStaff().find((x) => x.pin === ui.pin);
  if (!s) {
    const p = $('#pins'); p.classList.add('err');
    setTimeout(() => { ui.pin = ''; render(); }, 400);
    return;
  }
  login(s);
}
function login(s) {
  user = s; ui.pin = '';
  Store.setSession(s.id);
  afterLogin(true);
  render();
}

// ---------- Сегодня ----------
function todayHtml() {
  const today = ymd();
  const sh = shiftOf(user.id, today);
  let html = bannersHtml();
  // Моя смена
  if (user.role !== 'director') {
    html += `<div class="card">${myShiftHtml(sh)}</div>`;
  }
  // Поручения
  for (const d of S.settings.duties.filter((x) => x.active)) html += roundCardHtml(d);
  // Кто на перерыве
  const now = S.breaks.filter((b) => !b.end);
  html += `<h2 class="sec">Сейчас на перерыве</h2><div class="card">${
    now.length
      ? `<div class="list">${now
          .map((b) => {
            const lim = durOf(b.type);
            return `<div class="li">${avatar(b.staffId)}<div class="grow"><div class="b">${esc(sname(b.staffId))}</div><div class="xs muted">${BREAKS[b.type].icon} ${BREAKS[b.type].name} · ${POS[b.pos]} · с ${hhmm(b.start)}</div></div><span class="chip ${nowMs() - b.start > lim * 60000 ? 'bad' : 'brand'}"><span data-since="${b.start}" data-mode="min"></span> / ${lim} мин</span></div>`;
          })
          .join('')}</div>`
      : '<div class="empty">Все в зале</div>'
  }</div>`;
  // Мои задачи
  const mine = S.tasks.filter((t) => t.assignee === user.id && t.status === 'open').sort(taskSort);
  html += `<h2 class="sec">Мои задачи · ${mine.length}</h2>`;
  html += mine.length ? `<div class="card"><div class="list">${mine.slice(0, 5).map(taskLiHtml).join('')}</div>${mine.length > 5 ? '<button class="btn ghost block" data-act="go" data-v="tasks">Все задачи</button>' : ''}</div>` : '<div class="card"><div class="empty">Задач нет</div></div>';
  // Управляющему: смена сегодня
  if (canManage(user)) html += teamTodayHtml(today);
  return html;
}
function bannersHtml() {
  let html = '';
  const next = addMonths(ymOf(), 1);
  const m = S.months[next];
  if (canManage(user) && (!m || m.status !== 'published')) {
    const left = daysUntil(deadlineOf(next));
    if (left < 0) html += `<div class="banner bad"><div class="grow">График на ${monthName(next)} не опубликован — срок был до ${S.settings.deadlineDay}-го</div><button class="btn sm" data-act="openMonth" data-ym="${next}">Открыть</button></div>`;
    else if (left <= 10) html += `<div class="banner warn"><div class="grow">График на ${monthName(next)}: опубликовать до ${S.settings.deadlineDay}-го · ${left === 0 ? 'сегодня последний день' : 'осталось ' + left + ' ' + plural(left, 'день', 'дня', 'дней')}</div><button class="btn sm" data-act="openMonth" data-ym="${next}">Открыть</button></div>`;
  }
  if (!canManage(user) && wishesOpen(next) && !wishOf(next, user.id)) {
    const left = daysUntil(wishesDeadlineOf(next));
    html += `<div class="banner violet"><div class="grow">Отметьте желаемые выходные на ${monthName(next)} — до ${S.settings.wishesDay}-го (${left === 0 ? 'сегодня' : 'ещё ' + left + ' ' + plural(left, 'день', 'дня', 'дней')})</div><button class="btn sm" data-act="openWishes">Отметить</button></div>`;
  }
  if (m && m.status === 'published' && !canManage(user) && m.publishedAt > nowMs() - 3 * 86400000) {
    html += `<div class="banner brand"><div class="grow">Опубликован график на ${monthName(next)}</div><button class="btn sm" data-act="openMonth" data-ym="${next}">Смотреть</button></div>`;
  }
  return html;
}
function myShiftHtml(sh) {
  if (!isWork(sh)) {
    const off = sh && sh.off ? OFF[sh.off].name : 'Выходной';
    const next = nextShiftOf(user.id);
    return `<div class="row between"><div><div class="xs muted b">СЕГОДНЯ</div><div class="b" style="font-size:20px">${off}</div></div><span class="chip">${next ? 'след. смена ' + next : 'смен нет'}</span></div>`;
  }
  const t = minOfDay();
  const before = t < toMin(sh.start), after = t >= toMin(sh.end);
  let html = `<div class="row between"><div><div class="xs muted b">МОЯ СМЕНА СЕГОДНЯ</div><div class="b" style="font-size:22px">${sh.start}–${sh.end}</div></div><span class="chip ${sh.pos === 'pickup' ? 'violet' : 'brand'}">${POS[sh.pos]}</span></div>`;
  if (before) return html + `<div class="small muted mt8">Смена ещё не началась</div>`;
  if (after) return html + `<div class="small muted mt8">Смена закончилась. Хорошего вечера!</div>`;
  const ab = activeBreak(user.id);
  if (ab) {
    const lim = durOf(ab.type);
    return html + `<div class="timer"><div class="tt">${BREAKS[ab.type].icon} ${BREAKS[ab.type].name} · норма ${lim} мин · до ${hhmm(ab.start + lim * 60000)}</div><div class="tv" data-since="${ab.start}" data-limit="${lim}">00:00</div>
      <button class="btn ok block mt8" data-act="endBreak">Вернулся(-ась) в зал</button></div>`;
  }
  return html + `<div class="breaks">${['lunch', 'smoke'].map(breakTileHtml).join('')}</div>`;
}
function breakTileHtml(type) {
  const c = breakCheck(user.id, type);
  const name = `${BREAKS[type].icon} ${BREAKS[type].name}`;
  const lim = durOf(type);
  if (c.ok) {
    const q = c.inQ === 0 ? '<b style="color:var(--ok)">Ваша очередь!</b>' : 'свободно';
    return `<button class="brk free" data-act="startBreak" data-t="${type}"><span class="bt">${name}</span><span class="bs">${q} · ${lim} мин</span></button>`;
  }
  if (c.used) return `<div class="brk used"><span class="bt">${name}</span><span class="bs">${esc(c.reason)}</span></div>`;
  if (c.full) {
    const who = c.busy.map((b) => `${sname(b.staffId)} до ${hhmm(b.start + lim * 60000)}`).join(', ');
    const qtxt = c.inQ >= 0 ? `Вы ${c.inQ + 1}-й в очереди` : c.queue.length ? `в очереди ${c.queue.length}` : '';
    const btn = c.inQ >= 0 ? `<span class="btn sm mt4" data-act="leaveQueue" data-t="${type}">Выйти из очереди</span>` : `<span class="btn sm soft mt4" data-act="joinQueue" data-t="${type}">Встать в очередь</span>`;
    return `<div class="brk busy"><span class="bt">${name}</span><span class="bs">${c.busy.length ? 'Занято: ' + esc(who) : 'Есть очередь'}${qtxt ? ' · ' + qtxt : ''}</span>${btn}</div>`;
  }
  return `<div class="brk used"><span class="bt">${name}</span><span class="bs">${esc(c.reason)}</span></div>`;
}
function nextShiftOf(sid) {
  const d = new Date();
  for (let i = 1; i <= 45; i++) {
    d.setDate(d.getDate() + 1);
    const sh = shiftOf(sid, ymd(d));
    if (isWork(sh)) return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]} ${sh.start}`;
  }
  return null;
}
function roundCardHtml(duty) {
  const r = currentRound(duty.id);
  const eligible = eligibleFor(duty, ymd()).includes(user.id) || canManage(user);
  if (!eligible) return '';
  const nx = nextSlot(duty);
  const announce = canManage(user) ? `<button class="btn sm" data-act="announce" data-d="${duty.id}">Объявить сбор сейчас</button>` : '';
  if (!r) {
    return `<div class="round idle"><div class="rt">${esc(duty.name)}</div><div class="row between mt4"><div class="small muted">${nx ? 'Следующий сбор в ' + nx : 'На сегодня сборы закончились'}</div>${announce}</div></div>`;
  }
  const st = roundState(r);
  if (st === 'taken') {
    const me = r.takenBy === user.id;
    return `<div class="round taken"><div class="rt">${esc(duty.name)} · ${r.slot}</div>
      <div class="rh">${me ? 'Вы собираете заказы' : esc(sname(r.takenBy)) + ' собирает'}</div>
      <div class="small">Взято в ${hhmm(r.takenAt)} · идёт <span data-since="${r.takenAt}" data-mode="min"></span></div>
      ${me ? `<div class="btns mt12"><button class="btn" data-act="finishRound" data-r="${r.id}">Собрано</button><button class="btn" style="flex:0 0 auto;background:rgba(255,255,255,.2);color:#fff" data-act="releaseRound" data-r="${r.id}">Отказаться</button></div>` : ''}</div>`;
  }
  const late = st === 'late';
  const onBreak = !!activeBreak(user.id);
  return `<div class="round ${late ? 'late' : ''}"><div class="rt">${esc(duty.name)} · ${r.slot}${r.manual ? ' · срочно' : ''}</div>
    <div class="rh">${late ? 'Никто не взял!' : 'Кто берёт?'}</div>
    <div class="small">Ждёт <span data-since="${r.at}" data-mode="min"></span>${late ? ' · управляющий уведомлён' : ` · через ${duty.escalate} мин уйдёт управляющему`}</div>
    <button class="btn block mt12" data-act="takeRound" data-r="${r.id}" ${onBreak ? 'disabled' : ''}>${onBreak ? 'Вы на перерыве' : 'Беру в работу'}</button></div>`;
}
function teamTodayHtml(dateStr) {
  const list = onShift(dateStr);
  const cov = coverage(dateStr);
  const t = minOfDay();
  const nowLack = cov.lacks.filter((l) => l.from <= t && t < l.to);
  let html = `<h2 class="sec">На смене сегодня · ${list.length}</h2>`;
  if (cov.lacks.length) html += `<div class="banner ${nowLack.length ? 'bad' : 'warn'}"><div class="grow small">${cov.lacks.map((l) => `${POS[l.pos]}: ${fromMin(l.from)}–${fromMin(l.to)} — ${l.have} из ${l.need}`).join('<br>')}</div></div>`;
  html += `<div class="card"><div class="list">${list
    .map(({ s, sh }) => {
      const b = activeBreak(s.id);
      const working = t >= toMin(sh.start) && t < toMin(sh.end);
      const st = b ? `<span class="chip brand">${BREAKS[b.type].name}</span>` : working ? '<span class="chip ok">в зале</span>' : t < toMin(sh.start) ? `<span class="chip">с ${sh.start}</span>` : '<span class="chip">ушёл</span>';
      const smokes = breaksToday(s.id).filter((x) => x.type === 'smoke').length;
      return `<div class="li">${avatar(s.id)}<div class="grow"><div class="b ellipsis">${esc(shortName(s.name))}</div><div class="xs muted">${POS[sh.pos]} · ${sh.start}–${sh.end}${smokes ? ` · перекуров: ${smokes}` : ''}</div></div>${st}</div>`;
    })
    .join('') || '<div class="empty">По графику никого</div>'}</div></div>`;
  return html;
}

// ---------- График ----------
function scheduleHtml() {
  const ym = ui.ym || ymOf();
  const m = S.months[ym];
  const mgr = canManage(user);
  const status = m && m.status === 'published';
  const next = addMonths(ymOf(), 1);
  const tabs = [['my', 'Мой график'], ['team', 'Вся команда']];
  if (!mgr && (wishesOpen(next) || wishOf(next, user.id))) tabs.push(['wish', 'Пожелания']);
  if (user.role === 'director' && ui.schedTab === 'my') ui.schedTab = 'team';
  const tab = ui.schedTab;
  let html = `<div class="seg">${tabs.filter((t) => !(user.role === 'director' && t[0] === 'my')).map(([id, n]) => `<button class="${tab === id ? 'on' : ''}" data-act="schedTab" data-t="${id}">${n}</button>`).join('')}</div>`;
  if (tab === 'wish') return html + wishesHtml(next);
  html += `<div class="monthbar"><button class="btn" data-act="month" data-k="-1">${ICON.chevL}</button><div class="mname">${monthTitle(ym)}</div><button class="btn" data-act="month" data-k="1">${ICON.chevR}</button></div>`;
  html += monthStatusHtml(ym);
  if (!status && !mgr) return html + `<div class="card"><div class="empty">График на ${monthName(ym)} ещё не опубликован.<br>Управляющий формирует его до ${S.settings.deadlineDay}-го числа.</div></div>`;
  if (tab === 'my') return html + myCalendarHtml(ym);
  return html + teamGridHtml(ym);
}
function monthStatusHtml(ym) {
  const m = S.months[ym];
  const mgr = canManage(user);
  if (m && m.status === 'published') {
    const ch = (m.changes || []).length;
    return `<div class="row between" style="margin:-2px 2px 10px"><span class="chip ok">Опубликован ${m.publishedAt ? new Date(m.publishedAt).getDate() + ' ' + MONTHS_GEN[new Date(m.publishedAt).getMonth()] : ''}</span>${
      mgr ? `<span class="row gap6">${ch ? `<button class="btn ghost sm" data-act="showChanges">Изменения · ${ch}</button>` : ''}<button class="btn sm" data-act="unpublish">Снять</button></span>` : ''
    }</div>`;
  }
  if (!mgr) return '';
  const left = daysUntil(deadlineOf(ym));
  const dl = left < 0 ? `<span class="chip bad">Срок прошёл (${S.settings.deadlineDay}-е)</span>` : `<span class="chip warn">Черновик · до ${new Date(deadlineOf(ym)).getDate()} ${MONTHS_GEN[parseYm(deadlineOf(ym).slice(0, 7)).m - 1]} (${left} ${plural(left, 'день', 'дня', 'дней')})</span>`;
  return `<div class="row between wrap gap6" style="margin:-2px 2px 10px">${dl}<button class="btn primary sm" data-act="publishAsk">Опубликовать</button></div>`;
}
function myCalendarHtml(ym) {
  const first = dowOf(ym, 1);
  const lead = (first + 6) % 7;
  const today = ymd();
  let cells = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((d) => `<div class="dh">${d}</div>`).join('');
  for (let i = 0; i < lead; i++) cells += '<div class="d empty"></div>';
  for (let d = 1; d <= daysIn(ym); d++) {
    const ds = dateOf(ym, d);
    const sh = shiftOf(user.id, ds);
    let inner = '';
    if (isWork(sh)) inner = `<div class="s" style="background:${sh.color}1a;color:${sh.color}">${esc(sh.code)}${sh.pos !== user.pos ? ' · ' + POS_SHORT[sh.pos] : ''}</div><div class="tm">${sh.start}<br>${sh.end}</div>`;
    else if (sh && sh.off && sh.off !== 'off') inner = `<div class="s" style="background:${OFF[sh.off].bg};color:${OFF[sh.off].fg}">${OFF[sh.off].name}</div>`;
    cells += `<div class="d ${ds === today ? 'today' : ''} tap" data-act="dayInfo" data-date="${ds}"><span class="n">${d}</span>${inner}</div>`;
  }
  const tot = monthTotals(user.id, ym);
  return `<div class="card"><div class="cal">${cells}</div>
    <div class="row between mt12"><span class="muted small">Смен: <b>${tot.shifts}</b></span><span class="muted small">Часов (без обеда): <b>${tot.hours}</b></span></div></div>`;
}
function teamGridHtml(ym) {
  const mgr = canManage(user);
  const n = daysIn(ym);
  const today = ymd();
  const wishes = S.wishes[ym] || {};
  let head = `<tr><th class="nm">Сотрудник</th>`;
  for (let d = 1; d <= n; d++) {
    const w = dowOf(ym, d), ds = dateOf(ym, d);
    head += `<th class="${w === 0 || w === 6 ? 'we' : ''} ${ds === today ? 'today' : ''}" data-act="dayInfo" data-date="${ds}">${d}<br><span style="font-weight:600;font-size:10px">${DOW[w]}</span></th>`;
  }
  head += `<th>Итого</th></tr>`;
  let body = '';
  for (const pos of POS_ORDER) {
    const group = scheduleStaff().filter((s) => s.pos === pos);
    if (!group.length) continue;
    body += `<tr class="grp"><td class="nm">${POS_PLURAL[pos]}</td><td colspan="${n + 1}"></td></tr>`;
    for (const s of group) {
      body += `<tr><td class="nm" title="${esc(s.name)}">${esc(shortName(s.name))}</td>`;
      for (let d = 1; d <= n; d++) {
        const ds = dateOf(ym, d), w = dowOf(ym, d);
        const sh = shiftOf(s.id, ds);
        const wish = wishes[s.id] && wishes[s.id].days[d];
        let style = '', inner = '';
        if (isWork(sh)) {
          style = `background:${sh.color}1f;color:${sh.color}`;
          inner = `${esc(sh.code)}${sh.custom ? `<span class="tm">${sh.start.slice(0, 2)}-${sh.end.slice(0, 2)}</span>` : ''}${sh.pos !== s.pos ? `<span class="pb">${POS_SHORT[sh.pos]}</span>` : ''}`;
        } else if (sh && sh.off && sh.off !== 'off') {
          style = `background:${OFF[sh.off].bg};color:${OFF[sh.off].fg}`;
          inner = OFF[sh.off].code;
        } else if (sh && sh.off === 'off') {
          inner = '<span style="color:#cbd5e1">·</span>';
        }
        body += `<td class="c ${w === 0 || w === 6 ? 'we' : ''} ${wish && mgr ? 'wish' : ''}" style="${style}" ${mgr ? `data-act="cell" data-s="${s.id}" data-d="${d}"` : `data-act="dayInfo" data-date="${ds}"`}><span class="cv">${inner}</span></td>`;
      }
      const tot = monthTotals(s.id, ym);
      body += `<td class="tot">${tot.shifts} см · ${tot.hours} ч</td></tr>`;
    }
  }
  // Покрытие: минимум людей по часам
  body += `<tr class="grp"><td class="nm">Покрытие (мин.)</td><td colspan="${n + 1}"></td></tr>`;
  for (const pos of POS_ORDER) {
    const need = S.settings.minStaff[pos] || 0;
    body += `<tr class="cov"><td class="nm">${POS[pos]} · от ${need}</td>`;
    for (let d = 1; d <= n; d++) {
      const c = coverage(dateOf(ym, d));
      const have = c.minByPos[pos];
      body += `<td class="${have < need ? 'lack' : 'okc'}" data-act="dayInfo" data-date="${dateOf(ym, d)}">${have}</td>`;
    }
    body += '<td class="tot"></td></tr>';
  }
  let tools = '';
  if (mgr) {
    const b = ui.brush;
    const btn = (id, label, style = '') => `<button class="${b === id ? 'on' : ''}" style="${style}" data-act="brush" data-b="${id}">${label}</button>`;
    tools = `<div class="brushbar">
      ${btn('', b ? '✕ Кисть' : '✎ Кисть: выкл')}
      ${S.settings.templates.map((t) => btn(t.id, `${esc(t.code)} ${t.start.slice(0, 5)}–${t.end.slice(0, 5)}`, `color:${t.color}`)).join('')}
      ${btn('off', 'Выходной', 'color:#64748b')}${btn('vac', 'Отпуск', 'color:#047857')}${btn('sick', 'Больничный', 'color:#b91c1c')}${btn('clear', 'Стереть', 'color:#94a3b8')}
    </div>
    <div class="xs muted" style="margin:-4px 4px 8px">${b ? 'Нажимайте на клетки — они заполнятся выбранной сменой. ' : 'Выберите кисть для быстрого заполнения или нажмите на клетку. '}Фиолетовая точка — пожелание выходного.</div>`;
  }
  const legend = `<div class="legend">${S.settings.templates.map((t) => `<span><i style="background:${t.color}"></i>${esc(t.code)} — ${esc(t.name)} ${t.start}–${t.end}</span>`).join('')}<span><i style="background:${OFF.vac.bg}"></i>О — отпуск</span><span><i style="background:${OFF.sick.bg}"></i>Б — больничный</span><span><b style="color:var(--violet)">Выд/Прод</b> — работает не на своей позиции</span></div>`;
  const wishCount = Object.keys(wishes).length;
  const extra = mgr && (!S.months[ym] || S.months[ym].status !== 'published')
    ? `<div class="btns mt8 wrap"><button class="btn sm soft" data-act="applyWishes" ${wishCount ? '' : 'disabled'}>Учесть пожелания (${wishCount})</button><button class="btn sm" data-act="copyPrev">Как в прошлом месяце</button><button class="btn sm" data-act="clearMonth">Очистить</button></div>`
    : '';
  return `${tools}<div class="gridwrap"><table class="grid"><thead>${head}</thead><tbody>${body}</tbody></table></div>${legend}${extra}${mgr ? wishesSummaryHtml(ym) : ''}`;
}
function wishesSummaryHtml(ym) {
  const w = S.wishes[ym] || {};
  const ids = Object.keys(w);
  if (!ids.length) return '';
  return `<h2 class="sec">Пожелания сотрудников · ${ids.length}</h2><div class="card"><div class="list">${ids
    .map((sid) => {
      const days = Object.keys(w[sid].days).map(Number).sort((a, b) => a - b);
      return `<div class="li">${avatar(sid)}<div class="grow"><div class="b">${esc(sname(sid))}</div><div class="xs muted">Выходные: ${days.join(', ')}${w[sid].note ? ' · «' + esc(w[sid].note) + '»' : ''}</div></div></div>`;
    })
    .join('')}</div></div>`;
}
function wishesHtml(ym) {
  const open = wishesOpen(ym);
  const saved = wishOf(ym, user.id);
  if (!ui.wishDraft || ui.wishDraft.ym !== ym) ui.wishDraft = { ym, days: Object.assign({}, saved ? saved.days : {}), note: saved ? saved.note : '' };
  const dr = ui.wishDraft;
  const first = dowOf(ym, 1), lead = (first + 6) % 7;
  let cells = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((d) => `<div class="dh">${d}</div>`).join('');
  for (let i = 0; i < lead; i++) cells += '<div class="d empty"></div>';
  for (let d = 1; d <= daysIn(ym); d++) {
    const on = !!dr.days[d];
    cells += `<div class="d ${on ? 'wishoff' : ''} ${open ? 'tap' : ''}" ${open ? `data-act="wishDay" data-d="${d}"` : ''}><span class="n">${d}</span>${on ? '<div class="s" style="color:var(--violet)">выходной</div>' : ''}</div>`;
  }
  const n = Object.keys(dr.days).length;
  return `<div class="banner violet"><div class="grow small">${open ? `Отметьте дни, когда хотите выходной в ${MONTHS_PREP[parseYm(ym).m - 1]}. Срок — до ${S.settings.wishesDay}-го. Управляющий постарается учесть.` : `Приём пожеланий на ${monthName(ym)} закрыт.`}</div></div>
    <div class="card"><div class="b" style="margin-bottom:8px">${monthTitle(ym)}</div><div class="cal">${cells}</div>
    <label class="f mt12"><span>Комментарий</span><textarea class="inp" id="wish-note" ${open ? '' : 'disabled'} placeholder="Например: сессия, семейные дела">${esc(dr.note)}</textarea></label>
    ${open ? `<button class="btn primary block" data-act="saveWish">${saved ? 'Обновить пожелания' : 'Отправить управляющему'} · ${n} ${plural(n, 'день', 'дня', 'дней')}</button>` : ''}
    ${saved ? `<div class="xs muted mt8">Отправлено ${new Date(saved.at).getDate()} ${MONTHS_GEN[new Date(saved.at).getMonth()]} в ${hhmm(saved.at)}</div>` : ''}</div>`;
}
function cellSheetHtml(sid, ym, day) {
  const s = staffById(sid);
  const ds = dateOf(ym, day);
  const c = rawCell(sid, ds) || {};
  const w = wishOf(ym, sid);
  const wish = w && w.days[day];
  const curPos = c.p || s.pos;
  const pub = S.months[ym] && S.months[ym].status === 'published';
  return `<h3>${esc(shortName(s.name))} · ${dayTitle(ds)}</h3>
    ${wish ? `<div class="banner violet"><div class="grow small">Сотрудник просил выходной${w.note ? ': «' + esc(w.note) + '»' : ''}</div></div>` : ''}
    ${pub ? `<label class="f"><span>Причина изменения (увидит сотрудник)</span><input class="inp" id="cell-reason" value="${esc(ui.editReason[ym] || '')}" placeholder="Например: подмена за заболевшего"></label>` : ''}
    <label class="f"><span>Смена</span></label>
    <div class="pick" style="margin-top:-6px">${S.settings.templates.map((t) => `<button class="${c.t === t.id ? 'on' : ''}" data-act="setCell" data-v='${JSON.stringify({ t: t.id })}'><b style="color:${t.color}">${esc(t.code)}</b> ${t.start}–${t.end}</button>`).join('')}</div>
    <div class="grid2 mt12"><label class="f"><span>Своё время: с</span><input type="time" class="inp" id="cell-s" value="${c.s || S.settings.open}"></label><label class="f"><span>до</span><input type="time" class="inp" id="cell-e" value="${c.e || S.settings.close}"></label></div>
    <button class="btn soft block" data-act="setCellCustom" style="margin-top:-4px">Поставить своё время</button>
    <label class="f mt12"><span>Позиция в этот день</span></label>
    <div class="pick" style="margin-top:-6px">${POS_ORDER.map((p) => `<button class="${curPos === p ? 'on' : ''}" data-act="cellPos" data-p="${p}">${POS[p]}</button>`).join('')}</div>
    <label class="f mt12"><span>Не работает</span></label>
    <div class="pick" style="margin-top:-6px">${Object.entries(OFF).map(([k, o]) => `<button class="${c.off === k ? 'on' : ''}" data-act="setCell" data-v='${JSON.stringify({ off: k })}'>${o.name}</button>`).join('')}<button data-act="setCell" data-v="null">Стереть</button></div>`;
}
function dayInfoHtml(ds) {
  const list = onShift(ds);
  const cov = coverage(ds);
  const maxN = Math.max(1, ...cov.hours.map((h) => h.cnt.seller + h.cnt.pickup + h.cnt.manager));
  const bars = cov.hours
    .map((h) => {
      const total = h.cnt.seller + h.cnt.pickup + h.cnt.manager;
      const lack = POS_ORDER.some((p) => h.cnt[p] < (S.settings.minStaff[p] || 0));
      return `<div><span>${total}</span><div class="hb ${lack ? 'lack' : ''}" style="height:${(total / maxN) * 46}px"></div><span>${fromMin(h.t).slice(0, 2)}</span></div>`;
    })
    .join('');
  return `<h3>${cap(dayTitle(ds))}</h3>
    <div class="xs muted b">ЛЮДЕЙ В ЗАЛЕ ПО ЧАСАМ</div><div class="hours">${bars}</div>
    ${cov.lacks.length ? `<div class="banner warn mt12"><div class="grow small">${cov.lacks.map((l) => `${POS[l.pos]}: ${fromMin(l.from)}–${fromMin(l.to)} — ${l.have} из ${l.need}`).join('<br>')}</div></div>` : '<div class="chip ok mt8">Покрытие в норме</div>'}
    <div class="list mt8">${list.map(({ s, sh }) => `<div class="li">${avatar(s.id)}<div class="grow"><div class="b">${esc(s.name)}</div><div class="xs muted">${POS[sh.pos]}</div></div><b>${sh.start}–${sh.end}</b></div>`).join('') || '<div class="empty">Никто не работает</div>'}</div>`;
}
function applyBrushOrCell(sid, day) {
  const ym = ui.ym;
  const m = S.months[ym];
  const pub = m && m.status === 'published';
  if (!ui.brush) { ui.cell = { sid, day }; openSheet(cellSheetHtml(sid, ym, day)); return; }
  if (pub && !ui.editReason[ym]) { askReason(ym, () => applyBrushOrCell(sid, day)); return; }
  const b = ui.brush;
  const val = b === 'clear' ? null : OFF[b] ? { off: b } : { t: b };
  const prev = rawCell(sid, dateOf(ym, day));
  if (val && val.t && prev && prev.p) val.p = prev.p;
  setCell(ym, sid, day, val, user, ui.editReason[ym]);
  save();
  render();
}
function askReason(ym, then) {
  ui.afterReason = then;
  openSheet(`<h3>Изменение опубликованного графика</h3><p class="small muted">Сотрудники получат уведомление о каждом изменении их смен. Укажите причину — она будет в уведомлении.</p>
    <label class="f"><span>Причина</span><input class="inp" id="reason-inp" placeholder="Например: подмена за заболевшего"></label>
    <button class="btn primary block" data-act="saveReason">Продолжить</button>`);
  setTimeout(() => $('#reason-inp') && $('#reason-inp').focus(), 50);
}

// ---------- Задачи ----------
const taskSort = (a, b) => (b.urgent - a.urgent) || ((a.due ? new Date(a.due).getTime() : 9e15) - (b.due ? new Date(b.due).getTime() : 9e15));
function taskLiHtml(t) {
  const over = taskOverdue(t);
  const chip = t.status === 'done' ? '<span class="chip ok">выполнено</span>' : t.status === 'cancelled' ? '<span class="chip">отменена</span>' : over ? '<span class="chip bad">просрочена</span>' : t.urgent ? '<span class="chip warn">срочно</span>' : '';
  const meta = [t.assignee !== user.id ? '→ ' + sname(t.assignee) : '', t.due ? 'до ' + dueText(t.due) : '', t.by !== user.id ? 'от ' + sname(t.by) : ''].filter(Boolean).join(' · ');
  return `<div class="li tap" data-act="openTask" data-id="${t.id}"><div class="grow"><div class="b" style="${t.status !== 'open' ? 'text-decoration:line-through;color:var(--ink3)' : ''}">${esc(t.title)}</div><div class="xs muted">${esc(meta)}</div></div>${chip}</div>`;
}
function tasksHtml() {
  const mgr = canManage(user);
  const tabs = mgr ? [['all', 'Все'], ['byme', 'Поставил я'], ['mine', 'Мои']] : [['mine', 'Мои'], ['byme', 'Поставил я']];
  let list = S.tasks.filter((t) => (ui.taskTab === 'mine' ? t.assignee === user.id : ui.taskTab === 'byme' ? t.by === user.id : true));
  const openN = list.filter((t) => t.status === 'open').length;
  list = list.filter((t) => (ui.taskShow === 'open' ? t.status === 'open' : t.status !== 'open'));
  list.sort(ui.taskShow === 'open' ? taskSort : (a, b) => (b.doneAt || b.createdAt) - (a.doneAt || a.createdAt));
  return `<button class="btn primary block" data-act="newTask" style="margin-bottom:12px">+ Поставить задачу</button>
    <div class="seg">${tabs.map(([id, n]) => `<button class="${ui.taskTab === id ? 'on' : ''}" data-act="taskTab" data-t="${id}">${n}</button>`).join('')}</div>
    <div class="row gap6" style="margin:0 2px 10px"><button class="chip ${ui.taskShow === 'open' ? 'brand' : ''}" style="border:0;cursor:pointer" data-act="taskShow" data-s="open">В работе · ${openN}</button><button class="chip ${ui.taskShow === 'closed' ? 'brand' : ''}" style="border:0;cursor:pointer" data-act="taskShow" data-s="closed">Закрытые</button></div>
    <div class="card">${list.length ? `<div class="list">${list.map(taskLiHtml).join('')}</div>` : '<div class="empty">Пусто</div>'}</div>`;
}
function taskFormHtml(prefill = {}) {
  const today = ymd();
  const groups = POS_ORDER.map((p) => {
    const people = activeStaff().filter((s) => s.id !== user.id && s.role !== 'director' && s.pos === p);
    if (!people.length) return '';
    return `<div class="xs b muted mt8">${POS[p].toUpperCase()}</div>${people
      .map((s) => {
        const sh = shiftOf(s.id, today);
        return `<label class="check"><input type="checkbox" name="as" value="${s.id}" ${prefill.assignee === s.id ? 'checked' : ''}><span class="grow">${esc(s.name)}</span>${isWork(sh) ? `<span class="chip ok">сегодня ${sh.start}–${sh.end}</span>` : ''}</label>`;
      })
      .join('')}`;
  }).join('');
  const d = new Date(); d.setHours(d.getHours() + 2, 0, 0, 0);
  const dl = `${ymd(d)}T${pad(d.getHours())}:00`;
  return `<h3>Новая задача</h3>
    <label class="f"><span>Что сделать</span><input class="inp" id="tf-title" placeholder="Например: переклеить ценники на ТВ"></label>
    <label class="f"><span>Подробности</span><textarea class="inp" id="tf-text" placeholder="Необязательно"></textarea></label>
    <div class="grid2"><label class="f"><span>Срок</span><input type="datetime-local" class="inp" id="tf-due" value="${dl}"></label>
    <label class="check" style="margin-top:18px"><input type="checkbox" id="tf-urgent"><span>Срочно</span></label></div>
    <label class="f"><span>Кому</span></label>
    <div class="row gap6 wrap" style="margin-top:-6px"><button class="btn sm soft" data-act="tfOnShift">Все на смене сегодня</button><label class="check" style="padding:0"><input type="checkbox" name="as" value="${user.id}"><span>Себе</span></label></div>
    <div>${groups}</div>
    <button class="btn primary block mt12" data-act="submitTask">Поставить</button>`;
}
function taskSheetHtml(t) {
  const me = t.assignee === user.id, mgr = canManage(user) || t.by === user.id;
  return `<h3>${esc(t.title)}</h3>
    <div class="row gap6 wrap">${t.urgent ? '<span class="chip warn">срочно</span>' : ''}${taskOverdue(t) ? '<span class="chip bad">просрочена</span>' : ''}${t.status === 'done' ? '<span class="chip ok">выполнено</span>' : ''}${t.status === 'cancelled' ? '<span class="chip">отменена</span>' : ''}</div>
    ${t.text ? `<p>${esc(t.text)}</p>` : ''}
    <div class="list mt8">
      <div class="li"><span class="muted grow">Исполнитель</span><b>${esc(staffName(t.assignee))}</b></div>
      <div class="li"><span class="muted grow">Поставил(а)</span><b>${esc(staffName(t.by))}</b></div>
      ${t.due ? `<div class="li"><span class="muted grow">Срок</span><b>${dueText(t.due)}</b></div>` : ''}
      <div class="li"><span class="muted grow">Создана</span><b>${new Date(t.createdAt).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</b></div>
      ${t.doneAt ? `<div class="li"><span class="muted grow">Выполнена</span><b>${new Date(t.doneAt).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</b></div>` : ''}
      ${t.doneComment ? `<div class="li"><span class="muted grow">Комментарий</span><b>${esc(t.doneComment)}</b></div>` : ''}
    </div>
    ${t.status === 'open' && me ? `<label class="f mt12"><span>Комментарий к выполнению</span><input class="inp" id="td-comment" placeholder="Необязательно"></label><button class="btn ok block" data-act="doneTask" data-id="${t.id}">Выполнено</button>` : ''}
    ${t.status === 'open' && mgr ? `<button class="btn block mt8" data-act="cancelTask" data-id="${t.id}">Отменить задачу</button>` : ''}
    ${t.status !== 'open' && mgr ? `<button class="btn block mt8" data-act="reopenTask" data-id="${t.id}">Вернуть в работу</button>` : ''}`;
}

// ---------- Поручения ----------
function dutiesHtml() {
  const mgr = canManage(user);
  const ym = ymOf();
  let html = `<div class="small muted" style="margin:0 4px 12px">Поручение — это зона ответственности смены. Приложение само напоминает всем на смене, а первый, кто нажал «Беру в работу», отвечает за выполнение.</div>`;
  for (const duty of S.settings.duties) {
    const rounds = S.rounds.filter((r) => r.duty === duty.id && r.date === ymd()).sort((a, b) => b.at - a.at);
    const stats = dutyStats(duty.id, ym);
    html += `<div class="card"><div class="row between"><div><h3 style="margin:0">${esc(duty.name)}</h3><div class="xs muted">каждые ${duty.every} мин · ${duty.from}–${duty.to} · ${duty.pos.map((p) => POS[p].toLowerCase()).join(', ')} · эскалация через ${duty.escalate} мин</div></div>${duty.active ? '<span class="chip ok">вкл</span>' : '<span class="chip">выкл</span>'}</div>
      ${mgr ? `<div class="btns mt12"><button class="btn sm soft" data-act="announce" data-d="${duty.id}" ${duty.active ? '' : 'disabled'}>Объявить сейчас</button><button class="btn sm" data-act="editDuty" data-d="${duty.id}">Настроить</button></div>` : ''}</div>`;
    if (duty.active) html += roundCardHtml(duty);
    html += `<h2 class="sec">Сегодня · ${rounds.length}</h2><div class="card">${
      rounds.length
        ? `<div class="list">${rounds
            .map((r) => {
              const st = roundState(r);
              const chip = { done: `<span class="chip ok">${r.count != null && r.count !== '' ? r.count + ' шт.' : 'готово'}</span>`, taken: '<span class="chip brand">собирает</span>', open: '<span class="chip warn">ждёт</span>', late: '<span class="chip bad">никто не взял</span>', missed: '<span class="chip bad">пропущен</span>' }[st];
              const who = r.takenBy ? `${esc(sname(r.takenBy))} · взял через ${durText((r.takenAt - r.at) / 60000)}${r.doneAt ? ' · собрал за ' + durText((r.doneAt - r.takenAt) / 60000) : ''}` : '—';
              return `<div class="li"><b style="width:46px">${r.slot}</b><div class="grow"><div class="small">${who}</div>${r.note ? `<div class="xs muted">${esc(r.note)}</div>` : ''}</div>${chip}</div>`;
            })
            .join('')}</div>`
        : '<div class="empty">Сегодня сборов ещё не было</div>'
    }</div>`;
    html += `<h2 class="sec">За ${monthName(ym)}</h2><div class="card">${
      stats.rows.length
        ? `<div class="list">${stats.rows.map((x) => `<div class="li">${avatar(x.sid, 30)}<div class="grow"><div class="b small">${esc(sname(x.sid))}</div><div class="xs muted">реакция в среднем ${durText(x.avg)} · заказов ${x.items}</div></div><b>${x.n}</b></div>`).join('')}</div>
           ${stats.missed ? `<div class="small mt8" style="color:var(--bad)">Пропущено сборов: <b>${stats.missed}</b></div>` : ''}`
        : '<div class="empty">Данных пока нет</div>'
    }</div>`;
  }
  if (mgr) html += `<button class="btn block" data-act="editDuty" data-d="">+ Новое поручение</button>`;
  return html;
}
function dutyFormHtml(d) {
  const x = d || { id: '', name: '', every: 60, from: S.settings.open, to: fromMin(toMin(S.settings.close) - 60), pos: ['seller', 'pickup'], escalate: 10, active: true };
  return `<h3>${d ? 'Настройка поручения' : 'Новое поручение'}</h3>
    <label class="f"><span>Название</span><input class="inp" id="df-name" value="${esc(x.name)}" placeholder="Например: обход торгового зала"></label>
    <div class="grid3"><label class="f"><span>Каждые, мин</span><input type="number" min="15" step="5" class="inp" id="df-every" value="${x.every}"></label>
    <label class="f"><span>С</span><input type="time" class="inp" id="df-from" value="${x.from}"></label><label class="f"><span>До</span><input type="time" class="inp" id="df-to" value="${x.to}"></label></div>
    <label class="f"><span>Если никто не взял, сообщить управляющему через, мин</span><input type="number" min="1" class="inp" id="df-esc" value="${x.escalate}"></label>
    <label class="f"><span>Кто выполняет (из тех, кто на смене)</span></label>
    <div style="margin-top:-6px">${['seller', 'pickup'].map((p) => `<label class="check"><input type="checkbox" name="dfpos" value="${p}" ${x.pos.includes(p) ? 'checked' : ''}><span>${POS[p]}</span></label>`).join('')}</div>
    <label class="check"><input type="checkbox" id="df-active" ${x.active ? 'checked' : ''}><span>Включено</span></label>
    <button class="btn primary block mt8" data-act="saveDuty" data-d="${x.id}">Сохранить</button>
    ${d && d.id !== 'orders' ? `<button class="btn bad block mt8" data-act="deleteDuty" data-d="${x.id}">Удалить</button>` : ''}`;
}

// ---------- Ещё ----------
function moreHtml() {
  if (ui.sub === 'staff') return staffListHtml();
  if (ui.sub === 'settings') return settingsHtml();
  if (ui.sub === 'log') return logHtml();
  if (ui.sub === 'breaks') return breaksReportHtml();
  const mgr = canManage(user);
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';
  const item = (act, title, sub, extra = '') => `<div class="li tap" data-act="${act}" ${extra}><div class="grow"><div class="b">${title}</div>${sub ? `<div class="xs muted">${sub}</div>` : ''}</div><span class="faint">${ICON.chevR}</span></div>`;
  return `<div class="card"><div class="row">${avatar(user.id, 46)}<div class="grow"><div class="b" style="font-size:17px">${esc(user.name)}</div><div class="small muted">${ROLES[user.role]}${user.role === 'staff' ? ' · ' + POS[user.pos] : ''}</div></div></div></div>
    <div class="card"><div class="list">
      ${perm !== 'granted' && perm !== 'unsupported' ? item('askNotif', 'Включить уведомления', 'Звук и вибрация при новом сборе заказов и задачах') : ''}
      ${mgr ? item('sub', 'Перерывы сегодня', 'Кто, сколько и превышения', 'data-s="breaks"') : ''}
      ${mgr ? item('sub', 'Сотрудники', `${activeStaff().length} человек · PIN-коды, позиции`, 'data-s="staff"') : ''}
      ${mgr ? item('sub', 'Настройки', 'Смены, лимиты обеда, сроки графика', 'data-s="settings"') : ''}
      ${mgr ? item('sub', 'Журнал событий', 'Всё, что происходило', 'data-s="log"') : ''}
    </div></div>
    <div class="card"><div class="list">
      ${SHOP.demo ? item('resetDemo', 'Сбросить демо-данные', 'Вернуть исходный пример') : ''}
      ${item('logout', 'Выйти', 'Сменить пользователя')}
    </div></div>
    <div class="card flat small muted">Прототип. Сейчас данные хранятся только на этом телефоне: уведомления о сборе заказов увидят те, кто входит с этого же устройства. Для работы всей команды с разных телефонов нужен сервер.</div>
    <div class="xs faint" style="text-align:center;margin:10px 0">Версия ${SHOP.version}${SHOP.isTest ? ' · тестовая' : ''}</div>`;
}
const backBtn = () => `<button class="btn ghost" data-act="sub" data-s="" style="margin:-6px 0 6px -8px">${ICON.chevL} Назад</button>`;
function staffListHtml() {
  return `${backBtn()}<button class="btn primary block" data-act="editStaff" data-id="" style="margin-bottom:12px">+ Добавить сотрудника</button>
    ${POS_ORDER.map((p) => {
      const list = S.staff.filter((s) => s.pos === p);
      if (!list.length) return '';
      return `<h2 class="sec">${POS[p]} · ${list.filter((s) => s.active !== false).length}</h2><div class="card"><div class="list">${list
        .map((s) => `<div class="li tap" data-act="editStaff" data-id="${s.id}" style="${s.active === false ? 'opacity:.45' : ''}">${avatar(s.id)}<div class="grow"><div class="b">${esc(s.name)}</div><div class="xs muted">${ROLES[s.role]}${s.active === false ? ' · уволен' : ''}</div></div><span class="faint small">PIN ${canManage(user) ? s.pin : '••••'}</span></div>`)
        .join('')}</div></div>`;
    }).join('')}`;
}
function staffFormHtml(s) {
  const x = s || { id: '', name: '', pin: '', role: 'staff', pos: 'seller', phone: '', active: true };
  const isDir = user.role === 'director';
  return `<h3>${s ? 'Сотрудник' : 'Новый сотрудник'}</h3>
    <label class="f"><span>Имя и фамилия</span><input class="inp" id="sf-name" value="${esc(x.name)}"></label>
    <div class="grid2"><label class="f"><span>PIN (4 цифры)</span><input class="inp" id="sf-pin" inputmode="numeric" maxlength="4" value="${esc(x.pin)}"></label>
    <label class="f"><span>Телефон</span><input class="inp" id="sf-phone" inputmode="tel" value="${esc(x.phone || '')}"></label></div>
    <label class="f"><span>Позиция</span><select class="inp" id="sf-pos">${POS_ORDER.map((p) => `<option value="${p}" ${x.pos === p ? 'selected' : ''}>${POS[p]}</option>`).join('')}</select></label>
    <label class="f"><span>Права</span><select class="inp" id="sf-role" ${!isDir && x.role === 'director' ? 'disabled' : ''}>${Object.entries(ROLES).filter(([k]) => isDir || k !== 'director' || x.role === 'director').map(([k, v]) => `<option value="${k}" ${x.role === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    ${s ? `<label class="check"><input type="checkbox" id="sf-active" ${x.active !== false ? 'checked' : ''}><span>Работает (снимите, если уволен — история сохранится)</span></label>` : ''}
    <button class="btn primary block mt8" data-act="saveStaff" data-id="${x.id}">Сохранить</button>`;
}
function settingsHtml() {
  const st = S.settings;
  const lim = (obj, prefix) => POS_ORDER.map((p) => `<label class="f"><span>${POS[p]}</span><input type="number" min="0" class="inp" id="${prefix}-${p}" value="${obj[p] || 0}"></label>`).join('');
  return `${backBtn()}
    <div class="card"><h3>Магазин</h3>
      <label class="f"><span>Название</span><input class="inp" id="st-name" value="${esc(st.storeName)}"></label>
      <div class="grid2"><label class="f"><span>Открытие</span><input type="time" class="inp" id="st-open" value="${st.open}"></label><label class="f"><span>Закрытие</span><input type="time" class="inp" id="st-close" value="${st.close}"></label></div></div>
    <div class="card"><h3>Сроки графика</h3>
      <div class="grid2"><label class="f"><span>Пожелания до</span><input type="number" min="1" max="28" class="inp" id="st-wish" value="${st.wishesDay}"></label><label class="f"><span>Публикация до</span><input type="number" min="1" max="28" class="inp" id="st-dl" value="${st.deadlineDay}"></label></div>
      <div class="xs muted">Число предыдущего месяца. Например, график на январь — до 25 декабря.</div></div>
    <div class="card"><h3>Минимум людей в зале</h3><div class="grid3">${lim(st.minStaff, 'mn')}</div><div class="xs muted">Если в какой-то час людей меньше — график подсветит день красным.</div></div>
    <div class="card"><h3>Обед</h3>
      <div class="grid2"><label class="f"><span>Длительность, мин</span><input type="number" min="10" class="inp" id="st-lunch" value="${st.lunchMin}"></label><label class="f"><span>Положен при смене от, ч</span><input type="number" min="0" class="inp" id="st-lunchh" value="${st.lunchMinShiftH}"></label></div>
      <div class="xs b muted">ОДНОВРЕМЕННО НА ОБЕДЕ (0 — без ограничения)</div><div class="grid3 mt4">${lim(st.lunchLimit, 'll')}</div></div>
    <div class="card"><h3>Перекур</h3>
      <label class="f"><span>Длительность, мин</span><input type="number" min="1" class="inp" id="st-smoke" value="${st.smokeMin}"></label>
      <div class="xs b muted">ОДНОВРЕМЕННО НА ПЕРЕКУРЕ (0 — без ограничения)</div><div class="grid3 mt4">${lim(st.smokeLimit, 'sl')}</div></div>
    <div class="card"><h3>Шаблоны смен</h3>
      <div id="tpl-list">${st.templates.map((t, i) => tplRowHtml(t, i)).join('')}</div>
      <button class="btn sm soft" data-act="addTpl">+ Добавить шаблон</button></div>
    <button class="btn primary block" data-act="saveSettings">Сохранить настройки</button>`;
}
function tplRowHtml(t, i) {
  return `<div class="row gap6 tpl-row" data-i="${i}" style="margin-bottom:8px"><input class="inp" style="width:52px;padding:8px" data-k="code" value="${esc(t.code)}" maxlength="2"><input class="inp" style="flex:1;padding:8px" data-k="name" value="${esc(t.name)}"><input type="time" class="inp" style="width:96px;padding:8px" data-k="start" value="${t.start}"><input type="time" class="inp" style="width:96px;padding:8px" data-k="end" value="${t.end}"><button class="btn sm" data-act="delTpl" data-i="${i}">✕</button></div>`;
}
function logHtml() {
  const list = S.log.slice().sort((a, b) => b.at - a.at).slice(0, 300);
  return `${backBtn()}<div class="card"><div class="list">${list.map((e) => `<div class="li"><div class="grow"><div class="small">${esc(e.text)}</div><div class="xs faint">${new Date(e.at).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div></div></div>`).join('') || '<div class="empty">Пусто</div>'}</div></div>`;
}
function breaksReportHtml() {
  const list = breaksToday().sort((a, b) => b.start - a.start);
  const by = {};
  for (const b of list) { const x = (by[b.staffId] = by[b.staffId] || { lunch: 0, smoke: 0, smokeN: 0, over: 0 }); const m = ((b.end || nowMs()) - b.start) / 60000; if (b.type === 'lunch') x.lunch += m; else { x.smoke += m; x.smokeN++; } x.over += b.over || 0; }
  return `${backBtn()}<h2 class="sec">Итого по сотрудникам</h2><div class="card">${
    Object.keys(by).length
      ? `<div class="list">${Object.entries(by).map(([sid, x]) => `<div class="li">${avatar(sid, 30)}<div class="grow"><div class="b small">${esc(sname(sid))}</div><div class="xs muted">обед ${durText(x.lunch)} · перекуры ${x.smokeN} (${durText(x.smoke)})</div></div>${x.over ? `<span class="chip bad">+${x.over} мин</span>` : '<span class="chip ok">норма</span>'}</div>`).join('')}</div>`
      : '<div class="empty">Перерывов сегодня не было</div>'
  }</div>
  <h2 class="sec">Все перерывы</h2><div class="card"><div class="list">${list.map((b) => `<div class="li"><div class="grow"><div class="small b">${esc(sname(b.staffId))} · ${BREAKS[b.type].name}</div><div class="xs muted">${hhmm(b.start)}–${b.end ? hhmm(b.end) : 'сейчас'} · ${POS[b.pos]}</div></div>${b.over ? `<span class="chip bad">+${b.over}</span>` : ''}</div>`).join('') || '<div class="empty">—</div>'}</div></div>`;
}
function inboxHtml() {
  const list = inboxOf(user.id).slice(0, 80);
  const seen = S.seen[user.id] || 0;
  return `<h3>Уведомления</h3><div class="list">${list.map((e) => `<div class="li"><div class="grow"><div class="small ${e.at > seen ? 'b' : ''}">${esc(e.text)}</div><div class="xs faint">${new Date(e.at).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div></div>${e.at > seen ? '<span class="chip brand">новое</span>' : ''}</div>`).join('') || '<div class="empty">Пока ничего</div>'}</div>`;
}

// ---------- Нижний лист ----------
function openSheet(html) { $('#sheet').innerHTML = `<div class="grab"></div>${html}`; $('#sheet-wrap').hidden = false; }
function closeSheet() { $('#sheet-wrap').hidden = true; $('#sheet').innerHTML = ''; }

// ---------- Действия ----------
const A = {
  closeSheet,
  go(el) { view = el.dataset.v; ui.sub = null; closeSheet(); render(); window.scrollTo(0, 0); },
  pin(el) { if (ui.pin.length >= 4) return; ui.pin += el.dataset.d; render(); if (ui.pin.length === 4) setTimeout(tryPin, 120); },
  pinDel() { ui.pin = ui.pin.slice(0, -1); render(); },
  demoLogin(el) { login(staffById(el.dataset.id)); },
  logout() { Store.setSession(null); user = null; view = 'today'; ui.sub = null; render(); },
  resetDemo() { if (!confirm('Сбросить все данные и вернуть демо-пример?')) return; Store.clear(); seedDemo(); user = staffById(user.id) || null; if (user) afterLogin(true); render(); toast('Демо-данные восстановлены'); },
  openInbox() { openSheet(inboxHtml()); S.seen[user.id] = nowMs(); save(); updateBadges(); },
  askNotif() { Notification.requestPermission().then(() => render()); },
  sub(el) { ui.sub = el.dataset.s || null; render(); window.scrollTo(0, 0); },

  // перерывы
  startBreak(el) { const r = startBreak(user.id, el.dataset.t); if (!r.ok) toast(r.reason, 'bad'); render(); },
  endBreak() { const b = endBreak(user.id); if (b && b.over) toast(`Перерыв превышен на ${b.over} мин`, 'bad'); render(); },
  joinQueue(el) { joinQueue(user.id, el.dataset.t); toast('Вы в очереди — придёт уведомление, когда освободится'); render(); },
  leaveQueue(el) { leaveQueue(user.id, el.dataset.t); render(); },

  // поручения
  takeRound(el) { const err = takeRound(el.dataset.r, user.id); if (err) toast(err, 'bad'); else toast('Заказы за вами'); render(); },
  finishRound(el) {
    openSheet(`<h3>Сбор завершён</h3><label class="f"><span>Сколько заказов собрано</span><input type="number" min="0" inputmode="numeric" class="inp" id="fr-count" placeholder="Например: 4"></label>
      <label class="f"><span>Комментарий</span><input class="inp" id="fr-note" placeholder="Например: нет в наличии чехла, позвонил клиенту"></label>
      <button class="btn ok block" data-act="finishRoundSave" data-r="${el.dataset.r}">Готово</button>`);
  },
  finishRoundSave(el) { finishRound(el.dataset.r, user.id, $('#fr-count').value, $('#fr-note').value.trim()); closeSheet(); toast('Отмечено. Спасибо!'); render(); },
  releaseRound(el) { if (!confirm('Отказаться от сбора? Остальным придёт уведомление.')) return; releaseRound(el.dataset.r, user.id); render(); },
  announce(el) { announceRound(el.dataset.d, user); toast('Объявлено всем на смене'); render(); },
  editDuty(el) { openSheet(dutyFormHtml(dutyById(el.dataset.d))); },
  saveDuty(el) {
    const name = $('#df-name').value.trim();
    if (!name) return toast('Введите название', 'bad');
    const pos = [...document.querySelectorAll('[name=dfpos]:checked')].map((x) => x.value);
    if (!pos.length) return toast('Выберите, кто выполняет', 'bad');
    const d = { id: el.dataset.d || uid('d'), name, every: Math.max(15, +$('#df-every').value || 60), from: $('#df-from').value, to: $('#df-to').value, escalate: Math.max(1, +$('#df-esc').value || 10), pos, active: $('#df-active').checked };
    const i = S.settings.duties.findIndex((x) => x.id === d.id);
    if (i >= 0) S.settings.duties[i] = d; else S.settings.duties.push(d);
    log('duty_saved', `Поручение «${d.name}» сохранено`, user.id);
    save(); closeSheet(); render();
  },
  deleteDuty(el) { if (!confirm('Удалить поручение?')) return; S.settings.duties = S.settings.duties.filter((x) => x.id !== el.dataset.d); save(); closeSheet(); render(); },

  // задачи
  newTask() { openSheet(taskFormHtml()); },
  tfOnShift() { const ids = onShift(ymd()).map((x) => x.s.id); document.querySelectorAll('[name=as]').forEach((c) => { if (ids.includes(c.value) && c.value !== user.id) c.checked = true; }); },
  submitTask() {
    const title = $('#tf-title').value.trim();
    const assignees = [...document.querySelectorAll('[name=as]:checked')].map((x) => x.value);
    if (!title) return toast('Напишите, что сделать', 'bad');
    if (!assignees.length) return toast('Выберите, кому', 'bad');
    const due = $('#tf-due').value ? new Date($('#tf-due').value).toISOString() : null;
    createTask({ title, text: $('#tf-text').value.trim(), assignees, due, urgent: $('#tf-urgent').checked }, user);
    closeSheet(); toast(assignees.length > 1 ? `Задача поставлена ${assignees.length} сотрудникам` : 'Задача поставлена'); render();
  },
  openTask(el) { openSheet(taskSheetHtml(S.tasks.find((t) => t.id === el.dataset.id))); },
  doneTask(el) { completeTask(el.dataset.id, user, $('#td-comment').value.trim()); closeSheet(); toast('Задача выполнена'); render(); },
  cancelTask(el) { cancelTask(el.dataset.id, user); closeSheet(); render(); },
  reopenTask(el) { reopenTask(el.dataset.id, user); closeSheet(); render(); },
  taskTab(el) { ui.taskTab = el.dataset.t; render(); },
  taskShow(el) { ui.taskShow = el.dataset.s; render(); },

  // график
  schedTab(el) { ui.schedTab = el.dataset.t; render(); },
  month(el) { ui.ym = addMonths(ui.ym, +el.dataset.k); ui.brush = null; ui.resetGrid = true; render(); },
  openMonth(el) { view = 'schedule'; ui.ym = el.dataset.ym; ui.schedTab = canManage(user) ? 'team' : 'my'; render(); window.scrollTo(0, 0); },
  openWishes() { view = 'schedule'; ui.schedTab = 'wish'; render(); window.scrollTo(0, 0); },
  brush(el) { ui.brush = el.dataset.b || null; render(); },
  cell(el) { applyBrushOrCell(el.dataset.s, +el.dataset.d); },
  saveReason() { const v = $('#reason-inp').value.trim(); if (!v) return toast('Укажите причину', 'bad'); ui.editReason[ui.ym] = v; closeSheet(); const f = ui.afterReason; ui.afterReason = null; f && f(); },
  setCell(el) { cellCommit(JSON.parse(el.dataset.v)); },
  setCellCustom() {
    const s = $('#cell-s').value, e = $('#cell-e').value;
    if (!s || !e || toMin(e) <= toMin(s)) return toast('Проверьте время', 'bad');
    cellCommit({ s, e });
  },
  cellPos(el) {
    const { sid, day } = ui.cell;
    const c = rawCell(sid, dateOf(ui.ym, day));
    if (!c || c.off) return toast('Сначала выберите смену', 'bad');
    const v = Object.assign({}, c);
    if (el.dataset.p === staffById(sid).pos) delete v.p; else v.p = el.dataset.p;
    cellCommit(v, true);
  },
  dayInfo(el) { openSheet(dayInfoHtml(el.dataset.date)); },
  publishAsk() {
    const ym = ui.ym;
    const warns = monthWarnings(ym);
    const empty = scheduleStaff().filter((s) => monthTotals(s.id, ym).shifts === 0);
    openSheet(`<h3>Опубликовать график на ${monthName(ym)}?</h3>
      <p class="small muted">Все сотрудники получат уведомление. После публикации каждое изменение смены придёт сотруднику с причиной.</p>
      ${warns.length ? `<div class="banner warn"><div class="grow small"><b>Не хватает людей в ${warns.length} ${plural(warns.length, 'день', 'дня', 'дней')}:</b><br>${warns.slice(0, 6).map((w) => `${w.day}: ${w.lacks.map((l) => `${POS[l.pos].toLowerCase()} ${fromMin(l.from)}–${fromMin(l.to)} (${l.have}/${l.need})`).join(', ')}`).join('<br>')}${warns.length > 6 ? '<br>…' : ''}</div></div>` : '<div class="banner brand"><div class="grow small">Покрытие в норме во все дни</div></div>'}
      ${empty.length ? `<div class="banner warn"><div class="grow small">Без смен: ${empty.map((s) => esc(shortName(s.name))).join(', ')}</div></div>` : ''}
      <button class="btn primary block" data-act="publish">Опубликовать</button>`);
  },
  publish() { publishMonth(ui.ym, user); closeSheet(); toast('График опубликован'); render(); },
  unpublish() { if (!confirm('Снять график с публикации? Сотрудники перестанут его видеть до повторной публикации.')) return; unpublishMonth(ui.ym, user); render(); },
  showChanges() {
    const m = S.months[ui.ym];
    openSheet(`<h3>Изменения после публикации</h3><div class="list">${(m.changes || []).slice().reverse().map((c) => `<div class="li"><div class="grow"><div class="small"><b>${esc(sname(c.sid))}</b>, ${c.day} ${MONTHS_GEN[parseYm(ui.ym).m - 1]}: ${esc(c.was)} → ${esc(c.now)}</div><div class="xs muted">${esc(c.reason || '')} · ${esc(sname(c.by))}, ${new Date(c.at).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div></div></div>`).join('')}</div>`);
  },
  applyWishes() { const n = applyWishes(ui.ym, user); toast(n ? `Проставлено выходных: ${n}` : 'Все пожелания уже учтены'); render(); },
  copyPrev() {
    const ym = ui.ym, prev = addMonths(ym, -1);
    const pm = S.months[prev];
    if (!pm) return toast('Прошлого месяца нет', 'bad');
    if (!confirm(`Заполнить ${monthName(ym)} по образцу ${monthName(prev)}? Смены сдвинутся так, чтобы чередование продолжилось (для 2/2 и похожих).`)) return;
    // Продолжаем цикл: берём последние 28 дней прошлого месяца как образец (4 недели — подходит и для 2/2, и для 5/2)
    const pn = daysIn(prev);
    for (const s of scheduleStaff()) {
      for (let d = 1; d <= daysIn(ym); d++) {
        const src = pn - 28 + ((d - 1) % 28) + 1;
        const c = pm.cells[s.id] && pm.cells[s.id][src];
        setCell(ym, s.id, d, c && c.off === 'vac' ? null : c ? Object.assign({}, c) : null, user, 'копирование');
      }
    }
    save(); toast('Заполнено. Проверьте и учтите пожелания'); render();
  },
  clearMonth() { if (!confirm('Очистить весь черновик месяца?')) return; const m = monthRec(ui.ym, true); m.cells = {}; save(); render(); },
  wishDay(el) { const d = el.dataset.d; if (ui.wishDraft.days[d]) delete ui.wishDraft.days[d]; else ui.wishDraft.days[d] = 1; ui.wishDraft.note = ($('#wish-note') || {}).value || ui.wishDraft.note; render(); },
  saveWish() { const dr = ui.wishDraft; dr.note = $('#wish-note').value.trim(); saveWish(dr.ym, user.id, Object.assign({}, dr.days), dr.note); toast('Пожелания отправлены управляющему'); render(); },

  // сотрудники
  editStaff(el) { openSheet(staffFormHtml(staffById(el.dataset.id))); },
  saveStaff(el) {
    const name = $('#sf-name').value.trim(), pin = $('#sf-pin').value.trim();
    if (!name) return toast('Введите имя', 'bad');
    if (!/^\d{4}$/.test(pin)) return toast('PIN — 4 цифры', 'bad');
    if (S.staff.some((s) => s.pin === pin && s.id !== el.dataset.id && s.active !== false)) return toast('Такой PIN уже занят', 'bad');
    let s = staffById(el.dataset.id);
    if (!s) { s = { id: uid('u') }; S.staff.push(s); }
    Object.assign(s, { name, pin, phone: $('#sf-phone').value.trim(), pos: $('#sf-pos').value, role: $('#sf-role').value, active: $('#sf-active') ? $('#sf-active').checked : true });
    log('staff_saved', `Карточка сотрудника: ${name}`, user.id);
    save(); closeSheet(); render();
  },

  // настройки
  addTpl() { readTpls(); S.settings.templates.push({ id: uid('t_'), code: '?', name: 'Новая смена', start: '10:00', end: '19:00', color: COLORS[S.settings.templates.length % COLORS.length] }); render(); },
  delTpl(el) {
    readTpls();
    const t = S.settings.templates[+el.dataset.i];
    const used = Object.values(S.months).some((m) => Object.values(m.cells).some((row) => Object.values(row).some((c) => c.t === t.id)));
    if (used) return toast('Шаблон уже используется в графике — удалить нельзя', 'bad');
    S.settings.templates.splice(+el.dataset.i, 1); render();
  },
  saveSettings() {
    const st = S.settings;
    const v = (id) => $('#' + id).value;
    const num = (id, def) => { const n = parseInt(v(id), 10); return isNaN(n) ? def : n; };
    st.storeName = v('st-name').trim() || st.storeName;
    st.open = v('st-open'); st.close = v('st-close');
    st.wishesDay = Math.min(28, Math.max(1, num('st-wish', 20)));
    st.deadlineDay = Math.min(28, Math.max(1, num('st-dl', 25)));
    st.lunchMin = num('st-lunch', 60); st.lunchMinShiftH = num('st-lunchh', 6); st.smokeMin = num('st-smoke', 10);
    for (const p of POS_ORDER) { st.minStaff[p] = num('mn-' + p, 0); st.lunchLimit[p] = num('ll-' + p, 0); st.smokeLimit[p] = num('sl-' + p, 0); }
    readTpls();
    log('settings', 'Настройки изменены', user.id);
    save(); toast('Сохранено'); render();
  },
};
function readTpls() {
  document.querySelectorAll('.tpl-row').forEach((row) => {
    const t = S.settings.templates[+row.dataset.i];
    if (!t) return;
    row.querySelectorAll('[data-k]').forEach((inp) => (t[inp.dataset.k] = inp.value.trim() || t[inp.dataset.k]));
  });
}
function cellCommit(val, keepOpen) {
  const { sid, day } = ui.cell;
  const ym = ui.ym;
  const pub = S.months[ym] && S.months[ym].status === 'published';
  let reason = '';
  if (pub) {
    reason = ($('#cell-reason') || {}).value ? $('#cell-reason').value.trim() : '';
    if (!reason) return toast('Укажите причину изменения', 'bad');
    ui.editReason[ym] = reason;
  }
  if (val && val.t && !keepOpen && !('p' in val)) { const prev = rawCell(sid, dateOf(ym, day)); if (prev && prev.p) val.p = prev.p; }
  setCell(ym, sid, day, val, user, reason);
  save();
  if (keepOpen) openSheet(cellSheetHtml(sid, ym, day)); else closeSheet();
  render();
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = A[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el); }
});
document.addEventListener('keydown', (e) => {
  if (user || !/^\d$/.test(e.key)) return;
  if (ui.pin.length < 4) { ui.pin += e.key; render(); if (ui.pin.length === 4) setTimeout(tryPin, 120); }
});

boot();
