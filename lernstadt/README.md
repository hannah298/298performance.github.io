# 🏙️ Lernstadt

Lern-Battle-App: Timer laufen lassen → Münzen verdienen → eigene Stadt bauen → Freunde überholen.

Adresse (nach dem Push auf GitHub Pages): `https://hannah298.github.io/298performance.github.io/lernstadt/`

## Sync zwischen Geräten einrichten (einmalig, ca. 5 Minuten, kostenlos)
1. https://console.firebase.google.com → **Projekt hinzufügen** (Google Analytics kann aus).
2. Links **Build → Firestore Database → Datenbank erstellen** (Standort Europa, „Produktionsmodus“).
3. Tab **Regeln** → Folgendes einfügen und **Veröffentlichen**:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{db}/documents {
       match /lernstadt/{id} { allow read, write: if true; }
       match /lernstadt_duels/{id} { allow read, write: if true; }
       match /lernstadt_visits/{id} { allow read, write: if true; }
     }
   }
   ```
4. Projekteinstellungen (⚙️) → **Meine Apps → Web-App (</>)** hinzufügen → das `firebaseConfig`-Objekt kopieren.
5. In `lernstadt/index.html` `const FIREBASE_CONFIG = null;` durch das kopierte Objekt ersetzen, committen, fertig.

Ohne diese Schritte läuft die App im Offline-Modus (nur auf dem jeweiligen Gerät).

Hinweis: Die PIN ist ein einfacher Schutz unter Freunden, keine echte Sicherheit – keine sensiblen Daten eintragen.
