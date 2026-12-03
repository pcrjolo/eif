// ÄNDRA INTE KODEN SOM REDAN FINNS
/* Varje fil har rollskydd först och visar sedan vem som är inloggad, så att alla kan se direkt att kopplingen fungerar. 
Därefter fyller varje person i sin del där det står TODO. Rollskyddet körs före initState(). 
Då skickas en obehörig användare tillbaka till index.html direkt, utan att vänta på att datan laddas. */

// js/spelare.js – ägs av Person 2 Nina
// js/aktivitetskort.js – ägs av Person 2 Nina (återanvänds av Person 4 Daniel)
// js/vardnadshavare.js – ägs av Person 4 Daniel
// js/laget.js – ägs av Person 3 Roland
// js/admin.js – ägs av Person 1 Jolanda

// js/spelare.js – Person 2
// Roll: spelare. identitet = medlemsnummer.

// Hämtar spelarens lagträningar i datumordning.
// De fyra första visas direkt och resterande hamnar under Visa mer.
function visaSpelarensTraningar(spelare) {
  const forsta = document.getElementById("forsta-traningarna");
  const ovriga = document.getElementById("ovriga-traningarna");
  const visaMer = document.getElementById("fler-traningar");

  // Töm listorna så att korten inte dubbleras om vyn uppdateras.
  forsta.replaceChildren();
  ovriga.replaceChildren();

  const traningar = spelare.lag ? hamtaAktiviteter(spelare.lag) : [];
  visaMer.hidden = traningar.length <= 4;

  if (traningar.length === 0) {
    forsta.textContent = "Det finns inga träningar att visa.";
    return;
  }

  for (const [index, traning] of traningar.entries()) {
    const kort = skapaSpelarensTraningskort(traning, spelare.medlemsnummer);

    if (index < 4) {
      forsta.append(kort);
    } else {
      ovriga.append(kort);
    }
  }
}

// Bygger ett träningskort där Theo kan se träningens uppgifter
// och sin egen anmälningsstatus.
function skapaSpelarensTraningskort(traning, medlemsnummer) {
  const kort = document.createElement("article");
  kort.className = "kort traningskort";

  // Vänster sida visar namn, tid, plats och lediga platser.
  const fakta = document.createElement("div");

  const namn = document.createElement("h3");
  namn.textContent = "Lagträning – " + traning.namn;

  const tidOchPlats = document.createElement("p");
  tidOchPlats.textContent =
    traning.datum + " kl. " + traning.tid + " · " + traning.plats;

  const platser = document.createElement("p");
  platser.textContent = "Lediga platser: " + traning.lediga;

  fakta.append(namn, tidOchPlats, platser);

  // Höger sida visar status för både anmälda och ej anmälda träningar.
  const status = document.createElement("span");
  status.className = "traningskort-anmalan";
  status.textContent = arAnmald(traning.id, medlemsnummer)
    ? "Anmäld"
    : "Ej anmäld";

  // Skicka tillbaka det färdiga kortet så att listan kan visa det.
  kort.append(fakta, status);
  return kort;
}

// Visar matcher eller turneringar i samma kortlayout som träningarna.
// De fyra första syns direkt. Övriga kort kan öppnas med Visa fler.
function visaSpelarensTavlingar(listaId, aktiviteter, medlemsnummer, tomText) {
  const lista = document.getElementById(listaId);
  lista.replaceChildren();

  if (aktiviteter.length === 0) {
    const meddelande = document.createElement("p");
    meddelande.textContent = tomText;
    lista.append(meddelande);
    return;
  }

  const fler = document.createElement("details");
  const visaFler = document.createElement("summary");
  visaFler.textContent = "Visa fler";
  fler.append(visaFler);

  for (const [index, aktivitet] of aktiviteter.entries()) {
    const kort = document.createElement("article");
    kort.className = "kort traningskort";

    // Vänster sida visar namnet på matchen eller turneringen.
    const fakta = document.createElement("div");

    const namn = document.createElement("h3");
    namn.textContent = aktivitet.namn;

    const tidOchPlats = document.createElement("p");
    tidOchPlats.textContent =
      aktivitet.datum + " kl. " + aktivitet.tid + " · " + aktivitet.plats;

    const platser = document.createElement("p");
    platser.textContent = "Lediga platser: " + aktivitet.lediga;

    fakta.append(namn, tidOchPlats, platser);

    // Theo kan läsa sin egen anmälningsstatus på kortets högra sida.
    const status = document.createElement("span");
    status.className = "traningskort-anmalan";
    status.textContent = arAnmald(aktivitet.id, medlemsnummer)
      ? "Anmäld"
      : "Ej anmäld";

    kort.append(fakta, status);

    if (index < 4) {
      lista.append(kort);
    } else {
      fler.append(kort);
    }
  }

  if (aktiviteter.length > 4) {
    lista.append(fler);
  }
}

// Skapar ett kort med aktivitetens namn, tid, plats och spelarens demostatus.
function skapaSpelarensDemokort(aktivitet) {
  const kort = document.createElement("article");
  kort.className = "spelarens-demokort";

  // Vänster sida innehåller uppgifterna om aktiviteten.
  const fakta = document.createElement("div");

  const namn = document.createElement("h3");
  namn.textContent = aktivitet.namn;

  const tidOchPlats = document.createElement("p");
  tidOchPlats.textContent =
    aktivitet.datum + " kl. " + aktivitet.tid + " · " + aktivitet.plats;

  const platser = document.createElement("p");
  platser.textContent = "Lediga platser: " + aktivitet.lediga;

  const demo = document.createElement("small");
  demo.textContent = "Påhittad aktivitet";

  fakta.append(namn, tidOchPlats, platser, demo);

  // Till höger ser Theo sin status. Vårdnadshavaren sköter anmälan.
  const status = document.createElement("span");
  status.className = "spelarens-demostatus";
  status.textContent = aktivitet.anmald ? "Anmäld" : "Ej anmäld";

  kort.append(fakta, status);
  return kort;
}

// Visar en påhittad match under den vanliga matchlistan för EIF P10.
function visaSpelarensDemokort(spelare) {
  if (spelare.lag !== "EIF Fotboll - P10") return;

  const matchlista = document.getElementById("spelarens-matcher");

  const match = {
    namn: "DemoContent: EIF P10 – Karis P10",
    datum: "10 april 2027",
    tid: "12.00",
    plats: "Centralplan",
    lediga: 4,
    anmald: false
  };

  matchlista.append(skapaSpelarensDemokort(match));
}

async function start() {
  const inloggning = kravRoll(["spelare"]);
  if (!inloggning) return; // skickas tillbaka till index.html

  const main = document.querySelector("main");

  try {
    await initState();

    const jag = hamtaMedlem(inloggning.identitet);
    if (!jag) {
      main.insertAdjacentHTML("beforeend", '<p class="meddelande">Hittar inte medlemmen.</p>');
      return;
    }

       // Visa spelarens medlemsuppgifter i ett kort direkt under sidrubriken.
    const profil = document.createElement("section");

    const rubrik = document.createElement("h2");
    rubrik.textContent = "Mina uppgifter";

    const profilkort = document.createElement("div");
    profilkort.className = "kort";

    const namn = document.createElement("strong");
    namn.textContent = jag.namn;

    const medlemsinfo = document.createElement("div");
    medlemsinfo.textContent = jag.medlemsnummer + " · " + jag.lag;

    const avgift = document.createElement("div");
    avgift.textContent = jag.arsavgiftBetald
      ? "Årsavgift 2027: Betald"
      : "Årsavgift 2027: Obetald";

    profilkort.append(namn, medlemsinfo, avgift);
    profil.append(rubrik, profilkort);
    main.querySelector("h1").after(profil);

  visaSpelarensTraningar(jag);
  

      // Schemat innehåller ännu bara träningar.
    // Här kopplar vi senare in lagets matcher och turneringar från state.js.
    const matcher = [];
    const turneringar = [];

    visaSpelarensTavlingar(
      "spelarens-matcher",
      matcher,
      jag.medlemsnummer,
      "Inga matcher inplanerade."
    );

    visaSpelarensTavlingar(
      "spelarens-turneringar",
      turneringar,
      jag.medlemsnummer,
      "Inga turneringar inplanerade."
    );

    visaSpelarensDemokort(jag);

    // TODO (Person 2): visa lagets aktiviteter
    //   const aktiviteter = hamtaAktiviteter(jag.lag);
    //   med arAnmald(), anmal(), avregistrera() och a.lediga
  } catch (fel) {
    console.error(fel);
    main.insertAdjacentHTML("beforeend", '<p class="meddelande">Kunde inte ladda datan.</p>');
  }
}

start();