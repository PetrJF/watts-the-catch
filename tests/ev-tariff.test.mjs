import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import { renderEVTariffPage } from '../scripts/ev-tariff-page.mjs';

const source = await fs.readFile(new URL('../public/assets/ev-tariff.js', import.meta.url), 'utf8');
const context = vm.createContext({ module: { exports: {} } });
vm.runInContext(source, context);
const calculate = context.WTCEvTariff.calculateComparison;
const sample = () => ({ annualKwh: 5000, tariffA: { dayRate: 30, offPeakRate: 30, offPeakShare: 0, standingCharge: 50 }, tariffB: { dayRate: 35, offPeakRate: 7, offPeakShare: 40, standingCharge: 60 } });
const fields = ['annualKwh', ...['tariffA', 'tariffB'].flatMap(tariff => ['dayRate', 'offPeakRate', 'offPeakShare', 'standingCharge'].map(field => `${tariff}.${field}`))];
const set = (input, field, value) => {
  const keys = field.split('.');
  if (keys.length === 1) input[keys[0]] = value;
  else input[keys[0]][keys[1]] = value;
};
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} should equal ${expected}`);

test('classic script exposes the same pure API to a browser global and CommonJS', () => {
  assert.equal(context.module.exports.calculateComparison, calculate);
  assert.equal(typeof context.WTCEvTariff.init, 'function');
  assert.doesNotThrow(() => context.WTCEvTariff.init());
});

test('calculation separates electricity from 365 days of standing charges without changing inputs', () => {
  const input = sample();
  const original = structuredClone(input);
  Object.freeze(input.tariffA);
  Object.freeze(input.tariffB);
  Object.freeze(input);
  const result = calculate(input);
  assert.equal(result.valid, true);
  close(result.tariffA.energyCost, 1500);
  close(result.tariffA.standingCost, 182.50);
  close(result.tariffB.energyCost, 1190);
  close(result.tariffB.standingCost, 219);
  close(result.tariffB.dayKwh, 3000);
  close(result.tariffB.offPeakKwh, 2000);
  close(result.tariffB.blendedRate, 23.8);
  assert.deepEqual(input, original);
});

test('every input rejects missing, blank, non-numeric and non-finite values instead of treating them as zero', () => {
  for (const field of fields) {
    for (const bad of [undefined, null, '', ' ', '0', NaN, Infinity, -Infinity, true, [], {}]) {
      const input = sample();
      set(input, field, bad);
      const result = calculate(input);
      assert.equal(result.valid, false, `${field} accepted ${String(bad)}`);
      assert.equal(result.errors.length, 1);
      assert.equal(result.errors[0].field, field);
      assert.match(result.errors[0].message, /enter a number/);
    }
  }
  for (const input of [undefined, null, {}, { tariffA: {}, tariffB: {} }]) {
    const result = calculate(input);
    assert.equal(result.valid, false);
    assert.equal(result.errors.length, 9);
  }
});

test('all nine inputs enforce their inclusive ranges, including decimal and zero values', () => {
  for (const field of fields) {
    const maximum = field === 'annualKwh' ? 100000 : field.endsWith('offPeakShare') ? 100 : field.endsWith('standingCharge') ? 1000 : 500;
    for (const bad of [-0.01, maximum + 0.01]) {
      const input = sample();
      set(input, field, bad);
      const result = calculate(input);
      assert.equal(result.valid, false, `${field} accepted out-of-range ${bad}`);
      assert.equal(result.errors[0].field, field);
      assert.match(result.errors[0].message, /from 0 to/);
    }
    for (const good of [0, 0.125, maximum]) {
      const input = sample();
      set(input, field, good);
      const result = calculate(input);
      assert.equal(result.valid, true, `${field} rejected ${good}`);
      assert.ok(Number.isFinite(result.tariffA.annualCost));
      assert.ok(Number.isFinite(result.tariffB.annualCost));
    }
  }
});

test('a lower energy rate can be outweighed by a higher standing charge', () => {
  const result = calculate({ annualKwh: 1000, tariffA: { dayRate: 30, offPeakRate: 30, offPeakShare: 0, standingCharge: 10 }, tariffB: { dayRate: 20, offPeakRate: 20, offPeakShare: 100, standingCharge: 50 } });
  close(result.tariffA.annualCost, 336.50);
  close(result.tariffB.annualCost, 382.50);
  assert.equal(result.cheaper, 'A');
  assert.equal(result.breakEven.kind, 'constant');
  assert.equal(result.breakEven.comparison, 'A');
});

test('zero and full off-peak shares use exactly one rate and retain fractional kWh', () => {
  const input = { annualKwh: 1000.25, tariffA: { dayRate: 20, offPeakRate: 5, offPeakShare: 0, standingCharge: 0 }, tariffB: { dayRate: 40, offPeakRate: 10, offPeakShare: 100, standingCharge: 0 } };
  const result = calculate(input);
  close(result.tariffA.energyCost, 200.05);
  close(result.tariffB.energyCost, 100.025);
  close(result.tariffA.offPeakKwh, 0);
  close(result.tariffB.dayKwh, 0);
  close(result.tariffB.offPeakKwh, 1000.25);
});

test('full precision is preserved until display, including differences below one penny', () => {
  const input = { annualKwh: 1, tariffA: { dayRate: 30, offPeakRate: 30, offPeakShare: 0, standingCharge: 0 }, tariffB: { dayRate: 30.4, offPeakRate: 30.4, offPeakShare: 0, standingCharge: 0 } };
  const result = calculate(input);
  close(result.tariffB.annualCost, 0.304);
  close(result.difference, 0.004);
  assert.equal(result.cheaper, 'A');
});

test('break-even keeps A fixed and responds only to B share when recalculating the same quotes', () => {
  const input = sample();
  const reference = calculate(input);
  for (const share of [0, 10, 40, 100]) {
    const result = calculate({ ...input, tariffB: { ...input.tariffB, offPeakShare: share } });
    close(result.breakEven.sharePercent, reference.breakEven.sharePercent);
  }
  const equality = calculate({ ...input, tariffB: { ...input.tariffB, offPeakShare: reference.breakEven.sharePercent } });
  assert.equal(equality.cheaper, 'equal');
  close(equality.difference, 0);
});

test('page begins with private blank inputs, visible limitations and an explicit illustration', () => {
  const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;');
  const html = renderEVTariffPage({ esc, external: (url, campaign) => esc(`${url}?utm_source=watts-the-catch&utm_campaign=${campaign}`) });
  const controls = [...html.matchAll(/<input\b[^>]+>/g)].map(match => match[0]);
  assert.equal(controls.length, 9);
  for (const control of controls) {
    assert.doesNotMatch(control, /\s(?:name|value)=/);
    assert.match(control, /aria-describedby=/);
  }
  assert.match(html, /id="ev-tariff-form"[^>]*hidden/);
  assert.match(html, /id="ev-results"[^>]*hidden/);
  assert.match(html, /id="ev-load-example"[^>]*type="button"/);
  assert.match(html, /Fictitious rates/);
  assert.match(html, /VAT-inclusive/);
  assert.match(html, /365 days/);
  assert.match(html, /exit fees/);
  assert.match(html, /negative prices/);
  assert.match(html, /EVGuardian is also published by Peter Flynn/);
  assert.match(html, /https:\/\/evguardian\.co\.uk\/ev-charging-cost-calculator\?/);
  assert.doesNotMatch(html, /fuelevguardian/i);
});
