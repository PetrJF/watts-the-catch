import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const ORIGIN = 'https://wattsthecatch.co.uk';
const articles = (await Promise.all(['articles-households.json', 'articles-decisions.json'].map(name =>
  readFile(new URL('../content/' + name, import.meta.url), 'utf8').then(JSON.parse)))).flat();
const storyURLs = articles.map(article => ORIGIN + '/stories/' + article.slug + '/');
const expectedURLs = [ORIGIN + '/', ...['about', 'privacy', 'useful-tools', 'what-changes-next', 'does-this-affect-me', 'ev-tariff-comparison'].map(slug => ORIGIN + '/' + slug + '/'), ...storyURLs];
const request = url => fetch(url, {redirect: 'manual', signal: AbortSignal.timeout(20000)});
async function read(url, status, contentType) {
  const response = await request(url);
  assert.equal(response.status, status, url + ': unexpected status');
  assert.match(response.headers.get('content-type') || '', contentType, url + ': unexpected content type');
  return response.text();
}

const sitemap = await read(ORIGIN + '/sitemap.xml', 200, /xml/i);
const listedURLs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
assert.equal(new Set(listedURLs).size, listedURLs.length, 'Duplicate sitemap URLs');
assert.deepEqual([...listedURLs].sort(), [...expectedURLs].sort(), 'Sitemap must contain every expected page on the canonical domain');

for (const url of expectedURLs) {
  const html = await read(url, 200, /text\/html/i);
  const canonicals = [...html.matchAll(/<link\b[^>]*\brel=["']canonical["'][^>]*>/gi)];
  assert.equal(canonicals.length, 1, url + ': exactly one canonical required');
  assert.equal(canonicals[0][0].match(/\bhref=["']([^"']+)["']/i)?.[1], url, url + ': incorrect canonical');
  assert.doesNotMatch(html, /<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i, url + ': unexpected noindex');
  assert.match(html, /<h1\b/i, url + ': missing page content');
  console.log('PASS page ' + url);
}

const robots = await read(ORIGIN + '/robots.txt', 200, /text\/plain/i);
assert.ok(robots.split(/\r?\n/).includes('Sitemap: ' + ORIGIN + '/sitemap.xml'), 'robots.txt has the wrong sitemap');
const feed = await read(ORIGIN + '/feed.xml', 200, /xml/i);
const items = [...feed.matchAll(/<item>([\s\S]*?)<\/item>/g)];
const feedURLs = items.map(match => match[1].match(/<link>([^<]+)<\/link>/)?.[1]);
assert.deepEqual(feedURLs.sort(), [...storyURLs].sort(), 'Feed must include all 12 canonical article URLs');

const missing = await read(ORIGIN + '/verification-missing-page/', 404, /text\/html/i);
assert.match(missing, /name=["']robots["'][^>]*content=["']noindex/i, '404 must be noindex');
assert.match(missing, /Find a story/, '404 must offer navigation back to the stories');

async function checkRedirect(start) {
  let current = new URL(start);
  let redirects = 0;
  for (let hop = 0; hop < 5; hop++) {
    const response = await request(current.href);
    if (response.status === 200) {
      assert.ok(redirects > 0, start + ': did not redirect');
      assert.equal(current.href, ORIGIN + '/', start + ': wrong final destination');
      console.log('PASS redirect ' + start + ' -> ' + current.href);
      return;
    }
    assert.ok([301, 302, 307, 308].includes(response.status), start + ': unexpected redirect status ' + response.status);
    const location = response.headers.get('location');
    assert.ok(location, start + ': missing redirect location');
    const next = new URL(location, current);
    assert.ok(['wattsthecatch.co.uk', 'www.wattsthecatch.co.uk'].includes(next.hostname), start + ': redirect leaves this site');
    assert.ok(['http:', 'https:'].includes(next.protocol) && !next.username && !next.password && !next.port, start + ': unsafe redirect target');
    assert.ok(current.protocol !== 'https:' || next.protocol === 'https:', start + ': HTTPS downgrade');
    current = next;
    redirects++;
  }
  assert.fail(start + ': too many redirects');
}
for (const url of ['http://wattsthecatch.co.uk/', 'https://www.wattsthecatch.co.uk/', 'http://www.wattsthecatch.co.uk/']) {
  await checkRedirect(url);
}
console.log('Verified ' + expectedURLs.length + ' pages, sitemap, robots, feed, real 404 and HTTP/www redirects with normal TLS certificate validation.');

