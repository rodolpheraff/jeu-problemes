/* ============================================================
   LE JEU DES PROBLEMES - logique du jeu
   Principe : a chaque tour, une carte = un 🔥 distribue.
   A la fin, celui qui a le MOINS de 🔥 gagne,
   celui qui en a le PLUS est LE probleme de la soiree.
   ============================================================ */

(() => {
  const $app = document.getElementById("app");
  const LS_PLAYERS = "jdp_players";
  const LS_SEEN = "jdp_seen";
  const LS_ROUNDS = "jdp_rounds";

  const CATS = Object.keys(window.CATEGORIES);

  /* ---------- etat ---------- */
  const state = {
    players: [],      // [{ name, fires }]
    order: [],        // indices melanges
    roundsPerPlayer: 2,
    turn: 0,          // numero de tour global (0-based)
    card: null,       // carte en cours { cat, idx, data }
    seen: loadSeen(), // ids de cartes deja jouees (anti-repetition)
  };

  /* ---------- utilitaires ---------- */
  function loadSeen() {
    try { return new Set(JSON.parse(localStorage.getItem(LS_SEEN) || "[]")); }
    catch { return new Set(); }
  }
  function saveSeen() {
    localStorage.setItem(LS_SEEN, JSON.stringify([...state.seen]));
  }
  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }
  function totalTurns() { return state.players.length * state.roundsPerPlayer; }
  function activePlayer() {
    return state.players[state.order[state.turn % state.players.length]];
  }
  function render(html) {
    $app.innerHTML = html;
    $app.scrollTop = 0;
    window.scrollTo(0, 0);
  }

  /* ---------- tirage de carte (anti-repetition) ---------- */
  function drawCard() {
    // categories qui ont encore des cartes inedites
    let pool = [];
    for (const cat of CATS) {
      window.CARDS[cat].forEach((data, idx) => {
        if (!state.seen.has(cat + ":" + idx)) pool.push({ cat, idx, data });
      });
    }
    // tout a ete joue : on repart de zero
    if (pool.length === 0) {
      state.seen.clear();
      saveSeen();
      for (const cat of CATS) {
        window.CARDS[cat].forEach((data, idx) => pool.push({ cat, idx, data }));
      }
    }
    const card = pool[Math.floor(Math.random() * pool.length)];
    state.seen.add(card.cat + ":" + card.idx);
    saveSeen();
    return card;
  }

  /* ============================================================
     ECRAN : ACCUEIL + JOUEURS
     ============================================================ */
  function screenHome() {
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem(LS_PLAYERS) || "[]"); } catch {}
    if (saved.length === 0) saved = ["", "", ""];
    state.roundsPerPlayer = parseInt(localStorage.getItem(LS_ROUNDS) || "2", 10);

    render(`
      <section class="screen home">
        <div class="logo-zone">
          <div class="logo-flame">🔥</div>
          <h1 class="logo">LE JEU<br><span>DES PROBLEMES</span></h1>
          <p class="tagline">Bah alors, on a un probleme ?</p>
        </div>

        <div class="panel">
          <h2>Les joueurs <span class="hint">(3 a 10 conseille)</span></h2>
          <div id="players-list">
            ${saved.map((n) => playerInputHTML(n)).join("")}
          </div>
          <button class="btn ghost small" id="add-player">+ Ajouter un joueur</button>
        </div>

        <div class="panel">
          <h2>Tours par joueur</h2>
          <div class="seg" id="rounds-seg">
            ${[1, 2, 3].map((r) => `
              <button class="seg-btn ${r === state.roundsPerPlayer ? "on" : ""}" data-r="${r}">${r}</button>
            `).join("")}
          </div>
        </div>

        <button class="btn big go" id="start">C'EST PARTI 🔥</button>

        <p class="footnote">
          Cartes deja jouees : ${state.seen.size}
          <button class="linklike" id="reset-seen">remettre a zero</button>
        </p>
      </section>
    `);

    const list = document.getElementById("players-list");

    document.getElementById("add-player").onclick = () => {
      if (list.children.length >= 10) return;
      list.insertAdjacentHTML("beforeend", playerInputHTML(""));
      bindRemovers();
      list.lastElementChild.querySelector("input").focus();
    };

    function bindRemovers() {
      list.querySelectorAll(".remove-player").forEach((b) => {
        b.onclick = () => { if (list.children.length > 2) b.parentElement.remove(); };
      });
    }
    bindRemovers();

    document.getElementById("rounds-seg").querySelectorAll(".seg-btn").forEach((b) => {
      b.onclick = () => {
        state.roundsPerPlayer = parseInt(b.dataset.r, 10);
        localStorage.setItem(LS_ROUNDS, String(state.roundsPerPlayer));
        document.querySelectorAll(".seg-btn").forEach((x) => x.classList.remove("on"));
        b.classList.add("on");
      };
    });

    document.getElementById("reset-seen").onclick = () => {
      state.seen.clear();
      saveSeen();
      screenHome();
    };

    document.getElementById("start").onclick = () => {
      const names = [...list.querySelectorAll("input")]
        .map((i) => i.value.trim())
        .filter(Boolean);
      if (names.length < 2) {
        alert("Il faut au moins 2 joueurs (3+ c'est mieux) !");
        return;
      }
      localStorage.setItem(LS_PLAYERS, JSON.stringify(names));
      state.players = names.map((name) => ({ name, fires: 0 }));
      state.order = shuffle(state.players.map((_, i) => i));
      state.turn = 0;
      screenPass();
    };
  }

  function playerInputHTML(name) {
    return `
      <div class="player-row">
        <input type="text" maxlength="14" placeholder="Prenom" value="${esc(name)}">
        <button class="remove-player" title="Retirer">✕</button>
      </div>`;
  }

  /* ============================================================
     ECRAN : PASSE LE TELEPHONE
     ============================================================ */
  function screenPass() {
    const p = activePlayer();
    const tourNum = state.turn + 1;
    render(`
      <section class="screen pass">
        <p class="turn-count">Tour ${tourNum} / ${totalTurns()}</p>
        <div class="pass-icon">📲</div>
        <h2 class="pass-title">Passe le telephone a</h2>
        <div class="pass-name">${esc(p.name)}</div>
        <button class="btn big" id="its-me">C'est moi !</button>
        <button class="linklike" id="show-scores">Voir les 🔥</button>
      </section>
    `);
    document.getElementById("its-me").onclick = screenDraw;
    document.getElementById("show-scores").onclick = () => screenScores(false);
  }

  /* ============================================================
     ECRAN : TIRAGE (roulette de categorie)
     ============================================================ */
  function screenDraw() {
    const p = activePlayer();
    render(`
      <section class="screen draw">
        <h2 class="who">${esc(p.name)}, a toi !</h2>
        <div class="roulette" id="roulette">
          <div class="roulette-emoji" id="r-emoji">🎲</div>
          <div class="roulette-name" id="r-name">&nbsp;</div>
        </div>
        <button class="btn big" id="draw-btn">TIRER UNE CARTE</button>
      </section>
    `);

    document.getElementById("draw-btn").onclick = () => {
      const btn = document.getElementById("draw-btn");
      btn.disabled = true;
      const card = drawCard();
      state.card = card;

      // petite roulette : on fait defiler les categories puis on s'arrete
      const $e = document.getElementById("r-emoji");
      const $n = document.getElementById("r-name");
      const $r = document.getElementById("roulette");
      $r.classList.add("spinning");
      let i = 0;
      const spin = setInterval(() => {
        const c = window.CATEGORIES[CATS[i % CATS.length]];
        $e.textContent = c.emoji;
        $n.textContent = c.name;
        i++;
      }, 90);

      setTimeout(() => {
        clearInterval(spin);
        const c = window.CATEGORIES[card.cat];
        $e.textContent = c.emoji;
        $n.textContent = c.name;
        $r.classList.remove("spinning");
        $r.classList.add("locked");
        $r.style.setProperty("--cat-color", c.color);
        setTimeout(screenCard, 700);
      }, 1400);
    };
  }

  /* ============================================================
     ECRAN : LA CARTE
     ============================================================ */
  function screenCard() {
    const { cat, data } = state.card;
    const c = window.CATEGORIES[cat];
    const p = activePlayer();

    let body = "";
    if (cat === "probleme") {
      body = `
        <p class="card-lead">Lis a voix haute :</p>
        <p class="card-text">"J'ai un probleme avec quelqu'un ici parce que ${esc(data)}"</p>
        <p class="card-instr">Designe la personne qui colle le mieux. Elle prend le 🔥.</p>
        ${pickPlayerHTML("Qui prend le 🔥 ?", { excludeActive: true })}
      `;
    } else if (cat === "susceptible") {
      body = `
        <p class="card-lead">Lis a voix haute :</p>
        <p class="card-text">"Qui est le plus susceptible de ${esc(data)}"</p>
        <p class="card-instr">Tout le monde compte jusqu'a 3 et pointe quelqu'un du doigt. Le plus pointe prend le 🔥.</p>
        ${pickPlayerHTML("Qui a ete le plus pointe ?", { tieButton: true })}
      `;
    } else if (cat === "trivia") {
      const opts = shuffle(data.o.map((text, i) => ({ text, good: i === 0 })));
      body = `
        <p class="card-text">${esc(data.q)}</p>
        <div class="answers">
          ${opts.map((o, i) => `
            <button class="btn answer" data-good="${o.good ? 1 : 0}" data-i="${i}">${esc(o.text)}</button>
          `).join("")}
        </div>
      `;
    } else if (cat === "defi") {
      body = `
        <p class="card-lead">Ton defi :</p>
        <p class="card-text">${esc(data)}</p>
        <p class="card-instr">Le groupe juge. Reussi : tu donnes le 🔥 a qui tu veux. Rate ou refuse : tu le prends.</p>
        <div class="duo">
          <button class="btn good" id="ok-btn">Reussi ✅</button>
          <button class="btn bad" id="ko-btn">Rate ❌</button>
        </div>
      `;
    } else if (cat === "verite") {
      body = `
        <p class="card-lead">Question cash :</p>
        <p class="card-text">${esc(data)}</p>
        <p class="card-instr">Le groupe juge. Reponse cash : tu donnes le 🔥. Esquive ou baratin : tu le prends.</p>
        <div class="duo">
          <button class="btn good" id="ok-btn">Cash ✅</button>
          <button class="btn bad" id="ko-btn">Esquive ❌</button>
        </div>
      `;
    }

    render(`
      <section class="screen card-screen" style="--cat-color:${c.color}">
        <div class="cat-badge">${c.emoji} ${c.name}</div>
        <div class="game-card">
          ${body}
        </div>
        <p class="footnote">${esc(p.name)} - tour ${state.turn + 1}/${totalTurns()}</p>
      </section>
    `);

    bindCardActions(cat);
  }

  // liste de boutons joueurs pour designer qui prend le 🔥
  function pickPlayerHTML(title, { excludeActive = false, tieButton = false } = {}) {
    const active = activePlayer();
    const btns = state.players
      .filter((pl) => !(excludeActive && pl === active))
      .map((pl) => `<button class="btn pick" data-name="${esc(pl.name)}">${esc(pl.name)}</button>`)
      .join("");
    return `
      <p class="pick-title">${title}</p>
      <div class="picks">
        ${btns}
        ${tieButton ? `<button class="btn pick tie" data-name="">Egalite, personne 🤝</button>` : ""}
      </div>`;
  }

  function bindCardActions(cat) {
    const active = activePlayer();

    // designation directe (probleme / susceptible)
    document.querySelectorAll(".pick").forEach((b) => {
      b.onclick = () => {
        const name = b.dataset.name;
        if (!name) return screenResult(null, "Egalite ! Personne ne prend de 🔥 ce tour-ci.");
        giveFire(name);
      };
    });

    // trivia
    document.querySelectorAll(".answer").forEach((b) => {
      b.onclick = () => {
        const good = b.dataset.good === "1";
        document.querySelectorAll(".answer").forEach((x) => {
          x.disabled = true;
          if (x.dataset.good === "1") x.classList.add("reveal-good");
          else if (x === b) x.classList.add("reveal-bad");
        });
        setTimeout(() => {
          if (good) screenGiveFire(`Bien joue ${esc(active.name)} ! 🧠`);
          else {
            active.fires++;
            screenResult(active.name, `Rate ! ${esc(active.name)} prend un 🔥`);
          }
        }, 1200);
      };
    });

    // defi / verite
    const ok = document.getElementById("ok-btn");
    const ko = document.getElementById("ko-btn");
    if (ok) ok.onclick = () => screenGiveFire(`Valide par le groupe ! 👏`);
    if (ko) ko.onclick = () => {
      active.fires++;
      screenResult(active.name, `${esc(active.name)} prend un 🔥 !`);
    };
  }

  /* ============================================================
     ECRAN : DONNER SON 🔥 (apres trivia/defi/verite reussi)
     ============================================================ */
  function screenGiveFire(message) {
    const active = activePlayer();
    render(`
      <section class="screen card-screen">
        <div class="game-card">
          <p class="card-lead">${message}</p>
          <p class="card-text">Tu donnes le 🔥 a qui ?</p>
          <div class="picks">
            ${state.players.filter((p) => p !== active).map((p) => `
              <button class="btn pick" data-name="${esc(p.name)}">${esc(p.name)}</button>
            `).join("")}
          </div>
        </div>
      </section>
    `);
    document.querySelectorAll(".pick").forEach((b) => {
      b.onclick = () => giveFire(b.dataset.name);
    });
  }

  function giveFire(name) {
    const target = state.players.find((p) => p.name === name);
    if (target) target.fires++;
    screenResult(name, `${esc(name)} prend un 🔥 !`);
  }

  /* ============================================================
     ECRAN : RESULTAT DU TOUR
     ============================================================ */
  function screenResult(targetName, message) {
    render(`
      <section class="screen result">
        <div class="result-flame">${targetName ? "🔥" : "🤝"}</div>
        <h2 class="result-msg">${message}</h2>
        <button class="btn big" id="next">Tour suivant</button>
      </section>
    `);
    document.getElementById("next").onclick = () => {
      state.turn++;
      if (state.turn >= totalTurns()) screenEnd();
      else if (state.turn % state.players.length === 0) screenScores(true);
      else screenPass();
    };
  }

  /* ============================================================
     ECRAN : SCORES (fin de manche ou consultation)
     ============================================================ */
  function screenScores(continueAfter) {
    const ranked = [...state.players].sort((a, b) => a.fires - b.fires);
    render(`
      <section class="screen scores">
        <h2 class="scores-title">🔥 Le compteur a problemes 🔥</h2>
        <div class="score-list">
          ${ranked.map((p) => `
            <div class="score-row">
              <span class="score-name">${esc(p.name)}</span>
              <span class="score-fires">${p.fires === 0 ? "😇" : "🔥".repeat(Math.min(p.fires, 8)) + (p.fires > 8 ? " +" + (p.fires - 8) : "")}</span>
            </div>
          `).join("")}
        </div>
        <button class="btn big" id="continue">${continueAfter ? "Manche suivante" : "Retour"}</button>
      </section>
    `);
    document.getElementById("continue").onclick = () => screenPass();
  }

  /* ============================================================
     ECRAN : FIN DE PARTIE
     ============================================================ */
  const MIDDLE_TITLES = [
    "Casier presque vierge",
    "Sous surveillance",
    "Limite limite",
    "En garde a vue",
    "Multirecidiviste",
    "Dossier en cours",
    "Libere sous caution",
    "Suspect habituel",
  ];

  function screenEnd() {
    const ranked = [...state.players].sort((a, b) => a.fires - b.fires);
    const titles = ranked.map((p, i) => {
      if (i === 0) return "🏆 Zero probleme (ou presque)";
      if (i === ranked.length - 1) return "💀 LE probleme de la soiree";
      return MIDDLE_TITLES[(i - 1) % MIDDLE_TITLES.length];
    });

    render(`
      <section class="screen end">
        <h2 class="end-title">VERDICT</h2>
        <div class="podium-list">
          ${ranked.map((p, i) => `
            <div class="podium-row ${i === 0 ? "winner" : ""} ${i === ranked.length - 1 ? "loser" : ""}" style="animation-delay:${i * 0.25}s">
              <div class="podium-head">
                <span class="podium-name">${esc(p.name)}</span>
                <span class="podium-fires">${p.fires} 🔥</span>
              </div>
              <div class="podium-title">${titles[i]}</div>
            </div>
          `).join("")}
        </div>
        <button class="btn big go" id="replay">REJOUER 🔥</button>
        <button class="linklike" id="home">Retour a l'accueil</button>
      </section>
    `);

    confetti();

    document.getElementById("replay").onclick = () => {
      state.players.forEach((p) => (p.fires = 0));
      state.order = shuffle(state.players.map((_, i) => i));
      state.turn = 0;
      screenPass();
    };
    document.getElementById("home").onclick = screenHome;
  }

  /* ---------- pluie de flammes sur l'ecran final ---------- */
  function confetti() {
    const EMOJIS = ["🔥", "💣", "🎉", "😈", "👏"];
    for (let i = 0; i < 26; i++) {
      const s = document.createElement("span");
      s.className = "confetti";
      s.textContent = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
      s.style.left = Math.random() * 100 + "vw";
      s.style.animationDuration = 2.5 + Math.random() * 3 + "s";
      s.style.animationDelay = Math.random() * 2 + "s";
      s.style.fontSize = 16 + Math.random() * 22 + "px";
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 8000);
    }
  }

  /* ---------- PWA ---------- */
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("service-worker.js").catch(() => {});
    });
  }

  screenHome();
})();
