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
    await expect(page.locator('.ownership-note')).toContainText('another site from our publisher');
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
