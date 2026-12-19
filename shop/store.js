// «Смена» — график, перерывы, задачи и поручения для розничного магазина.
// Прототип: все данные хранятся на этом устройстве (localStorage).
// Чтобы данные были общими для всех телефонов, Store заменяется на работу с сервером (VPS):
// интерфейс тот же — load() / save(state).
window.SHOP = {
  version: '2026.12.19 · прототип 1',
  isTest: /\/test\//.test(location.pathname),
  demo: true,
};
SHOP.ns = 'smena' + (SHOP.isTest ? '_test' : '');

window.Store = {
  load() {
    try {
      const raw = localStorage.getItem(SHOP.ns + ':state');
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.warn('Не удалось прочитать данные', e);
      return null;
    }
  },
  save(state) {
    localStorage.setItem(SHOP.ns + ':state', JSON.stringify(state));
  },
  clear() {
    localStorage.removeItem(SHOP.ns + ':state');
  },
  getSession() {
    return localStorage.getItem(SHOP.ns + ':session');
  },
  setSession(id) {
    if (id) localStorage.setItem(SHOP.ns + ':session', id);
    else localStorage.removeItem(SHOP.ns + ':session');
  },
};
