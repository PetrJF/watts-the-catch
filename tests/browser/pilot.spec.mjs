import { test, expect } from '@playwright/test';
import fs from 'node:fs';
const articles=['articles-households.json','articles-decisions.json'].flatMap(f=>JSON.parse(fs.readFileSync('content/'+f,'utf8')));
test('home, navigation, search, filters and reset work',async({page},testInfo)=>{
  const errors=[];
  page.on('pageerror', e=>errors.push(e.message));
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('Big headlines.Small print.Straight answers.');
  await expect(page.locator('[data-story]:visible')).toHaveCount(12);
  await expect(page.locator('#search-controls')).toBeVisible();
  const width=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth}));
  expect(width.scroll).toBeLessThanOrEqual(width.width+1);
  await page.screenshot({path:`test-results/${testInfo.project.name}-home.png`,fullPage:true});
  await page.getByRole('button',{name:'EV charging',exact:true}).click();
  await expect(page.locator('[data-story]:visible')).toHaveCount(1);
  await expect(page.locator('#result-count')).toHaveText('1 story in EV charging');
  await page.getByLabel('Search the stories').fill('does-not-exist-123');
  await expect(page.locator('#empty-state')).toBeVisible();
  await page.getByRole('button',{name:'Show all stories',exact:true}).click();
  await expect(page.locator('[data-story]:visible')).toHaveCount(12);
  await page.getByLabel('Search the stories').fill('EV');
  await expect(page.locator('[data-story]:visible')).toHaveCount(2);
  await page.getByLabel('Search the stories').fill('AI');
  await expect(page.locator('[data-story]:visible')).toHaveCount(1);
  await page.getByLabel('Search the stories').fill('standing charge');
  await expect(page.locator('[data-story]:visible')).not.toHaveCount(0);
  await page.reload();
  await expect(page.getByLabel('Search the stories')).toHaveValue('standing charge');
  if(testInfo.project.name!=='desktop') {
    await page.getByRole('button',{name:'Menu',exact:true}).click();
    await expect(page.locator('#primary-nav')).toBeVisible();
  }
  await page.locator('#primary-nav').getByRole('link',{name:'What changes next',exact:true}).click();
  await expect(page.locator('h1')).toHaveText('What changes next?');
  expect(errors).toEqual([]);
});
test('all twelve articles have full text, sources, usable links and no horizontal overflow',async({page},testInfo)=>{
  for(const a of articles) {
    const response=await page.goto(`/stories/${a.slug}/`);
    expect(response.status()).toBe(200);
    await expect(page.locator('h1')).toHaveText(a.title);
    await expect(page.locator('.article-body')).toContainText(a.verdict);
    await expect(page.locator('.sources-list li')).toHaveCount(a.sources.length);
    const relatedTool = page.locator('.article-body .related-tool');
    await expect(relatedTool.getByRole('heading', {name:'Put this into practice',exact:true})).toBeVisible();
    await expect(relatedTool.locator('.ownership-note')).toHaveText(a.destination.site + ' is also published by Peter Flynn.');
    await expect(relatedTool.getByRole('link', {name:a.destination.label,exact:true})).toBeVisible();
    const referralURL = new URL(a.destination.url);
    referralURL.searchParams.set('utm_source','watts-the-catch');
    referralURL.searchParams.set('utm_medium','referral');
    referralURL.searchParams.set('utm_campaign',a.slug);
    await expect(relatedTool.getByRole('link')).toHaveAttribute('href',referralURL.href);
    const size=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth}));
    expect(size.scroll,`${a.slug} at ${testInfo.project.name}`).toBeLessThanOrEqual(size.width+1);
  }
  await page.goto('/stories/gas-standing-charges-removal/');
  await page.screenshot({path:`test-results/${testInfo.project.name}-article.png`,fullPage:true});
  await page.locator('.related-grid').getByRole('link').first().click();
  await expect(page.locator('h1')).toBeVisible();
});
test('content and navigation remain available without JavaScript',async({browser},testInfo)=>{
  const context=await browser.newContext({javaScriptEnabled:false,viewport:testInfo.project.use.viewport,baseURL:testInfo.project.use.baseURL,ignoreHTTPSErrors:false});
  const page=await context.newPage();
  await page.goto('/');
  await expect(page.locator('[data-story]')).toHaveCount(12);
  await expect(page.locator('#primary-nav')).toBeVisible();
  await page.locator('#primary-nav').getByRole('link',{name:'Our approach',exact:true}).click();
  await expect(page.locator('h1')).toContainText('headline');
  await context.close();
});
test('unknown paths give a real 404 and recovery link',async({page})=>{
  const response=await page.goto('/this-page-does-not-exist/');
  expect(response.status()).toBe(404);
  await page.getByRole('link',{name:'Find a story',exact:true}).click();
  await expect(page.locator('[data-story]:visible')).toHaveCount(12);
});

test('the useful-tools directory is task-led and readable on desktop and mobile',async({page},testInfo)=>{
  await page.goto('/');
  await page.locator('.next-step-invitation').getByRole('link',{name:'Find a useful tool',exact:true}).click();
  await expect(page.locator('h1')).toHaveText('Find the next step for your question.');
  await expect(page.locator('.directory-disclosure')).toContainText('also published by Peter Flynn');
  const entries=page.locator('.tool-entry');
  await expect(entries).toHaveCount(4);
  const tasks=[
    ['Work through your household energy costs','https://powerguardian.co.uk/tools'],
    ['Estimate EV charging costs','https://evguardian.co.uk/ev-charging-cost-calculator'],
    ['Check a business electricity bill','https://energysector.co.uk/check'],
    ['Check a data-centre project’s recorded stage','https://aienergyintelligence.co.uk/uk-data-centre-tracker']
  ];
  for(const [i,[label,target]] of tasks.entries()) {
    const url=new URL(target);
    url.searchParams.set('utm_source','watts-the-catch');
    url.searchParams.set('utm_medium','referral');
    url.searchParams.set('utm_campaign','tools');
    await expect(entries.nth(i).getByRole('link',{name:label,exact:true})).toHaveAttribute('href',url.href);
  }
  await expect(entries.locator('a.button')).toHaveCount(0);
  const size=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth}));
  expect(size.scroll).toBeLessThanOrEqual(size.width+1);
  const first=await entries.nth(0).boundingBox();
  const second=await entries.nth(1).boundingBox();
  if(testInfo.project.name==='desktop') {
    expect(second.x).toBeGreaterThan(first.x);
    expect(Math.abs(first.y-second.y)).toBeLessThan(2);
  } else {
    expect(Math.abs(first.x-second.x)).toBeLessThan(2);
    expect(second.y).toBeGreaterThan(first.y);
  }
  await page.screenshot({path:'test-results/'+testInfo.project.name+'-tools.png',fullPage:true});
});
