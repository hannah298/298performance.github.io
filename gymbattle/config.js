// Firebase-Konfiguration (Projekt „battle-harder“). Diese Werte sind öffentlich –
// geschützt werden die Daten über die Datenbank-Regeln (server/database.rules.json).
export const firebaseConfig = {
  apiKey: "AIzaSyAykfPyhslR5GSvLSRbHw-kCzTvfAtb1nE",
  authDomain: "battle-harder.firebaseapp.com",
  databaseURL: "https://battle-harder-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "battle-harder",
  storageBucket: "battle-harder.firebasestorage.app",
  messagingSenderId: "971821598169",
  appId: "1:971821598169:web:db5138ad009290f0e0c5c8",
  // Für Push: Projekteinstellungen → Cloud Messaging → Web-Push-Zertifikate → Schlüsselpaar
  vapidKey: "",
  // Strava (für Garmin): Client-ID von https://www.strava.com/settings/api
  stravaClientId: ""
};
