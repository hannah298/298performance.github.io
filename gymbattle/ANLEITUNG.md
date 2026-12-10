# GymBattle – Live-Modus einrichten (ca. 5 Minuten, kostenlos)

1. Auf https://console.firebase.google.com mit einem Google-Konto ein neues Projekt anlegen (Google Analytics kann aus bleiben).
2. **Build → Authentication → Loslegen → Anmeldeanbieter „Anonym“** aktivieren.
3. **Build → Realtime Database → Datenbank erstellen** (Standort: europe-west1, „Gesperrter Modus“).
   Unter **Regeln** den Inhalt von `server/database.rules.json` einfügen und veröffentlichen.
4. **Projektübersicht → Web-App hinzufügen (</>)**, einen Namen eingeben und die angezeigten Werte
   (`apiKey`, `authDomain`, `databaseURL`, `projectId`, `appId`) in `gymbattle/config.js` eintragen.
5. Speichern und hochladen – fertig. Der gelbe „Demo-Modus“-Hinweis verschwindet dann.

Die Firebase-Werte in `config.js` sind keine Geheimnisse: Geschützt wird die Datenbank über die Regeln oben.

## Push-Benachrichtigungen (optional, ca. 10 Minuten)

Damit Nachrichten auch bei geschlossener App ankommen, braucht es eine kleine Server-Funktion (`server/functions`).

1. Firebase-Projekt auf den **Blaze-Tarif** umstellen (Kreditkarte nötig, für zwei bis zehn Personen praktisch kostenlos – am besten ein Budget-Limit von 1 € setzen).
2. **Projekteinstellungen → Cloud Messaging → Web-Push-Zertifikate → Schlüsselpaar generieren** und den Schlüssel als `vapidKey` in `config.js` eintragen.
3. Auf einem Computer mit Node.js:
   ```bash
   npm install -g firebase-tools
   cd gymbattle/server
   firebase login
   firebase use --add          # euer Projekt auswählen
   (cd functions && npm install)
   firebase deploy --only functions,database
   ```
4. In der App unter **Profil → Push-Benachrichtigungen → Aktivieren** tippen.
   Auf dem iPhone geht das nur, wenn die App vorher über „Teilen → Zum Home-Bildschirm“ hinzugefügt wurde (ab iOS 16.4).

## Strava / Garmin verbinden (optional, ca. 10 Minuten)

Garmin schickt Trainings automatisch an Strava, GymBattle holt sie von dort ab. Braucht die Server-Funktionen (Blaze-Tarif, siehe oben).

1. In der **Garmin Connect App → Einstellungen → Verbundene Apps → Strava** verbinden.
2. Auf https://www.strava.com/settings/api eine App anlegen:
   - *Website*: eure GitHub-Pages-Adresse
   - *Authorization Callback Domain*: nur der Domain-Name, z. B. `hannah298.github.io`
3. Die **Client-ID** als `stravaClientId` in `config.js` eintragen.
4. Im Ordner `gymbattle/server`:
   ```bash
   firebase functions:secrets:set STRAVA_CLIENT_SECRET     # Client-Secret von Strava einfügen
   firebase deploy --only functions,database                # fragt nach STRAVA_CLIENT_ID → Client-ID eingeben
   ```
5. Einmalig den Strava-Webhook anmelden, damit neue Trainings sofort ankommen
   (die URL der Funktion `stravaWebhook` zeigt `firebase deploy` an):
   ```bash
   curl -X POST https://www.strava.com/api/v3/push_subscriptions \
     -F client_id=DEINE_CLIENT_ID -F client_secret=DEIN_CLIENT_SECRET \
     -F callback_url=https://europe-west1-PROJEKT.cloudfunctions.net/stravaWebhook \
     -F verify_token=gymbattle
   ```
6. In der App: **Profil → Strava · Garmin → Verbinden**. Die Trainings der letzten 7 Tage werden sofort übernommen,
   danach kommt jedes neue Garmin-Training automatisch – mit Push an die Crew.
