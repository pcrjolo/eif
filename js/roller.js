
// Person 1 - Jolanda
/* ==========================================================================
   roller.js – roller, inloggning (simulerad) och rollskydd

   Laddas på ALLA sidor, före state.js och include.js.
   ========================================================================== */

// Beskriver varje roll. Korten på index.html och sidskyddet läser härifrån.
//   demoIdentitet: varje roll får en fast demo-identitet i ROLLER för att minska på kodmängden i prototypen
//   startsida: sidan man skickas till efter inloggningen
const ROLLER = {
  admin: {
    namn: "Administratör",
    identitet: null,
    demoIdentitet: null,
    startsida: "admin.html"
  },
  lagledare: {
    namn: "Lagledare",
    identitet: "lag",
    demoIdentitet: "EIF Fotboll - Herrlaget",
    startsida: "laget.html"
  },
  tranare: {
    namn: "Tränare",
    identitet: "lag",
    demoIdentitet: "EIF Fotboll - P10",
    startsida: "laget.html"
  },
  spelare: {
    namn: "Fotbollsspelare",
    identitet: "medlem",
    demoIdentitet: "EIF-1030",          // Theo Stenroos, P10
    startsida: "spelare.html"
  },
  vardnadshavare: {
    namn: "Vårdnadshavare",
    identitet: "vardnadshavare",
    demoIdentitet: "Heidi Stenroos",    // förälder till EIF-1030
    startsida: "vardnadshavare.html"
  }
};

const INLOGGNING_NYCKEL = "inloggning";

// Sparar vald roll och identitet för den här fliken (sessionStorage).
// identitet är lagnamn, medlemsnummer eller vårdnadshavarens namn (eller null).
function sparaInloggning(roll, identitet) {
  try {
    sessionStorage.setItem(INLOGGNING_NYCKEL, JSON.stringify({ roll, identitet }));
  } catch (fel) {
    console.error("Kunde inte spara inloggningen", fel);
  }
}

// Returnerar { roll, identitet } eller null om ingen är inloggad.
function hamtaInloggning() {
  try {
    return JSON.parse(sessionStorage.getItem(INLOGGNING_NYCKEL));
  } catch (fel) {
    return null;
  }
}

// Tar bort inloggningen och skickar tillbaka till startsidan.
function loggaUt() {
  try {
    sessionStorage.removeItem(INLOGGNING_NYCKEL);
  } catch (fel) {
    console.error(fel);
  }
  window.location.href = "index.html";
}

// Rollskydd för varje sida. Anropas överst i sidans egen JavaScript-fil:
//   const inloggning = kravRoll(["admin"]);
//   if (!inloggning) return;
// Skickar tillbaka till index.html om ingen är inloggad eller om rollen
// inte har tillgång till sidan. Returnerar annars { roll, identitet }.
function kravRoll(tillatnaRoller) {
  const inloggning = hamtaInloggning();
  if (!inloggning || !tillatnaRoller.includes(inloggning.roll)) {
    window.location.href = "index.html";
    return null;
  }
  return inloggning;
}