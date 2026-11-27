# EIF – medlems- och aktivitetssystem (prototyp)

Prototyp som visar hur medlemmar, lag och aktiviteter kan hanteras.
All data är fiktiv. Ingen databas används: ändringar sparas i webbläsaren
(localStorage) och kan nollställas med knappen "Återställ demo" i footern.

## Starta projektet

1. Klona repot och öppna mappen i VS Code.
2. Installera tillägget **Live Server**.
3. Högerklicka på `index.html` och välj **Open with Live Server**.

Öppna inte filerna genom att dubbelklicka på dem. `fetch` fungerar inte
via `file://`.

## Roller och sidor

| Roll | Sida | Ansvarig |
|---|---|---|
| Alla (rollval, header, footer) | `index.html` | Person 1 Jolanda |
| Fotbollsspelare | `spelare.html` | Person 2 Nina |
| Vårdnadshavare | `vardnadshavare.html` | Person 4 Daniel |
| Lagledare och tränare | `laget.html` | Person 3 Roland |
| Administratör | `admin.html` | Person 1 Jolanda (lägst prioritet) |

## Vem äger vilka filer

| Person | Filer |
|---|---|
| 1 | `index.html`, `admin.html`, `components/`, `css/style.css`, `css/admin.css`, `js/data.js`, `js/include.js`, `js/roller.js`, `js/state.js`, `js/index.js`, `js/admin.js` |
| 2 | `spelare.html`, `css/spelare.css`, `js/spelare.js`, `js/aktivitetskort.js` |
| 3 | `laget.html`, `css/laget.css`, `js/laget.js` |
| 4 | `vardnadshavare.html`, `css/vardnadshavare.css`, `js/vardnadshavare.js` |

Ändra bara dina egna filer. Behöver du något ändrat i en gemensam fil
(`style.css`, `roller.js`, `state.js`, `header.html`, `footer.html`),
be Person 1 om det eller öppna en Pull Request.

## Arbetssätt i Git

- En gren per uppgift, till exempel `feature/spelarvy`.
- `main` är skyddad: allt går via Pull Request med en granskare.
- Kör `git pull` varje gång du börjar arbeta.
- Små commits med tydliga meddelanden.

## Så använder en sida datan

```html
<script src="js/data.js"></script>
<script src="js/roller.js"></script>
<script src="js/state.js"></script>
<script src="js/include.js"></script>
<script src="js/din-sida.js"></script>
```

```javascript
async function start() {
  const inloggning = kravRoll(["spelare"]);   // skyddar sidan
  await initState();                          // en gång per sida
  if (!inloggning) return;
  // ...använd funktionerna i state.js
}
start();
```

## Funktioner i state.js

RÖR INGET I state.js filen!!! 
Behövs verkligen något mer, finns det tre vägar:

-Ändra state.js via en egen branch och pull request. Det är den vanliga vägen. Kamraten lägger till eller ändrar en funktion på en egen branch och ber Jolanda granska. 
-Be Jolanda lägga till funktionen. Det passar bra när ändringen är liten eller rör flera vyer.
-Skriva en hjälpfunktion i sin egen fil. Det går bra för sådant som bara gäller presentationen. Exempel är att formatera ett datum, sortera eller filtrera listan som hamtaAktiviteter returnerar, eller bygga HTML.

Två saker att se upp med!!!
-Rör inte datan eller localStorage direkt från de egna filerna. Allt som ändrar anmälningar eller betalningar ska gå via state.js. Annars hamnar vyerna i otakt, till exempel så att Ninas spelarvy och Rolands lagvy visar olika saker.
-Alla skript delar samma globala namnrymd. En hjälpfunktion med samma namn som en i en annan fil, eller i state.js, skriver över den utan att något varnar. Det är samma problem som _intern-objektet var till för att undvika. Ge hjälpfunktionerna specifika namn, eller lägg dem inuti start().

Funktionerna med understreck, till exempel _kontrollera och _intern (hittas i state.js), är bara privata av konvention. De går att anropa från andra filer men SKA INTE användas där.

| Funktion | Returnerar |
|---|---|
| `initState()` | Promise. Anropas en gång per sida. |
| `hamtaAktiviteter(lag)` | Lagets aktiviteter sorterade på datum, med extra fält `anmalda` och `lediga` |
| `hamtaAktivitet(id)` | En aktivitet (med `anmalda` och `lediga`) eller `null` |
| `hamtaAnmalda(aktivitetId)` | `{ medlemsnummer, namn, lag, betald }` per anmäld |
| `arAnmald(aktivitetId, medlemsnr)` | `true` eller `false` |
| `anmal(aktivitetId, medlemsnr)` | `{ ok: true }` eller `{ ok: false, orsak }` |
| `avregistrera(aktivitetId, medlemsnr)` | `{ ok: true }` eller `{ ok: false, orsak }` |
| `arBetald(aktivitetId, medlemsnr)` | `true` om årsavgiften är betald eller admin har markerat |
| `markeraBetald(aktivitetId, medlemsnr)` | `{ ok: true }` eller `{ ok: false, orsak }` |
| `hamtaMedlem(medlemsnr)` | `{ medlemsnummer, namn, lag, arsavgiftBetald }` eller `null` |
| `hamtaBarn(vardnadshavare)` | Lista med medlemmar (samma form som `hamtaMedlem`) |
| `hamtaLag()` | Alla lagnamn, sorterade |
| `aterstallDemo()` | Nollställer alla ändringar |

Inloggningen (`roller.js`): `hamtaInloggning()` ger `{ roll, identitet }`, där
`identitet` är medlemsnummer (spelare), vårdnadshavarens namn
(vårdnadshavare), lagnamn (lagledare, tränare) eller `null` (admin).

## Avgränsningar för prototypen

Följande ingår inte: min/max deltagare utöver lediga platser, åldersgräns,
reservlista, återkommande evenemang, anmälningsdeadline, sökning för admin
och ångra betalningsmarkering.

## OBSERVERA

Repot är publikt. Lägg aldrig in riktiga medlemsuppgifter i `data/`.
Inloggningen är simulerad och ger ingen riktig säkerhet.