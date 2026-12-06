
 // Person 1 - Jolanda
 // Rollval och val av vårdnadshavare på startsidan.

const rollVal = document.getElementById("roll-val");

let identitetSteg = document.getElementById("identitet-steg");

/* ---------- Rollkort ---------- */

function skapaRollkort() {
  Object.entries(ROLLER).forEach(([nyckel, roll]) => {
    const knapp = document.createElement("button");
    knapp.type = "button";
    knapp.className = "roll-kort";
    knapp.dataset.roll = nyckel;

    const rubrik = document.createElement("strong");
    rubrik.textContent = roll.namn;

    const text = document.createElement("span");
    text.textContent = roll.beskrivning || "";

    knapp.append(rubrik, text);
    knapp.addEventListener("click", () => valjRoll(nyckel));

    rollVal.append(knapp);
  });
}

function markeraValdRoll(nyckel) {
  rollVal.querySelectorAll(".roll-kort").forEach(kort => {
    const arVald = kort.dataset.roll === nyckel;
    kort.classList.toggle("vald", arVald);
    kort.setAttribute("aria-pressed", String(arVald));
  });
}

/* ---------- Val av roll ---------- */


async function valjRoll(nyckel) {
  markeraValdRoll(nyckel);

  if (nyckel === "vardnadshavare") {
    loggaIn("vardnadshavare", "Heidi Stenroos");
    return;
  }

  loggaIn(nyckel, ROLLER[nyckel].demoIdentitet);
}


/* ---------- Val av vårdnadshavare ---------- */

async function visaVardnadshavareValjare() {
  if (!identitetSteg) {
    identitetSteg = document.createElement("section");
    identitetSteg.id = "identitet-steg";
    rollVal.parentElement.append(identitetSteg);
  }

  identitetSteg.replaceChildren();

  const rubrik = document.createElement("h2");
  rubrik.textContent = "Välj ditt namn";
  identitetSteg.append(rubrik);

  const instruktion = document.createElement("p");
  instruktion.textContent =
    "Välj ditt namn i listan för att se dina barn.";
  identitetSteg.append(instruktion);

  const valjare = document.createElement("select");
  valjare.id = "valj-vardnadshavare";

  const forstaAlternativ = document.createElement("option");
  forstaAlternativ.value = "";
  forstaAlternativ.textContent = "Välj vårdnadshavare";
  valjare.append(forstaAlternativ);

  const loggaInKnapp = document.createElement("button");
  loggaInKnapp.type = "button";
  loggaInKnapp.textContent = "Fortsätt";
  loggaInKnapp.disabled = true;

  try {
    const register = await hamtaData("medlemmar");
    const medlemmar = register.medlemmar || [];

    const namn = [
      ...new Set(
        medlemmar
          .map(m => m.vardnadshavare)
          .filter(n =>
            typeof n === "string" && n.trim() !== ""
          )
      )
    ].sort((a, b) => a.localeCompare(b, "sv"));

    namn.forEach(n => {
      const alternativ = document.createElement("option");
      alternativ.value = n;
      alternativ.textContent = n;
      valjare.append(alternativ);
    });

    valjare.addEventListener("change", () => {
      loggaInKnapp.disabled = !valjare.value;
    });

    loggaInKnapp.addEventListener("click", () => {
      if (!valjare.value) return;
      loggaIn("vardnadshavare", valjare.value);
    });

    identitetSteg.append(valjare, loggaInKnapp);

  } catch (fel) {
    console.error("Kunde inte läsa vårdnadshavarna:", fel);

    const felmeddelande = document.createElement("p");
    felmeddelande.textContent =
      "Kunde inte ladda vårdnadshavarna. Försök igen.";
    identitetSteg.append(felmeddelande);
  }
}

/* ---------- Inloggning ---------- */

function loggaIn(nyckel, identitet) {
  sparaInloggning(nyckel, identitet);
  window.location.href = ROLLER[nyckel].startsida;
}

/* ---------- Start ---------- */

skapaRollkort();
