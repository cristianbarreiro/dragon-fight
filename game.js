(() => {
  "use strict";

  const Logic = window.DragonFightLogic;
  if (!Logic) throw new Error("DragonFightLogic no está disponible");

  const INITIAL = Object.freeze({ playerHp: 100, bossHp: 100, energy: 3, turn: 1, ended: false, busy: false, guarding: false, phaseTwo: false });
  let state = { ...INITIAL };
  let soundEnabled = false;
  let audioContext = null;
  let logSeconds = 3;

  const $ = (id) => document.getElementById(id);
  const els = {
    playerHp: $("playerHealth"), playerHpText: $("playerHealthText"),
    bossHp: $("bossHealth"), bossHpText: $("bossHealthText"),
    energyText: $("energyText"), energyPips: $("energyPips"),
    attack: $("attackBtn"), heavy: $("heavyBtn"), heal: $("healBtn"), guard: $("guardBtn"), phase: $("phaseTag"),
    turn: $("turnLabel"), log: $("battleLog"), dragon: $("dragonWrap"),
    player: $("player"), flash: $("combatFlash"), status: $("bossStatus"),
    overlay: $("endOverlay"), soundLabel: $("soundLabel")
  };

  function timestamp() {
    const m = Math.floor(logSeconds / 60).toString().padStart(2, "0");
    const s = (logSeconds % 60).toString().padStart(2, "0");
    logSeconds += Logic.rollInt(2, 5);
    return m + ":" + s;
  }

  function log(message, type = "") {
    const row = document.createElement("p");
    row.className = "log-entry " + type;
    const time = document.createElement("time");
    time.textContent = timestamp();
    const text = document.createElement("span");
    text.textContent = message;
    row.append(time, text);
    els.log.append(row);
    els.log.scrollTop = els.log.scrollHeight;
    while (els.log.children.length > 24) els.log.firstElementChild.remove();
  }

  const SAVE_KEY = "dragon-fight-save-v1";

  function saveGame() {
    if (state.busy) return;
    try {
      const entries = [...els.log.children].slice(-24).map((entry) => ({
        className: entry.className, time: entry.querySelector("time")?.textContent || "",
        message: entry.querySelector("span")?.textContent || ""
      }));
      const snapshot = {
        version: 1,
        state: { playerHp: state.playerHp, bossHp: state.bossHp, energy: state.energy, turn: state.turn, ended: state.ended, guarding: state.guarding, phaseTwo: state.phaseTwo },
        logSeconds, soundEnabled, entries
      };
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot));
    } catch (_) { /* Storage may be unavailable; the game remains playable. */ }
  }

  function restoreGame() {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const snapshot = JSON.parse(raw);
      const restored = Logic.restoreState(snapshot);
      if (!restored) { window.localStorage.removeItem(SAVE_KEY); return false; }
      state = restored;
      logSeconds = Number.isInteger(snapshot.logSeconds) && snapshot.logSeconds >= 0 ? snapshot.logSeconds : 0;
      soundEnabled = snapshot.soundEnabled === true;
      els.soundLabel.textContent = soundEnabled ? "SONIDO ON" : "SONIDO OFF";
      $("soundBtn").setAttribute("aria-pressed", String(soundEnabled));
      $("soundBtn").style.color = soundEnabled ? "#e9bd77" : "";
      els.log.replaceChildren();
      if (Array.isArray(snapshot.entries)) {
        snapshot.entries.slice(-24).forEach((entry) => {
          if (!entry || typeof entry.message !== "string" || typeof entry.time !== "string") return;
          const row = document.createElement("p");
          row.className = ["log-entry", "log-entry system", "log-entry good", "log-entry damage"].includes(entry.className) ? entry.className : "log-entry";
          const time = document.createElement("time"); time.textContent = entry.time;
          const message = document.createElement("span"); message.textContent = entry.message;
          row.append(time, message); els.log.append(row);
        });
      }
      els.status.textContent = state.phaseTwo ? "IGNAROTH ARDE EN FURIA" : "EL DRAGÓN OBSERVA TUS MOVIMIENTOS";
      if (state.ended) finish(state.bossHp === 0);
      else { log("Partida recuperada desde este dispositivo.", "system"); render(); }
      return true;
    } catch (_) {
      try { window.localStorage.removeItem(SAVE_KEY); } catch (_) { /* Ignore unavailable storage. */ }
      return false;
    }
  }
  function render() {
    els.playerHp.style.width = state.playerHp + "%";
    els.playerHp.parentElement.setAttribute("aria-valuenow", String(state.playerHp));
    els.playerHpText.textContent = state.playerHp + " / " + Logic.PLAYER.maxHp;
    els.bossHp.style.width = state.bossHp + "%";
    els.bossHp.parentElement.setAttribute("aria-valuenow", String(state.bossHp));
    els.bossHpText.textContent = state.bossHp + " / " + Logic.PLAYER.maxHp;
    els.energyText.textContent = state.energy + " / " + Logic.PLAYER.maxEnergy;
    [...els.energyPips.children].forEach((pip, i) => pip.classList.toggle("empty", i >= state.energy));
    els.attack.disabled = state.busy || state.ended || state.playerHp <= 0;
    els.heavy.disabled = state.busy || state.ended || state.energy < 2 || state.playerHp <= 0;
    els.heal.disabled = state.busy || state.ended || state.energy < 1 || state.playerHp >= Logic.PLAYER.maxHp;
    els.guard.disabled = state.busy || state.ended || state.guarding || state.playerHp <= 0;
    els.guard.querySelector("small").textContent = state.guarding ? "Defensa preparada para el ataque" : "Reduce el próximo daño un 65%";
    els.turn.textContent = state.busy ? "DRAGÓN..." : state.ended ? "COMBATE FINALIZADO" : "TU TURNO";
    els.turn.style.color = state.busy ? "#e28a70" : "#8ac7ad";
    els.phase.textContent = state.phaseTwo ? "FASE II · FURIOSO" : "FASE I · VIGILANTE";
    els.phase.classList.toggle("enraged", state.phaseTwo);
    els.dragon.classList.toggle("enraged", state.phaseTwo);
    saveGame();
  }

  function animate(element, className, duration = 350) {
    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);
    window.setTimeout(() => element.classList.remove(className), duration);
  }

  function beep(frequency = 180, duration = .09, waveform = "sine") {
    if (!soundEnabled) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = waveform;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.055, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
      oscillator.connect(gain); gain.connect(audioContext.destination);
      oscillator.start(); oscillator.stop(audioContext.currentTime + duration);
    } catch (_) { /* Audio is an optional enhancement. */ }
  }

  function finish(won) {
    state.ended = true;
    state.busy = false;
    render();
    $("resultSymbol").textContent = won ? "✦" : "☠";
    $("resultEyebrow").textContent = won ? "LA LEYENDA CONTINÚA" : "EL VALLE CAE EN SILENCIO";
    $("endTitle").textContent = won ? "VICTORIA" : "DERROTA";
    $("endTitle").style.color = won ? "#e9bd77" : "#e47768";
    $("endMessage").textContent = won ? "Ignaroth ha caído. El valle vuelve a respirar." : "El dragón ha vencido esta vez. La historia no termina aquí.";
    els.overlay.classList.remove("hidden");
    $("restartBtn").focus();
  }

  function damageBoss(amount, label) {
    state.bossHp = Logic.clamp(state.bossHp - amount, 0, Logic.PLAYER.maxHp);
    log(label + " — " + amount + " de daño a Ignaroth.", "good");
    animate(els.dragon, "hit");
    beep(120, .12, "sawtooth");
    if (state.bossHp <= 0) {
      els.status.textContent = "EL DEVORADOR HA SIDO DERROTADO";
      finish(true);
      return true;
    }
    render();
    return false;
  }

  function playerAction(kind) {
    if (state.busy || state.ended || state.playerHp <= 0) return;
    state.busy = true;
    if (kind === "attack") {
      const { damage, critical } = Logic.calculatePlayerAttack();
      animate(els.player, "slash");
      log(critical ? "¡GOLPE CRÍTICO! Encuentras un punto débil." : "Desenvainas y atacas con decisión.", critical ? "good" : "system");
      render();
      window.setTimeout(() => {
        if (damageBoss(damage, "Golpe de acero")) return;
        dragonTurn();
      }, 180);
    } else if (kind === "heavy") {
      if (state.energy < 2) { state.busy = false; render(); return; }
      state.energy -= 2;
      const damage = Logic.calculateHeavyAttack();
      animate(els.player, "slash", 450);
      log("Concentras tu fuerza en un golpe devastador.", "system");
      render();
      window.setTimeout(() => {
        if (damageBoss(damage, "Golpe cargado")) return;
        dragonTurn();
      }, 240);
    } else if (kind === "guard") {
      state.guarding = true;
      log("Adoptas una postura defensiva. El próximo ataque será amortiguado.", "good");
      beep(260, .12, "triangle");
      render();
      window.setTimeout(dragonTurn, 300);
    } else if (kind === "heal") {
      if (state.energy < 1 || state.playerHp >= Logic.PLAYER.maxHp) { state.busy = false; render(); return; }
      state.energy -= 1;
      const healed = Logic.calculateHealing(state.playerHp);
      state.playerHp += healed;
      animate(els.player, "heal-glow", 700);
      log("Una luz cálida restaura " + healed + " puntos de vida.", "good");
      beep(560, .18, "sine");
      render();
      window.setTimeout(dragonTurn, 450);
    }
  }

  function dragonTurn() {
    if (state.ended) return;
    const { damage, special, guarded } = Logic.calculateDragonAttack(
      { phaseTwo: state.phaseTwo, guarding: state.guarding }
    );
    state.guarding = false;
    state.playerHp = Logic.clamp(state.playerHp - damage, 0, Logic.PLAYER.maxHp);
    state.busy = false;
    state.turn += 1;
    els.status.textContent = special ? "IGNAROTH EXHALA FUEGO ANCESTRAL" : "IGNAROTH LANZA UN ZARPAZO";
    animate(els.dragon, "shake");
    animate(els.flash, "hit");
    log((special ? "¡Aliento ígneo!" : "Ignaroth contraataca.") +
      (state.phaseTwo ? " Su furia aumenta." : "") +
      " Recibes " + damage + " de daño." +
      (guarded ? " Tu defensa amortigua el golpe." : ""), "damage");
    beep(special ? 75 : 95, .22, "sawtooth");
    // Recuperas una unidad de energía al final de cada ronda.
    state.energy = Math.min(Logic.PLAYER.maxEnergy, state.energy + 1);
    if (Logic.shouldEnrage(state.bossHp, state.phaseTwo)) {
      state.phaseTwo = true;
      els.status.textContent = "IGNAROTH DESPIERTA SU FURIA";
      log("IGNAROTH entra en FASE II. Sus ataques son más peligrosos.", "damage");
      beep(55, .45, "sawtooth");
    }
    if (state.playerHp <= 0) {
      log("Tu espada cae al suelo. La oscuridad vence.", "damage");
      finish(false);
      return;
    }
    els.status.textContent = state.phaseTwo ? "IGNAROTH ARDE EN FURIA" : "EL DRAGÓN OBSERVA TUS MOVIMIENTOS";
    render();
  }

  function restart() {
    state = { ...INITIAL };
    logSeconds = 0;
    els.log.replaceChildren();
    els.status.textContent = "EL DRAGÓN OBSERVA TUS MOVIMIENTOS";
    els.overlay.classList.add("hidden");
    els.attack.focus();
    log("El aire se vuelve pesado...", "system");
    log("IGNAROTH despierta de su letargo.", "");
    log("El combate ha comenzado. Tu turno.", "system");
    render();
  }

  els.attack.addEventListener("click", () => playerAction("attack"));
  els.heavy.addEventListener("click", () => playerAction("heavy"));
  els.heal.addEventListener("click", () => playerAction("heal"));
  els.guard.addEventListener("click", () => playerAction("guard"));
  $("restartBtn").addEventListener("click", restart);
  $("soundBtn").addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    els.soundLabel.textContent = soundEnabled ? "SONIDO ON" : "SONIDO OFF";
    $("soundBtn").setAttribute("aria-pressed", String(soundEnabled));
    $("soundBtn").style.color = soundEnabled ? "#e9bd77" : "";
    saveGame();
    if (soundEnabled) beep(440, .1);
  });
  window.addEventListener("keydown", (event) => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!els.overlay.classList.contains("hidden")) {
      if (event.key.toLowerCase() === "r") restart();
      return;
    }
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement || target.isContentEditable) return;
    switch (event.key.toLowerCase()) {
      case "a": playerAction("attack"); break;
      case "q": playerAction("heavy"); break;
      case "e": playerAction("heal"); break;
      case "w": playerAction("guard"); break;
    }
  });

  if (!restoreGame()) render();
})();