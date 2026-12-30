import fs from 'node:fs/promises';
import { renderRelatedEnergySites } from './related-energy-sites.mjs';

export const journeyData = JSON.parse(await fs.readFile(new URL('../content/journeys.json', import.meta.url), 'utf8'));

export function renderJourneyPage({ esc, external }) {
  const result = (situation) => {
    const next = situation.next;
    const nextURL = next.kind === 'owned' ? external(next.url, 'decision-journey') : esc(next.url);
    const attribution = next.kind === 'owned'
      ? `<p class="journey-ownership">${esc(next.site)} is also published by Peter Flynn.</p>`
      : next.kind === 'official'
        ? `<p class="journey-source">Guidance from ${esc(next.site)}.</p>`
        : '';
    return `<article class="journey-result" id="journey-answer-${esc(situation.id)}" data-journey-result="${esc(situation.id)}" aria-labelledby="journey-title-${esc(situation.id)}">
      <p class="journey-kicker">Your next check</p>
      <h3 id="journey-title-${esc(situation.id)}" tabindex="-1">${esc(situation.title)}</h3>
      <p class="journey-answer">${esc(situation.answer)}</p>
      <ul class="journey-checks">${situation.checks.map(check => `<li>${esc(check)}</li>`).join('')}</ul>
      <p class="journey-scope"><strong>Where this applies:</strong> ${esc(situation.scope)}</p>
      <div class="journey-actions">
        <p><a href="/stories/${esc(situation.article.slug)}/">${esc(situation.article.label)}</a></p>
        <p><a class="journey-next-link" href="${nextURL}">${esc(next.label)}${next.kind === 'owned' ? ` on ${esc(next.site)}` : ''}</a></p>
        <p class="journey-qualification">${esc(next.qualification)}</p>
        ${attribution}
      </div>
    </article>`;
  };
  return `<header class="article-hero journey-hero"><p class="eyebrow">From headline to your next check</p><h1 class="article-title">Does this affect me?</h1><p class="article-dek">Choose a topic, then the situation closest to yours. Get a clear starting point before opening a tool or changing anything.</p></header>
  <div id="decision-journey" class="decision-journey">
    <p class="journey-intro">No account or personal details needed. The two choices run in your browser. This is a guide to the next check, not a personal tariff, legal or eligibility assessment.</p>
    <div class="journey-controls" data-journey-controls hidden><button type="button" class="button button-secondary" data-journey-back>Change topic</button><button type="button" class="journey-reset" data-journey-reset>Start again</button></div>
    <p class="journey-progress" data-journey-status role="status" aria-live="polite" aria-atomic="true"></p>
    <section class="journey-issues" data-journey-issues aria-labelledby="journey-question">
      <p class="journey-kicker">Question 1 of 2</p><h2 id="journey-question" tabindex="-1">What are you trying to understand?</h2>
      <ul class="journey-choices">${journeyData.map(issue => `<li><a class="journey-choice" href="#journey-issue-${esc(issue.id)}" data-journey-issue="${esc(issue.id)}"><strong>${esc(issue.label)}</strong><span>${esc(issue.hint)}</span></a></li>`).join('')}</ul>
    </section>
    <noscript><p class="journey-fallback-note">JavaScript is off. The topic and situation links below jump to the same guidance; all answers remain available on this page.</p></noscript>
    ${journeyData.map(issue => `<section class="journey-group" id="journey-issue-${esc(issue.id)}" data-journey-group="${esc(issue.id)}" aria-labelledby="journey-question-${esc(issue.id)}">
      <div data-journey-options><p class="journey-kicker">Question 2 of 2 · ${esc(issue.label)}</p><h2 id="journey-question-${esc(issue.id)}" tabindex="-1">${esc(issue.question)}</h2>
      <ul class="journey-choices journey-situations">${issue.situations.map(situation => `<li><a class="journey-choice" href="#journey-answer-${esc(situation.id)}" data-journey-situation="${esc(situation.id)}">${esc(situation.label)}</a></li>`).join('')}</ul></div>
      ${issue.situations.map(result).join('')}
    </section>`).join('')}
    <p class="journey-footnote">Not sure which description fits? <a href="/useful-tools/">Browse the tools by question</a> or <a href="/#stories">read the full explanations</a>. Prices, support and regulatory details can change; check the current sources before acting.</p>
  </div>${renderRelatedEnergySites({esc,external,placement:'journey'})}`;
}
