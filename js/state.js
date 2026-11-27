
// ägs av Person 1 - Jolanda
/* ==========================================================================
   state.js – gemensam logik för anmälningar och betalningar (prototyp)

   ANVÄNDNING (på varje sida som behöver datan):

     <script src="js/data.js"></script>
     <script src="js/state.js"></script>
     <script src="js/din-sida.js"></script>

     // i din-sida.js:
     async function start() {
       await initState();                       // ladda data (görs en gång)
       const aktiviteter = hamtaAktiviteter("EIF Fotboll - P7");
       ...
     }
     start();

   Alla andra funktioner är vanliga (synkrona) funktioner som man kan anropa
   direkt efter att initState() är klar.

   Datan byggs första gången utifrån JSON-filerna. Alla ändringar sparas i
   webbläsarens localStorage, så de följer med mellan sidorna. Knappen
   "Återställ demo" ska anropa aterstallDemo().

   OBS: Alla vanliga <script>-filer delar globalt namnutrymme. Deklarera
   därför inte egna variabler eller funktioner med samma namn som här.
   ========================================================================== */

const STATE_NYCKEL = "eif_state_v1"; // byt till v2 om JSON-filerna ändras

// Intern data – använd inte direkt från andra filer
const _intern = {
  aktiviteter: [],
  medlemmar: [],
  aktivitetPerId: new Map(),
  medlemPerNummer: new Map(),
  state: null,
  initPromise: null
};

/* ---------- Start ---------- */

function initState() {
  if (!_intern.initPromise) {
    _intern.initPromise = (async () => {
      const [schema, register] = await Promise.all([
        hamtaData("schema"),
        hamtaData("medlemmar")
      ]);

      _intern.aktiviteter = schema.aktiviteter;
      _intern.medlemmar = register.medlemmar;
      _intern.aktivitetPerId = new Map(schema.aktiviteter.map(a => [a.id, a]));
      _intern.medlemPerNummer = new Map(
        register.medlemmar.map(m => [m.medlemsnummer, m])
      );

      _intern.state = _lasState() || _byggStartState();
      _sparaState();
    })().catch(fel => {
      _intern.initPromise = null; // gör det möjligt att försöka igen
      throw fel;
    });
  }
  return _intern.initPromise;
}

async function aterstallDemo() {
  await initState();
  _intern.state = _byggStartState();
  _sparaState();
}

/* ---------- Aktiviteter ---------- */

// Returnerar aktiviteter sorterade på datum och tid.
// Ange lag för att bara få det lagets aktiviteter (utan lag: alla 700).
// Varje aktivitet får två extra fält: anmalda och lediga.
function hamtaAktiviteter(lag) {
  _kontrollera();
  return _intern.aktiviteter
    .filter(a => !lag || a.namn === lag)
    .sort((a, b) => (a.datum + a.tid).localeCompare(b.datum + b.tid))
    .map(_beriaktivitet);
}

function hamtaAktivitet(aktivitetId) {
  _kontrollera();
  const a = _hittaAktivitet(aktivitetId);
  return a ? _beriaktivitet(a) : null;
}

/* ---------- Anmälningar ---------- */

// Lista över anmälda: { medlemsnummer, namn, lag, betald }
function hamtaAnmalda(aktivitetId) {
  _kontrollera();
  return _anmalningar(aktivitetId)
    .map(rad => {
      const m = _intern.medlemPerNummer.get(rad.medlemsnummer);
      return {
        medlemsnummer: m.medlemsnummer,
        namn: m.fornamn + " " + m.efternamn,
        lag: m.lag,
        betald: arBetald(aktivitetId, m.medlemsnummer)
      };
    })
    .sort((a, b) => a.namn.localeCompare(b.namn, "sv"));
}

function arAnmald(aktivitetId, medlemsnummer) {
  _kontrollera();
  return _anmalningar(aktivitetId).some(r => r.medlemsnummer === medlemsnummer);
}

// Returnerar { ok: true } eller { ok: false, orsak: "..." }
function anmal(aktivitetId, medlemsnummer) {
  _kontrollera();
  const aktivitet = _hittaAktivitet(aktivitetId);
  if (!aktivitet) return { ok: false, orsak: "Aktiviteten finns inte" };
  if (!_intern.medlemPerNummer.has(medlemsnummer)) {
    return { ok: false, orsak: "Medlemmen finns inte" };
  }

  const lista = _anmalningar(aktivitetId);
  if (lista.some(r => r.medlemsnummer === medlemsnummer)) {
    return { ok: false, orsak: "Redan anmäld" };
  }
  if (lista.length >= aktivitet.max_deltagare) {
    return { ok: false, orsak: "Aktiviteten är full" };
  }

  lista.push({ medlemsnummer, manuellBetald: false });
  _sparaState();
  return { ok: true };
}

// Returnerar { ok: true } eller { ok: false, orsak: "..." }
function avregistrera(aktivitetId, medlemsnummer) {
  _kontrollera();
  if (!_hittaAktivitet(aktivitetId)) {
    return { ok: false, orsak: "Aktiviteten finns inte" };
  }

  const lista = _anmalningar(aktivitetId);
  const index = lista.findIndex(r => r.medlemsnummer === medlemsnummer);
  if (index === -1) return { ok: false, orsak: "Inte anmäld" };

  lista.splice(index, 1);
  _sparaState();
  return { ok: true };
}

/* ---------- Betalning ---------- */

// Betald om årsavgiften är betald ELLER om admin har markerat anmälan.
function arBetald(aktivitetId, medlemsnummer) {
  _kontrollera();
  const rad = _anmalningar(aktivitetId).find(
    r => r.medlemsnummer === medlemsnummer
  );
  if (!rad) return false;
  const medlem = _intern.medlemPerNummer.get(medlemsnummer);
  return medlem.arsavgift.betald === true || rad.manuellBetald === true;
}

// Returnerar { ok: true } eller { ok: false, orsak: "..." }
function markeraBetald(aktivitetId, medlemsnummer) {
  _kontrollera();
  const rad = _anmalningar(aktivitetId).find(
    r => r.medlemsnummer === medlemsnummer
  );
  if (!rad) return { ok: false, orsak: "Inte anmäld" };

  rad.manuellBetald = true;
  _sparaState();
  return { ok: true };
}

/* ---------- Medlemmar och lag ---------- */

// { medlemsnummer, namn, lag, arsavgiftBetald } eller null
function hamtaMedlem(medlemsnummer) {
  _kontrollera();
  const m = _intern.medlemPerNummer.get(medlemsnummer);
  return m ? _slimMedlem(m) : null;
}

// Barn till en vårdnadshavare (matchar på namnet i fältet vardnadshavare)
function hamtaBarn(vardnadshavare) {
  _kontrollera();
  return _intern.medlemmar
    .filter(m => m.vardnadshavare === vardnadshavare)
    .map(_slimMedlem)
    .sort((a, b) => a.namn.localeCompare(b.namn, "sv"));
}

// Alla lagnamn, sorterade (P7 före P10)
function hamtaLag() {
  _kontrollera();
  return [...new Set(_intern.medlemmar.map(m => m.lag))].sort((a, b) =>
    a.localeCompare(b, "sv", { numeric: true })
  );
}

/* ==========================================================================
   Privata hjälpfunktioner (börjar med "_" Anropa dem inte från andra filer!)
   ========================================================================== */

function _kontrollera() {
  if (!_intern.state) {
    throw new Error("state.js: anropa await initState() innan du använder funktionerna");
  }
}

function _hittaAktivitet(aktivitetId) {
  return _intern.aktivitetPerId.get(Number(aktivitetId));
}

function _anmalningar(aktivitetId) {
  const nyckel = String(aktivitetId);
  if (!_intern.state.anmalningar[nyckel]) {
    _intern.state.anmalningar[nyckel] = [];
  }
  return _intern.state.anmalningar[nyckel];
}

function _beriaktivitet(aktivitet) {
  const kopia = { ...aktivitet };
  delete kopia["antal_anmälda"]; // används bara som startvärde, räkna från listan
  const antal = _anmalningar(aktivitet.id).length;
  kopia.anmalda = antal;
  kopia.lediga = aktivitet.max_deltagare - antal;
  return kopia;
}

function _slimMedlem(m) {
  return {
    medlemsnummer: m.medlemsnummer,
    namn: m.fornamn + " " + m.efternamn,
    lag: m.lag,
    arsavgiftBetald: m.arsavgift.betald === true
  };
}

// Startläget: för varje aktivitet markeras "antal_anmälda" av lagets medlemmar
// som anmälda. Urvalet är ett "fönster" som flyttas med aktivitetens id, så
// att olika medlemmar är anmälda till olika tillfällen (men samma varje gång).
function _byggStartState() {
  const perLag = new Map();
  _intern.medlemmar.forEach(m => {
    if (!perLag.has(m.lag)) perLag.set(m.lag, []);
    perLag.get(m.lag).push(m);
  });
  perLag.forEach(lista =>
    lista.sort((a, b) =>
      a.medlemsnummer.localeCompare(b.medlemsnummer, "sv", { numeric: true })
    )
  );

  const anmalningar = {};
  _intern.aktiviteter.forEach(a => {
    const lagMedlemmar = perLag.get(a.namn) || [];
    const antal = Math.min(
      a["antal_anmälda"],
      lagMedlemmar.length,
      a.max_deltagare
    );
    const start = lagMedlemmar.length ? (a.id * 7) % lagMedlemmar.length : 0;

    anmalningar[a.id] = [];
    for (let i = 0; i < antal; i++) {
      const m = lagMedlemmar[(start + i) % lagMedlemmar.length];
      anmalningar[a.id].push({ medlemsnummer: m.medlemsnummer, manuellBetald: false });
    }
  });

  return { anmalningar };
}

function _lasState() {
  try {
    const text = localStorage.getItem(STATE_NYCKEL);
    if (!text) return null;
    const lasd = JSON.parse(text);
    return lasd && lasd.anmalningar ? lasd : null;
  } catch (fel) {
    console.error("state.js: kunde inte läsa sparad data", fel);
    return null;
  }
}

function _sparaState() {
  try {
    localStorage.setItem(STATE_NYCKEL, JSON.stringify(_intern.state));
  } catch (fel) {
    console.error("state.js: kunde inte spara data", fel);
  }
}