export function renderPage(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Gravy Boat</title>
  <style>
    :root {
      --tablecloth: #6e2b2b;
      --wood: #1c120c;
      --ceramic: #f4efe4;
      --gravy: #5c3a16;
      --text: #f4efe4;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      background: var(--wood);
      color: var(--text);
      font-family: Georgia, "Times New Roman", serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 1.5rem 1rem 3rem;
    }
    h1 {
      font-size: 1.4rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      margin: 0 0 0.25rem;
      font-weight: 400;
    }
    #course {
      font-size: 0.95rem;
      opacity: 0.85;
      margin-bottom: 1.25rem;
    }
    #table {
      position: relative;
      width: min(420px, 92vw);
      height: 280px;
      background: var(--tablecloth);
      border-radius: 50% / 42%;
      border: 10px solid #3d1818;
      box-shadow: inset 0 0 40px rgba(0,0,0,0.35);
      margin-bottom: 1rem;
    }
    .seat {
      position: absolute;
      width: 88px;
      text-align: center;
      font-size: 0.8rem;
      cursor: default;
    }
    .seat .name {
      background: var(--ceramic);
      color: var(--wood);
      padding: 0.2rem 0.4rem;
      border-radius: 3px;
      font-family: system-ui, sans-serif;
      font-size: 0.75rem;
      cursor: pointer;
      display: inline-block;
      min-width: 70px;
    }
    .seat .name:hover { outline: 1px solid var(--gravy); }
    .seat.host { bottom: -8px; left: 50%; transform: translateX(-50%); }
    .seat.s1 { left: 4%; top: 38%; }
    .seat.s2 { left: 22%; top: 6%; }
    .seat.s3 { right: 22%; top: 6%; left: auto; }
    .seat.s4 { right: 4%; top: 38%; left: auto; }
    #tureen {
      position: absolute;
      width: 36px;
      height: 28px;
      background: var(--ceramic);
      border: 3px solid var(--gravy);
      border-radius: 50%;
      box-shadow: inset 0 -6px 0 var(--gravy);
      transition: left 0.35s ease, top 0.35s ease, transform 0.35s ease;
      z-index: 2;
    }
    #ladles {
      display: flex;
      gap: 4px;
      margin: 0.4rem 0 1rem;
      justify-content: center;
    }
    .ladle {
      width: 14px;
      height: 22px;
      border: 2px solid var(--gravy);
      border-radius: 6px 6px 3px 3px;
      background: transparent;
    }
    .ladle.full { background: var(--gravy); }
    #speeches {
      width: min(480px, 94vw);
      max-height: 220px;
      overflow-y: auto;
      margin-bottom: 1.25rem;
      font-size: 0.92rem;
      line-height: 1.45;
    }
    .speech { margin: 0.35rem 0; }
    .speech .who {
      font-family: system-ui, sans-serif;
      font-size: 0.72rem;
      opacity: 0.7;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    #controls {
      width: min(480px, 94vw);
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      font-family: system-ui, sans-serif;
    }
    button, input {
      font-family: system-ui, sans-serif;
      font-size: 0.9rem;
    }
    button {
      background: var(--ceramic);
      color: var(--wood);
      border: none;
      padding: 0.55rem 1rem;
      border-radius: 4px;
      cursor: pointer;
    }
    button:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
    button:hover:not(:disabled) { filter: brightness(1.05); }
    .row {
      display: flex;
      gap: 0.5rem;
    }
    .row input {
      flex: 1;
      background: #2a1c14;
      border: 1px solid #4a3020;
      color: var(--text);
      padding: 0.5rem 0.6rem;
      border-radius: 4px;
    }
    #kitchen-status {
      font-size: 0.85rem;
      min-height: 1.2em;
      opacity: 0.9;
    }
    #msg {
      font-size: 0.85rem;
      min-height: 1.2em;
      color: #e8c9a0;
      margin-top: 0.25rem;
    }
  </style>
</head>
<body>
  <h1>Gravy Boat</h1>
  <div id="course">Course: —</div>

  <div id="table">
    <div class="seat host" data-seat="0"><span class="name" data-seat="0">Host</span></div>
    <div class="seat s1" data-seat="1"><span class="name" data-seat="1">Marjorie</span></div>
    <div class="seat s2" data-seat="2"><span class="name" data-seat="2">Dennis</span></div>
    <div class="seat s3" data-seat="3"><span class="name" data-seat="3">Pearl</span></div>
    <div class="seat s4" data-seat="4"><span class="name" data-seat="4">Cal</span></div>
    <div id="tureen"></div>
  </div>

  <div id="ladles"></div>

  <div id="speeches"></div>

  <div id="controls">
    <button id="pass">Pass the boat</button>
    <div class="row">
      <input id="line" type="text" maxlength="280" placeholder="One short line…" />
      <button id="subject">Change the subject</button>
    </div>
    <button id="kitchen">Send Cal to the kitchen</button>
    <div id="kitchen-status"></div>
    <div id="msg"></div>
  </div>

  <script>
    const seatPositions = {
      0: { left: "50%", top: "88%", transform: "translate(-50%, -50%)" },
      1: { left: "12%", top: "50%", transform: "translate(-50%, -50%)" },
      2: { left: "30%", top: "18%", transform: "translate(-50%, -50%)" },
      3: { left: "70%", top: "18%", transform: "translate(-50%, -50%)" },
      4: { left: "88%", top: "50%", transform: "translate(-50%, -50%)" },
    };

    const tureenEl = document.getElementById("tureen");
    const ladlesEl = document.getElementById("ladles");
    const speechesEl = document.getElementById("speeches");
    const courseEl = document.getElementById("course");
    const msgEl = document.getElementById("msg");
    const kitchenStatus = document.getElementById("kitchen-status");
    const passBtn = document.getElementById("pass");
    const subjectBtn = document.getElementById("subject");
    const kitchenBtn = document.getElementById("kitchen");
    const lineInput = document.getElementById("line");

    let pollTimer = null;

    function placeTureen(seat) {
      const p = seatPositions[seat] || seatPositions[0];
      tureenEl.style.left = p.left;
      tureenEl.style.top = p.top;
      tureenEl.style.transform = p.transform;
    }

    function renderLadles(n) {
      ladlesEl.innerHTML = "";
      for (let i = 0; i < 8; i++) {
        const d = document.createElement("div");
        d.className = "ladle" + (i < n ? " full" : "");
        ladlesEl.appendChild(d);
      }
    }

    function renderSpeeches(list) {
      speechesEl.innerHTML = "";
      for (const s of list) {
        const div = document.createElement("div");
        div.className = "speech";
        div.innerHTML = '<div class="who">' + escapeHtml(s.name) + '</div><div>' + escapeHtml(s.line) + '</div>';
        speechesEl.appendChild(div);
      }
      speechesEl.scrollTop = speechesEl.scrollHeight;
    }

    function escapeHtml(t) {
      return String(t)
        .replace(/&/g, "&")
        .replace(/</g, "<")
        .replace(/>/g, ">")
        .replace(/"/g, """);
    }

    function setBusy(busy) {
      passBtn.disabled = busy;
      subjectBtn.disabled = busy;
      kitchenBtn.disabled = busy;
      lineInput.disabled = busy;
    }

    async function refresh() {
      try {
        const res = await fetch("/table");
        const data = await res.json();
        courseEl.textContent = "Course: " + data.course;
        placeTureen(data.tureenSeat);
        renderLadles(data.ladles);
        renderSpeeches(data.speeches || []);

        for (const c of data.cards || []) {
          const el = document.querySelector('.name[data-seat="' + c.id + '"]');
          if (el) el.textContent = c.name;
        }

        if (data.kitchenSecondsLeft > 0) {
          kitchenStatus.textContent = "Cal is in the kitchen… " + data.kitchenSecondsLeft + "s";
          setBusy(true);
          if (!pollTimer) pollTimer = setInterval(refresh, 1000);
        } else {
          kitchenStatus.textContent = "";
          setBusy(false);
          if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
        }
      } catch (e) {
        msgEl.textContent = "Could not reach the table.";
      }
    }

    async function post(path, body) {
      msgEl.textContent = "";
      setBusy(true);
      try {
        const res = await fetch(path, {
          method: "POST",
          headers: body ? { "Content-Type": "application/json" } : undefined,
          body: body ? JSON.stringify(body) : undefined,
        });
        const data = await res.json();
        if (data.reason) msgEl.textContent = data.reason;
        await refresh();
      } catch (e) {
        msgEl.textContent = "The boat tipped.";
        setBusy(false);
      }
    }

    passBtn.addEventListener("click", () => post("/pass"));
    subjectBtn.addEventListener("click", () => {
      post("/subject", { line: lineInput.value });
      lineInput.value = "";
    });
    kitchenBtn.addEventListener("click", () => post("/kitchen"));

    document.querySelectorAll(".name[data-seat]").forEach((el) => {
      el.addEventListener("click", () => {
        const seat = Number(el.getAttribute("data-seat"));
        if (seat === 0) return;
        const current = el.textContent;
        const next = prompt("Rename place card", current);
        if (next === null) return;
        post("/card", { seat, name: next });
      });
    });

    refresh();
  </script>
</body>
</html>`;
}
