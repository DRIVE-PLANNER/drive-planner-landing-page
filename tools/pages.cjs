// Playwright dostaje pliki bezpośrednio z docs. Testy nie otwierają portu ani nie łączą się z Internetem.
const path = require('node:path');
const assert = require('node:assert/strict');

const docs = path.resolve(__dirname, '../docs');
const base = new URL('https://preview.invalid/drive-planner-landing-page/');
const root = base.href.slice(0,-1);
const pages = ['/', '/cennik/', ...require('../src/topics.json').map(t => '/funkcje/' + t.slug + '/')];

async function intercept(page, errors) {
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    try {
      assert(req.method()==='GET' && url.origin===base.origin && url.pathname.startsWith(base.pathname));
      let file = url.pathname.slice(base.pathname.length);
      if (!file || file.endsWith('/')) file += 'index.html';
      assert(/^[a-z0-9/-]+\.(?:html|css|js|webp)$/.test(file));
      await route.fulfill({path:path.join(docs,file)});
    } catch (error) {
      errors.push(req.url()+' - '+error.message);
      await route.abort();
    }
  });
}
module.exports = {pages, root, intercept};
