
async function start() {
  const inloggning = kravRoll(["vardnadshavare"]);
  if (!inloggning) return;

  const main = document.querySelector("main");

  try {
    await initState();

    // Hämta medlemsregistret och skapa en lista med alla vårdnadshavare.
    const register = await hamtaData("medlemmar");
    const medlemmar = register.medlemmar;

    const vardnadshavare = [
      ...new Set(
        medlemmar
          .map(m => m.vardnadshavare)
          .filter(namn => typeof namn === "string" && namn.trim() !== "")
      )
    ].sort((a, b) => a.localeCompare(b, "sv"));

    // Sidans rubrik och beskrivning.
    const intro = document.createElement("p");
    intro.textContent =
      "Välj en vårdnadshavare för att se barn, lag och träningar.";
    main.append(intro);

    // Välj vårdnadshavare.
    const vardnadshavareLabel = document.createElement("label");
    vardnadshavareLabel.htmlFor = "valj-vardnadshavare";
    vardnadshavareLabel.textContent = "Välj vårdnadshavare:";
    main.append(vardnadshavareLabel);

    const vardnadshavareValjare = document.createElement("select");
    vardnadshavareValjare.id = "valj-vardnadshavare";

    vardnadshavare.forEach(namn => {
      const alternativ = document.createElement("option");
      alternativ.value = namn;
      alternativ.textContent = namn;
      vardnadshavareValjare.append(alternativ);
    });

    // Visa den inloggade demopersonen om namnet finns i registret.
    if (vardnadshavare.includes(inloggning.identitet)) {
      vardnadshavareValjare.value = inloggning.identitet;
    }

    main.append(vardnadshavareValjare);

    // Information och statusmeddelanden.
    const info = document.createElement("p");
    info.id = "vardnadshavare-info";
    main.append(info);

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

    const aktivitetsLista = document.createElement("section");
    aktivitetsLista.id = "barnets-aktiviteter";
    main.append(aktivitetsLista);

    // Hämta barn för den valda vårdnadshavaren.
    function uppdateraBarn() {
      const valtNamn = vardnadshavareValjare.value;
      const barn = hamtaBarn(valtNamn);

      info.textContent =
        valtNamn + " – " + barn.length +
        (barn.length === 1 ? " barn" : " barn");

      barnValjare.replaceChildren();
      barnInfo.replaceChildren();
      aktivitetsLista.replaceChildren();
      status.textContent = "";

      if (barn.length === 0) {
        const alternativ = document.createElement("option");
        alternativ.textContent = "Inga barn hittades";
        alternativ.value = "";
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

    // Visa information om det valda barnet.
    function visaBarn() {
      const medlemsnummer = barnValjare.value;
      const valtNamn = vardnadshavareValjare.value;
      const barn = hamtaBarn(valtNamn);

      const valtBarn = barn.find(
        b => b.medlemsnummer === medlemsnummer
      );

      barnInfo.replaceChildren();
      aktivitetsLista.replaceChildren();
      status.textContent = "";

      if (!valtBarn) return;

      const rubrik = document.createElement("h2");
      rubrik.textContent = valtBarn.namn;
      barnInfo.append(rubrik);

      const nummer = document.createElement("p");
      nummer.textContent =
        "Medlemsnummer: " + valtBarn.medlemsnummer;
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
    }

    // Visa träningar och hantera anmälningar.
    function visaAktiviteter(valtBarn) {
      aktivitetsLista.replaceChildren();

      const rubrik = document.createElement("h2");
      rubrik.textContent = "Träningar och aktiviteter";
      aktivitetsLista.append(rubrik);

      const aktiviteter = hamtaAktiviteter(valtBarn.lag);

      if (aktiviteter.length === 0) {
        const tomt = document.createElement("p");
        tomt.textContent =
          "Inga träningar hittades för barnets lag.";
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
          "Anmälda: " + a.anmalda +
          " / " + a.max_deltagare;
        kort.append(deltagare);

        const lediga = document.createElement("p");
        lediga.textContent = "Lediga platser: " + a.lediga;
        kort.append(lediga);

        const anmald = arAnmald(
          a.id,
          valtBarn.medlemsnummer
        );

        const anmalningsstatus = document.createElement("p");
        anmalningsstatus.textContent = anmald
          ? "Status: Barnet är anmält."
          : "Status: Barnet är inte anmält.";
        kort.append(anmalningsstatus);

        const knapp = document.createElement("button");
        knapp.type = "button";

        if (anmald) {
          knapp.textContent = "Ta bort anmälan";
        } else {
          knapp.textContent = "Anmäl barnet";
          knapp.disabled = a.lediga <= 0;
        }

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

          // Uppdatera platser och anmälningsstatus efter ändringen.
          visaBarn();
        });

        kort.append(knapp);
        aktivitetsLista.append(kort);
      });
    }

    // Händelser för båda väljarna.
    vardnadshavareValjare.addEventListener("change", uppdateraBarn);
    barnValjare.addEventListener("change", visaBarn);

    // Visa den första vårdnadshavarens barn.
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
