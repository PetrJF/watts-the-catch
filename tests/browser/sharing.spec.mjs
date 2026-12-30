import {test, expect} from '@playwright/test';

const origin = 'https://wattsthecatch.co.uk';
const corePages = [
  ['home', '/'],
  ['story', '/stories/cheap-overnight-ev-charging/'],
  ['journey', '/does-this-affect-me/'],
  ['comparison', '/ev-tariff-comparison/']
];
const providers = [
  ['whatsapp', 'WhatsApp'], ['facebook', 'Facebook'], ['x', 'X'], ['linkedin', 'LinkedIn']
];

async function installShareAPIs(page, {native = 'unavailable', clipboard = 'success'} = {}) {
  await page.addInitScript(({native, clipboard}) => {
    window.__shareQA = {nativeMode:native, clipboardMode:clipboard, shares:[], copies:[]};
    Object.defineProperty(navigator, 'share', {
      configurable:true,
      value:native === 'unavailable' ? undefined : async data => {
        window.__shareQA.shares.push({...data});
        if (window.__shareQA.nativeMode === 'abort') throw new DOMException('User cancelled', 'AbortError');
        if (window.__shareQA.nativeMode === 'error') throw new DOMException('Sharing unavailable', 'NotAllowedError');
      }
    });
    Object.defineProperty(navigator, 'clipboard', {
      configurable:true,
      value:clipboard === 'unavailable' ? undefined : {
        async writeText(value) {
          window.__shareQA.copies.push(value);
          if (window.__shareQA.clipboardMode === 'denied') throw new DOMException('Clipboard denied', 'NotAllowedError');
        }
      }
    });
  }, {native, clipboard});
}

async function blockThirdPartyRequests(page, baseURL) {
  const unexpected = [];
  const allowedOrigin = new URL(baseURL).origin;
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (['http:', 'https:'].includes(url.protocol) && url.origin !== allowedOrigin) {
      unexpected.push(url.href);
      return route.abort();
    }
    return route.continue();
  });
  return unexpected;
}

async function noOverflow(page) {
  const size = await page.evaluate(() => ({scroll:document.documentElement.scrollWidth, width:innerWidth}));
  expect(size.scroll).toBeLessThanOrEqual(size.width + 1);
}

async function checkProviderLinks(page, path) {
  const bar = page.getByRole('region', {name:'Share this page', exact:true});
  await expect(bar).toHaveCount(1);
  await expect(bar).toBeVisible();
  await expect(bar).toHaveAttribute('data-share-url', origin + path);
  const title = await bar.getAttribute('data-share-title');
  expect(title?.trim().length).toBeGreaterThan(5);
  await expect(bar.locator('[data-share-provider]')).toHaveCount(4);
  for (const [provider, name] of providers) {
    const link = bar.getByRole('link', {name:`Share on ${name} (opens in a new tab)`, exact:true});
    await expect(link).toBeVisible();
    await expect(link).toHaveText(name);
    await expect(link).toHaveAttribute('data-share-provider', provider);
    await expect(link).toHaveAttribute('target', '_blank');
    const rel = (await link.getAttribute('rel')).split(/\s+/);
    expect(rel).toContain('noopener');
    expect(rel).toContain('noreferrer');
    const destination = new URL(await link.getAttribute('href'));
    expect(destination.protocol).toBe('https:');
    if (provider === 'whatsapp') {
      expect(destination.hostname).toBe('wa.me');
      expect(destination.pathname).toBe('/');
      const text = destination.searchParams.get('text');
      expect(text).toContain(title);
      expect(text).toContain(origin + path);
      expect(text).not.toMatch(/private=|utm_source=|verification=|#journey|annualKwh=/);
    } else if (provider === 'facebook') {
      expect(destination.hostname).toBe('www.facebook.com');
      expect(destination.pathname).toBe('/sharer/sharer.php');
      expect(destination.searchParams.get('u')).toBe(origin + path);
    } else if (provider === 'x') {
      expect(destination.hostname).toBe('twitter.com');
      expect(destination.pathname).toBe('/intent/tweet');
      expect(destination.searchParams.get('url')).toBe(origin + path);
      expect(destination.searchParams.get('text')).toBe(title);
    } else {
      expect(destination.hostname).toBe('www.linkedin.com');
      expect(destination.pathname).toBe('/sharing/share-offsite/');
      expect(destination.searchParams.get('url')).toBe(origin + path);
    }
  }
  await noOverflow(page);
  return bar;
}

test('share bars have usable provider links without background social requests', async ({page}, testInfo) => {
  await installShareAPIs(page);
  const requests = await blockThirdPartyRequests(page, testInfo.project.use.baseURL);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const [name, path] of corePages) {
    await page.goto(path);
    const bar = await checkProviderLinks(page, path);
    await expect(bar.locator('[data-share-copy]')).toBeVisible();
    await expect(bar.locator('[data-share-native]')).toBeHidden();
    await expect(bar.locator('[data-share-fallback]')).toBeHidden();
    await expect(bar.locator('[data-share-status]')).toHaveAttribute('role', 'status');
    await bar.screenshot({path:`test-results/${testInfo.project.name}-${name}-sharing.png`});
  }
  expect(requests).toEqual([]);
  expect(errors).toEqual([]);
});

test('keyboard copying shares only the clean page URL, never search, journey or tariff data', async ({page}, testInfo) => {
  await installShareAPIs(page);
  const requests = await blockThirdPartyRequests(page, testInfo.project.use.baseURL);
  for (const [name, path] of corePages) {
    const state = name === 'journey' ? '#journey-answer-ev-home' : name === 'home' ? '#stories' : '';
    await page.goto(path + '?q=private-note&private=987654&utm_source=qa' + state);
    if (name === 'comparison') {
      await page.locator('#ev-load-example').click();
      await page.locator('#ev-annual-kwh').fill('87654');
      await page.locator('#ev-calculate').click();
      await expect(page.locator('#ev-results')).toBeVisible();
    }
    const bar = await checkProviderLinks(page, path);
    const before = page.url();
    const copy = bar.locator('[data-share-copy]');
    await copy.focus();
    await copy.press('Enter');
    await expect(bar.locator('[data-share-status]')).toHaveText('Link copied.');
    expect(await page.evaluate(() => window.__shareQA.copies)).toEqual([origin + path]);
    expect(await page.evaluate(() => window.__shareQA.shares)).toEqual([]);
    expect(await page.evaluate(() => ({local:localStorage.length, session:sessionStorage.length}))).toEqual({local:0, session:0});
    expect(page.url()).toBe(before);
    await expect(bar.locator('[data-share-fallback]')).toBeHidden();
  }
  expect(requests).toEqual([]);
});

test('native sharing handles success, cancellation and failure without leaking page state', async ({page}) => {
  await installShareAPIs(page, {native:'success'});
  const path = '/does-this-affect-me/';
  await page.goto(path + '?private=987654#journey-answer-ev-home');
  const bar = page.getByRole('region', {name:'Share this page', exact:true});
  const button = bar.locator('[data-share-native]');
  const status = bar.locator('[data-share-status]');
  const title = await bar.getAttribute('data-share-title');
  await expect(button).toBeVisible();
  await button.focus();
  await button.press('Enter');
  await expect(status).toHaveText('Passed to your sharing app.');
  expect(await page.evaluate(() => window.__shareQA.shares)).toEqual([{title, url:origin + path}]);
  await page.evaluate(() => { window.__shareQA.nativeMode = 'abort'; });
  await button.click();
  await expect(status).toBeEmpty();
  await expect(bar.locator('[data-share-fallback]')).toBeHidden();
  await page.evaluate(() => { window.__shareQA.nativeMode = 'error'; });
  await button.click();
  await expect(bar.locator('[data-share-fallback]')).toBeVisible();
  await expect(status).toContainText(/copy|select|manual/i);
  await expect(status).not.toContainText(/passed to|completed|copied/i);
  const manual = bar.locator('[data-share-manual]');
  await expect(manual).toHaveValue(origin + path);
  await expect(manual).toBeFocused();
  expect(await manual.evaluate(input => ({start:input.selectionStart, end:input.selectionEnd}))).toEqual({start:0, end:(origin + path).length});
  expect(await page.evaluate(() => window.__shareQA.shares)).toEqual(Array.from({length:3}, () => ({title, url:origin + path})));
  expect(await page.evaluate(() => window.__shareQA.copies)).toEqual([]);
  await noOverflow(page);
});

for (const mode of ['denied', 'unavailable']) {
  test(`a ${mode} clipboard provides a selected manual-copy URL`, async ({page}, testInfo) => {
    await installShareAPIs(page, {clipboard:mode});
    const path = '/stories/cheap-overnight-ev-charging/';
    await page.goto(path + '?private=987654');
    const bar = page.getByRole('region', {name:'Share this page', exact:true});
    await bar.locator('[data-share-copy]').click();
    await expect(bar.locator('[data-share-fallback]')).toBeVisible();
    const manual = bar.locator('[data-share-manual]');
    await expect(manual).toHaveAttribute('readonly', '');
    await expect(manual).toHaveValue(origin + path);
    await expect(manual).toBeFocused();
    expect(await manual.evaluate(input => ({start:input.selectionStart, end:input.selectionEnd}))).toEqual({start:0, end:(origin + path).length});
    await expect(bar.locator('[data-share-status]')).toContainText(/copy|select|manual/i);
    await expect(bar.locator('[data-share-status]')).not.toContainText('Link copied.');
    await noOverflow(page);
    if (mode === 'denied') await bar.screenshot({path:`test-results/${testInfo.project.name}-sharing-manual-copy.png`});
  });
}

test('provider links remain available without JavaScript on every core page', async ({browser}, testInfo) => {
  const context = await browser.newContext({javaScriptEnabled:false, viewport:testInfo.project.use.viewport, baseURL:testInfo.project.use.baseURL, ignoreHTTPSErrors:false});
  try {
    const page = await context.newPage();
    const requests = await blockThirdPartyRequests(page, testInfo.project.use.baseURL);
    for (const [, path] of corePages) {
      await page.goto(path);
      const bar = await checkProviderLinks(page, path);
      await expect(bar.locator('[data-share-copy]')).toBeHidden();
      await expect(bar.locator('[data-share-native]')).toBeHidden();
    }
    expect(requests).toEqual([]);
  } finally {
    await context.close();
  }
});
