// Schickt Push-Nachrichten an die Crew, sobald im Feed etwas Neues passiert.
const { onValueCreated } = require('firebase-functions/v2/database');
const admin = require('firebase-admin');
admin.initializeApp();

const NAMES = { squat: 'Kniebeuge', deadlift: 'Kreuzheben', bench: 'Bankdrücken', ohp: 'Schulterdrücken', row: 'Rudern',
  lunge: 'Ausfallschritt', hipthrust: 'Hip Thrust', pushup: 'Liegestütz', curl: 'Bizeps-Curl', plank: 'Unterarmstütz' };

exports.notifyCrew = onValueCreated({ ref: '/crews/{crew}/feed/{id}', region: 'europe-west1' }, async (event) => {
  const f = event.data.val(); if (!f || !f.uid) return;
  const crewRef = admin.database().ref(`crews/${event.params.crew}`);
  const [members, tokens] = await Promise.all([crewRef.child('members').get(), crewRef.child('tokens').get()]);
  const name = members.child(f.uid).child('name').val() || 'Jemand';
  const when = f.when ? new Date(f.when).toLocaleString('de-DE', { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' }) : '';
  const msg = {
    start:   [`${name} ist jetzt im Gym 🔥`, 'Zieh nach!'],
    workout: [`${name} hat trainiert 💪`, f.w ? `${f.w.type} · ${f.w.min} min` : ''],
    msg:     [name, f.text || ''],
    pr:      [`${name} hat einen neuen Rekord 🏆`, `${NAMES[f.ex] || f.ex}: ${f.kg} kg × ${f.reps}`],
    date:    [`${name} schlägt ein Gym-Date vor 📅`, `${when}${f.place ? ' · ' + f.place : ''}`],
    join:    [`${name} ist der Crew beigetreten 👋`, 'Jetzt wird gebattelt!']
  }[f.kind];
  if (!msg) return;

  const list = [], owners = [];
  tokens.forEach(u => { if (u.key !== f.uid) u.forEach(t => { list.push(t.val()); owners.push(t.ref); }); });
  if (!list.length) return;
  const res = await admin.messaging().sendEachForMulticast({
    tokens: list,
    notification: { title: msg[0], body: msg[1] },
    webpush: { headers: { Urgency: 'high' } },
    data: { tag: f.kind }
  });
  // Abgelaufene Geräte-Tokens aufräumen
  await Promise.all(res.responses.map((r, i) => !r.success && /registration-token-not-registered|invalid-argument/.test(r.error?.code || '') ? owners[i].remove() : null));
});

// ---------------- Strava (Garmin → Strava → GymBattle) ----------------
const { onCall, onRequest, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret, defineString } = require('firebase-functions/params');
const STRAVA_ID = defineString('STRAVA_CLIENT_ID');
const STRAVA_SECRET = defineSecret('STRAVA_CLIENT_SECRET');
const STRAVA_VERIFY = defineString('STRAVA_VERIFY_TOKEN', { default: 'gymbattle' });
const opts = { region: 'europe-west1', secrets: [STRAVA_SECRET] };

const TYPE = { Run: 'Laufen', TrailRun: 'Laufen', VirtualRun: 'Laufen', Ride: 'Radfahren', GravelRide: 'Radfahren', MountainBikeRide: 'Radfahren',
  EBikeRide: 'Radfahren', VirtualRide: 'Spinning', Swim: 'Schwimmen', Walk: 'Wandern', Hike: 'Wandern', WeightTraining: 'Kraft',
  Yoga: 'Yoga', Pilates: 'Yoga', Crossfit: 'Kurs', HighIntensityIntervalTraining: 'Kurs', Workout: 'Cardio', Elliptical: 'Cardio', StairStepper: 'Cardio', Rowing: 'Cardio' };

async function stravaToken(body) {
  const r = await fetch('https://www.strava.com/oauth/token', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: STRAVA_ID.value(), client_secret: STRAVA_SECRET.value(), ...body }) });
  if (!r.ok) throw new Error('strava token ' + r.status);
  return r.json();
}
// Tokens liegen unter /private – laut Datenbank-Regeln für Apps nicht lesbar.
async function accessToken(uid) {
  const ref = admin.database().ref(`private/strava/${uid}`), t = (await ref.get()).val();
  if (!t) throw new Error('not connected');
  if (t.expires_at * 1000 > Date.now() + 60000) return t;
  const n = await stravaToken({ grant_type: 'refresh_token', refresh_token: t.refresh_token });
  const upd = { access_token: n.access_token, refresh_token: n.refresh_token, expires_at: n.expires_at };
  await ref.update(upd); return { ...t, ...upd };
}
async function importActivity(t, a) {
  const key = 'strava_' + a.id, crew = admin.database().ref(`crews/${t.crew}`);
  if ((await crew.child('workouts/' + key).get()).exists()) return 0;
  const min = Math.max(1, Math.round((a.moving_time || a.elapsed_time || 60) / 60));
  const hr = a.average_heartrate || 0;
  const w = { uid: t.uid, type: TYPE[a.sport_type] || TYPE[a.type] || 'Cardio', min: Math.min(min, 300),
    int: hr >= 150 ? 1.6 : hr && hr < 120 ? 1 : 1.3, note: (a.name || '') + (a.distance > 0 ? ` · ${(a.distance / 1000).toFixed(1).replace('.', ',')} km` : ''),
    d: Date.parse(a.start_date) || Date.now(), src: 'strava' };
  await crew.update({ ['workouts/' + key]: w, ['feed/' + key]: { uid: t.uid, kind: 'workout', d: Date.now(), w: { type: w.type, min: w.min, int: w.int, note: w.note, src: 'strava' } } });
  return 1;
}
async function syncRecent(uid, days) {
  const t = await accessToken(uid);
  const after = Math.floor((Date.now() - days * 864e5) / 1000);
  const r = await fetch(`https://www.strava.com/api/v3/athlete/activities?after=${after}&per_page=50`, { headers: { Authorization: 'Bearer ' + t.access_token } });
  if (!r.ok) throw new Error('strava list ' + r.status);
  let n = 0; for (const a of await r.json()) n += await importActivity(t, a);
  await admin.database().ref(`crews/${t.crew}/strava/${uid}`).update({ last: Date.now() });
  return n;
}

exports.stravaConnect = onCall(opts, async (req) => {
  const uid = req.auth?.uid, { code, crew } = req.data || {};
  if (!uid || !code || !/^[A-Z0-9]{6}$/.test(crew || '')) throw new HttpsError('invalid-argument', 'code/crew');
  if (!(await admin.database().ref(`crews/${crew}/members/${uid}`).get()).exists()) throw new HttpsError('permission-denied', 'not in crew');
  const t = await stravaToken({ code, grant_type: 'authorization_code' });
  const athlete = t.athlete || {};
  await admin.database().ref().update({
    [`private/strava/${uid}`]: { uid, crew, athleteId: athlete.id, access_token: t.access_token, refresh_token: t.refresh_token, expires_at: t.expires_at },
    [`private/stravaAthletes/${athlete.id}`]: uid,
    [`crews/${crew}/strava/${uid}`]: { athlete: athlete.firstname || '', at: Date.now() }
  });
  return { imported: await syncRecent(uid, 7) };
});

exports.stravaSync = onCall(opts, async (req) => {
  if (!req.auth?.uid) throw new HttpsError('unauthenticated', 'login');
  return { imported: await syncRecent(req.auth.uid, 14) };
});

// Strava meldet neue Aktivitäten hierhin (einmalig abonnieren, siehe ANLEITUNG.md)
exports.stravaWebhook = onRequest(opts, async (req, res) => {
  if (req.method === 'GET') {
    if (req.query['hub.verify_token'] !== STRAVA_VERIFY.value()) return res.sendStatus(403);
    return res.json({ 'hub.challenge': req.query['hub.challenge'] });
  }
  const e = req.body || {};
  try {
    const uid = (await admin.database().ref(`private/stravaAthletes/${e.owner_id}`).get()).val();
    if (!uid) return;
    if (e.object_type === 'athlete' && e.updates?.authorized === 'false') {
      const t = (await admin.database().ref(`private/strava/${uid}`).get()).val();
      await admin.database().ref().update({ [`private/strava/${uid}`]: null, [`private/stravaAthletes/${e.owner_id}`]: null, ...(t ? { [`crews/${t.crew}/strava/${uid}`]: null } : {}) });
      return;
    }
    if (e.object_type !== 'activity' || e.aspect_type !== 'create') return;
    const t = await accessToken(uid);
    const r = await fetch(`https://www.strava.com/api/v3/activities/${e.object_id}`, { headers: { Authorization: 'Bearer ' + t.access_token } });
    if (r.ok) { await importActivity(t, await r.json()); await admin.database().ref(`crews/${t.crew}/strava/${uid}`).update({ last: Date.now() }); }
  } catch (err) { console.error('strava webhook', err); }
  finally { if (!res.headersSent) res.sendStatus(200); }
});
