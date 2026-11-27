// ÄNDRA INTE KODEN SOM REDAN FINNS
/* Varje fil har rollskydd först och visar sedan vem som är inloggad, så att alla kan se direkt att kopplingen fungerar. 
Därefter fyller varje person i sin del där det står TODO. Rollskyddet körs före initState(). 
Då skickas en obehörig användare tillbaka till index.html direkt, utan att vänta på att datan laddas. */

// js/spelare.js – ägs av Person 2 Nina
// js/aktivitetskort.js – ägs av Person 2 Nina (återanvänds av Person 4 Daniel)
// js/vardnadshavare.js – ägs av Person 4 Daniel
// js/laget.js – ägs av Person 3 Roland
// js/admin.js – ägs av Person 1 Jolanda

// js/vardnadshavare.js – Person 4
// Roll: vardnadshavare. identitet = vårdnadshavarens namn.

async function start() {
  const inloggning = kravRoll(["vardnadshavare"]);
  if (!inloggning) return; // skickas tillbaka till index.html

  const main = document.querySelector("main");

  try {
    await initState();

    const barn = hamtaBarn(inloggning.identitet);

    const info = document.createElement("p");
    info.textContent =
      inloggning.identitet + " – " + barn.length + (barn.length === 1 ? " barn" : " barn");
    main.append(info);

    // TODO (Person 4): låt vårdnadshavaren välja barn, och visa sedan
    // barnets lags aktiviteter med samma aktivitetskort som spelarvyn
    //   const aktiviteter = hamtaAktiviteter(valtBarn.lag);
  } catch (fel) {
    console.error(fel);
    main.insertAdjacentHTML("beforeend", '<p class="meddelande">Kunde inte ladda datan.</p>');
  }
}

start();