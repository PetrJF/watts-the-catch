import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/assets/ev-tariff.js';

// Independent, hand-worked examples: these expected totals do not reuse the model's formula.
const calculate = input => {
  const result = globalThis.WTCEvTariff.calculateComparison(input);
  assert.equal(result.valid, true, JSON.stringify(result.errors));
  return result;
};
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-7,
  `Expected ${expected}, received ${actual}`);
const quote = (dayRate, offPeakRate, offPeakShare, standingCharge) =>
  ({dayRate, offPeakRate, offPeakShare, standingCharge});

test('independent example: cheap overnight electricity can still make the annual bill higher', () => {
  const input = {annualKwh:5000, tariffA:quote(30,30,0,50), tariffB:quote(35,7,10,60)};
  const lowUse = calculate(input);
  close(lowUse.tariffA.annualCost, 1682.50);
  close(lowUse.tariffB.annualCost, 1829);
  close(lowUse.difference, 146.50);
  assert.equal(lowUse.cheaper, 'A');
  close(lowUse.breakEven.sharePercent, 20.464285714285715);
  assert.equal(lowUse.breakEven.cheaperWhen, 'above');
  const highUse = calculate({...input, tariffB:{...input.tariffB,offPeakShare:40}});
  close(highUse.tariffB.annualCost, 1409);
  close(highUse.difference, -273.50);
  assert.equal(highUse.cheaper, 'B');
});

test('independent example: each tariff has its own eligible off-peak share', () => {
  const result = calculate({annualKwh:5000,tariffA:quote(30,10,20,50),tariffB:quote(35,7,40,60)});
  close(result.tariffA.annualCost, 1482.50);
  close(result.tariffB.annualCost, 1409);
  close(result.difference, -73.50);
  close(result.breakEven.sharePercent, 34.75);
});

test('independent example: reversed night-rate ordering reverses the crossover direction', () => {
  const result = calculate({annualKwh:1000,tariffA:quote(20,20,0,50),tariffB:quote(10,30,25,50)});
  close(result.tariffA.annualCost, 382.50);
  close(result.tariffB.annualCost, 332.50);
  close(result.difference, -50);
  close(result.breakEven.sharePercent, 50);
  assert.equal(result.breakEven.cheaperWhen, 'below');
});

test('independent example: zero electricity use still incurs standing charges', () => {
  const result = calculate({annualKwh:0,tariffA:quote(30,30,0,50),tariffB:quote(35,7,100,60)});
  close(result.tariffA.annualCost, 182.50);
  close(result.tariffB.annualCost, 219);
  close(result.difference, 36.50);
  assert.equal(result.breakEven.kind, 'zero-usage');
  assert.equal(result.breakEven.sharePercent, null);
});

test('independent examples distinguish unreachable crossovers and constant equal rates', () => {
  const never = calculate({annualKwh:5000,tariffA:quote(30,30,0,50),tariffB:quote(35,34,100,60)});
  close(never.tariffB.annualCost, 1919);
  assert.equal(never.breakEven.kind, 'outside-range');
  assert.equal(never.breakEven.comparison, 'A');
  const always = calculate({annualKwh:5000,tariffA:quote(30,30,0,50),tariffB:quote(20,7,0,10)});
  close(always.tariffB.annualCost, 1036.50);
  assert.equal(always.breakEven.kind, 'outside-range');
  assert.equal(always.breakEven.comparison, 'B');
  const equal = calculate({annualKwh:5000,tariffA:quote(30,30,0,50),tariffB:quote(30,30,100,50)});
  close(equal.difference, 0);
  assert.equal(equal.cheaper, 'equal');
  assert.equal(equal.breakEven.kind, 'constant');
  assert.equal(equal.breakEven.comparison, 'equal');
});

test('boundary crossovers are equality points, including zero and one hundred per cent', () => {
  const zero = calculate({annualKwh:3650,tariffA:quote(20,20,0,50),tariffB:quote(20,10,0,50)});
  close(zero.difference, 0);
  close(zero.breakEven.sharePercent, 0);
  assert.equal(zero.cheaper, 'equal');
  const hundred = calculate({annualKwh:3650,tariffA:quote(20,20,0,50),tariffB:quote(30,20,100,50)});
  close(hundred.difference, 0);
  close(hundred.breakEven.sharePercent, 100);
  assert.equal(hundred.cheaper, 'equal');
});
