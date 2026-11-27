// ägs av Person 1 - Jolanda

async function laddaDel(id, fil) {
  const element = document.getElementById(id);
  try {
    const svar = await fetch(fil);
    if (!svar.ok) throw new Error(svar.status);
    element.innerHTML = await svar.text();
    return true;
  } catch (fel) {
    console.error("Kunde inte ladda " + fil, fel);
    return false;
  }
}

// Lägger till rollens länk, visar vem som är inloggad och kopplar "Logga ut"
function byggMeny() {
  if (typeof hamtaInloggning !== "function" || typeof ROLLER === "undefined") return;

  const meny = document.getElementById("meny");
  const inloggadSom = document.getElementById("inloggad-som");
  const loggaUtKnapp = document.getElementById("logga-ut");
  const inloggning = hamtaInloggning();

  if (!meny || !inloggning || !ROLLER[inloggning.roll]) return;

  const roll = ROLLER[inloggning.roll];

  const lank = document.createElement("a");
  lank.href = roll.startsida;
  lank.textContent = "Min sida";
  meny.append(lank);

  inloggadSom.textContent =
    roll.namn + (inloggning.identitet ? " – " + inloggning.identitet : "");

  loggaUtKnapp.hidden = false;
  loggaUtKnapp.addEventListener("click", loggaUt);
}

// Visar "Återställ demo" bara på sidor som har laddat state.js
function kopplaAterstall() {
  const knapp = document.getElementById("aterstall-demo");
  if (!knapp || typeof aterstallDemo !== "function") return;

  knapp.hidden = false;
  knapp.addEventListener("click", async () => {
    await aterstallDemo();
    window.location.reload();
  });
}

laddaDel("header", "components/header.html").then(ok => {
  if (ok) byggMeny();
});
laddaDel("footer", "components/footer.html").then(ok => {
  if (ok) kopplaAterstall();
});