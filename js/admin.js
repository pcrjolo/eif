/* Varje fil har rollskydd först och visar sedan vem som är inloggad, så att alla kan se direkt att kopplingen fungerar. 
Därefter fyller varje person i sin del där det står TODO. Rollskyddet körs före initState(). 
Då skickas en obehörig användare tillbaka till index.html direkt, utan att vänta på att datan laddas. */

// js/spelare.js – ägs av Person 2 Nina
// js/aktivitetskort.js – ägs av Person 2 Nina (återanvänds av Person 4 Daniel)
// js/vardnadshavare.js – ägs av Person 4 Daniel
// js/laget.js – ägs av Person 3 Roland
// js/admin.js – ägs av Person 1 Jolanda

// js/admin.js – Person 1
// Roll: admin. identitet = null.

async function start() {
  const inloggning = kravRoll(["admin"]);
  if (!inloggning) return; // skickas tillbaka till index.html

  /* ------------------------------------------------------------------------
     Adminvyn: Evenemang, Anmälningar och Betalningar.

     Datakällor:
     - Evenemangen startar från EIF_EVENEMANG (js/evenemang.js, Daniel).
       Adminens ändringar sparas i en EGEN nyckel (ADMIN_EVENEMANG_NYCKEL).
       EIF_EVENEMANG ändras aldrig.
     - Anmälningar till evenemang LÄSES från Daniels nyckel
       "eif_evenemang_anmalningar_v1". Adminvyn skriver aldrig till den.
     - Betalstatus för evenemangsanmälningar sparas i en egen nyckel
       (ADMIN_BETALNING_NYCKEL).
     - Betalningar för träningar går via state.js (hamtaAnmalda, markeraBetald).

     Allt ligger inuti start(), så filen skapar inga nya globala namn.
     ------------------------------------------------------------------------ */

  const ADMIN_EVENEMANG_NYCKEL = "eif_admin_evenemang_v1";
  const ADMIN_BETALNING_NYCKEL = "eif_admin_evenemangsbetalningar_v1";
  const DANIELS_ANMALNINGAR_NYCKEL = "eif_evenemang_anmalningar_v1"; // läses bara
  const STANDARDTYPER = ["Match", "Turnering", "Läger", "Vårfest"];
  const NY_TYP = "__ny_typ__";
  const STANDARD_MAX_DELTAGARE = 20;

  const hamta = id => document.getElementById("admin-" + id);
  const main = document.querySelector("main");

  // "Återställ demo" (include.js) nollställer state.js och laddar om sidan.
  // Lyssnaren ligger på document i capture-fasen och körs därför först,
  // så att adminvyns egna nycklar också nollställs.
  document.addEventListener("click", handelse => {
    const mal = handelse.target;
    if (mal instanceof Element && mal.closest("#aterstall-demo")) {
      try {
        localStorage.removeItem(ADMIN_EVENEMANG_NYCKEL);
        localStorage.removeItem(ADMIN_BETALNING_NYCKEL);
      } catch (fel) {
        console.error("admin.js: kunde inte nollställa adminvyns data", fel);
      }
    }
  }, true);

  try {
    await initState();
    const schema = await hamtaData("schema");

    /* ---------- Lagring ---------- */

    function lasJson(nyckel) {
      try {
        const text = localStorage.getItem(nyckel);
        return text ? JSON.parse(text) : null;
      } catch (fel) {
        console.error("admin.js: kunde inte läsa " + nyckel, fel);
        return null;
      }
    }

    function sparaJson(nyckel, varde) {
      try {
        localStorage.setItem(nyckel, JSON.stringify(varde));
      } catch (fel) {
        console.error("admin.js: kunde inte spara " + nyckel, fel);
      }
    }

    function startEvenemang() {
      const grund = typeof EIF_EVENEMANG !== "undefined" && Array.isArray(EIF_EVENEMANG)
        ? EIF_EVENEMANG
        : [];
      // Kopior, så att EIF_EVENEMANG aldrig ändras.
      return grund.map(ev => ({ dragare: "", beskrivning: "", ...ev }));
    }

    const sparadeEvenemang = lasJson(ADMIN_EVENEMANG_NYCKEL);
    let evenemangLista = Array.isArray(sparadeEvenemang) ? sparadeEvenemang : startEvenemang();
    sparaJson(ADMIN_EVENEMANG_NYCKEL, evenemangLista);

    const sparadeBetalningar = lasJson(ADMIN_BETALNING_NYCKEL);
    const betalningar =
      sparadeBetalningar && typeof sparadeBetalningar === "object" && !Array.isArray(sparadeBetalningar)
        ? sparadeBetalningar
        : {};

    function sparaEvenemang() {
      sparaJson(ADMIN_EVENEMANG_NYCKEL, evenemangLista);
    }

    // Daniels anmälningar: [{ evenemangId, medlemsnummer }]
    function lasAnmalningar() {
      const lista = lasJson(DANIELS_ANMALNINGAR_NYCKEL);
      return Array.isArray(lista) ? lista : [];
    }

    function betalNyckel(evenemangId, medlemsnummer) {
      return evenemangId + "|" + medlemsnummer;
    }

    function arEvenemangBetalt(evenemangId, medlemsnummer) {
      return betalningar[betalNyckel(evenemangId, medlemsnummer)] === true;
    }

    function sattEvenemangBetalt(evenemangId, medlemsnummer, betald) {
      const nyckel = betalNyckel(evenemangId, medlemsnummer);
      if (betald) betalningar[nyckel] = true;
      else delete betalningar[nyckel];
      sparaJson(ADMIN_BETALNING_NYCKEL, betalningar);
    }

    /* ---------- Hjälpfunktioner ---------- */

    function element(tagg, text, klass) {
      const nod = document.createElement(tagg);
      if (text !== undefined) nod.textContent = text;
      if (klass) nod.className = klass;
      return nod;
    }

    function knapp(text, klass, etikett, vidKlick) {
      const nod = element("button", text, klass);
      nod.type = "button";
      if (etikett) nod.setAttribute("aria-label", etikett);
      nod.addEventListener("click", vidKlick);
      return nod;
    }

    function datumOchTid(ev) {
      return ev.datum + (ev.tid ? " kl. " + ev.tid : "");
    }

    function sorteraPaDatum(a, b) {
      return (a.datum + (a.tid || "")).localeCompare(b.datum + (b.tid || ""));
    }

    function unika(lista) {
      return [...new Set(lista.filter(Boolean))].sort((a, b) => a.localeCompare(b, "sv"));
    }

    function allaTyper() {
      const ovriga = evenemangLista.map(ev => ev.typ).filter(t => !STANDARDTYPER.includes(t));
      return [...STANDARDTYPER, ...unika(ovriga)];
    }

    function hittaEvenemang(id) {
      return evenemangLista.find(ev => ev.id === id) || null;
    }

    function visaStatus(text) {
      hamta("status").textContent = text;
    }

    function fyllAlternativ(select, varden, forsta) {
      const valt = select.value;
      select.replaceChildren();
      if (forsta) select.append(new Option(forsta.text, forsta.value));
      varden.forEach(v => {
        if (typeof v === "string") select.append(new Option(v, v));
        else select.append(new Option(v.text, v.value));
      });
      if ([...select.options].some(o => o.value === valt)) select.value = valt;
    }

    function fyllDatalist(id, varden) {
      hamta(id).replaceChildren(...varden.map(v => new Option(v)));
    }

    /* ---------- Menyn (byter vy) ---------- */

    const menyKnappar = document.querySelectorAll("[data-admin-vy]");

    function visaVy(namn) {
      menyKnappar.forEach(k => k.setAttribute("aria-pressed", String(k.dataset.adminVy === namn)));
      document.querySelectorAll(".admin-vy").forEach(vy => {
        vy.hidden = vy.id !== "admin-vy-" + namn;
      });
      visaStatus("");
      if (namn === "evenemang") uppdateraEvenemangsvyn();
      if (namn === "betalningar") uppdateraBetalningsvyn();
    }

    menyKnappar.forEach(k => k.addEventListener("click", () => visaVy(k.dataset.adminVy)));

    /* ---------- Evenemang ---------- */

    function visaEvenemang() {
      const lista = hamta("evenemang-lista");
      lista.replaceChildren();

      const sorterade = [...evenemangLista].sort(sorteraPaDatum);
      if (!sorterade.length) {
        lista.append(element("p", "Inga evenemang ännu. Lägg till det första ovan.", "meddelande"));
        return;
      }

      const anmalningar = lasAnmalningar();
      sorterade.forEach(ev => lista.append(skapaEvenemangskort(ev, anmalningar)));
    }

    function skapaEvenemangskort(ev, anmalningar) {
      const kort = element("article", undefined, "kort admin-kort");
      const antal = anmalningar.filter(a => a.evenemangId === ev.id).length;

      kort.append(
        element("h3", ev.namn),
        element("p", "Typ: " + ev.typ),
        element("p", "Dragare: " + (ev.dragare || "–")),
        element("p", datumOchTid(ev)),
        element("p", "Plats: " + (ev.plats || "–"))
      );
      if (ev.beskrivning) kort.append(element("p", ev.beskrivning, "admin-beskrivning"));
      kort.append(element("p",
        "Anmälda: " + antal + (ev.max_deltagare ? " / " + ev.max_deltagare : ""),
        "admin-liten-text"));

      const knappar = element("div", undefined, "admin-kort-knappar");
      knappar.append(
        knapp("Redigera", "knapp knapp-sekundar", "Redigera " + ev.namn, () => oppnaFormular(ev)),
        knapp("Ta bort", "knapp knapp-sekundar", "Ta bort " + ev.namn, () => taBortEvenemang(ev))
      );
      kort.append(knappar);
      return kort;
    }

    function taBortEvenemang(ev) {
      if (!window.confirm("Ta bort " + ev.namn + "?")) return;

      evenemangLista = evenemangLista.filter(e => e.id !== ev.id);
      sparaEvenemang();
      if (redigerasId === ev.id) stangFormular();
      uppdateraEvenemangsvyn();
      visaStatus(ev.namn + " togs bort.");
    }

    /* ---------- Formuläret (lägg till och redigera) ---------- */

    const formular = hamta("formular");
    const laggTillKnapp = hamta("lagg-till");
    const typSelect = hamta("typ");
    const nyTypFalt = hamta("ny-typ-falt");
    const nyTypInput = hamta("ny-typ");
    const felText = hamta("formular-fel");
    let redigerasId = null;

    function fyllFormularListor() {
      fyllAlternativ(typSelect, allaTyper(), null);
      typSelect.append(new Option("Lägg till…", NY_TYP));

      fyllDatalist("namn-lista", unika(evenemangLista.map(ev => ev.namn)));
      fyllDatalist("plats-lista", unika([
        ...schema.aktiviteter.map(a => a.plats),
        ...evenemangLista.map(ev => ev.plats)
      ]));
      fyllDatalist("dragare-lista", unika(evenemangLista.map(ev => ev.dragare)));
    }

    function oppnaFormular(ev) {
      redigerasId = ev ? ev.id : null;
      fyllFormularListor();
      formular.reset();
      felText.textContent = "";
      formular.querySelectorAll("[aria-invalid]").forEach(f => f.removeAttribute("aria-invalid"));

      hamta("formular-rubrik").textContent = ev ? "Redigera evenemang" : "Nytt evenemang";
      hamta("spara").textContent = ev ? "Spara ändringar" : "Spara evenemang";

      if (ev) {
        hamta("namn").value = ev.namn;
        typSelect.value = ev.typ;
        hamta("dragare").value = ev.dragare || "";
        hamta("datum").value = ev.datum;
        hamta("tid").value = ev.tid || "";
        hamta("plats").value = ev.plats || "";
        hamta("beskrivning").value = ev.beskrivning || "";
      }

      nyTypFalt.hidden = true;
      nyTypInput.required = false;
      formular.hidden = false;
      laggTillKnapp.setAttribute("aria-expanded", "true");
      formular.scrollIntoView({ behavior: "smooth", block: "start" });
      hamta("namn").focus({ preventScroll: true });
    }

    function stangFormular() {
      redigerasId = null;
      formular.reset();
      formular.hidden = true;
      laggTillKnapp.setAttribute("aria-expanded", "false");
    }

    function sparaFormular(handelse) {
      handelse.preventDefault();

      const typ = typSelect.value === NY_TYP ? nyTypInput.value.trim() : typSelect.value;
      const varden = {
        namn: hamta("namn").value.trim(),
        typ,
        dragare: hamta("dragare").value.trim(),
        datum: hamta("datum").value,
        tid: hamta("tid").value,
        plats: hamta("plats").value.trim(),
        beskrivning: hamta("beskrivning").value.trim()
      };

      const obligatoriska = [
        ["namn", "Namn", "namn"],
        ["typ", typSelect.value === NY_TYP ? "Ny typ" : "Typ",
          typSelect.value === NY_TYP ? "ny-typ" : "typ"],
        ["dragare", "Dragare", "dragare"],
        ["datum", "Datum", "datum"],
        ["tid", "Tid", "tid"],
        ["plats", "Plats", "plats"]
      ];
      const saknas = obligatoriska.filter(([falt]) => !varden[falt]);

      obligatoriska.forEach(([falt, , id]) => {
        hamta(id).setAttribute("aria-invalid", String(!varden[falt]));
      });

      if (saknas.length) {
        felText.textContent = "Fyll i " + saknas.map(([, namn]) => namn).join(", ") + ".";
        hamta(saknas[0][2]).focus();
        return;
      }

      if (redigerasId !== null) {
        // Behåller fält som formuläret inte visar (min_alder, max_deltagare).
        const ev = hittaEvenemang(redigerasId);
        if (ev) Object.assign(ev, varden);
        visaStatus(varden.namn + " uppdaterades.");
      } else {
        const nyttId = Math.max(100, ...evenemangLista.map(ev => Number(ev.id) || 0)) + 1;
        evenemangLista.push({
          id: nyttId,
          ...varden,
          min_alder: null,
          max_deltagare: STANDARD_MAX_DELTAGARE
        });
        visaStatus(varden.namn + " lades till.");
      }

      sparaEvenemang();
      stangFormular();
      uppdateraEvenemangsvyn();
      laggTillKnapp.focus();
    }

    laggTillKnapp.addEventListener("click", () => {
      if (formular.hidden || redigerasId !== null) oppnaFormular(null);
      else stangFormular();
    });

    typSelect.addEventListener("change", () => {
      const ny = typSelect.value === NY_TYP;
      nyTypFalt.hidden = !ny;
      nyTypInput.required = ny;
      if (ny) nyTypInput.focus();
    });

    formular.addEventListener("submit", sparaFormular);

    hamta("avbryt").addEventListener("click", () => {
      stangFormular();
      laggTillKnapp.focus();
    });

    /* ---------- Anmälningar till evenemang ---------- */

    const filterTyp = hamta("filter-typ");
    const filterBetalning = hamta("filter-betalning");

    function visaAnmalningar() {
      fyllAlternativ(filterTyp, allaTyper(), { value: "", text: "Alla" });

      const lista = hamta("deltagare");
      lista.replaceChildren();

      const alla = lasAnmalningar()
        .map(rad => ({
          rad,
          ev: hittaEvenemang(rad.evenemangId),
          medlem: hamtaMedlem(rad.medlemsnummer),
          betald: arEvenemangBetalt(rad.evenemangId, rad.medlemsnummer)
        }))
        .filter(r => r.ev && r.medlem);

      const rader = alla
        .filter(r => !filterTyp.value || r.ev.typ === filterTyp.value)
        .filter(r => !filterBetalning.value || (filterBetalning.value === "betald") === r.betald)
        .sort((a, b) => sorteraPaDatum(a.ev, b.ev) || a.medlem.namn.localeCompare(b.medlem.namn, "sv"));

      hamta("antal").textContent = "Visar " + rader.length + " av " + alla.length + " anmälningar.";

      if (!alla.length) {
        lista.append(element("p",
          "Inga anmälningar ännu. Vårdnadshavare anmäler barn till evenemang i vårdnadshavarvyn.",
          "meddelande"));
        return;
      }
      if (!rader.length) {
        lista.append(element("p", "Inga anmälningar matchar filtret.", "meddelande"));
        return;
      }

      rader.forEach(r => lista.append(skapaDeltagarkort(r)));
    }

    function skapaDeltagarkort({ rad, ev, medlem, betald }) {
      const kort = element("article", undefined, "kort admin-kort " + (betald ? "betald" : "obetald"));

      const status = element("p", "Betalningsstatus: ");
      status.append(element("strong", betald ? "Betald" : "Ej betald"));

      kort.append(
        element("h3", medlem.namn),
        element("p", ev.typ + " – " + ev.namn),
        element("p", "Dragare: " + (ev.dragare || "–")),
        element("p", datumOchTid(ev)),
        element("p", "Plats: " + (ev.plats || "–")),
        status
      );

      const text = betald ? "Markera som ej betald" : "Markera som betald";
      const knappar = element("div", undefined, "admin-kort-knappar");
      knappar.append(knapp(text, "knapp knapp-sekundar", text + ": " + medlem.namn + ", " + ev.namn, () => {
        sattEvenemangBetalt(rad.evenemangId, rad.medlemsnummer, !betald);
        visaAnmalningar();
        visaStatus(medlem.namn + " (" + ev.namn + "): " + (betald ? "ej betald." : "betald."));
      }));
      kort.append(knappar);
      return kort;
    }

    filterTyp.addEventListener("change", visaAnmalningar);
    filterBetalning.addEventListener("change", visaAnmalningar);

    function uppdateraEvenemangsvyn() {
      visaEvenemang();
      visaAnmalningar();
    }

    /* ---------- Betalningar: träningar (state.js) och evenemang ---------- */

    // "Visa" har valet Träningar plus en rad per evenemangstyp i listan.
    // Träningar: lag + träning, betalning via state.js (markeraBetald).
    // Evenemang: typ + evenemang, betalning via adminvyns egen nyckel.
    const TRANINGAR = "__traningar__";
    const betalKategori = hamta("betal-kategori");
    const betalLagFalt = hamta("betal-lag-falt");
    const betalLag = hamta("betal-lag");
    const betalAktivitet = hamta("betal-aktivitet");

    function visarTraningar() {
      return betalKategori.value === TRANINGAR;
    }

    function fyllBetalKategorier() {
      const typerMedEvenemang = allaTyper().filter(typ =>
        evenemangLista.some(ev => ev.typ === typ)
      );
      fyllAlternativ(betalKategori, typerMedEvenemang, { value: TRANINGAR, text: "Träningar" });
    }

    function fyllBetalAktiviteter() {
      const traningar = visarTraningar();
      betalLagFalt.hidden = !traningar;
      hamta("betal-aktivitet-etikett").textContent = traningar ? "Träning" : "Evenemang";

      if (traningar) {
        const aktiviteter = betalLag.value ? hamtaAktiviteter(betalLag.value) : [];
        fyllAlternativ(betalAktivitet, aktiviteter.map(a => ({
          value: String(a.id),
          text: a.datum + " kl. " + a.tid + " · " + a.plats + " (" + a.anmalda + " anmälda)"
        })), null);
        return;
      }

      const anmalningar = lasAnmalningar();
      const evenemang = evenemangLista
        .filter(ev => ev.typ === betalKategori.value)
        .sort(sorteraPaDatum);
      fyllAlternativ(betalAktivitet, evenemang.map(ev => ({
        value: String(ev.id),
        text: ev.namn + " · " + datumOchTid(ev) + " (" +
          anmalningar.filter(a => a.evenemangId === ev.id).length + " anmälda)"
      })), null);
    }

    // Gemensam form för båda: { namn, medlemsnummer, betald, kanAngras, sattBetald(betald) }
    function traningsRader(aktivitetId) {
      const aktivitet = hamtaAktivitet(aktivitetId);
      if (!aktivitet) return null;
      return hamtaAnmalda(aktivitet.id).map(p => ({
        namn: p.namn,
        medlemsnummer: p.medlemsnummer,
        betald: p.betald,
        kanAngras: false, // state.js har ingen funktion för att ångra (se README)
        sattBetald: () => markeraBetald(aktivitet.id, p.medlemsnummer)
      }));
    }

    function evenemangsRader(evenemangId) {
      const ev = hittaEvenemang(Number(evenemangId));
      if (!ev) return null;
      return lasAnmalningar()
        .filter(rad => rad.evenemangId === ev.id)
        .map(rad => ({ rad, medlem: hamtaMedlem(rad.medlemsnummer) }))
        .filter(r => r.medlem)
        .map(({ rad, medlem }) => ({
          namn: medlem.namn,
          medlemsnummer: medlem.medlemsnummer,
          betald: arEvenemangBetalt(ev.id, rad.medlemsnummer),
          kanAngras: true,
          sattBetald: betald => {
            sattEvenemangBetalt(ev.id, rad.medlemsnummer, betald);
            return { ok: true };
          }
        }))
        .sort((a, b) => a.namn.localeCompare(b.namn, "sv"));
    }

    function visaBetalningar() {
      const lista = hamta("betal-lista");
      const sammanfattning = hamta("betal-sammanfattning");
      lista.replaceChildren();
      sammanfattning.textContent = "";

      const rader = !betalAktivitet.value ? null
        : visarTraningar() ? traningsRader(betalAktivitet.value)
        : evenemangsRader(betalAktivitet.value);

      if (!rader) {
        lista.append(element("p", visarTraningar()
          ? "Välj ett lag och en träning."
          : "Det finns inga evenemang av den här typen.", "meddelande"));
        return;
      }

      const antalBetalda = rader.filter(r => r.betald).length;
      sammanfattning.textContent =
        rader.length + " anmälda, " + antalBetalda + " betalda, " +
        (rader.length - antalBetalda) + " ej betalda.";

      if (!rader.length) {
        lista.append(element("p", visarTraningar()
          ? "Inga anmälda till den här träningen."
          : "Inga anmälda till det här evenemanget ännu.", "meddelande"));
        return;
      }

      rader.forEach(r => lista.append(skapaBetalkort(r)));
    }

    function skapaBetalkort(r) {
      const kort = element("article", undefined, "kort admin-kort " + (r.betald ? "betald" : "obetald"));
      const status = element("p", "Betalningsstatus: ");
      status.append(element("strong", r.betald ? "Betald" : "Ej betald"));
      kort.append(element("h3", r.namn), element("p", r.medlemsnummer), status);

      const text = r.betald && r.kanAngras ? "Markera som ej betald" : "Markera som betald";
      const knappar = element("div", undefined, "admin-kort-knappar");
      const markera = knapp(text, "knapp knapp-sekundar", text + ": " + r.namn, () => {
        const nyttVarde = !r.betald;
        const resultat = r.sattBetald(nyttVarde);
        visaStatus(resultat.ok
          ? r.namn + " är markerad som " + (nyttVarde ? "betald." : "ej betald.")
          : "Kunde inte markera: " + resultat.orsak + ".");
        visaBetalningar();
      });
      markera.disabled = r.betald && !r.kanAngras;
      knappar.append(markera);
      kort.append(knappar);
      return kort;
    }

    function uppdateraBetalningsvyn() {
      fyllBetalKategorier();
      fyllBetalAktiviteter();
      visaBetalningar();
    }

    fyllAlternativ(betalLag, hamtaLag(), null);
    betalKategori.addEventListener("change", () => {
      fyllBetalAktiviteter();
      visaBetalningar();
    });
    betalLag.addEventListener("change", () => {
      fyllBetalAktiviteter();
      visaBetalningar();
    });
    betalAktivitet.addEventListener("change", visaBetalningar);

    /* ---------- Start ---------- */

    visaVy("evenemang");
    hamta("app").hidden = false;
  } catch (fel) {
    console.error("Fel i adminvyn:", fel);
    const meddelande = document.createElement("p");
    meddelande.className = "meddelande";
    meddelande.textContent = "Kunde inte ladda datan. Starta sidan med Live Server.";
    main.append(meddelande);
  }
}

start();