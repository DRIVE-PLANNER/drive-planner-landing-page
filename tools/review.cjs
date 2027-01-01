// npm run review - eksport bez uruchamiania serwera.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {chromium} = require('playwright');
const {root, pages, intercept} = require('./pages.cjs');
const out = path.resolve(__dirname, '../local/export/screens');
const archive = path.join(out, '../Drive-Planner-zrzuty.zip');
const markdown = path.join(out, '../Drive-Planner-teksty.md');
const files = [];
const number = i => String(i + 1).padStart(2, '0');
const slug = s => s.toLowerCase().replaceAll('ł','l').normalize('NFD')
  .replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');

// Czytamy również zwinięte details i nieaktywne zakładki. Pomijamy duplikaty karuzeli.
function extract({gallery = [], trial = '', individual = ''}) {
  const clean = s => s.replace(/\s+/g,' ').trim();
  const block = s => s ? '\n\n' + s + '\n\n' : '';
  const label = e => clean(e.getAttribute('aria-label') || '');
  const row = cells => '| ' + cells.join(' | ') + ' |';
  const prefix = new URL(document.currentScript?.src || document.querySelector('script[src]').src).pathname.replace(/site\.js$/, '');
  const link = a => a.origin === location.origin ? '/' + a.pathname.slice(prefix.length) + a.search + a.hash : a.href;
  function text(el) {
    if (el.nodeType === Node.TEXT_NODE) return el.data.replace(/\s+/g,' ');
    if (el.nodeType !== Node.ELEMENT_NODE || el.matches('svg,script,style,template,dialog,selectedcontent,blockquote[aria-hidden=true]')) return '';
    if (el.matches('br')) return ' ';
    if (el.matches('img')) return el.alt ? block('*Obraz - ' + el.alt + '*') : '';
    if (el.matches('input')) return el.placeholder ? ' („' + el.placeholder + '”)' : '';
    if (el.matches('select')) return ' - ' + [...el.options].map(o=>clean(o.textContent)).join(', ');
    if (el.matches('table')) {
      const rows = [...el.rows].map(tr=>[...tr.cells].map(td=>clean(td.textContent).replaceAll('|','\\|')));
      return block([row(rows[0]),row(rows[0].map(()=>'---')),...rows.slice(1).map(row)].join('\n'));
    }
    if (el.matches('#modules')) {
      const tabs = [...document.querySelectorAll('#FUNKCJE .filters button')];
      return tabs.map(btn=>block('#### ' + clean(btn.textContent)) +
        [...el.children].filter(card=>card.dataset.group===btn.dataset.category).map(text).join('')).join('');
    }
    if (el.matches('#FUNKCJE .filters, #GALERIA .gallery-tabs, #custom')) return '';
    if (el.matches('#GALERIA .gallery-body')) {
      return block(gallery.map(({title,slides})=>'#### ' + title + '\n\n' +
        slides.map(({name,caption,alt},i)=>(i+1) + '. **' + name + '** - ' + caption +
          (caption.includes(alt) ? '' : ' (' + alt + ')')).join('\n')).join('\n\n') +
        '\n\n' + [...el.querySelectorAll('[data-change],.frame')].map(label).join(', '));
    }
    if (el.matches('#KONTAKT') && location.pathname !== prefix) return block('*Formularz wspólny dla wszystkich stron, obie wersje w sekcji kontaktu na stronie głównej.*');
    if (el.matches('.df-field[hidden]') && !el.querySelector('[name=referral_school]')) return '';
    const raw = [...el.childNodes].map(text).join('').trim();
    const inline = clean(raw);
    if (el.matches('a')) {
      const s = '[' + (inline || label(el)) + '](' + link(el) + ')';
      return el.closest('p, label') ? s : block(s);
    }
    if (el.matches('button')) {
      if (el.querySelector('img')) return block(raw);
      const s = /^[‹›−+]?$/.test(inline) ? label(el) : inline;
      if (!s) return '';
      return el.closest('p') ? '**' + s + '**' : block('**' + s + '**');
    }
    if (el.matches('h1,h2,h3')) {
      const level = el.closest('#modules') ? 5 : Number(el.tagName[1]) + 1;
      return block('#'.repeat(level) + ' ' + inline);
    }
    if (el.matches('summary')) return block('**' + inline + '**');
    if (el.matches('strong,b,.over,.df-tag')) return ' **' + inline + '** ';
    if (el.matches('cite')) return block('*' + inline + '*');
    if (el.matches('blockquote')) return block(raw.split(/\n+/).map(s=>'> ' + s.trim()).join('\n'));
    if (el.matches('li') && !el.querySelector('h3')) return '\n- ' + inline;
    if (el.matches('label')) return block((el.querySelector('[name=referral_school]') ? 'Po wyborze „Polecenie” - ' : '') + inline.replaceAll('*','\\*'));
    if (el.matches('form')) return block('#### ' + clean(el.querySelector('input[name=path]:checked').parentNode.textContent)) + raw;
    if (el.matches('#KONTAKT')) return block(raw + '\n\n' + trial);
    if (el.matches('#CENNIK')) return block(raw + '\n\n' + individual);
    if (el.matches('p,figcaption,dt,dd,output')) return block(inline);
    if (el.matches('section,header,footer,article,figure,details,nav,div,ul,ol,dl')) return block(raw);
    if (el.matches('span')) return ' ' + raw + ' ';
    return raw;
  }
  const normalized = value => value.replace(/[ \t]*\n[ \t]*/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
  const get = selector => {
    const el = document.querySelector(selector);
    return el ? normalized(text(el)) : '';
  };
  return {
    main: get('main'), header: get('.skip') + '\n\n' + get('header'), footer: get('footer'), form: get('#dp-contact form'),
    title: document.title, description: document.querySelector('meta[name=description]').content,
    faq: [...document.querySelectorAll('#FAQ details p')].map(p=>clean(p.textContent)),
    cards: [...document.querySelectorAll('#modules h3')].map(h=>clean(h.textContent))
  };
}

async function settle(page, selector = 'body') {
  await page.locator(selector).evaluate(async el => {
    await document.fonts.ready;
    await Promise.all([...el.querySelectorAll('img')].filter(img=>img.getClientRects().length).map(async img=>{
      img.loading = 'eager';
      try { await img.decode(); } catch { throw Error('Nie udało się odczytać obrazu ' + img.src); }
    }));
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
}

async function shoot(page, name, section = '') {
  const item = name + '.png';
  const target = path.join(out, item);
  fs.mkdirSync(path.dirname(target), {recursive:true});
  await page.mouse.move(1,1);
  if (section) await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await settle(page, section || 'body');
  const clip = section && await page.locator(section).evaluate(el=>{
    const rect = el.getBoundingClientRect();
    const y = Math.floor(rect.top + scrollY);
    return {x:0, y, width:innerWidth, height:Math.ceil(rect.bottom + scrollY)-y};
  });
  const image = await page.screenshot({path:target, animations:'disabled',
    fullPage:!!clip || name.includes('/01-strony/'), clip:clip || undefined});
  assert(image.length > 2000, 'Niepełny zrzut ' + name);
  files.push(item);
}

async function home(page, dir) {
  const shot = (name, section) => shoot(page,dir + name,section);
  await shot('02-pierwszy-ekran/01-hero');
  for (const id of ['PLAN','ROLE','OPINIE','START']) await shot('09-sekcje/'+id,'#'+id);
  await page.locator('#FUNKCJE').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
  await page.locator('.df-dialog').waitFor({state:'visible'});
  await shot('06-formularz/03-po-przewinieciu');
  await page.keyboard.press('Escape');
  await page.evaluate(()=>window.scrollTo(0,0));
  const menu = page.locator('.toggle');
  if (await menu.isVisible()) {
    await menu.click();
    await shot('02-pierwszy-ekran/02-menu');
  }
  await page.locator('.feature-toggle').click();
  await shot('02-pierwszy-ekran/03-menu-funkcje');
  await page.keyboard.press('Escape');
  if (await menu.isVisible()) await page.keyboard.press('Escape');

  for (const [mode, title] of [['demo','01-prezentacja'],['trial','02-konto-testowe']]) {
    await page.locator('.hero [data-start="' + mode + '"]').first().click();
    const modal = page.locator('.df-dialog');
    await modal.waitFor({state:'visible'});
    await shot('06-formularz/' + title + '-okno');
    if (await modal.evaluate(d=>d.scrollHeight > d.clientHeight + 1)) {
      await modal.evaluate(d=>d.scrollTo({top:d.scrollHeight,behavior:'instant'}));
      await shot('06-formularz/' + title + '-okno-dol');
    }
    await page.keyboard.press('Escape');
    await shot('06-formularz/' + title + '-sekcja','#KONTAKT');
  }
  const trial = (await page.evaluate(extract,{})).form;
  await page.locator('#dp-contact .df-choice:has([value="demo"])').click();

  const features = await page.locator('#FUNKCJE .filters button').all();
  assert.equal(features.length,6);
  for (const [i, tab] of features.entries()) {
    await tab.click();
    assert.equal(await page.locator('#modules article:visible').count(),6);
    await shot('03-funkcje/' + number(i) + '-' + slug(await tab.textContent()), '#FUNKCJE');
  }
  await features[0].click();
  const gallery = [];
  const tabs = await page.locator('.gallery-tabs button').all();
  assert.equal(tabs.length,6);
  for (const [i,tab] of tabs.entries()) {
    await tab.click();
    const title = (await tab.textContent()).trim();
    const slides = [];
    await shot('04-galeria/' + number(i) + '-' + slug(title),'#GALERIA');
    const choices = await page.locator('#GALERIA .picker button:visible').all();
    assert(choices.length, title);
    for (const button of choices) {
      await button.evaluate(b=>b.click());
      await settle(page,'#GALERIA');
      const record = await page.evaluate(()=>({
        alt:document.querySelector('#slide').alt,
        caption:document.querySelector('#caption').textContent.trim()
      }));
      slides.push({name:(await button.textContent()).trim(),...record});
    }
    gallery.push({title,slides});
  }
  assert(gallery.flatMap(g=>g.slides).length >= 32);
  await tabs[0].click();
  const more = page.locator('#more-faq');
  assert.equal(await page.locator('#FAQ details:visible').count(),8);
  await shot('05-faq/01-domyslny','#FAQ');
  await more.click();
  await page.locator('#extra-faq details').first().waitFor({state:'visible'});
  await shot('05-faq/02-wszystkie-pytania','#FAQ');
  for (const summary of await page.locator('#FAQ details summary').all()) {
    await summary.evaluate(e=>e.click());
  }
  await shot('05-faq/03-z-odpowiedziami','#FAQ');
  const opened = await more.textContent();
  await more.click();
  await shot('07-ekk/01-karta-i-ewidencja','#EKK');
  await page.locator('#EKK [data-shot]').first().click();
  await page.locator('#lightbox').waitFor({state:'visible'});
  await shot('07-ekk/02-karta-powiekszona');
  await page.keyboard.press('Escape');
  const copy = await page.evaluate(extract,{gallery,trial});
  assert.equal(copy.cards.length,36);
  for (const card of copy.cards) assert(copy.main.includes(card),'Brak opisu funkcji ' + card);
  for (const answer of copy.faq) {
    const plain = s => s.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/[^a-ząćęłńóśźż0-9]/gi,'');
    assert(plain(copy.main).includes(plain(answer)),'Brak odpowiedzi FAQ ' + answer);
  }
  copy.main += '\n\n*Po rozwinięciu listy* - **' + opened.trim() + '**';
  console.log(dir, {cards:copy.cards.length, faq:copy.faq.length, gallery:gallery.map(g=>g.slides.length)});
  return copy;
}

async function pricing(page, dir) {
  const count = page.locator('#count');
  const initial = await count.inputValue();
  await shoot(page,dir+'08-cennik/00-domyslny','#CENNIK');
  const rates = page.locator('.rates');
  if (await rates.count() && !await rates.evaluate(el=>el.open)) await rates.locator('summary').click();
  await shoot(page,dir+'08-cennik/01-wszystkie-progi','#CENNIK');
  assert.equal(await page.locator('#tiers tr').count(),5);
  await page.locator('#tiers tr').nth(2).locator('td').last().click();
  await shoot(page,dir+'08-cennik/03-po-wyborze-progu','#CENNIK');
  await count.press('End');
  const individual = ['#### 15+ instruktorów', ...await page.locator('#net, #custom').allTextContents()];
  await shoot(page,dir+'08-cennik/02-wycena-indywidualna','#CENNIK');
  await count.evaluate((el,value)=>{
    el.value = value;
    el.dispatchEvent(new Event('input',{bubbles:true}));
  },initial);
  return page.evaluate(extract,{individual:individual.join('\n\n')});
}

async function capture(browser, width, height, dir) {
  const page = await browser.newPage({offline:true,viewport:{width,height},locale:'pl-PL',serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(15000);
  const errors = [];
  await intercept(page,errors);
  const result = [];
  try {
    for (const [i,route] of pages.entries()) {
      const response = await page.goto(root + route);
      assert(response.ok(), route);
      await page.locator('#dp-contact form').waitFor({state:'attached'});
      const name = route === '/' ? 'strona-glowna' : route.split('/').filter(Boolean).pop();
      await shoot(page,dir + '01-strony/' + number(i) + '-' + name);
      if (i>=2) await shoot(page,dir+'10-podstrony/'+number(i)+'-'+name);
      const data = route === '/' ? await home(page,dir) : route === '/cennik/' ? await pricing(page,dir) : await page.evaluate(extract,{});
      assert(!errors.length, errors.join('\n'));
      result.push({route,...data});
    }
    return result;
  } finally { await page.close(); }
}

function saveText(results) {
  const first = results[0];
  const parts = ['# Drive Planner 3.5 - teksty strony i podstron',
    'Wyciąg z lokalnego podglądu. Uwzględnia zamknięte odpowiedzi FAQ, wszystkie zakładki, podpisy ekranów i oba warianty formularza. Wspólną nawigację, formularz i stopkę zamieszczono po jednym razie. Ścieżki wewnętrzne oznaczają adresy w projekcie.',
    '## Spis stron',results.map(({title,route},i)=>number(i) + '. ' + title + ' (' + route + ')').join('\n'),
    '## Nawigacja',first.header];
  for (const [i,entry] of results.entries()) {
    parts.push('---','**' + number(i) + ' ' + entry.route + '**', '**Tytuł SEO** - ' + entry.title,
      '**Opis SEO** - ' + entry.description, entry.main);
  }
  parts.push('## Stopka',first.footer);
  fs.writeFileSync(markdown,parts.join('\n\n') + '\n','utf8');
}

async function main() {
  const browser = await chromium.launch();
  let results;
  try {
    results = await capture(browser,1440,900,'desktop-1440/');
    await capture(browser,390,844,'telefon-390/');
  } finally { await browser.close(); }
  const original = 'ekk-karta-kursanta.webp';
  fs.copyFileSync(path.resolve(__dirname,'../docs/assets/karta.webp'),path.join(out,original));
  files.push(original);
  assert.equal(new Set(files).size,files.length);
  // Wyłącznie wskazane obrazy z bieżącego uruchomienia, bez plików roboczych ani logów.
  const tar = (args)=>execFileSync(process.platform==='win32'?'tar.exe':'bsdtar',args,{cwd:out,windowsHide:true,encoding:'utf8'});
  tar(['-a','-cf',archive,...files]);
  const entries = tar(['-tf',archive]).trim().split(/\r?\n/).map(s=>s.replaceAll('\\','/'));
  assert.deepEqual(entries.sort(),[...files].sort());
  saveText(results);
  console.log({pages:results.length,files:files.length,zip:fs.statSync(archive).size,markdown:fs.statSync(markdown).size});
}

main().catch(error=>{console.error(error);process.exitCode=1;});
