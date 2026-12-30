import {test, expect} from '@playwright/test';

const routes = {
  bills:['bills-gb-cap','bills-gb-fixed','bills-single-rate','bills-ni','bills-england-support'],
  ev:['ev-home','ev-public'],
  heating:['heating-system','heating-portable','heat-resident-gb','heat-manager-gb','heat-ni'],
  business:['business-gb','business-ni'],
  ai:['ai-bill','ai-project']
};
const formInputs = {
  annualKwh:'#ev-annual-kwh',
  aDay:'#ev-a-day-rate',aNight:'#ev-a-off-peak-rate',aShare:'#ev-a-off-peak-share',aStanding:'#ev-a-standing-charge',
  bDay:'#ev-b-day-rate',bNight:'#ev-b-off-peak-rate',bShare:'#ev-b-off-peak-share',bStanding:'#ev-b-standing-charge'
};
const example = {annualKwh:5000,aDay:30,aNight:30,aShare:0,aStanding:50,bDay:35,bNight:7,bShare:40,bStanding:60};
const relatedSites = [
  ['PowerGuardian','https://powerguardian.co.uk/tools',/Household bills/i],
  ['EVGuardian','https://evguardian.co.uk/ev-charging-cost-calculator',/Charging costs/i],
  ['EnergySector','https://energysector.co.uk/check',/Business electricity/i],
  ['AI Energy Intelligence','https://aienergyintelligence.co.uk/uk-data-centre-tracker',/data-centre project/i]
];
async function fillComparison(page, values) {
  for(const [key,value] of Object.entries(values)) await page.locator(formInputs[key]).fill(String(value));
}
async function noOverflow(page) {
  const size = await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth}));
  expect(size.scroll).toBeLessThanOrEqual(size.width+1);
}
async function checkRelatedSites(page, placement) {
  const section=page.locator('[data-related-energy-sites]');
  await expect(section).toHaveCount(1);
  await expect(section.getByRole('heading',{name:'Find the right specialist tool',exact:true})).toBeVisible();
  await expect(section.locator('a')).toHaveCount(4);
  await expect(section.locator('.related-energy-disclosure')).toContainText('also published by Peter Flynn');
  for(const [name,target,task] of relatedSites) {
    const link=section.getByRole('link',{name,exact:true});
    await expect(link).toBeVisible();
    await expect(section.locator('li').filter({has:page.getByRole('link',{name,exact:true})})).toContainText(task);
    const url=new URL(target);
    url.searchParams.set('utm_source','watts-the-catch');
    url.searchParams.set('utm_medium','referral');
    url.searchParams.set('utm_campaign',placement+'-specialist-tools');
    await expect(link).toHaveAttribute('href',url.href);
  }
  await noOverflow(page);
}

test('every journey branch gives one answer and back/reset clears the previous selection',async({page},testInfo)=>{
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const response=await page.goto('/does-this-affect-me/');
  expect(response.status()).toBe(200);
  const journey=page.locator('#decision-journey');
  await expect(journey.locator('[data-journey-issues]')).toBeVisible();
  await expect(journey.locator('[data-journey-result]:visible')).toHaveCount(0);
  for(const [issue,results] of Object.entries(routes)) {
    await journey.locator(`[data-journey-issue="${issue}"]`).click();
    const group=journey.locator(`[data-journey-group="${issue}"]`);
    await expect(group).toBeVisible();
    for(const resultId of results) {
      await group.locator(`[data-journey-situation="${resultId}"]`).click();
      const answer=journey.locator(`[data-journey-result="${resultId}"]`);
      await expect(answer).toBeVisible();
      await expect(journey.locator('[data-journey-result]:visible')).toHaveCount(1);
      await expect(page.locator(`#journey-title-${resultId}`)).toBeFocused();
      expect((await answer.innerText()).length).toBeGreaterThan(120);
      expect(await answer.locator('a').count()).toBeGreaterThan(0);
      const hrefs=await answer.locator('a').evaluateAll(links=>links.map(link=>link.href));
      expect(hrefs.every(href=>/^https?:/.test(href))).toBe(true);
      expect(hrefs.some(href=>href.includes('fuelevguardian'))).toBe(false);
      await noOverflow(page);
      await journey.locator('[data-journey-back]:visible').click();
      await expect(group).toBeVisible();
      await expect(journey.locator('[data-journey-result]:visible')).toHaveCount(0);
    }
    await journey.locator('[data-journey-reset]:visible').click();
    await expect(journey.locator('[data-journey-issues]')).toBeVisible();
    await expect(journey.locator('[data-journey-result]:visible')).toHaveCount(0);
    await expect(journey.locator('[data-journey-group]:visible')).toHaveCount(0);
  }
  expect(errors).toEqual([]);
  await page.screenshot({path:`test-results/${testInfo.project.name}-journey.png`,fullPage:true});
});

test('journey supports keyboard, known deep links and a useful home-charging next step',async({page},testInfo)=>{
  await page.goto('/does-this-affect-me/');
  const journey=page.locator('#decision-journey');
  await journey.locator('[data-journey-issue="ev"]').press('Enter');
  await expect(page.locator('#journey-question-ev')).toBeFocused();
  await journey.locator('[data-journey-situation="ev-home"]').press('Enter');
  const answer=journey.locator('[data-journey-result="ev-home"]');
  await expect(answer).toBeVisible();
  await expect(page.locator('#journey-title-ev-home')).toBeFocused();
  await expect(answer.locator('a[href="/ev-tariff-comparison/"]')).toBeVisible();
  await page.reload();
  await expect(answer).toBeVisible();
  await page.screenshot({path:`test-results/${testInfo.project.name}-journey-ev-result.png`,fullPage:true});
  await answer.locator('a[href="/ev-tariff-comparison/"]').click();
  await expect(page.locator('#ev-tariff-form')).toBeVisible();
  await page.goBack();
  await expect(answer).toBeVisible();
  await page.goto('/does-this-affect-me/#journey-answer-ai-project');
  await expect(journey.locator('[data-journey-result="ai-project"]')).toBeVisible();
  await page.goto('/does-this-affect-me/#journey-answer-not-a-real-route');
  await expect(journey.locator('[data-journey-issues]')).toBeVisible();
});

test('journey and comparison retain useful guidance when JavaScript is disabled',async({browser},testInfo)=>{
  const context=await browser.newContext({javaScriptEnabled:false,viewport:testInfo.project.use.viewport,baseURL:testInfo.project.use.baseURL,ignoreHTTPSErrors:false});
  const page=await context.newPage();
  await page.goto('/');
  await checkRelatedSites(page,'home');
  await page.goto('/does-this-affect-me/');
  await checkRelatedSites(page,'journey');
  await expect(page.locator('[data-journey-group]:visible')).toHaveCount(5);
  await expect(page.locator('[data-journey-result]:visible')).toHaveCount(16);
  await page.locator('[data-journey-situation="ev-home"]').click();
  await expect(page.locator('#journey-answer-ev-home')).toBeVisible();
  await noOverflow(page);
  await page.goto('/ev-tariff-comparison/');
  // Playwright excludes <noscript> itself from text matching; inspect its rendered children.
  const fallback=page.locator('.ev-notice');
  await expect(fallback.getByRole('heading',{name:'This calculator needs JavaScript.',exact:true})).toBeVisible();
  await expect(fallback).toContainText(/365/);
  await expect(fallback).toContainText(/standing charge/i);
  await expect(page.locator('#ev-tariff-form')).toBeHidden();
  await expect(page.locator('#ev-results')).toBeHidden();
  await noOverflow(page);
  await context.close();
});

test('comparison starts empty, validates omissions/ranges and removes stale results',async({page})=>{
  await page.goto('/ev-tariff-comparison/');
  await expect(page.locator('#ev-results')).toBeHidden();
  for(const selector of Object.values(formInputs)) await expect(page.locator(selector)).toHaveValue('');
  await page.locator('#ev-calculate').click();
  await expect(page.locator('#ev-errors')).toBeVisible();
  await expect(page.locator('#ev-results')).toBeHidden();
  await page.locator('#ev-load-example').click();
  await expect(page.locator('#ev-annual-kwh')).toHaveValue('5000');
  await expect(page.locator('main')).toContainText(/fictional|fictitious|made.up|illustrative/i);
  await page.locator('#ev-calculate').click();
  await expect(page.locator('#ev-results')).toBeVisible();
  for(const [field,value] of [['bShare','101'],['bShare','-1'],['aDay','-1'],['aDay','501'],['annualKwh','100001'],['annualKwh','']]) {
    await fillComparison(page,example);
    await page.locator('#ev-calculate').click();
    await expect(page.locator('#ev-results')).toBeVisible();
    await page.locator(formInputs[field]).fill(value);
    await expect(page.locator('#ev-results')).toBeHidden();
    await page.locator('#ev-calculate').click();
    await expect(page.locator('#ev-errors')).toBeVisible();
    await expect(page.locator('#ev-results')).toBeHidden();
  }
  await page.locator('#ev-reset').click();
  await expect(page.locator('#ev-results')).toBeHidden();
  await expect(page.locator('#ev-errors')).toBeHidden();
  for(const selector of Object.values(formInputs)) await expect(page.locator(selector)).toHaveValue('');
});

test('comparison reproduces independent whole-home annual costs and the overnight-rate trap',async({page},testInfo)=>{
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/ev-tariff-comparison/');
  const originalURL=page.url();
  const submittedRequests=[];
  page.on('request',request=>submittedRequests.push(request.url()));
  await fillComparison(page,example);
  // Submit from the last edited field: moving focus to the result must not invalidate it.
  await page.locator(formInputs.bStanding).press('Enter');
  await expect(page.locator('#ev-results')).toBeVisible();
  await expect(page.locator('#ev-result-heading')).toBeFocused();
  await expect(page.locator('#ev-a-annual')).toHaveText('£1,682.50');
  await expect(page.locator('#ev-b-annual')).toHaveText('£1,409.00');
  await expect(page.locator('#ev-difference')).toContainText('£273.50');
  await expect(page.locator('#ev-difference')).toContainText(/Tariff B/i);
  const crossover=await page.locator('#ev-break-even').innerText();
  const displayedShare=Number(crossover.match(/([\d.]+)\s*%/)?.[1]);
  expect(Math.abs(displayedShare-20.4642857143)).toBeLessThan(0.1);
  await noOverflow(page);
  await page.screenshot({path:`test-results/${testInfo.project.name}-ev-comparison.png`,fullPage:true});
  await page.locator(formInputs.bShare).fill('10');
  await expect(page.locator('#ev-results')).toBeHidden();
  await page.locator('#ev-calculate').click();
  await expect(page.locator('#ev-b-annual')).toHaveText('£1,829.00');
  await expect(page.locator('#ev-difference')).toContainText('£146.50');
  await expect(page.locator('#ev-difference')).toContainText(/Tariff A/i);
  await fillComparison(page,{aNight:10,aShare:20,bShare:40});
  await page.locator('#ev-calculate').click();
  await expect(page.locator('#ev-a-annual')).toHaveText('£1,482.50');
  await expect(page.locator('#ev-b-annual')).toHaveText('£1,409.00');
  await expect(page.locator('#ev-break-even')).toContainText('34.75');
  expect(page.url()).toBe(originalURL);
  expect(await page.evaluate(()=>({local:localStorage.length,session:sessionStorage.length}))).toEqual({local:0,session:0});
  expect(submittedRequests).toEqual([]);
  expect(errors).toEqual([]);
});

test('comparison explains zero use, equal tariffs and reversed overnight-price ordering',async({page})=>{
  await page.goto('/ev-tariff-comparison/');
  await fillComparison(page,{...example,annualKwh:0});
  await page.locator('#ev-calculate').click();
  await expect(page.locator('#ev-a-annual')).toHaveText('£182.50');
  await expect(page.locator('#ev-b-annual')).toHaveText('£219.00');
  await expect(page.locator('#ev-break-even')).toContainText(/zero|no electricity|0 kWh/i);
  await fillComparison(page,{...example,bDay:30,bNight:30,bShare:70,bStanding:50});
  await page.locator('#ev-calculate').click();
  await expect(page.locator('#ev-difference')).toContainText(/same|equal/i);
  await fillComparison(page,{annualKwh:1000,aDay:20,aNight:20,aShare:0,aStanding:50,bDay:10,bNight:30,bShare:25,bStanding:50});
  await page.locator('#ev-calculate').click();
  await expect(page.locator('#ev-a-annual')).toHaveText('£382.50');
  await expect(page.locator('#ev-b-annual')).toHaveText('£332.50');
  await expect(page.locator('#ev-break-even')).toContainText(/50(?:\.0+)?\s*%/);
  await expect(page.locator('#ev-break-even')).toContainText(/below|less than/i);
  await noOverflow(page);
});

test('home and journey show all four specialist sites while motoring links stay on EVGuardian',async({page},testInfo)=>{
  await page.goto('/');
  await checkRelatedSites(page,'home');
  await page.locator('[data-related-energy-sites]').screenshot({path:`test-results/${testInfo.project.name}-home-related-sites.png`});
  const entry=page.locator('main a[href="/does-this-affect-me/"]').first();
  await expect(entry).toBeVisible();
  await entry.click();
  await expect(page.locator('#decision-journey')).toBeVisible();
  await checkRelatedSites(page,'journey');
  const entries=page.locator('[data-related-energy-sites] li');
  const first=await entries.nth(0).boundingBox();
  const second=await entries.nth(1).boundingBox();
  if(testInfo.project.name==='desktop') {
    expect(second.x).toBeGreaterThan(first.x);
    expect(Math.abs(first.y-second.y)).toBeLessThan(2);
  } else {
    expect(Math.abs(first.x-second.x)).toBeLessThan(2);
    expect(second.y).toBeGreaterThan(first.y);
  }
  await page.locator('[data-journey-issue="ev"]').click();
  await page.locator('[data-journey-situation="ev-public"]').click();
  await expect(page.locator('[data-journey-result="ev-public"] .journey-next-link')).toContainText('on EVGuardian');
  await checkRelatedSites(page,'journey');
  await page.locator('[data-related-energy-sites]').screenshot({path:`test-results/${testInfo.project.name}-journey-related-sites.png`});
  await page.screenshot({path:`test-results/${testInfo.project.name}-related-energy-sites.png`,fullPage:true});
  for(const path of ['/does-this-affect-me/','/ev-tariff-comparison/']) {
    await page.goto(path);
    const links=await page.locator('a[href]').evaluateAll(elements=>elements.map(element=>element.href));
    expect(links.some(link=>link.includes('fuelevguardian'))).toBe(false);
    const evLinks=links.filter(link=>new URL(link).hostname==='evguardian.co.uk');
    expect(evLinks.length).toBeGreaterThan(0);
    for(const link of evLinks) {
      const url=new URL(link);
      expect(url.protocol).toBe('https:');
      expect(url.searchParams.get('utm_source')).toBe('watts-the-catch');
    }
  }
});
