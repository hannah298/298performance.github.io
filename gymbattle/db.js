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
  // Vorhandene Anmeldung (anonym oder mit E-Mail) weiterverwenden, nur sonst anonym anmelden
  const user = await new Promise(res => { const off = a.onAuthStateChanged(auth, u => { off(); res(u); }); });
  const cred = { user: user || (await a.signInAnonymously(auth)).user };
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
  const authErr = e => { const m = { 'auth/email-already-in-use': 'Diese E-Mail ist schon vergeben', 'auth/invalid-email': 'Ungültige E-Mail-Adresse',
    'auth/weak-password': 'Passwort braucht mindestens 6 Zeichen', 'auth/invalid-credential': 'E-Mail oder Passwort falsch', 'auth/wrong-password': 'E-Mail oder Passwort falsch',
    'auth/user-not-found': 'Kein Konto mit dieser E-Mail', 'auth/too-many-requests': 'Zu viele Versuche – bitte kurz warten',
    'auth/credential-already-in-use': 'Diese E-Mail gehört schon zu einem anderen Konto', 'auth/operation-not-allowed': 'E-Mail-Anmeldung ist in Firebase noch nicht aktiviert' };
    return new Error(m[e.code] || e.message); };
  var account = {
    email: () => auth.currentUser?.email || null,
    // Anonymes Konto mit E-Mail + Passwort sichern – UID und alle Daten bleiben gleich
    secure: async (email, pw) => { try { await a.linkWithCredential(auth.currentUser, a.EmailAuthProvider.credential(email, pw)); } catch (e) { throw authErr(e); } },
    login: async (email, pw) => { try { return (await a.signInWithEmailAndPassword(auth, email, pw)).user.uid; } catch (e) { throw authErr(e); } },
    reset: async email => { try { await a.sendPasswordResetEmail(auth, email); } catch (e) { throw authErr(e); } },
    logout: () => a.signOut(auth)
  };
  api = {
    account,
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
  const acc = () => JSON.parse(localStorage.getItem('gb-demo-acc') || '{}');
  const accSave = o => localStorage.setItem('gb-demo-acc', JSON.stringify(o));
  api = {
    account: {
      email: () => Object.entries(acc()).find(([, v]) => v.uid === uid)?.[0] || null,
      secure: async (email, pw) => { const o = acc(); if (o[email]) throw new Error('Diese E-Mail ist schon vergeben'); if (pw.length < 6) throw new Error('Passwort braucht mindestens 6 Zeichen'); o[email] = { pw, uid }; accSave(o); },
      login: async (email, pw) => { const x = acc()[email]; if (!x || x.pw !== pw) throw new Error('E-Mail oder Passwort falsch'); sessionStorage.setItem('gb-demo-uid', x.uid); return x.uid; },
      reset: async () => {},
      logout: async () => sessionStorage.removeItem('gb-demo-uid')
    },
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
