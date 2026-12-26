import { test } from "node:test";
import assert from "node:assert/strict";
import { calculate, survival, validate, population } from "./model.js";
import { languages } from "./languages.js";
import { world } from "./world.js";
const t = new Date(2026, 11, 26, 12).getTime();
test("Gregorian dates and future bounds", () => {
  for (const args of [
    [1919, 12, 31],
    [2026, 12, 27],
    [1999, 2, 29],
    [2000, 2, 30],
    [2000, 1.5, 1],
    [2000, 0, 4],
  ])
    assert.equal(validate(...args, t), false);
  assert.equal(validate(2000, 2, 29, t), true);
  assert.throws(() => calculate(2027, 1, 1, t), RangeError);
});
test("leap days get one share of the birth year", () => {
  const a = calculate(2000, 2, 29, t);
  assert.equal(a.initial, calculate(2000, 2, 28, t).initial);
  assert.equal(a.initial, world[50][0] / 366);
  assert.equal(a.whole, 26);
  assert.equal(a.sign, 2);
  assert.equal(a.animal, 4);
});
test("model counts, bounds and rankings across supported years", () => {
  let last = 1;
  for (let y = 1920; y <= 2026; y++) {
    const a = calculate(y, 1, 1, t);
    assert.ok(a.s > 0 && a.s <= 1);
    assert.ok(a.initial * a.s <= a.monthAlive && a.monthAlive <= a.annualAlive);
    assert.ok(a.younger <= last && a.younger >= 0);
    assert.ok(a.loss >= 0 && a.dayLoss >= 0);
    assert.ok(Math.abs(survival(a.age + a.median, y) - a.s / 2) < 1e-8);
    last = a.younger;
  }
});
test("annual and monthly totals exclude dates after today", () => {
  const now = new Date(2026, 0, 1).getTime();
  const a = calculate(2026, 1, 1, now);
  assert.equal(a.initial, a.monthAlive);
  assert.equal(a.initial, a.annualAlive);
  assert.equal(a.younger, 0);
});
test("clock uses local midnight for new daily estimates", () => {
  const now = new Date(2026, 10, 1).getTime();
  const [p, b, d] = population(now);
  assert.ok(p > 8e9 && p < 9e9);
  assert.equal(b + d, 0);
  assert.ok(population(now + 1000)[0] > p);
});
test("all languages include report strings and six age bands", () => {
  assert.equal(Object.keys(languages).length, 20);
  for (const L of Object.values(languages)) {
    assert.ok(Object.values(L).every((v) => v?.trim()));
    assert.equal(L.title.split("~").length, 2);
    assert.equal(L.badges.split("·").length, 6);
  }
});
