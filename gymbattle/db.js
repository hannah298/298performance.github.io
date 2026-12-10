// Kleine Datenschicht: Firebase Realtime Database oder lokaler Demo-Modus.
import { firebaseConfig } from './config.js';

const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
export const isDemo = !firebaseConfig.databaseURL;

let api;
export let pushSupported = false;
export let call = async () => { throw new Error('demo'); };
export const stravaClientId = firebaseConfig.stravaClientId;
export let enablePush = async () => { throw new Error('push'); };

if (!isDemo) {
  const { initializeApp } = await import(FB + 'firebase-app.js');
  const d = await import(FB + 'firebase-database.js');
  const a = await import(FB + 'firebase-auth.js');
  const app = initializeApp(firebaseConfig);
  const db = d.getDatabase(app);
  const auth = a.getAuth(app);
  const cred = await a.signInAnonymously(auth);
  pushSupported = !!firebaseConfig.vapidKey && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  enablePush = async () => {
    if (await Notification.requestPermission() !== 'granted') throw new Error('denied');
    const m = await import(FB + 'firebase-messaging.js');
    return m.getToken(m.getMessaging(app), { vapidKey: firebaseConfig.vapidKey, serviceWorkerRegistration: await navigator.serviceWorker.ready });
  };
  call = async (name, data) => {
    const f = await import(FB + 'firebase-functions.js');
    return (await f.httpsCallable(f.getFunctions(app, 'europe-west1'), name)(data)).data;
  };
  api = {
    uid: cred.user.uid,
    now: () => Date.now(),
    listen: (p, cb) => d.onValue(d.ref(db, p), s => cb(s.val())),
    listenLast: (p, n, cb) => d.onValue(d.query(d.ref(db, p), d.limitToLast(n)), s => cb(s.val())),
    get: async p => (await d.get(d.ref(db, p))).val(),
    set: (p, v) => d.set(d.ref(db, p), v),
    update: (p, v) => d.update(d.ref(db, p), v),
    push: (p, v) => d.push(d.ref(db, p), v),
    remove: p => d.remove(d.ref(db, p)),
    // Präsenz: online solange die Verbindung steht, beim Trennen automatisch offline
    presence(p) {
      d.onValue(d.ref(db, '.info/connected'), s => {
        if (!s.val()) return;
        d.onDisconnect(d.ref(db, p)).update({ online: false, seen: d.serverTimestamp() })
          .then(() => d.update(d.ref(db, p), { online: true, seen: d.serverTimestamp() }));
      });
    }
  };
} else {
  // Demo: alles in localStorage, synchronisiert zwischen Tabs desselben Browsers.
  const K = 'gb-demo-db';
  const read = () => JSON.parse(localStorage.getItem(K) || '{}');
  const write = o => { localStorage.setItem(K, JSON.stringify(o)); fire(); };
  const subs = new Set();
  const fire = () => subs.forEach(f => f());
  addEventListener('storage', e => e.key === K && fire());
  const at = (o, p) => p.split('/').filter(Boolean).reduce((x, k) => x?.[k], o) ?? null;
  const put = (o, p, v) => { const ks = p.split('/').filter(Boolean); let x = o; ks.slice(0, -1).forEach(k => x = x[k] ??= {}); if (v === null) delete x[ks.at(-1)]; else x[ks.at(-1)] = v; };
  let uid = sessionStorage.getItem('gb-demo-uid') || 'u' + Math.random().toString(36).slice(2, 9);
  sessionStorage.setItem('gb-demo-uid', uid);
  const lastN = (o, n) => o && Object.fromEntries(Object.entries(o).slice(-n));
  api = {
    uid, now: () => Date.now(),
    listen(p, cb) { const f = () => cb(at(read(), p)); subs.add(f); f(); },
    listenLast(p, n, cb) { const f = () => cb(lastN(at(read(), p), n)); subs.add(f); f(); },
    get: async p => at(read(), p),
    set: async (p, v) => { const o = read(); put(o, p, v); write(o); },
    update: async (p, v) => { const o = read(); Object.entries(v).forEach(([k, x]) => put(o, p + '/' + k, x)); write(o); },
    push: async (p, v) => { const o = read(); put(o, p + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), v); write(o); },
    remove: async p => { const o = read(); put(o, p, null); write(o); },
    presence(p) {
      api.update(p, { online: true, seen: Date.now() });
      addEventListener('pagehide', () => api.update(p, { online: false, seen: Date.now() }));
    }
  };
}

export default api;
