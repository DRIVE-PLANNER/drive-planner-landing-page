const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {pages, root, intercept} = require('../tools/pages.cjs');

async function loadImages(page) {
  await page.evaluate(async () => {
    await Promise.all([...document.images].filter(el=>el.hasAttribute('src')).map(img=>{
      img.loading='eager';
      return img.decode();
    }));
  });
}
async function checkModules(page) {
  const toggle = page.getByRole('switch', {name:'Elektroniczna karta kursanta i książka ewidencji'});
  const slider = page.locator('#count');
  const summary = page.locator('#comparison');
  assert.equal(await toggle.isChecked(), false);
  await toggle.check();
  await slider.press('Home');
  for (let n = 1; n <= 14; n++) {
    if (n > 1) await slider.press('ArrowRight');
    const base = n === 1 ? 100 : n <= 6 ? 200 : n <= 10 ? 250 : 300;
    assert.equal(await slider.inputValue(), String(n));
    assert.equal(await page.locator('#net').innerText().then(amount), base);
    assert(await summary.isVisible());
    assert(await page.locator('#bill').isHidden());
    const cells = (await summary.locator('td').allTextContents()).map(amount);
    const expected = [1,12].flatMap(months =>
      [base,0,base,base/2,base*1.5].flatMap(net => [net*months,net*months*123/100]));
    assert.deepEqual(cells,expected,'Ceny dla liczby instruktorów: '+n);
  }
  await page.locator('#more').click();
  assert.equal(await slider.inputValue(),'15');
  for (const enabled of [true,false,true]) {
    await toggle.setChecked(enabled);
    assert.equal(await page.locator('#net').innerText(),'Wycena indywidualna');
    assert(await summary.isHidden() && await page.locator('#bill').isHidden());
    assert(await page.locator('#custom').isVisible());
    assert(!/zł/.test(await page.locator('.result').innerText()));
  }
  await page.locator('#less').click();
  assert(await summary.isVisible());
  assert.equal(await summary.locator('.target-total td').first().innerText().then(amount),450);
  await toggle.uncheck();
  assert(await summary.isHidden() && await page.locator('#bill').isVisible());
  assert.equal(await page.locator('#yearGross').innerText().then(amount),4428);
}

function amount(text) {
  return Number(text.replace(/\s|zł/g,'').replace(',','.'));
}

async function checkStaticPricing(browser) {
  const page = await browser.newPage({offline:true,javaScriptEnabled:false,viewport:{width:360,height:800}});
  const errors = [];
  await intercept(page,errors);
  await page.goto(root+'/cennik/');
  assert.equal(await page.locator('#tiers tr:visible').count(),5);
  assert.equal(await page.locator('#net').textContent().then(amount),200);
  assert(await page.locator('.static-prices').isVisible());
  assert.deepEqual((await page.locator('.static-prices .current-total td').allTextContents()).map(amount),[200,246,2400,2952]);
  assert.deepEqual((await page.locator('.static-prices .target-total td').allTextContents()).map(amount),[300,369,3600,4428]);
  assert.match(await page.locator('.price-note').innerText(),/\+50% abonamentu podstawowego, od 50 zł/);
  assert.deepEqual(errors,[]);
  await page.close();
}

async function checkPages(browser,width) {
  const page=await browser.newPage({offline:true,serviceWorkers:'block',reducedMotion:'reduce',viewport:{width,height:900}});
  page.setDefaultTimeout(7500);
  const errors=[];
  await intercept(page,errors);
  for (const route of pages) {
    await page.goto(root+route);
    await loadImages(page);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),route+' overflow');
    assert.equal(await page.locator('#dp-contact form').count(),1);
    if (route.startsWith('/funkcje/')) {
      await page.locator('.topic [data-shot]').first().click();
      await page.locator('#lightbox img').evaluate(img=>img.decode());
      await page.keyboard.press('Escape');
    }
  }
  await page.goto(root+'/');
  await page.locator('#FUNKCJE').evaluate(section=>section.scrollIntoView());
  await page.locator('.df-dialog').waitFor();
  assert(await page.locator('.df-dialog input[value=demo]').isChecked());
  await page.keyboard.press('Escape');
  for(const tab of await page.locator('.filters button').all()) {
    await tab.click();
    assert.equal(await page.locator('#modules article:visible').count(),6);
  }
  const shots=new Set();
  for(const tab of await page.locator('.gallery-tabs button').all()) {
    await tab.click();
    for(const choice of await page.locator('.picker button').all()) {
      await choice.evaluate(b=>b.click());
      shots.add(await page.locator('#slide').evaluate(async img=>{img.loading='eager';await img.decode();return img.src;}));
    }
  }
  assert.equal(shots.size,33);
  await page.locator('.price-link').click();
  await page.waitForURL(root+'/cennik/');
  const slider=page.locator('#count');
  assert.equal(await slider.inputValue(),'5');
  await checkModules(page);
  if (!await page.locator('.rates').evaluate(el=>el.open)) await page.locator('.rates summary').click();
  for(const [i,n] of [1,2,7,11,15].entries()) {
    await page.locator('#tiers tr').nth(i).locator('td').last().click();
    assert.equal(await slider.inputValue(),String(n));
    const label=await page.locator('#net').innerText();
    assert(i===4 ? label==='Wycena indywidualna' : label.startsWith([100,200,250,300][i]+','));
  }
  await page.locator('header .brand').click();
  await page.waitForURL(root+'/#top');
  assert.deepEqual(errors,[]);
  console.log('Pages OK',width,'px,',pages.length,'stron,',shots.size,'obrazów galerii');
  await page.close();
}
async function main(){
  const browser=await chromium.launch();
  try {
    await checkStaticPricing(browser);
    for(const width of [1440,390]) await checkPages(browser,width);
    const page=await browser.newPage({offline:true,reducedMotion:'reduce'});
    await page.goto(pathToFileURL(path.resolve(__dirname,'../local/Drive-Planner-podglad.html')).href);
    await loadImages(page);
    await page.locator('.price-link').click();
    assert.equal(await page.locator('#count').inputValue(),'5');
    console.log('HTML offline OK');
  } finally {await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
