// ÄNDRA INTE KODEN SOM REDAN FINNS
/* Varje fil har rollskydd först och visar sedan vem som är inloggad, så att alla kan se direkt att kopplingen fungerar. 
Därefter fyller varje person i sin del där det står TODO. Rollskyddet körs före initState(). 
Då skickas en obehörig användare tillbaka till index.html direkt, utan att vänta på att datan laddas. */

// js/spelare.js – ägs av Person 2 Nina
// js/aktivitetskort.js – ägs av Person 2 Nina (återanvänds av Person 4 Daniel)
// js/vardnadshavare.js – ägs av Person 4 Daniel
// js/laget.js – ägs av Person 3 Roland
// js/admin.js – ägs av Person 1 Jolanda

// js/laget.js – Person 3
// Roller: lagledare och tränare. identitet = lagnamn.

async function start() {
  const inloggning = kravRoll(["lagledare", "tranare"]);
  if (!inloggning) return; // skickas tillbaka till index.html

  const lag = inloggning.identitet;

  // Lagledaren ser betalstatus, tränaren gör det inte
  const visaBetalning = inloggning.roll === "lagledare";

  const main = document.querySelector("main");

  try {
    await initState();

    const info = document.createElement("p");
    info.textContent = ROLLER[inloggning.roll].namn + " – " + lag;
    main.append(info);

    // TODO (Person 3): visa lagets aktiviteter och vilka som är anmälda
    //   const aktiviteter = hamtaAktiviteter(lag);
    //   const anmalda = hamtaAnmalda(aktivitet.id);   // varje rad har .betald
    //   Visa .betald bara om visaBetalning är true
  } catch (fel) {
    console.error(fel);
    main.insertAdjacentHTML("beforeend", '<p class="meddelande">Kunde inte ladda datan.</p>');
  }
}

start();