import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const articles = (await Promise.all(['articles-households.json', 'articles-decisions.json'].map(file =>
  fs.readFile(path.join(root, 'content', file), 'utf8').then(JSON.parse)))).flat();
const sourceScript = await fs.readFile(path.join(root, 'public/assets/app.js'), 'utf8');
const categories = new Set(['Bills', 'Tariffs', 'Support', 'EV charging', 'Heating', 'Business', 'Big claims']);
const destinations = new Map([
  ['PowerGuardian', 'powerguardian.co.uk'], ['EVGuardian', 'evguardian.co.uk'],
  ['EnergySector', 'energysector.co.uk'], ['AI Energy Intelligence', 'aienergyintelligence.co.uk']
]);
const decode = value => String(value).replace(/&(amp|quot|apos|lt|gt|#39|#x27);/g, (_, entity) =>
  ({ amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', '#39': "'", '#x27': "'" }[entity]));
const normalise = value => decode(value).replace(/\s+/g, ' ').trim();
const bodyText = html => normalise(html.replace(/<head\b[^>]*>[\s\S]*?<\/head>/gi, '')
  .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '').replace(/<[^>]+>/g, ' '));
function attributes(tag) {
  return Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)]
    .map(match => [match[1].toLowerCase(), decode(match[2] ?? match[3])]));
}
function canonical(html) {
  const matches = [...html.matchAll(/<link\b[^>]*>/gi)].map(match => attributes(match[0]))
    .filter(attrs => attrs.rel === 'canonical');
  assert.equal(matches.length, 1, 'each page must have exactly one canonical');
  return matches[0].href;
}
function secureURL(value, description) {
  assert.equal(typeof value, 'string', `${description} must be a URL string`);
  assert.ok(value.length > 0 && value === value.trim(), `${description} is empty or padded`);
  assert.ok(!/[\s<>]/.test(value), `${description} contains malformed URL characters`);
  const url = new URL(value);
  assert.equal(url.protocol, 'https:', `${description} must use HTTPS`);
  assert.equal(url.username + url.password, '', `${description} must not embed credentials`);
  assert.ok(url.hostname.includes('.'), `${description} must name a public host`);
  return url;
}
function validDate(value, description) {
  assert.match(value, /^\d{4}-\d{2}-\d{2}$/, description);
  assert.equal(new Date(value + 'T12:00:00Z').toISOString().slice(0, 10), value, description);
}
async function walk(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map(entry => entry.isDirectory()
    ? walk(path.join(directory, entry.name)) : path.join(directory, entry.name)))).flat();
}
function routeFile(url) {
  const pathname = decodeURIComponent(url.pathname);
  const file = path.resolve(dist, '.' + pathname, pathname.endsWith('/') ? 'index.html' : '');
  assert.ok(file.startsWith(dist + path.sep), `route escapes output directory: ${url.href}`);
  return file;
}

test('the pilot contains 12 complete, individually reviewable articles', () => {
  assert.equal(articles.length, 12);
  assert.equal(new Set(articles.map(article => article.slug)).size, 12, 'duplicate slug');
  assert.equal(new Set(articles.map(article => article.title.toLowerCase())).size, 12, 'duplicate title');
  const slugs = new Set(articles.map(article => article.slug));
  for (const article of articles) {
    assert.match(article.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    for (const key of ['title', 'dek', 'statusDetail', 'appliesTo', 'catch', 'verdict']) {
      assert.equal(typeof article[key], 'string', `${article.slug}: ${key}`);
      assert.ok(article[key].trim().length > 12, `${article.slug}: missing ${key}`);
      assert.ok(!/<\/?[a-z][^>]*>/i.test(article[key]), `${article.slug}: HTML in ${key}`);
    }
    assert.ok(categories.has(article.category), `${article.slug}: invalid topic`);
    assert.ok(['Explained', 'Confirmed', 'Planned'].includes(article.status));
    assert.ok(Number.isInteger(article.readMinutes) && article.readMinutes > 0);
    validDate(article.checkedAt, `${article.slug}: checkedAt`);
    validDate(article.reviewBy, `${article.slug}: reviewBy`);
    assert.equal(article.checkedAt, '2026-12-29', 'pilot research date must be explicit');
    assert.ok(article.reviewBy > article.checkedAt, `${article.slug}: review precedes research`);
    assert.ok(article.sections.length >= 3, `${article.slug}: incomplete explanation`);
    const words = article.sections.flatMap(section => {
      assert.ok(section.heading.trim().length > 0);
      assert.ok(section.paragraphs.length > 0);
      section.paragraphs.forEach(paragraph => {
        assert.equal(typeof paragraph, 'string');
        assert.ok(paragraph.trim().length > 20);
        assert.ok(!/<\/?[a-z][^>]*>/i.test(paragraph), `${article.slug}: raw HTML in copy`);
      });
      return section.paragraphs;
    }).join(' ').split(/\s+/).length;
    assert.ok(words >= 300 && words <= 500, `${article.slug}: ${words} body words`);
    assert.ok(article.nextSteps.length >= 2 && article.nextSteps.every(step => step.trim().length > 10));
    assert.ok(article.related.length >= 2, `${article.slug}: no useful onward reading`);
    assert.equal(new Set(article.related).size, article.related.length, 'duplicate related stories');
    article.related.forEach(slug => assert.ok(slug !== article.slug && slugs.has(slug), `${article.slug}: broken related story ${slug}`));
    assert.ok(article.sources.length >= 2, `${article.slug}: insufficient sources`);
    assert.equal(new Set(article.sources.map(source => source.url)).size, article.sources.length);
    article.sources.forEach(source => {
      assert.ok(source.title.trim().length > 8);
      secureURL(source.url, `${article.slug}: source`);
    });
    const destination = secureURL(article.destination.url, `${article.slug}: destination`);
    assert.equal(destination.hostname.replace(/^www\./, ''), destinations.get(article.destination.site), `${article.slug}: destination must match the disclosed owned site`);
    assert.ok(article.destination.label.trim() && article.destination.reason.trim());
  }
});

test('worked figures are clearly labelled as examples rather than live offers', () => {
  const examples = [
    ['gas-standing-charges-removal', /illustration, not a forecast/i, /invented example/i],
    ['fixed-tariff-changing-bill', /illustrative electricity rate/i, /simple illustration/i],
    ['lower-standing-charge-higher-bill', /invented electricity tariffs/i, /assume 365 days/i],
    ['negative-electricity-prices', /invented example, not a current offer/i],
    ['business-energy-standing-charge', /invented example/i]
  ];
  for (const [slug, ...labels] of examples) {
    const copy = articles.find(article => article.slug === slug).sections.flatMap(section => section.paragraphs).join(' ');
    labels.forEach(label => assert.match(copy, label, `${slug}: example could be mistaken for a current rate`));
  }
  const ev = articles.find(article => article.slug === 'cheap-overnight-ev-charging');
  assert.doesNotMatch(ev.sections.flatMap(section => section.paragraphs).join(' '), /\d+(?:\.\d+)?\s*p\s*(?:\/|per\s*)kWh/i, 'EV guide must not silently introduce a supposedly current tariff rate');
});

test('all explanations, sources and ownership disclosure are present in static HTML', async () => {
  for (const article of articles) {
    const html = await fs.readFile(path.join(dist, 'stories', article.slug, 'index.html'), 'utf8');
    const text = bodyText(html);
    for (const content of [article.title, article.dek, article.catch, article.verdict, article.appliesTo,
      article.statusDetail, ...article.sections.flatMap(section => [section.heading, ...section.paragraphs]), ...article.nextSteps]) {
      assert.ok(text.includes(normalise(content)), `${article.slug}: missing server-rendered copy: ${content.slice(0, 65)}`);
    }
    const links = [...html.matchAll(/<a\b[^>]*>/gi)].map(match => attributes(match[0]).href);
    for (const source of article.sources) {
      assert.ok(text.includes(normalise(source.title)), `${article.slug}: missing source label`);
      assert.ok(links.includes(source.url), `${article.slug}: missing clickable original source`);
    }
    const referral = html.match(/<section class="article-section related-tool"[^>]*>[\s\S]*?<\/section>/)?.[0];
    assert.ok(referral, article.slug + ': missing contextual next step');
    assert.ok(html.indexOf('id="next-steps"') < html.indexOf('id="put-into-practice"'));
    assert.ok(html.indexOf('id="put-into-practice"') < html.indexOf('id="sources"'));
    const referralLinks = [...referral.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)];
    assert.equal(referralLinks.length, 1, article.slug + ': one focused referral is required');
    assert.equal(normalise(referralLinks[0][2]), normalise(article.destination.label));
    const referralAttrs = attributes(referralLinks[0][1]);
    const expectedURL = new URL(article.destination.url);
    expectedURL.searchParams.set('utm_source', 'watts-the-catch');
    expectedURL.searchParams.set('utm_medium', 'referral');
    expectedURL.searchParams.set('utm_campaign', article.slug);
    assert.equal(referralAttrs.href, expectedURL.href, article.slug + ': referral must retain its precise target and attribution');
    assert.ok(!/\bbutton\b/.test(referralAttrs.class || ''), article.slug + ': referral should be an ordinary text link');
    assert.ok(bodyText(referral).includes(normalise(article.destination.reason)));
    assert.ok(bodyText(referral).includes(article.destination.site + ' is also published by Peter Flynn.'), article.slug + ': missing nearby ownership disclosure');
    assert.doesNotMatch(html.match(/<aside class="article-sidebar"[\s\S]*?<\/aside>/)?.[0] || '', /utm_source=watts-the-catch/, article.slug + ': referral should be in the article');
    assert.match(html, new RegExp(`data-review-by="${article.reviewBy}"`));
    assert.equal((html.match(/<h1\b/g) || []).length, 1, `${article.slug}: ambiguous page heading`);
  }
});

test('every published page has a distinct canonical and usable internal links, assets and anchors', async () => {
  const files = (await walk(dist)).filter(file => file.endsWith('.html'));
  assert.equal(files.length, 20, '12 stories, home, four information pages, two decision tools and a custom 404 are required');
  const canonicals = new Set();
  const origin = new URL(canonical(await fs.readFile(path.join(dist, 'index.html'), 'utf8'))).origin;
  for (const file of files) {
    const html = await fs.readFile(file, 'utf8');
    const current = secureURL(canonical(html), `${path.relative(dist, file)} canonical`);
    assert.equal(current.origin, origin, 'canonical points to another site');
    assert.equal(current.search + current.hash, '', 'canonical contains tracking or fragment');
    assert.ok(!canonicals.has(current.href), `duplicate canonical: ${current.href}`);
    canonicals.add(current.href);
    assert.equal(routeFile(current), file, 'canonical does not match its actual output page');
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => decode(match[1]));
    assert.equal(new Set(ids).size, ids.length, `duplicate anchor ID in ${file}`);
    for (const tag of html.matchAll(/<(?:a|link|script|img|source)\b[^>]*>/gi)) {
      const attrs = attributes(tag[0]);
      for (const name of ['href', 'src']) {
        if (!(name in attrs)) continue;
        const raw = attrs[name];
        assert.ok(raw.length > 0 && raw === raw.trim(), `${file}: empty or padded ${name}`);
        assert.ok(!/[\s<>]/.test(raw), `${file}: malformed ${name}: ${raw}`);
        assert.doesNotMatch(raw, /^(?:javascript|data|http):/i, `${file}: unsafe or insecure link`);
        const target = new URL(raw, current);
        if (target.origin !== origin) { secureURL(target.href, `${file}: external link`); continue; }
        const targetFile = routeFile(target);
        assert.ok((await fs.stat(targetFile)).isFile(), `${file}: missing local target ${raw}`);
        if (target.hash) {
          const targetHTML = await fs.readFile(targetFile, 'utf8');
          const targetIds = [...targetHTML.matchAll(/\bid="([^"]+)"/g)].map(match => decode(match[1]));
          assert.ok(targetIds.includes(decodeURIComponent(target.hash.slice(1))), `${file}: missing anchor ${raw}`);
        }
      }
    }
  }
});

test('article structured data describes the actual visible article and source dates', async () => {
  for (const article of articles) {
    const html = await fs.readFile(path.join(dist, 'stories', article.slug, 'index.html'), 'utf8');
    const scripts = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
    assert.equal(scripts.length, 1, `${article.slug}: missing or conflicting structured data`);
    const schema = JSON.parse(scripts[0][1]);
    assert.equal(schema['@context'], 'https://schema.org');
    assert.equal(schema['@type'], 'Article');
    assert.equal(schema.headline, article.title);
    assert.equal(schema.description, article.dek);
    assert.equal(schema.mainEntityOfPage, canonical(html));
    validDate(schema.datePublished, `${article.slug}: publication date`);
    validDate(schema.dateModified, `${article.slug}: modification date`);
    assert.equal(schema.dateModified, article.checkedAt);
    assert.ok(schema.datePublished <= schema.dateModified, `${article.slug}: published after its latest check`);
    assert.equal(schema.inLanguage, 'en-GB');
    assert.ok(schema.wordCount >= 300, `${article.slug}: incomplete article schema`);
    assert.ok(schema.author?.name && schema.publisher?.name);
    secureURL(schema.author.url, `${article.slug}: author URL`);
    secureURL(schema.publisher.url, `${article.slug}: publisher URL`);
    assert.deepEqual(schema.citation, article.sources.map(source => source.url));
  }
});

test('sitemap and feed expose every story and exclude the error page', async () => {
  const sitemap = await fs.readFile(path.join(dist, 'sitemap.xml'), 'utf8');
  const entries = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => decode(match[1]));
  assert.equal(entries.length, 19);
  assert.equal(new Set(entries).size, entries.length, 'duplicate sitemap entries');
  const routes = new Set(entries.map(value => secureURL(value, 'sitemap URL').pathname));
  for (const route of ['/', '/about/', '/privacy/', '/useful-tools/', '/what-changes-next/', '/does-this-affect-me/', '/ev-tariff-comparison/',
    ...articles.map(article => `/stories/${article.slug}/`)]) assert.ok(routes.has(route), `not discoverable: ${route}`);
  assert.ok(!routes.has('/404.html'));
  for (const entry of entries) {
    const html = await fs.readFile(routeFile(new URL(entry)), 'utf8');
    assert.equal(canonical(html), entry);
    assert.doesNotMatch(html, /name="robots"\s+content="[^"]*noindex/i, `sitemap points to noindex page ${entry}`);
  }
  const error = await fs.readFile(path.join(dist, '404.html'), 'utf8');
  assert.match(error, /name="robots"\s+content="noindex/);
  const feed = await fs.readFile(path.join(dist, 'feed.xml'), 'utf8');
  const items = [...feed.matchAll(/<item>([\s\S]*?)<\/item>/g)];
  assert.equal(items.length, 12);
  const feedURLs = items.map(match => decode(match[1].match(/<link>([^<]+)<\/link>/)[1]));
  articles.forEach(article => assert.ok(feedURLs.some(value => new URL(value).pathname === `/stories/${article.slug}/`)));
});

// A deliberately small DOM substitute exercises behaviour without downloading a browser package.
// Nodes correspond to the published controls; no production functions are imported or duplicated.
class Element {
  constructor({ dataset = {}, hidden = false, value = '', textContent = '' } = {}) {
    Object.assign(this, { dataset, hidden, value, textContent, attrs: new Map(), listeners: new Map(), children: new Map() });
  }
  setAttribute(name, value) { this.attrs.set(name, String(value)); }
  getAttribute(name) { return this.attrs.get(name) ?? null; }
  addEventListener(name, callback) { this.listeners.set(name, [...(this.listeners.get(name) || []), callback]); }
  async fire(name, event = {}) { await Promise.all((this.listeners.get(name) || []).map(callback => callback(event))); }
  focus() { this.focused = true; }
  querySelector(selector) { return this.children.get(selector) || null; }
}
function boot({ href = 'https://example.test/', now = '2026-12-29T12:00:00Z', reviewBy = '2027-01-05', dates = [] } = {}) {
  const selectors = new Map();
  const add = (selector, options) => { const element = new Element(options); selectors.set(selector, element); return element; };
  const search = add('#article-search');
  const controls = add('#search-controls', { hidden: true });
  const count = add('#result-count');
  const empty = add('#empty-state', { hidden: true });
  const reset = add('#clear-search');
  const menu = add('.menu-toggle'); menu.setAttribute('aria-expanded', 'false');
  const nav = add('.primary-nav', { dataset: { open: 'false' } });
  selectors.set('link[rel="canonical"]', { href: 'https://example.test/stories/original/' });
  const cards = articles.map(article => new Element({ dataset: {
    category: article.category, search: [article.title, article.dek, article.catch, ...article.sections.flatMap(section => section.paragraphs)].join(' ')
  } }));
  const filters = ['All', ...new Set(articles.map(article => article.category))].map(filter => new Element({ dataset: { filter } }));
  const notice = new Element({ dataset: { reviewBy }, hidden: true });
  const events = dates.map(date => { const element = new Element({ dataset: { eventDate: date } }); element.children.set('[data-date-state]', new Element()); return element; });
  const document = new Element();
  document.title = 'A pilot story';
  document.documentElement = { classList: { add() {} } };
  document.querySelector = selector => selectors.get(selector) || null;
  document.querySelectorAll = selector => ({ '[data-story]': cards, '[data-filter]': filters, '[data-review-by]': [notice], '[data-event-date]': events }[selector] || []);
  const location = { href, search: new URL(href).search };
  const history = { replaceState(_state, _unused, url) { location.href = String(url); location.search = new URL(url).search; } };
  class Clock extends Date { constructor(...args) { super(...(args.length ? args : [now])); } static now() { return new Date(now).getTime(); } }
  vm.runInNewContext(sourceScript, { document, location, history, URL, URLSearchParams, Intl, Date: Clock,
    navigator: {} }, { timeout: 1000 });
  return { search, controls, count, empty, reset, menu, nav, cards, filters, notice, events, document, location };
}

test('search supports keyboard input, category combinations, no matches and a complete reset', async () => {
  const app = boot();
  assert.equal(app.controls.hidden, false);
  assert.equal(app.cards.filter(card => !card.hidden).length, 12);
  app.search.value = '  STANDING  ';
  await app.search.fire('input');
  const matches = app.cards.filter(card => !card.hidden);
  assert.ok(matches.length > 0 && matches.length < 12, 'query does not narrow the stories');
  assert.ok(matches.every(card => /standing/i.test(card.dataset.search)));
  const business = app.filters.find(button => button.dataset.filter === 'Business');
  await business.fire('click');
  assert.equal(app.cards.filter(card => !card.hidden).length, 1);
  assert.equal(business.getAttribute('aria-pressed'), 'true');
  assert.match(app.count.textContent, /^1 story in Business/);
  app.search.value = '<script>not-a-real-energy-topic</script>';
  await app.search.fire('input');
  assert.equal(app.cards.filter(card => !card.hidden).length, 0);
  assert.equal(app.empty.hidden, false);
  await app.reset.fire('click');
  assert.equal(app.cards.filter(card => !card.hidden).length, 12);
  assert.equal(app.empty.hidden, true);
  assert.equal(app.search.value, '');
  assert.equal(app.search.focused, true);
  assert.equal(new URL(app.location.href).search, '');
});

test('shared search URLs restore filters and ignore unknown categories', () => {
  const app = boot({ href: 'https://example.test/?q=standing&topic=Business' });
  assert.equal(app.cards.filter(card => !card.hidden).length, 1);
  assert.equal(app.search.value, 'standing');
  const unknown = boot({ href: 'https://example.test/?topic=not-a-category' });
  assert.equal(unknown.cards.filter(card => !card.hidden).length, 12);
  assert.equal(new URL(unknown.location.href).searchParams.has('topic'), false);
});

test('review notices become visible on their due date using the London calendar', () => {
  assert.equal(boot({ now: '2027-01-04T23:59:00Z', reviewBy: '2027-01-05' }).notice.hidden, true);
  assert.equal(boot({ now: '2027-01-05T00:00:00Z', reviewBy: '2027-01-05' }).notice.hidden, false, 'due-today article must not look freshly checked');
  assert.equal(boot({ now: '2027-06-30T23:30:00Z', reviewBy: '2027-07-01' }).notice.hidden, false, 'BST crosses midnight before UTC');
  const app = boot({ now: '2027-06-30T23:30:00Z', dates: ['2027-06-30', '2027-07-01', '2027-07-02'] });
  assert.deepEqual(app.events.map(event => event.querySelector('[data-date-state]').textContent),
    ['Date passed — check the latest position', 'Scheduled for today', 'Upcoming']);
});

test('mobile menu is keyboard-dismissable', async () => {
  const app = boot({ href: 'https://example.test/?q=standing' });
  await app.menu.fire('click');
  assert.equal(app.menu.getAttribute('aria-expanded'), 'true');
  assert.equal(app.nav.dataset.open, 'true');
  await app.document.fire('keydown', { key: 'Escape' });
  assert.equal(app.menu.getAttribute('aria-expanded'), 'false');
  assert.equal(app.nav.dataset.open, 'false');
  assert.equal(app.menu.focused, true);
});

test('two-letter acronym searches avoid incidental word fragments and retain longer partial searches', async () => {
  const app = boot();
  const search = async query => { app.search.value = query; await app.search.fire('input'); };
  const visibleSlugs = () => articles.filter((_article, i) => !app.cards[i].hidden).map(article => article.slug);
  await search('EV');
  assert.deepEqual(visibleSlugs(), ['negative-electricity-prices', 'cheap-overnight-ev-charging']);
  await search('AI');
  assert.deepEqual(visibleSlugs(), ['ai-data-centres-energy-bills']);
  await search('overnight');
  assert.deepEqual(visibleSlugs(), ['negative-electricity-prices', 'cheap-overnight-ev-charging']);
  await search('stand');
  assert.equal(visibleSlugs().length, 9, 'longer partial terms must still find standing charges and understand');
  await app.filters.find(button => button.dataset.filter === 'Business').fire('click');
  assert.deepEqual(visibleSlugs(), ['business-energy-standing-charge']);
  await app.reset.fire('click');
  assert.equal(visibleSlugs().length, 12);
});

test('short searches accept punctuation boundaries and query punctuation without matching inside words', async () => {
  const app = boot();
  app.cards.forEach(card => { card.dataset.search = 'review evidence every levy'; });
  app.cards[0].dataset.search = 'EV-ready charging';
  app.cards[1].dataset.search = '(EV) charging';
  app.cards[2].dataset.search = 'An EV’s battery';
  app.cards[3].dataset.search = 'réveille';
  for (const query of ['ev', ' EV? ', '(Ev)']) {
    app.search.value = query;
    await app.search.fire('input');
    assert.deepEqual(app.cards.map((card, i) => card.hidden ? null : i).filter(i => i !== null), [0, 1, 2]);
  }
});

test('the useful-tools directory offers four disclosed task links and the homepage invites a choice', async () => {
  const toolsHTML = await fs.readFile(path.join(dist, 'useful-tools/index.html'), 'utf8');
  const toolsText = bodyText(toolsHTML);
  assert.ok(toolsText.includes('These four sites are also published by Peter Flynn.'));
  const expected = [
    ['PowerGuardian', 'Work through your household energy costs', 'https://powerguardian.co.uk/tools'],
    ['EVGuardian', 'Estimate EV charging costs', 'https://evguardian.co.uk/ev-charging-cost-calculator'],
    ['EnergySector', 'Check a business electricity bill', 'https://energysector.co.uk/check'],
    ['AI Energy Intelligence', 'Check a data-centre project’s recorded stage', 'https://aienergyintelligence.co.uk/uk-data-centre-tracker']
  ];
  const entries = [...toolsHTML.matchAll(/<section class="tool-entry"[^>]*>([\s\S]*?)<\/section>/g)];
  assert.equal(entries.length, 4);
  for (const [i, [site, label, target]] of expected.entries()) {
    const entry = entries[i][1];
    assert.ok(bodyText(entry).includes(site), 'The destination brand must remain visible');
    const links = [...entry.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)];
    assert.equal(links.length, 1);
    assert.equal(normalise(links[0][2]), normalise(label));
    const attrs = attributes(links[0][1]);
    const url = new URL(target);
    url.searchParams.set('utm_source', 'watts-the-catch');
    url.searchParams.set('utm_medium', 'referral');
    url.searchParams.set('utm_campaign', 'tools');
    assert.equal(attrs.href, url.href);
    assert.ok(!/\bbutton\b/.test(attrs.class || ''), 'Directory links must be plain text links');
    assert.notEqual(new URL(attrs.href).pathname, '/', 'Use a relevant task page instead of a homepage');
  }
  const home = await fs.readFile(path.join(dist, 'index.html'), 'utf8');
  const invitation = home.match(/<div class="next-step-invitation">([\s\S]*?)<\/div>/)?.[1];
  assert.ok(invitation && bodyText(invitation).includes('Find the next step for your question'));
  const invitationLinks = [...invitation.matchAll(/<a\b([^>]*)>/g)].map(match => attributes(match[1]).href);
  assert.deepEqual(invitationLinks, ['/useful-tools/']);
  assert.match(home, /href="\/useful-tools\/">Useful tools<\/a>/);
  for (const file of (await walk(dist)).filter(file => file.endsWith('.html'))) {
    const html = await fs.readFile(file, 'utf8');
    assert.doesNotMatch(bodyText(html), /fuel\s*ev\s*guardian/i, 'Only EVGuardian is used for motoring');
    assert.doesNotMatch(html, /fuelevguardian\.co\.uk/i);
    for (const link of html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)) {
      assert.doesNotMatch(normalise(link[1].replace(/<[^>]+>/g, ' ')), /^Visit\s+(?:PowerGuardian|EVGuardian|EnergySector|AI Energy Intelligence)\b/i);
    }
  }
});

test('every page references versioned CSS and JavaScript with the expected source bytes', async () => {
  const versions = { styles: new Set(), app: new Set() };
  for (const file of (await walk(dist)).filter(file => file.endsWith('.html'))) {
    const html = await fs.readFile(file, 'utf8');
    const styles = [...html.matchAll(/<link\b[^>]*>/gi)].map(match => attributes(match[0])).filter(attrs => attrs.rel === 'stylesheet');
    const scripts = [...html.matchAll(/<script\b[^>]*>/gi)].map(match => attributes(match[0])).filter(attrs => attrs.src);
    assert.equal(styles.length, 1);
    assert.equal(scripts.length, 1);
    assert.match(styles[0].href, /^\/assets\/styles\.[0-9a-f]{12}\.css$/);
    assert.match(scripts[0].src, /^\/assets\/app\.[0-9a-f]{12}\.js$/);
    versions.styles.add(styles[0].href);
    versions.app.add(scripts[0].src);
    for (const [url, source] of [[styles[0].href, 'styles.css'], [scripts[0].src, 'app.js']]) {
      assert.deepEqual(await fs.readFile(routeFile(new URL(url, canonical(html)))),
        Buffer.from((await Promise.all((source === 'styles.css' ? ['styles.css', 'journey.css', 'ev-tariff.css'] : ['app.js', 'journey.js', 'ev-tariff.js']).map(name => fs.readFile(path.join(root, 'public/assets', name), 'utf8')))).join(source === 'styles.css' ? '\n' : '\n;\n')), file + ': asset content differs from source');
    }
  }
  assert.equal(versions.styles.size, 1, 'Pages must use the same stylesheet revision');
  assert.equal(versions.app.size, 1, 'Pages must use the same script revision');
  for (const original of ['styles.css', 'app.js']) {
    assert.ok((await fs.stat(path.join(dist, 'assets', original))).isFile(), 'Keep original paths for cached older HTML');
  }
});



test('the decision tools are discoverable and preserve local-only input privacy', async () => {
  const home = await fs.readFile(path.join(dist, 'index.html'), 'utf8');
  assert.match(home, /href="\/does-this-affect-me\/">Find what applies to you/);
  assert.match(home, /href="\/ev-tariff-comparison\/">Compare two EV tariffs/);
  const evStory = await fs.readFile(path.join(dist, 'stories/cheap-overnight-ev-charging/index.html'), 'utf8');
  assert.match(evStory, /href="\/ev-tariff-comparison\/">Compare two whole-home EV tariffs/);
  for (const route of ['does-this-affect-me', 'ev-tariff-comparison']) {
    const html = await fs.readFile(path.join(dist, route, 'index.html'), 'utf8');
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
    assert.match(html, /href="\/does-this-affect-me\/"/);
    assert.doesNotMatch(html, /fuelevguardian/i);
  }
  const privacy = bodyText(await fs.readFile(path.join(dist, 'privacy/index.html'), 'utf8'));
  assert.match(privacy, /tariff figures are processed in this browser/);
  assert.match(privacy, /do not send them to a server/);
  for (const filename of ['journey.js', 'ev-tariff.js']) {
    const script = await fs.readFile(path.join(root, 'public/assets', filename), 'utf8');
    assert.doesNotMatch(script, /\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage)\b/);
  }
});


test('share links use the canonical URL on every useful page without loading social widgets', async () => {
  let sharedPages = 0;
  for (const file of (await walk(dist)).filter(file => file.endsWith('.html'))) {
    const html = await fs.readFile(file, 'utf8');
    const url = canonical(html);
    const excluded = ['/about/', '/privacy/', '/404.html'].includes(new URL(url).pathname);
    const bars = [...html.matchAll(/<section class="share-bar"[^>]*>([\s\S]*?)<\/section>/g)];
    assert.equal(bars.length, excluded ? 0 : 1, file + ': sharing presence');
    if (excluded) continue;
    sharedPages++;
    const bar = bars[0][0];
    const attrs = attributes(bar.split('>')[0]);
    assert.equal(attrs['data-share-url'], url);
    const links = [...bar.matchAll(/<a\b([^>]*)>/g)].map(match => attributes(match[1]));
    assert.equal(links.length, 4);
    for (const link of links) {
      assert.equal(link.target, '_blank');
      assert.match(link.rel, /noopener/);
      assert.match(link.rel, /noreferrer/);
      const target = new URL(link.href);
      const provider = link['data-share-provider'];
      if (provider === 'whatsapp') assert.equal(target.searchParams.get('text'), attrs['data-share-title'] + '\n' + url);
      else assert.equal(target.searchParams.get(provider === 'facebook' ? 'u' : 'url'), url);
      if (provider === 'x') assert.equal(target.searchParams.get('text'), attrs['data-share-title']);
    }
    assert.equal(attributes(bar.match(/<input[^>]*>/)[0]).value, url);
    for (const script of html.matchAll(/<script\b[^>]*src="([^"]+)"/g)) assert.ok(script[1].startsWith('/assets/'), 'No social platform scripts');
  }
  assert.equal(sharedPages, 17);
});
