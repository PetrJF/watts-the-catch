/* Whole-home two-rate estimate. No prices, storage or network requests. */
;(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.WTCEvTariff = api;
  if (root.document) {
    if (root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', function () { api.init(root.document); });
    } else {
      api.init(root.document);
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var EPSILON = 1e-9;
  var fields = [
    { field: 'annualKwh', id: 'ev-annual-kwh', label: 'Annual whole-home electricity', max: 100000, unit: 'kWh' },
    { field: 'tariffA.dayRate', id: 'ev-a-day-rate', label: 'Tariff A day rate', max: 500, unit: 'p/kWh' },
    { field: 'tariffA.offPeakRate', id: 'ev-a-off-peak-rate', label: 'Tariff A off-peak rate', max: 500, unit: 'p/kWh' },
    { field: 'tariffA.offPeakShare', id: 'ev-a-off-peak-share', label: 'Tariff A off-peak share', max: 100, unit: '%' },
    { field: 'tariffA.standingCharge', id: 'ev-a-standing-charge', label: 'Tariff A standing charge', max: 1000, unit: 'p/day' },
    { field: 'tariffB.dayRate', id: 'ev-b-day-rate', label: 'Tariff B day rate', max: 500, unit: 'p/kWh' },
    { field: 'tariffB.offPeakRate', id: 'ev-b-off-peak-rate', label: 'Tariff B off-peak rate', max: 500, unit: 'p/kWh' },
    { field: 'tariffB.offPeakShare', id: 'ev-b-off-peak-share', label: 'Tariff B off-peak share', max: 100, unit: '%' },
    { field: 'tariffB.standingCharge', id: 'ev-b-standing-charge', label: 'Tariff B standing charge', max: 1000, unit: 'p/day' }
  ];
  function getValue(input, field) {
    return field.split('.').reduce(function (value, key) { return value == null ? undefined : value[key]; }, input);
  }
  function lowerCost(difference) {
    return Math.abs(difference) < EPSILON ? 'equal' : difference > 0 ? 'A' : 'B';
  }
  function cost(annualKwh, tariff) {
    var offPeakKwh = annualKwh * tariff.offPeakShare / 100;
    var dayKwh = annualKwh - offPeakKwh;
    var blendedRate = tariff.dayRate * (1 - tariff.offPeakShare / 100) + tariff.offPeakRate * tariff.offPeakShare / 100;
    var energyCost = annualKwh * blendedRate / 100;
    var standingCost = 365 * tariff.standingCharge / 100;
    return { annualCost: energyCost + standingCost, energyCost: energyCost, standingCost: standingCost, blendedRate: blendedRate, dayKwh: dayKwh, offPeakKwh: offPeakKwh };
  }
  function calculateComparison(input) {
    var errors = [];
    fields.forEach(function (field) {
      var value = getValue(input, field.field);
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        errors.push({ field: field.field, message: field.label + ': enter a number.' });
      } else if (value < 0 || value > field.max) {
        errors.push({ field: field.field, message: field.label + ': enter a value from 0 to ' + field.max.toLocaleString('en-GB') + ' ' + field.unit + '.' });
      }
    });
    if (errors.length) return { valid: false, errors: errors };

    var tariffA = cost(input.annualKwh, input.tariffA);
    var tariffB = cost(input.annualKwh, input.tariffB);
    var difference = tariffB.annualCost - tariffA.annualCost;
    var cheaper = lowerCost(difference);
    var breakEven = { kind: 'zero-usage', sharePercent: null, cheaperWhen: null, comparison: cheaper };
    if (input.annualKwh !== 0) {
      var bAtZero = input.annualKwh * input.tariffB.dayRate / 100 + tariffB.standingCost;
      var slope = input.annualKwh * (input.tariffB.offPeakRate - input.tariffB.dayRate) / 10000;
      if (slope === 0) {
        breakEven = { kind: 'constant', sharePercent: null, cheaperWhen: null, comparison: lowerCost(bAtZero - tariffA.annualCost) };
      } else {
        var share = (tariffA.annualCost - bAtZero) / slope;
        // Round-off near a boundary must not turn an endpoint equality into an impossible crossover.
        if (Math.abs(share) < EPSILON) share = 0;
        if (Math.abs(share - 100) < EPSILON) share = 100;
        var feasible = share >= 0 && share <= 100;
        breakEven = { kind: feasible ? 'within-range' : 'outside-range', sharePercent: share, cheaperWhen: slope < 0 ? 'above' : 'below', comparison: feasible ? null : lowerCost(bAtZero - tariffA.annualCost) };
      }
    }
    return { valid: true, tariffA: tariffA, tariffB: tariffB, difference: difference, cheaper: cheaper, breakEven: breakEven };
  }
  var money = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });
  var decimal = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 });
  function constantComparison(comparison) {
    return comparison === 'equal' ? 'The annual estimates are equal.' : 'Tariff ' + comparison + ' costs less throughout that range.';
  }
  function describeBreakEven(result, input) {
    var point = result.breakEven;
    var fixed = ' This holds tariff A’s off-peak share at ' + decimal.format(input.tariffA.offPeakShare) + '% and every other input unchanged.';
    if (point.kind === 'zero-usage') return 'With 0 kWh, only standing charges apply. Off-peak share cannot change the result. ' + constantComparison(point.comparison);
    if (point.kind === 'constant') return 'Tariff B’s two unit rates are equal, so changing its off-peak share does not change its bill. ' + constantComparison(point.comparison) + fixed;
    if (point.kind === 'outside-range') return 'No crossover between 0% and 100%: ' + constantComparison(point.comparison) + ' The equality point would be approximately ' + decimal.format(point.sharePercent) + '%, outside the possible range.' + fixed;
    var threshold = decimal.format(point.sharePercent) + '%';
    var statement = 'Tariff B matches tariff A at ' + (point.sharePercent === 0 || point.sharePercent === 100 ? '' : 'approximately ') + threshold + ' off-peak use. ';
    if (point.sharePercent === 0) {
      statement += 'Above 0%, tariff ' + (point.cheaperWhen === 'above' ? 'B' : 'A') + ' costs less.';
    } else if (point.sharePercent === 100) {
      statement += 'Below 100%, tariff ' + (point.cheaperWhen === 'below' ? 'B' : 'A') + ' costs less.';
    } else {
      statement += (point.cheaperWhen === 'above' ? 'Above' : 'Below') + ' that crossover, B costs less; ' + (point.cheaperWhen === 'above' ? 'below' : 'above') + ' it, A costs less.';
    }
    return statement + fixed;
  }
  function init(doc) {
    if (!doc) return;
    var form = doc.getElementById('ev-tariff-form');
    if (!form || form.dataset.evInitialised) return;
    form.dataset.evInitialised = 'true';
    var results = doc.getElementById('ev-results');
    var summary = doc.getElementById('ev-errors');
    var status = doc.getElementById('ev-status');
    var fieldByName = {};
    fields.forEach(function (field) { fieldByName[field.field] = field; });
    function text(id, value) { doc.getElementById(id).textContent = value; }
    function clearErrors() {
      summary.hidden = true;
      summary.replaceChildren();
      fields.forEach(function (field) {
        var control = doc.getElementById(field.id);
        control.removeAttribute('aria-invalid');
        doc.getElementById(field.id + '-error').textContent = '';
      });
    }
    function invalidate(message) {
      results.hidden = true;
      clearErrors();
      status.textContent = message;
    }
    function readInput() {
      var input = { tariffA: {}, tariffB: {} };
      fields.forEach(function (field) {
        var raw = doc.getElementById(field.id).value.trim();
        var value = raw === '' ? null : Number(raw);
        var parts = field.field.split('.');
        if (parts.length === 1) input[parts[0]] = value;
        else input[parts[0]][parts[1]] = value;
      });
      return input;
    }
    function showErrors(errors) {
      var heading = doc.createElement('h2');
      heading.textContent = 'Check these inputs';
      var list = doc.createElement('ul');
      errors.forEach(function (error) {
        var field = fieldByName[error.field];
        var control = doc.getElementById(field.id);
        control.setAttribute('aria-invalid', 'true');
        doc.getElementById(field.id + '-error').textContent = error.message;
        var item = doc.createElement('li');
        var link = doc.createElement('a');
        link.href = '#' + field.id;
        link.textContent = error.message;
        link.addEventListener('click', function (event) { event.preventDefault(); control.focus(); });
        item.append(link);
        list.append(item);
      });
      summary.append(heading, list);
      summary.hidden = false;
      summary.focus();
    }
    function showResults(result, input) {
      ['a', 'b'].forEach(function (letter) {
        var tariff = letter === 'a' ? result.tariffA : result.tariffB;
        text('ev-' + letter + '-annual', money.format(tariff.annualCost));
        text('ev-' + letter + '-energy', money.format(tariff.energyCost));
        text('ev-' + letter + '-standing', money.format(tariff.standingCost));
        text('ev-' + letter + '-day-kwh', decimal.format(tariff.dayKwh) + ' kWh');
        text('ev-' + letter + '-off-peak-kwh', decimal.format(tariff.offPeakKwh) + ' kWh');
      });
      var gap = Math.abs(result.difference);
      text('ev-difference', gap < 0.005 ? 'The annual estimates are the same to the nearest penny.' : 'Tariff B costs ' + money.format(gap) + (result.difference < 0 ? ' less' : ' more') + ' per year than tariff A.');
      text('ev-break-even', describeBreakEven(result, input));
      results.hidden = false;
      status.textContent = '';
      doc.getElementById('ev-result-heading').focus();
    }
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      invalidate('');
      var input = readInput();
      var result = calculateComparison(input);
      if (!result.valid) showErrors(result.errors);
      else showResults(result, input);
    });
    form.addEventListener('input', function () { invalidate('Inputs changed. Compare again to update the estimate.'); });
    doc.getElementById('ev-load-example').addEventListener('click', function () {
      var illustration = [5000, 30, 30, 0, 50, 35, 7, 40, 60];
      fields.forEach(function (field, index) { doc.getElementById(field.id).value = illustration[index]; });
      invalidate('Illustration loaded: these are fictitious rates, not current offers. Select Compare the annual bills to see how they work.');
    });
    doc.getElementById('ev-reset').addEventListener('click', function () {
      fields.forEach(function (field) { doc.getElementById(field.id).value = ''; });
      invalidate('Inputs cleared. Enter two quotes to start again.');
      doc.getElementById('ev-annual-kwh').focus();
    });
    form.hidden = false;
  }
  return { calculateComparison: calculateComparison, init: init };
});
