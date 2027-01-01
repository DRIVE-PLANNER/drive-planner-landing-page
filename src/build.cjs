const fs = require('node:fs');
const path = require('node:path');
const topics = require('./topics.json');
const groups = require('./features.json');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const output = path.join(__dirname, '../docs');
const local = path.join(__dirname, '../local');
const domain = 'https://start.drive-planner.pl';
const byKey = key => topics.find(t=>t.key===key);
const link = (t,label=t.name) => '<a href="/funkcje/'+t.slug+'/">'+label+'</a>';
const links = topics.map(t=>link(t)).join('');
const features = '<div class="filters" role="group" aria-label="Obszar pracy szkoły" hidden>'+
  groups.map(([key,name],i)=>'<button data-category="'+key+'" aria-controls="modules" aria-pressed="'+(i===0)+'">'+name+'</button>').join('')+
  '</div><div class="cards" id="modules">'+groups.map(([key,,cards])=>cards.map(([icon,name,copy,to,label])=>{
    const action = to.startsWith('@') ? '<button data-shot="'+to.slice(1)+'">'+label+'</button>' : link(byKey(to),label);
    return '<article data-group="'+key+'"><img loading="lazy" src="assets/'+icon+'.webp" alt=""><h3>'+name+'</h3><p>'+copy+'</p>'+action+'</article>';
  }).join('\n')).join('\n')+'</div>';
const {modules, quote, surcharge} = require('./pricing.js');
const prices = read('cennik.html');
const tiers = [...prices.matchAll(/<tr data-max="(\d+)"(?: data-net="(\d+)")?><td>([^<]+)<\/td>/g)]
  .map(([,max,net,label]) => ({max:Number(max), rate:net ? Number(net) : null, label}));
const minPrice = tiers[0].rate;
const initialCount = Number(prices.match(/value="(\d+)" id="count"/)[1]);
const initialTier = tiers.find(tier => initialCount <= tier.max);
const documentation = modules.find(item => item.id === 'documentation');
const documentationFaq = [
  ['Ile kosztuje elektroniczna karta kursanta i książka ewidencji?',
    'Obecnie moduł elektronicznej dokumentacji udostępniamy bez dodatkowych opłat w ramach otwartych testów. Docelowo będzie to opcjonalny dodatek w cenie +'+documentation.targetPercent+'% abonamentu podstawowego.'],
  ['Czy muszę wykupić moduł elektronicznej dokumentacji?',
    'Nie. Moduł jest opcjonalny. Możesz korzystać z pozostałych funkcjonalności Drive Planner bez jego wykupywania.'],
  ['Czy otwarte testy dokumentacji trwają 30 dni?',
    '30 dni to bezpłatny okres próbny całej aplikacji. Jeśli po tym czasie wybierzesz abonament, nadal możesz korzystać z dokumentacji bez dopłaty, dopóki trwają otwarte testy modułu.']
];
function renderFaq(items) {
  return items.map(([q,a]) => '<details><summary>'+q+'</summary><p>'+a+'</p></details>').join('');
}
const moduleOptions = modules.map(item => `
            <label class="module-option">
              <span>${item.title}</span>
              <input type="checkbox" role="switch" value="${item.id}" aria-controls="price comparison" aria-describedby="${item.id}-terms">
            </label>
            <p id="${item.id}-terms">${item.currentPercent ? 'Obecnie +'+item.currentPercent+'% abonamentu podstawowego.' : 'Obecnie bez dodatkowych opłat.'}<br>Docelowo +${item.targetPercent}% abonamentu podstawowego.</p>`).join('');
const defaultPrices = {
  ...quote(initialTier.rate),
  initialCount,
  band:initialTier.label + (initialTier.max === 1 ? ' instruktor' : ' instruktorów'),
  moduleOptions,
  documentationFaq:renderFaq(documentationFaq),
  targetPercent:documentation.targetPercent,
  minimumExtra:surcharge(minPrice * 100, documentation.targetPercent) / 100,
  example:quote(initialTier.rate, [documentation]).comparison
};
const pricePage = prices.replace(/{{(\w+)}}/g, (_, key) => {
  if (!(key in defaultPrices)) throw Error('Nieznane pole cennika: '+key);
  return defaultPrices[key];
});

const home = read('home.html')
  .replace('{{documentationFaq}}', defaultPrices.documentationFaq)
  .replaceAll('{{topics}}', links)
  .replace('{{features}}', features);
const header = home.slice(0,home.indexOf('<main')).replaceAll('href="#','href="/#').replace('/#tresc','#tresc');
const footer = home.slice(home.indexOf('<footer>')).replaceAll('href="#','href="/#');
const contact = home.match(/<section [^>]+id="KONTAKT".*?<\/section>/)[0];
const start = home.slice(home.indexOf('<section class="wrap block start"'),home.indexOf(contact));
const pages = {'/':home};

function page(route, title, description, body) {
  const pageHeader = route === '/cennik/'
    ? header.replace('<script defer src="site.js">', '<script defer src="pricing.js"></script>\n  <script defer src="site.js">')
    : header;
  pages[route] = pageHeader.replace(/<title>.*?<\/title>/, '<title>'+title+' | Drive Planner</title>')
    .replace(/<meta name="description".*?>/, '<meta name="description" content="'+description+'">')
    + '<main id="tresc">' + body + contact + '</main>' + footer;
}
if (!home.includes('potem od '+minPrice+' zł netto miesięcznie') || !home.includes('Od '+minPrice+' zł netto miesięcznie')) throw Error('Sprawdź cenę w hero i FAQ');
page('/cennik/', 'Cennik programu dla OSK', 'Oblicz miesięczny abonament Drive Planner dla swojej szkoły jazdy. Sprawdź progi cenowe i zamów 30 dni bezpłatnych testów.',
  pricePage + start);

function figure(id,caption,lazy=false) {
  const shot = (key,alt) => '<button data-shot="'+key+'" aria-label="Powiększ widok - '+alt+'"><img '+(lazy?'loading="lazy" ':'')+'src="assets/'+key+'.webp" alt="'+alt+'"></button>';
  const labels = {terminarz:'Trzy wolne terminy i zaplanowana jazda',rezerwacja:'Szczegóły jazdy przed rezerwacją',podsumowanie:'Wpłaty i liczba godzin na kursie'};
  const image = Array.isArray(id) ? '<div class="phones">'+id.map(k=>shot(k,labels[k])).join('')+'</div>' : shot(id,caption);
  return '<div class="schedule-views"><figure>'+image+'<figcaption>'+caption+'</figcaption></figure></div>';
}
for (const t of topics) {
  const [detail,title,body,caption] = t.example;
  const faq = ['ekk','registry'].includes(t.key) ? [...t.faq, ...documentationFaq] : t.faq;
  page('/funkcje/'+t.slug+'/',t.seo||t.title,t.description,`
    <div class="topic-top">
      <section class="wrap split block topic">
        <div>
          <a class="back" href="/#FUNKCJE">← Wszystkie funkcje</a>
          <p class="over">${t.eyebrow}</p>
          <h1>${t.title}</h1>
          <p class="lead">${t.intro}</p>
          <div class="actions"><button class="app-btn app-btn-primary" data-start="trial">Testuj za darmo przez 30 dni</button><a class="app-btn outline" href="/cennik/">Cennik</a></div>
          <button class="text-btn" data-start="demo">Umów prezentację →</button>
        </div>
        ${figure(t.shot,t.alt)}
      </section>
    </div>
    <section class="wrap topic-steps">
      <div class="heading"><h2>${t.heading}</h2></div>
      <ol class="steps">${t.steps.map(([h,p])=>'<li><h3>'+h+'</h3><p>'+p+'</p></li>').join('')}</ol>
    </section>
    <div class="wash"><section class="wrap split example">
      ${figure(detail,caption,true)}
      <div><p class="over">W praktyce</p><h2>${title}</h2><p class="intro">${body}</p>
      <button class="text-btn" data-start="demo">Umów bezpłatną prezentację →</button></div>
    </section></div>
    <section class="wrap block faq" id="FAQ">
      <div class="heading"><h2>Pytania szkół jazdy</h2></div>
      ${renderFaq(faq)}
      <div class="related">${t.related.map(key=>link(byKey(key),byKey(key).name+' →')).join('')}</div>
    </section>`);
}

// Wymiary z nagłówków WebP. Gdy dostępna jest miniatura, powiększenie nadal używa oryginału.
const dimensions = new Map();
for (const file of fs.readdirSync(path.join(__dirname,'assets')).filter(f=>f.endsWith('.webp'))) {
  const data = fs.readFileSync(path.join(__dirname,'assets',file));
  const fmt = data.toString('ascii',12,16);
  const size = fmt==='VP8L' ? [1+(data.readUInt32LE(21)&16383),1+((data.readUInt32LE(21)>>>14)&16383)]
    : fmt==='VP8X' ? [1+data.readUIntLE(24,3),1+data.readUIntLE(27,3)] : [data.readUInt16LE(26),data.readUInt16LE(28)];
  dimensions.set(file.slice(0,-5),size);
}
const variants = Object.fromEntries([...dimensions.keys()].filter(k=>dimensions.has(k+'-720')).map(k=>[k,dimensions.get(k)[0]]));
function optimize(html) {
  return html.replace(/<img [^>]*src="assets\/([\w-]+)\.webp"[^>]*>/g,(tag,k)=>{
    const [width,height] = dimensions.get(k);
    const gallery = tag.includes('id="slide"');
    let attrs = gallery ? Object.entries(variants).map(([k,w])=>' data-'+k+'="'+w+'"').join('')
      : tag.includes('width=') ? '' : ' width="'+width+'" height="'+height+'"';
    if (gallery) attrs+=' width="'+width+'" height="'+height+'"';
    if (tag.includes('fetchpriority')) return tag.replace('grafik.webp','grafik-720.webp').slice(0,-1)+' width="720" height="'+dimensions.get('grafik-720')[1]+'">';
    if (variants[k]) attrs+=' sizes="'+(gallery?'(max-width:860px) 91vw, 75vw':'(max-width:860px) 91vw, 46vw')+'" srcset="assets/'+k+'-720.webp 720w, assets/'+k+'.webp '+width+'w"';
    if(k==='winiarski') return tag.replace('winiarski.webp','winiarski-small.webp').slice(0,-1)+' loading="lazy" width="272" height="'+dimensions.get('winiarski-small')[1]+'">';
    if (/^(czalek|winiarski|ziolo)$/.test(k)) attrs+=' loading="lazy"';
    return tag.slice(0,-1)+attrs+'>';
  });
}

function applicationSchema(url, publisher) {
  const price = minPrice.toFixed(2);
  return {
    '@type':'SoftwareApplication', '@id':url+'#aplikacja', name:'Drive Planner', url, publisher,
    applicationCategory:'BusinessApplication',
    applicationSubCategory:'Oprogramowanie do zarządzania szkołą jazdy (OSK)',
    operatingSystem:'Web, Android, iOS, Windows, macOS',
    browserRequirements:'Przeglądarka internetowa z JavaScript',
    inLanguage:['pl','uk','en'],
    description:'Program do zarządzania szkołą jazdy (OSK). Automatyczny i ręczny grafik jazd, rezerwacje online dla kursantów, zarządzanie flotą, kontrola wpłat oraz Elektroniczna Karta Przeprowadzonych Zajęć (EKK) i książka ewidencji osób szkolonych.',
    featureList:[
      'Automatyczny generator grafiku jazd w ok. 10 sekund',
      'Rezerwacje i odwoływanie jazd online przez kursantów',
      'Elektroniczna Karta Przeprowadzonych Zajęć (EKK) z obsługą profilu zaufanego ePUAP i podpisu kwalifikowanego oraz eksportem do PDF i XML',
      'Elektroniczna książka ewidencji osób szkolonych z eksportem do PDF',
      'Zarządzanie flotą pojazdów i przypomnienia o badaniach technicznych oraz polisach',
      'Kontrola wpłat, rat i progów płatności',
      'Aplikacja mobilna PWA dla instruktorów i kursantów w 3 językach: polskim, ukraińskim i angielskim'
    ],
    offers:{
      '@type':'Offer', url:domain+'/cennik/', name:'Abonament miesięczny dla szkoły z jednym aktywnym instruktorem',
      price, priceCurrency:'PLN',
      priceSpecification:{
        '@type':'UnitPriceSpecification', price, priceCurrency:'PLN', valueAddedTaxIncluded:false,
        unitCode:'MON', unitText:'miesiąc (za 1 aktywnego instruktora, 30 dni darmowego okresu próbnego)'
      }
    }
  };
}

function jsonLd(data) {
  const json = JSON.stringify({'@context':'https://schema.org', ...data}).replaceAll('<', '\\u003c');
  return '<script type="application/ld+json">'+json+'</script>';
}

// Metadane w HTML, niezależne od JS. Podgląd pozostaje noindex.
function metadata(html,route) {
  const url=domain+route;
  const title=html.match(/<title>(.*?)<\/title>/)[1];
  const description=html.match(/name="description" content="([^"]+)"/)[1];
  const plain = s=>s.replace(/<[^>]+>/g,'').trim();
  const faqHtml = html.match(/<section [^>]*id="FAQ"[^>]*>([\s\S]*?)<\/section>/)?.[1] || '';
  const questions=[...faqHtml.matchAll(/<details><summary>(.*?)<\/summary><p>(.*?)<\/p>/g)]
    .map(([,q,a])=>({'@type':'Question',name:plain(q),acceptedAnswer:{'@type':'Answer',text:plain(a)}}));
  if (questions.length !== (faqHtml.match(/<details\b/g) || []).length) throw Error('FAQ '+route);
  const org={'@type':'Organization','@id':domain+'/#organizacja',name:'Drive Planner',url:domain+'/',logo:domain+'/assets/logo.webp'};
  org.sameAs = [...html.matchAll(/href="(https:\/\/www\.(?:instagram|facebook)\.com\/[^"]+)"/g)].map(m=>m[1]);
  const publisher={'@id':org['@id']};
  const site={'@type':'WebSite','@id':domain+'/#witryna',name:'Drive Planner',url:domain+'/',inLanguage:'pl',publisher};
  const graph=[org,site,{'@type':'WebPage','@id':url,url,name:title,description,inLanguage:'pl',publisher,isPartOf:{'@id':site['@id']}}];
  const faq = {'@type':'FAQPage', mainEntity:questions};
  const blocks = [{'@graph':graph}];
  if (route==='/') {
    org.description = 'Drive Planner to system dla Ośrodków Szkolenia Kierowców (OSK) do planowania jazd, obsługi kursantów, floty, wpłat i dokumentacji szkolenia.';
    org.logo = domain+'/wp-content/uploads/2026/06/cropped-cropped-Gemini_Generated_Image_rvf5wurvf5wurvf5-%E2%80%93-ze-zmianami-300x298.png';
    graph.push(applicationSchema(url, publisher));
    blocks.push(faq);
  } else {
    graph.push({'@type':'BreadcrumbList',itemListElement:[['Drive Planner',domain+'/'],[title.split(' | ')[0],url]].map(([name,item],i)=>({'@type':'ListItem',position:i+1,name,item}))});
    if (questions.length) graph.push(faq);
  }
  return html.replace('</head>',`  <link rel="canonical" href="${url}">
  <meta property="og:site_name" content="Drive Planner">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${domain}/assets/widoki.webp">
  <meta property="og:image:alt" content="Drive Planner na komputerze, tablecie i telefonie">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="pl_PL">
  ${blocks.map(jsonLd).join('\n  ')}
</head>`);
}
// Adresy zasobów i linki wewnętrzne działają w domenie głównej i w podkatalogu Pages.
function forPages(html, route) {
  const prefix = '../'.repeat(route.split('/').filter(Boolean).length) || './';
  return html
    .replace(/\b(href|src)="\/(?!\/)/g, (_, attr) => attr + '="' + prefix)
    .replace(/\b(href|src)="(?=assets\/|(?:form|site|pricing)\.(?:css|js)")/g, (_, attr) => attr + '="' + prefix)
    .replace(/(srcset="|, )assets\//g, (_, before) => before + prefix + 'assets/');
}

fs.mkdirSync(path.join(output, 'assets'), {recursive:true});
fs.mkdirSync(local, {recursive:true});
fs.writeFileSync(path.join(output, '.nojekyll'), '');
for (const file of ['pricing.js', 'site.js', 'site.css', 'form.js', 'form.css']) {
  fs.copyFileSync(path.join(__dirname, file), path.join(output, file));
}
for (const key of dimensions.keys()) {
  const file = path.join('assets', key + '.webp');
  fs.copyFileSync(path.join(__dirname, file), path.join(output, file));
}
for (const [route, html] of Object.entries(pages)) {
  const dir = path.join(output, route);
  fs.mkdirSync(dir,{recursive:true});
  const result = forPages(metadata(optimize(html),route), route);
  fs.writeFileSync(path.join(dir,'index.html'),result);
}
fs.writeFileSync(path.join(output,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+Object.keys(pages).map(route=>'  <url><loc>'+domain+route+'</loc></url>').join('\n')+'\n</urlset>\n');

// Podgląd do otwarcia z dysku - wszystkie podstrony, obrazy i skrypty w jednym pliku.
const parts = Object.entries(pages).map(([route,html])=>{
  const content = html.slice(html.indexOf('<body'),html.indexOf('</body>')).replace('<body id="top">','');
  return `<template data-page="${route}" data-title="${html.match(/<title>(.*?)<\/title>/)[1]}">${content}</template>`;
});
const css = read('site.css') + '\n' + read('form.css');
let markup = (home.slice(0,home.indexOf('<link rel="stylesheet"'))+'<style>'+css+'</style></head><body id="top">'+parts.join('\n'))
  .replace('object-src', "script-src 'unsafe-inline'; object-src")
  .replaceAll('href="/','href="?page=/');
const js = read('pricing.js')+'\n'+read('site.js')+'\n'+read('form.js');
const assets = {};
for(const file of fs.readdirSync(path.join(__dirname,'assets'))) {
  if (!file.endsWith('.webp')) continue;
  const key = file.split('.')[0];
  const src = 'assets/'+file;
  if (!markup.includes(src) && !js.includes("'"+key+"'")) continue;
  const data = 'data:image/webp;base64,'+fs.readFileSync(path.join(__dirname,src)).toString('base64');
  if (js.includes("['"+key+"',") || markup.includes('src="'+src+'"')) assets[key]=data;
  markup=markup.replaceAll('src="'+src+'"','data-img="'+key+'"').replaceAll(src,data);
}
const boot = `const embedded=${JSON.stringify(assets)};
const pages = [...document.querySelectorAll('template[data-page]')];
const selected = pages.find(t=>t.dataset.page===new URLSearchParams(location.search).get('page')) || pages[0];
document.title=selected.dataset.title;
document.body.prepend(selected.content.cloneNode(true));
pages.forEach(t=>t.remove());
document.querySelectorAll('img[data-img]').forEach(img=>img.src=embedded[img.dataset.img]);
`;
fs.writeFileSync(path.join(local,'Drive-Planner-podglad.html'),markup+'<script>'+boot+js+'</script></body></html>');
console.log('Strony',Object.keys(pages));
