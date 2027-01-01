// Test gotowych plików GitHub Pages bez sieci ani serwera.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dir = path.join(__dirname, '..', 'docs');
const base = new URL('https://example.github.io/drive-planner-landing-page/');
const files = new Set(fs.readdirSync(dir, {recursive:true}).map(name => name.split(path.sep).join('/')));
const read = file => fs.readFileSync(path.join(dir, file), 'utf8');
const pages = new Map([...files].filter(f => /(^|\/)index\.html$/.test(f)).map(f => [f, read(f)]));
const titles = new Set();
assert.equal(pages.size, 12, 'Liczba stron');
assert(pages.has('index.html') && pages.has('cennik/index.html'), 'Brak strony głównej lub cennika');

function checkLink(file, value) {
  const url = new URL(value, new URL(file.replace(/index\.html$/, ''), base));
  if (url.origin !== base.origin) {
    assert(/^(https:|mailto:|tel:|data:)$/.test(url.protocol), file + ' - ' + value);
    return;
  }
  const msg = file + ' -> ' + value;
  assert(url.pathname.startsWith(base.pathname), 'Poza katalogiem Pages: ' + msg);
  const local = decodeURIComponent(url.pathname.slice(base.pathname.length));
  const target = local.endsWith('/') || !local ? local + 'index.html' : local;
  assert(files.has(target) && fs.statSync(path.join(dir, target)).isFile(), 'Brak pliku: ' + msg);
  if (url.hash && pages.has(target)) {
    const id = decodeURIComponent(url.hash.slice(1));
    assert(pages.get(target).includes('id="' + id + '"'), 'Brak kotwicy: ' + msg);
  }
}

for (const [file, html] of pages) {
  const title = html.match(/<title>(.*?)<\/title>/)?.[1].trim();
  assert(title && !titles.has(title), 'Brak lub duplikat tytułu: ' + file);
  titles.add(title);
  assert.match(html, /<meta name="robots" content="[^"]*\bnoindex\b/i, file);
  for (const [, ref] of html.matchAll(/\s(?:href|src)="([^"]*)"/g)) checkLink(file, ref);
  for (const [, set] of html.matchAll(/\ssrcset="([^"]+)"/g)) {
    for (const candidate of set.split(',')) checkLink(file, candidate.trim().split(/\s+/)[0]);
  }
  const head = html.split('</head>')[0];
  const blocks = [...head.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(match => JSON.parse(match[1]));
  const home = file === 'index.html';
  assert.equal(blocks.length, home ? 2 : 1, file);
  for (const block of blocks) assert.equal(block['@context'], 'https://schema.org');
  const graph = blocks[0]['@graph'];
  const nestedFaq = graph.find(node => node['@type'] === 'FAQPage');
  if (home) {
    assert.equal(nestedFaq, undefined, 'Powtórzony FAQPage');
    assert.equal(blocks[1]['@type'], 'FAQPage');
    const app = graph.find(node => node['@type'] === 'SoftwareApplication');
    assert.deepEqual(app.inLanguage, ['pl','uk','en']);
    assert.equal(app.featureList.length, 7);
    const offer = app.offers;
    const minPrice = read('cennik/index.html').match(/data-net="(\d+)"/)[1];
    assert.equal(offer.price, Number(minPrice).toFixed(2));
    assert.equal(offer.priceSpecification.price, offer.price);
    assert.equal(offer.priceSpecification.valueAddedTaxIncluded, false);
  }
  const faq = (home ? blocks[1] : nestedFaq)?.mainEntity || [];
  const plain = text => text.replace(/<[^>]+>/g, '').trim();
  const questions = [...html.matchAll(/<details><summary>(.*?)<\/summary><p>(.*?)<\/p>/g)];
  assert(questions.length, 'Brak FAQ: ' + file);
  if (['index.html','cennik/index.html','funkcje/elektroniczna-karta-kursanta-i-dokumentacja/index.html',
    'funkcje/elektroniczna-ksiazka-ewidencji-osk/index.html'].includes(file)) {
    assert(faq.some(q => q.name.startsWith('Ile kosztuje elektroniczna karta') && q.acceptedAnswer.text.includes('+50%')), file);
    assert(faq.some(q => q.name.startsWith('Czy muszę wykupić moduł')), file);
  }
  assert.deepEqual(faq.map(q => [q.name, q.acceptedAnswer.text]),
    questions.map(([, q, a]) => [plain(q), plain(a)]), 'FAQ i JSON-LD: ' + file);
}

for (const file of files) {
  if (!file.endsWith('.css')) continue;
  for (const [, ref] of read(file).matchAll(/url\(\s*["']?([^"')\s]+)["']?\s*\)/g)) checkLink(file, ref);
}

const price = pages.get('cennik/index.html');
const [, min, max, initial] = price.match(/type="range" min="(\d+)" max="(\d+)" value="(\d+)"/).map(Number);
const rows = [...price.matchAll(/<tr data-max="(\d+)"(?: data-net="(\d+)")?><td>(.*?)<\/td><td>(.*?)<\/td>/g)];
let first = min;
assert(min <= initial && initial <= max && rows.length > 1, 'Zakres kalkulatora');
for (const [, limit, net, range, label] of rows) {
  const last = Number(limit);
  assert(first <= last, 'Kolejność progów: ' + range);
  if (net) {
    assert.equal(range, first === last ? String(first) : first + '-' + last);
    assert.equal(label, net + ' zł');
  } else {
    assert(last === max && first === last && range === first + '+' && label.trim(), 'Wycena indywidualna');
  }
  first = last + 1;
}
assert.equal(first, max + 1, 'Ostatni próg kalkulatora');
console.log('GitHub Pages OK - sprawdzone strony: ' + pages.size + ', progi cenowe: ' + rows.length);
