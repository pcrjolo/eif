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

    // 01. Connect the permanent HTML elements to JavaScript.
    const get = id => document.getElementById("laget-" + id);
    const app = get("app");
    const activitySelect = get("activity");
    const navigation = app.querySelectorAll("[data-view]");
    const panels = app.querySelectorAll(".laget-panel");
    const activities = hamtaAktiviteter(lag);

    // Create dynamic elements safely using textContent.
    function element(tag, text) {
      const node = document.createElement(tag);
      node.textContent = text;
      return node;
    }

    function activityLabel(activity) {
      return activity.datum + " kl. " + activity.tid + " · " + activity.plats;
    }

    function isUpcoming(activity) {
      return new Date(activity.datum + "T" + activity.tid) >= new Date();
    }

    // 02. Navigation: both roles share the page, but only leaders see payments.
    function showView(view) {
      if (view === "betalningar" && !visaBetalning) return;

      for (const panel of panels) {
        panel.hidden = panel.id !== "laget-" + view;
      }
      for (const button of navigation) {
        if (button.dataset.view === view) {
          button.setAttribute("aria-current", "page");
        } else {
          button.removeAttribute("aria-current");
        }
      }
      get("status").textContent = "";
    }

    for (const button of navigation) {
      if (button.dataset.view === "betalningar") button.hidden = !visaBetalning;
      button.addEventListener("click", () => showView(button.dataset.view));
    }

    // 03. Dashboard: count scheduled activities, not actual attendance.
    function renderDashboard() {
      const upcoming = activities.filter(isUpcoming);
      const next = upcoming[0];
      get("total").textContent = activities.length;
      get("upcoming").textContent = upcoming.length;
      get("next").textContent = next ? activityLabel(next) : "Ingen planerad";
      get("next-count").textContent = next
        ? hamtaAktivitet(next.id).anmalda + " / " + next.max_deltagare
        : "–";
    }

    // 04. Calendar: filter the team's schedule by date.
    function renderCalendar() {
      const list = get("calendar");
      const period = get("period").value;
      list.replaceChildren();

      for (const activity of activities) {
        if (period === "upcoming" && !isUpcoming(activity)) continue;
        if (period === "past" && isUpcoming(activity)) continue;

        const current = hamtaAktivitet(activity.id);
        const card = element("article", "");
        const details = element("div", "");
        details.append(
          element("strong", activityLabel(current)),
          element("p", "Anmälda: " + current.anmalda + " / " + current.max_deltagare)
        );
        const button = element("button", "Visa anmälningar");
        button.type = "button";
        button.addEventListener("click", () => {
          activitySelect.value = String(current.id);
          get("search").value = "";
          renderParticipants();
          showView("anmalningar");
        });
        card.append(details, button);
        list.append(card);
      }
      if (!list.children.length) list.append(element("p", "Inga träningar att visa."));
    }

    // 05. Select an activity only from the logged-in team's schedule.
    for (const activity of activities) {
      const option = element("option", activityLabel(activity));
      option.value = String(activity.id);
      activitySelect.append(option);
    }
    const next = activities.find(isUpcoming);
    if (next) activitySelect.value = String(next.id);

    function selectedActivity() {
      return activities.find(a => String(a.id) === activitySelect.value);
    }

    // 06. Participant list and role-dependent payment information.
    function renderParticipants() {
      const activity = selectedActivity();
      const list = get("participants");
      const form = get("register");
      list.replaceChildren();
      form.hidden = !activity || !isUpcoming(activity);
      get("capacity").textContent = activity ? "" : "Ingen träning vald.";
      if (!activity) return;

      const current = hamtaAktivitet(activity.id);
      get("capacity").textContent = "Anmälda: " + current.anmalda + " / " +
        current.max_deltagare + " · Lediga: " + current.lediga;
      form.querySelector("button").disabled = current.lediga <= 0;

      const participants = hamtaAnmalda(activity.id).filter(p => p.lag === lag);
      const search = get("search").value.trim().toLowerCase();
      const visible = participants.filter(p =>
        (p.namn + " " + p.medlemsnummer).toLowerCase().includes(search)
      );

      for (const player of visible) {
        const row = element("li", "");
        row.append(element("span", player.namn + " · " + player.medlemsnummer));
        if (visaBetalning) row.append(paymentStatus(player));
        if (isUpcoming(activity)) {
          const button = element("button", "Avanmäl");
          button.type = "button";
          button.addEventListener("click", () => changeRegistration(player.medlemsnummer, false));
          row.append(button);
        }
        list.append(row);
      }
      if (!visible.length) list.append(element("li", "Inga anmälda som matchar."));
      if (visaBetalning) renderPayments(participants);
    }

    function paymentStatus(player) {
      const status = element("span", player.betald ? "Betald" : "Obetald");
      status.className = player.betald ? "laget-paid" : "laget-unpaid";
      return status;
    }

    function renderPayments(participants) {
      const list = get("payment-list");
      list.replaceChildren();
      const paid = participants.filter(p => p.betald).length;
      get("payment-summary").textContent = activityLabel(selectedActivity()) +
        " · Betalda: " + paid + " / " + participants.length;
      for (const player of participants) {
        const row = element("li", "");
        row.append(element("span", player.namn), paymentStatus(player));
        list.append(row);
      }
    }

    // 07. Change registrations through shared state functions only.
    function changeRegistration(memberNumber, register) {
      const activity = selectedActivity();
      const player = hamtaMedlem(memberNumber);
      if (!activity || !isUpcoming(activity) || !player || player.lag !== lag) {
        get("status").textContent = "Kontrollera träningen och spelarens medlemsnummer.";
        return;
      }
      const result = register
        ? anmal(activity.id, player.medlemsnummer)
        : avregistrera(activity.id, player.medlemsnummer);
      get("status").textContent = result.ok
        ? (register ? "Spelaren är anmäld." : "Spelaren är avanmäld.")
        : result.orsak;
      if (result.ok) refresh();
    }

    get("register").addEventListener("submit", event => {
      event.preventDefault();
      changeRegistration(get("member").value.trim().toUpperCase(), true);
    });
    activitySelect.addEventListener("change", renderParticipants);
    get("search").addEventListener("input", renderParticipants);
    get("period").addEventListener("change", renderCalendar);

    // 08. Refresh the interface after a successful change.
    function refresh() {
      renderDashboard();
      renderCalendar();
      renderParticipants();
    }

    // Move the original login information above the new interface.
    app.before(info);
    main.querySelector("h1").textContent = ROLLER[inloggning.roll].namn;
    refresh();
    showView("oversikt");
    app.hidden = false;
  } catch (fel) {
    console.error(fel);
    main.insertAdjacentHTML("beforeend", '<p class="meddelande">Kunde inte ladda datan.</p>');
  }
}

start();