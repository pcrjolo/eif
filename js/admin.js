// ÄNDRA INTE KODEN SOM REDAN FINNS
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

  // TODO (Person 1, lägst prioritet): välj lag och aktivitet, visa
  // hamtaAnmalda(aktivitetId), och en knapp "Markera som betald" som
  // anropar markeraBetald() och byter radens klass från "obetald" till "betald"
  //   (klasserna finns redan i css/style.css)
}

start();