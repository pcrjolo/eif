// Person 1 - Jolanda
// Rollval på index.html: rollkort (steg 1) och "vem är du?" (steg 2).

const rollVal = document.getElementById("roll-val");
const identitetSteg = document.getElementById("identitet-steg");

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
    text.textContent = roll.beskrivning;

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

function valjRoll(nyckel) {
  markeraValdRoll(nyckel);
  loggaIn(nyckel, ROLLER[nyckel].demoIdentitet);
}

function loggaIn(nyckel, identitet) {
  sparaInloggning(nyckel, identitet);
  window.location.href = ROLLER[nyckel].startsida;
}

/* ---------- Start ---------- */

skapaRollkort();