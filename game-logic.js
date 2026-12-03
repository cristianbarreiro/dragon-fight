"use strict";
const DragonFightLogic = (() => {
  const PLAYER = Object.freeze({ maxHp: 100, maxEnergy: 3, criticalChance: 0.15 });
  const DRAGON = Object.freeze({
    phaseTwoThreshold: 50,
    phaseOne: Object.freeze({ normal: [10, 17], fire: [20, 27], fireChance: 0.28 }),
    phaseTwo: Object.freeze({ normal: [15, 21], fire: [24, 32], fireChance: 0.42 })
  });
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function rollInt(min, max, random = Math.random) { return Math.floor(random() * (max - min + 1)) + min; }
  function calculatePlayerAttack(random = Math.random) {
    const critical = random() < PLAYER.criticalChance;
    const baseDamage = rollInt(18, 25, random);
    return { damage: baseDamage * (critical ? 2 : 1), critical };
  }
  function calculateHeavyAttack(random = Math.random) { return rollInt(35, 45, random); }
  function calculateHealing(currentHp) { return clamp(Math.min(28, PLAYER.maxHp - currentHp), 0, 28); }
  function calculateDragonAttack({ phaseTwo = false, guarding = false } = {}, random = Math.random) {
    const phase = phaseTwo ? DRAGON.phaseTwo : DRAGON.phaseOne;
    const special = random() < phase.fireChance;
    const [min, max] = special ? phase.fire : phase.normal;
    const rawDamage = rollInt(min, max, random);
    const damage = guarding ? Math.max(1, Math.floor(rawDamage * 0.35)) : rawDamage;
    return { damage, rawDamage, special, guarded: guarding };
  }
  function shouldEnrage(bossHp, phaseTwo = false) { return !phaseTwo && bossHp <= DRAGON.phaseTwoThreshold; }
  return Object.freeze({ PLAYER, DRAGON, clamp, rollInt, calculatePlayerAttack, calculateHeavyAttack, calculateHealing, calculateDragonAttack, shouldEnrage });
})();
if (typeof module !== "undefined" && module.exports) module.exports = DragonFightLogic;
else window.DragonFightLogic = DragonFightLogic;
