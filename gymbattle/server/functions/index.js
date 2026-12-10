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
