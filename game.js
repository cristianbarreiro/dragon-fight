(() => {
  "use strict";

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

  function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
  function timestamp() {
    const m = Math.floor(logSeconds / 60).toString().padStart(2, "0");
    const s = (logSeconds % 60).toString().padStart(2, "0");
    logSeconds += rand(2, 5);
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

  function render() {
    els.playerHp.style.width = state.playerHp + "%";
    els.playerHpText.textContent = state.playerHp + " / 100";
    els.bossHp.style.width = state.bossHp + "%";
    els.bossHpText.textContent = state.bossHp + " / 100";
    els.energyText.textContent = state.energy + " / 3";
    [...els.energyPips.children].forEach((pip, i) => pip.classList.toggle("empty", i >= state.energy));
    els.attack.disabled = state.busy || state.ended || state.playerHp <= 0;
    els.heavy.disabled = state.busy || state.ended || state.energy < 2 || state.playerHp <= 0;
    els.heal.disabled = state.busy || state.ended || state.energy < 1 || state.playerHp >= 100;
    els.guard.disabled = state.busy || state.ended || state.guarding;
    els.guard.querySelector("small").textContent = state.guarding ? "Defensa preparada para el ataque" : "Reduce el próximo daño un 65%";
    els.turn.textContent = state.busy ? "DRAGÓN..." : state.ended ? "COMBATE FINALIZADO" : "TU TURNO";
    els.turn.style.color = state.busy ? "#e28a70" : "#8ac7ad";
    els.phase.textContent = state.phaseTwo ? "FASE II · FURIOSO" : "FASE I · VIGILANTE";
    els.phase.classList.toggle("enraged", state.phaseTwo);
    els.dragon.classList.toggle("enraged", state.phaseTwo);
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
    state.bossHp = clamp(state.bossHp - amount, 0, 100);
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
      const critical = Math.random() < 0.15;
      const damage = rand(18, 25) * (critical ? 2 : 1);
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
      const damage = rand(35, 45);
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
      if (state.energy < 1 || state.playerHp >= 100) { state.busy = false; render(); return; }
      state.energy -= 1;
      const healed = Math.min(28, 100 - state.playerHp);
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
    const special = Math.random() < (state.phaseTwo ? .42 : .28);
    const rawDamage = state.phaseTwo
      ? (special ? rand(24, 32) : rand(15, 21))
      : (special ? rand(20, 27) : rand(10, 17));
    const damage = state.guarding ? Math.max(1, Math.floor(rawDamage * .35)) : rawDamage;
    state.guarding = false;
    state.playerHp = clamp(state.playerHp - damage, 0, 100);
    state.busy = false;
    state.turn += 1;
    els.status.textContent = special ? "IGNAROTH EXHALA FUEGO ANCESTRAL" : "IGNAROTH LANZA UN ZARPAZO";
    animate(els.dragon, "shake");
    animate(els.flash, "hit");
    log((special ? "¡Aliento ígneo!" : "Ignaroth contraataca.") +
      (state.phaseTwo ? " Su furia aumenta." : "") +
      " Recibes " + damage + " de daño." +
      (rawDamage !== damage ? " Tu defensa amortigua el golpe." : ""), "damage");
    beep(special ? 75 : 95, .22, "sawtooth");
    // Recuperas una unidad de energía al final de cada ronda.
    state.energy = Math.min(3, state.energy + 1);
    if (state.bossHp <= 50 && !state.phaseTwo) {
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
    els.status.textContent = "EL DRAGÓN OBSERVA TUS MOVIMIENTOS";
    render();
  }

  function restart() {
    state = { ...INITIAL };
    logSeconds = 0;
    els.log.replaceChildren();
    els.status.textContent = "EL DRAGÓN OBSERVA TUS MOVIMIENTOS";
    els.overlay.classList.add("hidden");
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
    $("soundBtn").style.color = soundEnabled ? "#e9bd77" : "";
    if (soundEnabled) beep(440, .1);
  });
  window.addEventListener("keydown", (event) => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!els.overlay.classList.contains("hidden")) {
      if (event.key === "Enter" || event.key.toLowerCase() === "r") restart();
      return;
    }
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return;
    switch (event.key.toLowerCase()) {
      case "a": playerAction("attack"); break;
      case "q": playerAction("heavy"); break;
      case "e": playerAction("heal"); break;
      case "w": playerAction("guard"); break;
    }
  });

  render();
})();