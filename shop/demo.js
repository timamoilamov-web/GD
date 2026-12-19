// Демо-данные для прототипа «Смена». В боевой версии файл не подключается.
'use strict';

function seedDemo() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

  S = emptyState();
  const st = S.settings;
  S.staff = [
    { id: 'd1', name: 'Владимир Кузнецов', pin: '0000', role: 'director', pos: 'manager' },
    { id: 'm1', name: 'Анна Соколова', pin: '1111', role: 'manager', pos: 'manager' },
    { id: 'm2', name: 'Сергей Петров', pin: '2222', role: 'manager', pos: 'manager' },
    { id: 's1', name: 'Дмитрий Лебедев', pin: '3333', role: 'staff', pos: 'seller' },
    { id: 's2', name: 'Екатерина Морозова', pin: '4444', role: 'staff', pos: 'seller' },
    { id: 's3', name: 'Алексей Романов', pin: '5555', role: 'staff', pos: 'seller' },
    { id: 's4', name: 'Мария Титова', pin: '6666', role: 'staff', pos: 'seller' },
    { id: 's5', name: 'Никита Белов', pin: '7777', role: 'staff', pos: 'seller' },
    { id: 's6', name: 'Ольга Васильева', pin: '8888', role: 'staff', pos: 'seller' },
    { id: 's7', name: 'Павел Громов', pin: '9999', role: 'staff', pos: 'seller' },
    { id: 's8', name: 'Юлия Никитина', pin: '1212', role: 'staff', pos: 'seller' },
    { id: 's9', name: 'Артём Жуков', pin: '1313', role: 'staff', pos: 'seller' },
    { id: 'p1', name: 'Ирина Ковалёва', pin: '1414', role: 'staff', pos: 'pickup' },
    { id: 'p2', name: 'Максим Дмитриев', pin: '1515', role: 'staff', pos: 'pickup' },
    { id: 'p3', name: 'Светлана Фролова', pin: '1616', role: 'staff', pos: 'pickup' },
    { id: 'p4', name: 'Роман Егоров', pin: '1717', role: 'staff', pos: 'pickup' },
  ].map((s) => Object.assign({ active: true, phone: '' }, s));

  const cur = ymOf();
  const offsets = { m1: 0, m2: 2, s1: 0, s2: 1, s3: 2, s4: 3, s5: 0, s6: 1, s7: 2, s8: 3, s9: 1, p1: 0, p2: 2, p3: 1, p4: 3 };
  const fill = (ym, uptoDay) => {
    const m = monthRec(ym, true);
    const base = Math.round(new Date(parseYm(ym).y, parseYm(ym).m - 1, 1).getTime() / 86400000);
    for (const s of scheduleStaff()) {
      m.cells[s.id] = {};
      for (let d = 1; d <= Math.min(daysIn(ym), uptoDay || 99); d++) {
        const k = (base + d + offsets[s.id]) % 4;
        if (k >= 2) { m.cells[s.id][d] = { off: 'off' }; continue; }
        let t = 't_d';
        if (s.pos === 'seller') t = pick(['t_d', 't_d', 't_d', 't_u', 't_s', 't_v']);
        if (s.pos === 'pickup') t = pick(['t_d', 't_d', 't_u', 't_v']);
        m.cells[s.id][d] = { t };
      }
    }
    return m;
  };
  // Прошлый и текущий месяц — опубликованы
  const prev = fill(addMonths(cur, -1));
  prev.status = 'published'; prev.publishedAt = msAt(dateOf(addMonths(cur, -2), 24), '18:00'); prev.publishedBy = 'm1';
  const m = fill(cur);
  m.status = 'published'; m.publishedAt = msAt(dateOf(addMonths(cur, -1), 23), '19:30'); m.publishedBy = 'm1';
  // У одной продавщицы — отпуск в середине месяца
  for (let d = 10; d <= Math.min(16, daysIn(cur)); d++) m.cells.s6[d] = { off: 'vac' };
  // Сегодня гарантируем, что Анна, Дмитрий и Ирина на смене (для демо-входа)
  const td = new Date().getDate();
  m.cells.m1[td] = { t: 't_d' }; m.cells.m2[td] = { off: 'off' };
  m.cells.s1[td] = { t: 't_d' }; m.cells.s2[td] = { t: 't_d' }; m.cells.s4[td] = { t: 't_d' };
  m.cells.p1[td] = { t: 't_d' };
  // Иногда продавец выходит на выдачу
  m.cells.s3[td] = { t: 't_s', p: 'pickup' };

  // Следующий месяц — черновик, заполнено около половины
  const next = addMonths(cur, 1);
  fill(next, 14);
  S.wishes[next] = {
    s2: { days: { 3: 1, 4: 1, 18: 1 }, note: 'Сессия в университете', at: nowMs() - 3 * 86400000 },
    s5: { days: { 8: 1, 9: 1 }, note: '', at: nowMs() - 2 * 86400000 },
    p2: { days: { 20: 1, 21: 1, 22: 1 }, note: 'Свадьба брата', at: nowMs() - 86400000 },
    s8: { days: { 1: 1, 2: 1 }, note: '', at: nowMs() - 5 * 3600000 },
  };

  // Сегодняшняя активность — только в рабочее время
  const today = ymd(), t = minOfDay();
  const open = toMin(st.open);
  const duty = st.duties[0];
  if (t > open + 5) {
    const people = eligibleFor(duty, today);
    const past = dutySlots(duty).filter((s) => toMin(s) + duty.every <= t);
    past.forEach((slot, i) => {
      const at = msAt(today, slot);
      const r = { id: `${duty.id}_${today}_${slot}`, duty: duty.id, date: today, slot, at, takenBy: null };
      if (past.length >= 3 && i === past.length - 2) { r.escalatedAt = at + duty.escalate * 60000; S.rounds.push(r); return; }
      r.takenBy = pick(people);
      r.takenAt = at + (2 + Math.floor(rnd() * 10)) * 60000;
      r.doneAt = r.takenAt + (8 + Math.floor(rnd() * 15)) * 60000;
      r.count = 1 + Math.floor(rnd() * 7);
      S.rounds.push(r);
    });
    // Перерывы
    const add = (sid, type, startMin, len) => {
      const pos = posToday(sid);
      const start = msAt(today, fromMin(startMin));
      const end = len == null ? null : start + len * 60000;
      const b = { id: uid('b'), staffId: sid, type, pos, date: today, start, end };
      if (end) b.over = Math.max(0, len - durOf(type));
      S.breaks.push(b);
    };
    if (t > open + 70) add('s2', 'smoke', open + 55, 8);
    if (t > open + 130) add('p1', 'smoke', open + 120, 12);
    if (t > open + 200) add('s4', 'lunch', open + 120, 66);
    if (t > open + 240) add('s1', 'smoke', open + 200, 9);
    if (t > open + 90 && t < toMin(st.close) - 30) {
      add('s2', 'lunch', t - 24, null); // сейчас на обеде
      S.queue.push({ staffId: 's1', type: 'lunch', pos: 'seller', at: nowMs() - 6 * 60000, date: today });
    }
  }

  // Задачи
  const at = (h, m2 = 0, dd = 0) => { const d = new Date(); d.setDate(d.getDate() + dd); d.setHours(h, m2, 0, 0); return d.toISOString(); };
  const T = (title, text, assignee, by, due, extra) => S.tasks.push(Object.assign({ id: uid('t'), title, text, assignee, by, due, urgent: false, status: 'open', createdAt: nowMs() - 3 * 3600000 }, extra || {}));
  T('Переклеить ценники на телевизоры (акция)', 'Новые цены с сегодняшнего дня, ценники распечатаны — лежат у кассы.', 's1', 'm1', at(18), { urgent: true });
  T('Проверить демо-смартфоны', 'Заряд, сброс до заводских, защитные тросики на месте.', 's2', 'm1', at(14));
  T('Принять поставку аксессуаров', 'Чехлы и стёкла, накладная у управляющего. Расхождения — фото в чат.', 'p1', 'm1', at(16));
  T('Выставить новые наушники на стенд', '', 's4', 'm1', at(19, 30));
  T('Обновить выкладку ноутбуков после продаж', '', 's1', 'm2', at(12, 0, -1), { createdAt: nowMs() - 26 * 3600000 });
  T('Пересчитать витрину с часами', 'Сверить с остатками в 1С.', 's3', 'm1', at(13), { status: 'done', doneAt: nowMs() - 3600000, doneComment: 'Всё сходится, 24 шт.' });
  T('Подготовить график отпусков на лето', 'Собрать пожелания у всех.', 'm2', 'd1', at(18, 0, 5));

  log('demo', 'Демо-данные созданы', null);
  S.demoSeeded = nowMs();
  save();
}
