# GymBattle – Live-Modus einrichten (ca. 5 Minuten, kostenlos)

1. Auf https://console.firebase.google.com mit einem Google-Konto ein neues Projekt anlegen (Google Analytics kann aus bleiben).
2. **Build → Authentication → Loslegen → Anmeldeanbieter „Anonym“** aktivieren.
3. **Build → Realtime Database → Datenbank erstellen** (Standort: europe-west1, „Gesperrter Modus“).
   Unter **Regeln** diesen Text einfügen und veröffentlichen:
   ```json
   { "rules": { "crews": { "$crew": {
       ".read": "auth != null",
       "members": { "$uid": { ".write": "auth.uid === $uid" } },
       "status":  { "$uid": { ".write": "auth.uid === $uid" } },
       "workouts": { "$id": { ".write": "auth != null && (!data.exists() || data.child('uid').val() === auth.uid)" } },
       "feed": { "$id": {
         ".write": "auth != null && (!data.exists() || data.child('uid').val() === auth.uid)",
         "r": { "$uid": { ".write": "auth.uid === $uid" } } } }
   } } } }
   ```
4. **Projektübersicht → Web-App hinzufügen (</>)**, einen Namen eingeben und die angezeigten Werte
   (`apiKey`, `authDomain`, `databaseURL`, `projectId`, `appId`) in `gymbattle/config.js` eintragen.
5. Speichern und hochladen – fertig. Der gelbe „Demo-Modus“-Hinweis verschwindet dann.

Die Firebase-Werte in `config.js` sind keine Geheimnisse: Geschützt wird die Datenbank über die Regeln oben.
