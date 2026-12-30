import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import test from 'node:test';
import { journeyData, renderJourneyPage } from '../scripts/journey-page.mjs';

const root = new URL('../', import.meta.url);
const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const external = (url, campaign) => {
  const result = new URL(url);
  result.searchParams.set('utm_source', 'watts-the-catch');
  result.searchParams.set('utm_medium', 'referral');
  result.searchParams.set('utm_campaign', campaign);
  return esc(result.href);
};
const allSituations = journeyData.flatMap(issue => issue.situations);
const byID = new Map(allSituations.map(situation => [situation.id, situation]));

test('every journey has a complete answer and a real existing explanation', async () => {
  const articles = (await Promise.all(['articles-households.json', 'articles-decisions.json'].map(name => fs.readFile(new URL('content/' + name, root), 'utf8').then(JSON.parse)))).flat();
  const slugs = new Set(articles.map(article => article.slug));
  const IDs = [...journeyData.map(issue => issue.id), ...allSituations.map(situation => situation.id)];
  assert.equal(new Set(IDs).size, IDs.length, 'Route IDs must be unique');
  for (const issue of journeyData) {
    assert.ok(issue.label && issue.question && issue.situations.length >= 2);
    for (const situation of issue.situations) {
      assert.match(situation.id, /^[a-z][a-z0-9-]+$/);
      assert.ok(situation.answer.split(/\s+/).length >= 25, situation.id + ': answer must stand on its own');
      assert.ok(situation.checks.length >= 2 && situation.checks.every(check => check.length > 30));
      assert.ok(situation.scope && situation.next.qualification, 'Scope and destination limits must be explicit');
      assert.ok(slugs.has(situation.article.slug), situation.id + ': explanation must exist');
    }
  }
});

test('the static journey keeps all choices and answers usable without JavaScript', () => {
  const html = renderJourneyPage({ esc, external });
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(ids).size, ids.length, 'Duplicate DOM IDs break direct routes and accessible names');
  for (const issue of journeyData) {
    assert.ok(html.includes('href="#journey-issue-' + issue.id + '"'));
    for (const situation of issue.situations) {
      assert.ok(html.includes('href="#journey-answer-' + situation.id + '"'));
      const opening = html.match(new RegExp('<article\\b[^>]*data-journey-result="' + situation.id + '"[^>]*>'))?.[0];
      assert.ok(opening, situation.id + ': missing result');
      assert.doesNotMatch(opening, /\bhidden\b/);
      assert.ok(html.includes(esc(situation.answer)));
      assert.ok(html.includes('/stories/' + situation.article.slug + '/'));
    }
  }
  for (const ref of html.matchAll(/(?:href="#|aria-labelledby=")([^" ]+)"/g)) assert.ok(ids.includes(ref[1]), ref[1] + ': unresolved reference');
  assert.doesNotMatch(html, /<form\b|<input\b|<textarea\b/i, 'The selector must not collect personal details');
});

test('destinations are qualified and owned referrals use only the four relevant sites', () => {
  const ownedHosts = new Set(['powerguardian.co.uk', 'evguardian.co.uk', 'energysector.co.uk', 'aienergyintelligence.co.uk']);
  const officialHosts = new Set(['www.ofgem.gov.uk', 'www.gov.uk', 'energysavingtrust.org.uk', 'consumercouncil.org.uk']);
  const html = renderJourneyPage({ esc, external });
  for (const situation of allSituations) {
    const next = situation.next;
    assert.ok(['owned', 'official', 'internal'].includes(next.kind));
    if (next.kind === 'internal') assert.equal(next.url, '/ev-tariff-comparison/');
    else {
      const url = new URL(next.url);
      assert.equal(url.protocol, 'https:');
      assert.ok((next.kind === 'owned' ? ownedHosts : officialHosts).has(url.hostname), situation.id + ': unexpected destination');
      if (next.kind === 'owned') assert.ok(html.includes(esc(next.site) + ' is also published by Peter Flynn.'));
    }
  }
  assert.doesNotMatch(html, /fuelevguardian/i);
  assert.equal(byID.get('ev-public').next.site, 'EVGuardian');
  assert.equal(byID.get('ev-home').next.url, '/ev-tariff-comparison/');
  assert.equal(byID.get('heat-resident-gb').next.kind, 'official', 'Resident bill problems must not route to an operator checker');
  assert.equal(byID.get('heat-manager-gb').next.site, 'EnergySector');
  assert.equal(byID.get('heating-system').next.kind, 'official', 'Boiler/heat-pump questions must not route to a portable-heater calculator');
  assert.equal(byID.get('heating-portable').next.site, 'PowerGuardian');
});

test('country-sensitive routes retain boundaries and do not award personal eligibility', () => {
  for (const id of ['bills-ni', 'heat-ni', 'business-ni']) assert.match(byID.get(id).scope, /Northern Ireland/);
  assert.match(byID.get('bills-england-support').scope, /England only/);
  assert.match(byID.get('bills-england-support').answer, /does not confirm your eligibility/);
  assert.match(byID.get('heat-manager-gb').scope, /Great Britain/);
  assert.match(byID.get('ai-bill').scope, /does not determine a Northern Ireland bill impact/);
  const text = JSON.stringify(journeyData);
  assert.doesNotMatch(text, /you qualify|you are eligible|you will receive|guaranteed saving/i);
});

test('the journey enhancement uses known route fragments without storage or network calls', async () => {
  const script = await fs.readFile(new URL('public/assets/journey.js', root), 'utf8');
  assert.match(script, /history\.replaceState/);
  assert.doesNotMatch(script, /localStorage|sessionStorage|document\.cookie|fetch\s*\(|XMLHttpRequest|sendBeacon|pushState\s*\(/);
  assert.match(script, /resultByID\.has\(selectedResult\)/);
  assert.match(script, /groupByID\.has\(selectedIssue\)/);
});
