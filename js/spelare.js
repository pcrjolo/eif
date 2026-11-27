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

    const info = document.createElement("p");
    info.textContent = jag.namn + " – " + jag.lag;
    main.append(info);

    // TODO (Person 2): visa lagets aktiviteter
    //   const aktiviteter = hamtaAktiviteter(jag.lag);
    //   med arAnmald(), anmal(), avregistrera() och a.lediga
  } catch (fel) {
    console.error(fel);
    main.insertAdjacentHTML("beforeend", '<p class="meddelande">Kunde inte ladda datan.</p>');
  }
}

start();