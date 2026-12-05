"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const Logic = require("../game-logic.js");
function sequence(...values) { let index = 0; return () => values[Math.min(index++, values.length - 1)]; }

test("saved combat state is restored only when schema and values are valid", () => {
  const saved = { version: 1, state: { playerHp: 72, bossHp: 45, energy: 2, turn: 4, ended: false, guarding: true, phaseTwo: true } };
  assert.deepEqual(Logic.restoreState(saved), { playerHp: 72, bossHp: 45, energy: 2, turn: 4, ended: false, busy: false, guarding: true, phaseTwo: true });
  assert.equal(Logic.restoreState(null), null);
  assert.equal(Logic.restoreState({ version: 2, state: saved.state }), null);
  assert.equal(Logic.restoreState({ version: 1, state: { ...saved.state, playerHp: 101 } }), null);
  assert.equal(Logic.restoreState({ version: 1, state: { ...saved.state, phaseTwo: false } }), null);
});

test("a lethal phase-one hit remains restorable after victory", () => {
  const victory = { version: 1, state: { playerHp: 34, bossHp: 0, energy: 1, turn: 3, ended: true, guarding: false, phaseTwo: false } };
  assert.deepEqual(Logic.restoreState(victory), { ...victory.state, busy: false });
});

test("a defeat before phase two remains restorable", () => {
  const defeat = { version: 1, state: { playerHp: 0, bossHp: 76, energy: 2, turn: 5, ended: true, guarding: false, phaseTwo: false } };
  assert.deepEqual(Logic.restoreState(defeat), { ...defeat.state, busy: false });
});

test("rejects impossible terminal and phase combinations", () => {
  const base = { version: 1, state: { playerHp: 30, bossHp: 45, energy: 2, turn: 4, ended: false, guarding: false, phaseTwo: true } };
  assert.equal(Logic.restoreState({ ...base, state: { ...base.state, playerHp: 0, bossHp: 0, ended: true } }), null);
  assert.equal(Logic.restoreState({ ...base, state: { ...base.state, bossHp: 45, phaseTwo: false } }), null);
  assert.equal(Logic.restoreState({ ...base, state: { ...base.state, bossHp: 70, phaseTwo: true } }), null);
});

test("integer rolls include both bounds", () => {
  assert.equal(Logic.rollInt(2, 5, () => 0), 2);
  assert.equal(Logic.rollInt(2, 5, () => 0.999999), 5);
});

test("normal attack stays within its documented damage range", () => {
  assert.deepEqual(Logic.calculatePlayerAttack(sequence(0.9, 0)), { damage: 18, critical: false });
  assert.deepEqual(Logic.calculatePlayerAttack(sequence(0.9, 0.999)), { damage: 25, critical: false });
});
test("critical attack doubles normal damage", () => {
  assert.deepEqual(Logic.calculatePlayerAttack(sequence(0, 0.5)), { damage: 44, critical: true });
});
test("heavy attack stays within 35–45 damage", () => {
  assert.equal(Logic.calculateHeavyAttack(sequence(0)), 35);
  assert.equal(Logic.calculateHeavyAttack(sequence(0.999)), 45);
});
test("healing is capped at 28 and never exceeds maximum health", () => {
  assert.equal(Logic.calculateHealing(50), 28);
  assert.equal(Logic.calculateHealing(90), 10);
  assert.equal(Logic.calculateHealing(100), 0);
  assert.equal(Logic.calculateHealing(120), 0);
});
test("phase one dragon attacks use the documented ranges", () => {
  assert.deepEqual(Logic.calculateDragonAttack({}, sequence(0.9, 0)), { damage: 10, rawDamage: 10, special: false, guarded: false });
  assert.deepEqual(Logic.calculateDragonAttack({}, sequence(0, 0.999)), { damage: 27, rawDamage: 27, special: true, guarded: false });
});
test("phase two dragon attacks become stronger", () => {
  assert.deepEqual(Logic.calculateDragonAttack({ phaseTwo: true }, sequence(0.9, 0.999)), { damage: 21, rawDamage: 21, special: false, guarded: false });
  assert.deepEqual(Logic.calculateDragonAttack({ phaseTwo: true }, sequence(0, 0.999)), { damage: 32, rawDamage: 32, special: true, guarded: false });
});
test("guard reduces the next hit by 65 percent, rounding down", () => {
  assert.deepEqual(Logic.calculateDragonAttack({ guarding: true }, sequence(0, 0.999)), { damage: 9, rawDamage: 27, special: true, guarded: true });
});
test("dragon enrages once at or below half health", () => {
  assert.equal(Logic.shouldEnrage(51, false), false);
  assert.equal(Logic.shouldEnrage(50, false), true);
  assert.equal(Logic.shouldEnrage(1, true), false);
});
test("clamp keeps health and resources within valid bounds", () => {
  assert.equal(Logic.clamp(-5, 0, 100), 0);
  assert.equal(Logic.clamp(120, 0, 100), 100);
  assert.equal(Logic.clamp(42, 0, 100), 42);
});
