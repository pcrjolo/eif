async function start() {
  const inloggning = kravRoll(["vardnadshavare"]);
  if (!inloggning) return;

  const main = document.querySelector("main");
  if (!main) return;

  try {
    await initState();

    const register = await hamtaData("medlemmar");
    const medlemmar = register.medlemmar || [];

    // Hämta alla vårdnadshavare från JSON-filen.
    const allaVardnadshavare = [
      ...new Set(
        medlemmar
          .map(m => m.vardnadshavare)
          .filter(namn =>
            typeof namn === "string" && namn.trim() !== ""
          )
      )
    ].sort((a, b) => a.localeCompare(b, "sv"));

    if (allaVardnadshavare.length === 0) {
      const fel = document.createElement("p");
      fel.className = "meddelande";
      fel.textContent = "Inga vårdnadshavare hittades i medlemsregistret.";
      main.append(fel);
      return;
    }

    // Använd den inloggade vårdnadshavaren om den finns.
    // Annars väljs den första i listan.
    let inloggadVardnadshavare =
      allaVardnadshavare.includes(inloggning.identitet)
        ? inloggning.identitet
        : allaVardnadshavare[0];

    // Rensa gammalt innehåll innan vyn skapas.
    main.replaceChildren();

    // Välkomsttext.
    const intro = document.createElement("h1");
    intro.textContent = "Välkommen!";
    main.append(intro);

    const beskrivning = document.createElement("p");
    beskrivning.textContent =
      "Här kan du se dina barn, deras lag, träningar och evenemang.";
    main.append(beskrivning);

    // Välj vårdnadshavare.
    const vardnadshavareLabel = document.createElement("label");
    vardnadshavareLabel.htmlFor = "valj-vardnadshavare";
    vardnadshavareLabel.textContent = "Välj vårdnadshavare:";
    main.append(vardnadshavareLabel);

    const vardnadshavareValjare = document.createElement("select");
    vardnadshavareValjare.id = "valj-vardnadshavare";

    allaVardnadshavare.forEach(namn => {
      const alternativ = document.createElement("option");
      alternativ.value = namn;
      alternativ.textContent = namn;
      vardnadshavareValjare.append(alternativ);
    });

    vardnadshavareValjare.value = inloggadVardnadshavare;
    main.append(vardnadshavareValjare);

    const info = document.createElement("p");
    info.id = "vardnadshavare-info";
    main.append(info);

    // Välj barn.
    const barnLabel = document.createElement("label");
    barnLabel.htmlFor = "valj-barn";
    barnLabel.textContent = "Välj barn:";
    main.append(barnLabel);

    const barnValjare = document.createElement("select");
    barnValjare.id = "valj-barn";
    main.append(barnValjare);

    const barnInfo = document.createElement("section");
    barnInfo.id = "barn-info";
    main.append(barnInfo);

    const status = document.createElement("p");
    status.className = "meddelande";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    main.append(status);

    // Flikar för träningar och evenemang.
    const flikar = document.createElement("div");
    flikar.className = "vardnadshavare-flikar";

    const traningarKnapp = document.createElement("button");
    traningarKnapp.type = "button";
    traningarKnapp.textContent = "Träningar";
    traningarKnapp.setAttribute("aria-pressed", "true");

    const evenemangKnapp = document.createElement("button");
    evenemangKnapp.type = "button";
    evenemangKnapp.textContent = "Evenemang";
    evenemangKnapp.setAttribute("aria-pressed", "false");

    flikar.append(traningarKnapp, evenemangKnapp);
    main.append(flikar);

    const aktivitetsLista = document.createElement("section");
    aktivitetsLista.id = "barnets-aktiviteter";
    main.append(aktivitetsLista);

    const evenemangsLista = document.createElement("section");
    evenemangsLista.id = "barnets-evenemang";
    evenemangsLista.hidden = true;
    main.append(evenemangsLista);

    function visaFlik(valdFlik) {
      const visaTraningar = valdFlik === "traningar";

      aktivitetsLista.hidden = !visaTraningar;
      evenemangsLista.hidden = visaTraningar;

      traningarKnapp.setAttribute(
        "aria-pressed",
        String(visaTraningar)
      );

      evenemangKnapp.setAttribute(
        "aria-pressed",
        String(!visaTraningar)
      );
    }

    traningarKnapp.addEventListener("click", () => {
      visaFlik("traningar");
    });

    evenemangKnapp.addEventListener("click", () => {
      visaFlik("evenemang");
    });

    // Anmälningar till evenemang sparas i localStorage.
    const EVENEMANGSNYCKEL = "eif_evenemang_anmalningar_v1";

    function hamtaEvenemangsanmalningar() {
      try {
        const sparat = localStorage.getItem(EVENEMANGSNYCKEL);
        return sparat ? JSON.parse(sparat) : [];
      } catch (fel) {
        console.error("Kunde inte läsa evenemangsanmälningar:", fel);
        return [];
      }
    }

    function sparaEvenemangsanmalningar(anmalningar) {
      localStorage.setItem(
        EVENEMANGSNYCKEL,
        JSON.stringify(anmalningar)
      );
    }

    function arBarnAnmalt(evenemangId, medlemsnummer) {
      return hamtaEvenemangsanmalningar().some(rad =>
        rad.evenemangId === evenemangId &&
        rad.medlemsnummer === medlemsnummer
      );
    }

    function hamtaEvenemangsanmalda(evenemangId) {
      return hamtaEvenemangsanmalningar().filter(rad =>
        rad.evenemangId === evenemangId
      );
    }

    function kontrolleraVillkor(evenemang, valtBarn) {
      const medlem = medlemmar.find(m =>
        String(m.medlemsnummer) === String(valtBarn.medlemsnummer)
      );

      const lag = String(valtBarn.lag || "");
      const kategori = String(evenemang.kategori || "");

      if (
        evenemang.min_alder !== null &&
        evenemang.min_alder !== undefined
      ) {
        if (!medlem || !medlem.fodelsear) {
          return "Barnets ålder kunde inte kontrolleras.";
        }

        const evenemangsAr = Number(String(evenemang.datum).slice(0, 4));
        const alder = evenemangsAr - Number(medlem.fodelsear);

        if (alder < evenemang.min_alder) {
          return "Barnet uppfyller inte evenemangets åldersgräns.";
        }
      }

      if (kategori === "P9" && !/\bP9\b/i.test(lag)) {
        return "Evenemanget är endast för P9.";
      }

      if (kategori === "P12" && !/\bP12\b/i.test(lag)) {
        return "Evenemanget är endast för P12.";
      }

      if (
        kategori === "Juniorfotboll" &&
        !(/\bP\d+\b/i.test(lag) || /junior/i.test(lag))
      ) {
        return "Evenemanget är endast för juniorfotboll.";
      }

      return "";
    }

    // Hämta barn som tillhör den valda vårdnadshavaren.
    function hamtaValdaBarn() {
      return hamtaBarn(inloggadVardnadshavare);
    }

    function uppdateraBarn() {
      const barn = hamtaValdaBarn();

      info.textContent =
        "Vårdnadshavare: " + inloggadVardnadshavare +
        " — " + barn.length +
        (barn.length === 1 ? " barn kopplat." : " barn kopplade.");

      barnValjare.replaceChildren();
      barnInfo.replaceChildren();
      aktivitetsLista.replaceChildren();
      evenemangsLista.replaceChildren();
      status.textContent = "";

      if (barn.length === 0) {
        const alternativ = document.createElement("option");
        alternativ.value = "";
        alternativ.textContent = "Inga barn hittades";
        barnValjare.append(alternativ);
        barnValjare.disabled = true;

        const meddelande = document.createElement("p");
        meddelande.textContent =
          "Inga barn är kopplade till denna vårdnadshavare.";
        barnInfo.append(meddelande);
        return;
      }

      barnValjare.disabled = false;

      barn.forEach(b => {
        const alternativ = document.createElement("option");
        alternativ.value = b.medlemsnummer;
        alternativ.textContent = b.namn + " – " + b.lag;
        barnValjare.append(alternativ);
      });

      visaBarn();
    }

    // Uppdatera vyn när en annan vårdnadshavare väljs.
    vardnadshavareValjare.addEventListener("change", () => {
      inloggadVardnadshavare = vardnadshavareValjare.value;
      uppdateraBarn();
    });

    function visaBarn() {
      const medlemsnummer = barnValjare.value;
      const barn = hamtaValdaBarn();

      const valtBarn = barn.find(b =>
        String(b.medlemsnummer) === String(medlemsnummer)
      );

      barnInfo.replaceChildren();
      aktivitetsLista.replaceChildren();
      evenemangsLista.replaceChildren();
      status.textContent = "";

      if (!valtBarn) return;

      const rubrik = document.createElement("h2");
      rubrik.textContent = valtBarn.namn;
      barnInfo.append(rubrik);

      const nummer = document.createElement("p");
      nummer.textContent = "Medlemsnummer: " + valtBarn.medlemsnummer;
      barnInfo.append(nummer);

      const lag = document.createElement("p");
      lag.textContent = "Lag: " + valtBarn.lag;
      barnInfo.append(lag);

      const avgift = document.createElement("p");
      avgift.textContent = valtBarn.arsavgiftBetald
        ? "Årsavgiften är betald."
        : "Årsavgiften är inte betald.";
      barnInfo.append(avgift);

      visaAktiviteter(valtBarn);
      visaEvenemang(valtBarn);
    }

    function visaAktiviteter(valtBarn) {
      aktivitetsLista.replaceChildren();

      const rubrik = document.createElement("h2");
      rubrik.textContent = "Träningar och aktiviteter";
      aktivitetsLista.append(rubrik);

      const aktiviteter = hamtaAktiviteter(valtBarn.lag);

      if (aktiviteter.length === 0) {
        const tomt = document.createElement("p");
        tomt.textContent = "Inga träningar hittades för barnets lag.";
        aktivitetsLista.append(tomt);
        return;
      }

      aktiviteter.forEach(a => {
        const kort = document.createElement("article");
        kort.className = "aktivitet-kort";

        const namn = document.createElement("h3");
        namn.textContent = a.namn;
        kort.append(namn);

        const datum = document.createElement("p");
        datum.textContent =
          (a.veckodag ? a.veckodag + " " : "") +
          a.datum + " kl. " + a.tid;
        kort.append(datum);

        const plats = document.createElement("p");
        plats.textContent = "Plats: " + a.plats;
        kort.append(plats);

        const deltagare = document.createElement("p");
        deltagare.textContent =
          "Anmälda: " + a.anmalda + " / " + a.max_deltagare;
        kort.append(deltagare);

        const lediga = document.createElement("p");
        lediga.textContent = "Lediga platser: " + a.lediga;
        kort.append(lediga);

        const anmald = arAnmald(a.id, valtBarn.medlemsnummer);

        const anmalningsstatus = document.createElement("p");
        anmalningsstatus.textContent = anmald
          ? "Status: Barnet är anmält."
          : "Status: Barnet är inte anmält.";
        kort.append(anmalningsstatus);

        const knapp = document.createElement("button");
        knapp.type = "button";
        knapp.textContent = anmald ? "Ta bort anmälan" : "Anmäl barnet";
        knapp.disabled = !anmald && a.lediga <= 0;

        knapp.addEventListener("click", () => {
          const resultat = anmald
            ? avregistrera(a.id, valtBarn.medlemsnummer)
            : anmal(a.id, valtBarn.medlemsnummer);

          if (resultat.ok) {
            status.textContent = anmald
              ? "Barnets anmälan har tagits bort."
              : "Barnet har anmälts till aktiviteten.";
          } else {
            status.textContent =
              "Åtgärden kunde inte genomföras: " +
              resultat.orsak + ".";
          }

          visaBarn();
        });

        kort.append(knapp);
        aktivitetsLista.append(kort);
      });
    }

    function visaEvenemang(valtBarn) {
      evenemangsLista.replaceChildren();

      const rubrik = document.createElement("h2");
      rubrik.textContent = "Evenemang och turneringar";
      evenemangsLista.append(rubrik);

      if (
        typeof EIF_EVENEMANG === "undefined" ||
        !Array.isArray(EIF_EVENEMANG)
      ) {
        const fel = document.createElement("p");
        fel.textContent = "Evenemangen kunde inte laddas.";
        evenemangsLista.append(fel);
        return;
      }

      EIF_EVENEMANG.forEach(evenemang => {
        const kort = document.createElement("article");
        kort.className = "aktivitet-kort";

        const namn = document.createElement("h3");
        namn.textContent = evenemang.namn || "Evenemang";
        kort.append(namn);

        const typ = document.createElement("p");
        typ.textContent = "Typ: " + (evenemang.typ || "Ej angiven");
        kort.append(typ);

        const kategori = document.createElement("p");
        kategori.textContent =
          "Kategori: " + (evenemang.kategori || "Ej angiven");
        kort.append(kategori);

        const datum = document.createElement("p");
        datum.textContent =
          (evenemang.datum || "Datum saknas") +
          " kl. " + (evenemang.tid || "Tid saknas");
        kort.append(datum);

        const plats = document.createElement("p");
        plats.textContent = "Plats: " + (evenemang.plats || "Ej angiven");
        kort.append(plats);

        const villkor = document.createElement("p");
        villkor.textContent =
          "Villkor: " + (evenemang.villkor || "Inga särskilda villkor angivna");
        kort.append(villkor);

        const anmalda = hamtaEvenemangsanmalda(evenemang.id);
        const redanAnmald = arBarnAnmalt(
          evenemang.id,
          valtBarn.medlemsnummer
        );

        const deltagare = document.createElement("p");
        deltagare.textContent =
          "Anmälda: " + anmalda.length +
          " / " + (evenemang.max_deltagare ?? "?");
        kort.append(deltagare);

        const villkorsFel = kontrolleraVillkor(evenemang, valtBarn);

        const knapp = document.createElement("button");
        knapp.type = "button";
        knapp.textContent = redanAnmald
          ? "Ta bort anmälan"
          : "Anmäl barnet";

        knapp.disabled =
          !redanAnmald &&
          (Boolean(villkorsFel) ||
           anmalda.length >= evenemang.max_deltagare);

        const meddelande = document.createElement("p");

        if (redanAnmald) {
          meddelande.textContent = "Status: Barnet är anmält.";
        } else if (villkorsFel) {
          meddelande.textContent = villkorsFel;
        } else if (anmalda.length >= evenemang.max_deltagare) {
          meddelande.textContent = "Evenemanget är fullbokat.";
        } else {
          meddelande.textContent = "Status: Barnet är inte anmält.";
        }

        kort.append(meddelande);

        knapp.addEventListener("click", () => {
          let aktuellaAnmalningar = hamtaEvenemangsanmalningar();

          if (redanAnmald) {
            aktuellaAnmalningar = aktuellaAnmalningar.filter(rad =>
              !(
                rad.evenemangId === evenemang.id &&
                rad.medlemsnummer === valtBarn.medlemsnummer
              )
            );

            sparaEvenemangsanmalningar(aktuellaAnmalningar);
            status.textContent =
              "Barnets evenemangsanmälan har tagits bort.";
          } else {
            const antalAnmalda = aktuellaAnmalningar.filter(rad =>
              rad.evenemangId === evenemang.id
            ).length;

            const fel = kontrolleraVillkor(evenemang, valtBarn);

            if (fel) {
              status.textContent = fel;
              return;
            }

            if (antalAnmalda >= evenemang.max_deltagare) {
              status.textContent = "Evenemanget är fullbokat.";
              visaBarn();
              return;
            }

            const finnsRedan = aktuellaAnmalningar.some(rad =>
              rad.evenemangId === evenemang.id &&
              rad.medlemsnummer === valtBarn.medlemsnummer
            );

            if (!finnsRedan) {
              aktuellaAnmalningar.push({
                evenemangId: evenemang.id,
                medlemsnummer: valtBarn.medlemsnummer
              });

              sparaEvenemangsanmalningar(aktuellaAnmalningar);
            }

            status.textContent =
              "Barnet har anmälts till evenemanget.";
          }

          visaBarn();
        });

        kort.append(knapp);
        evenemangsLista.append(kort);
      });
    }

    barnValjare.addEventListener("change", visaBarn);

    // Visa träningar som standard.
    visaFlik("traningar");
    uppdateraBarn();

  } catch (fel) {
    console.error("Fel i vårdnadshavarvyn:", fel);

    const felmeddelande = document.createElement("p");
    felmeddelande.className = "meddelande";
    felmeddelande.textContent =
      "Kunde inte ladda datan. Kontrollera konsolen och att JSON-filerna kan laddas.";
    main.append(felmeddelande);
  }
}

start();