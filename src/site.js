(() => {
  const get = selector => document.querySelector(selector);
  const menu = get('.toggle');
  const nav = get('#nav');
  const sub = get('.feature-toggle');
  const topicMenu = get('#topic-menu');
  function openTopics(open) {
    topicMenu.hidden = !open;
    sub.setAttribute('aria-expanded', open);
  }
  sub.addEventListener('click', () => openTopics(topicMenu.hidden));
  document.addEventListener('focusin', e => { if (!e.target.closest('.feature-nav')) openTopics(false); });
  function openMenu(open) {
    menu.setAttribute('aria-expanded', open);
    nav.classList.toggle('open', open);
  }
  menu.addEventListener('click', () => openMenu(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (sub.contains(event.target)) return;
    openTopics(false);
    if (!menu.contains(event.target)) openMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !topicMenu.hidden) {
      openTopics(false);
      sub.focus();
      return;
    }
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      openMenu(false);
      menu.focus();
    }
  });

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Miniatura działa również jako zwykły odnośnik w podglądzie otwieranym z dysku.
  const movie = get('.movie-link');
  if (movie && location.protocol !== 'file:') movie.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const frame = document.createElement('iframe');
    const video = new URL(movie.href).searchParams.get('v');
    frame.title = 'Prezentacja Drive Planner';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.src = 'https://www.youtube-nocookie.com/embed/' + video + '?rel=0&autoplay=1';
    movie.replaceWith(frame);
    frame.focus();
  });

  if (get('.filters')) initFeatures();
  function initFeatures() {
    const filters = get('.filters');
    const categories = [...filters.querySelectorAll('button')];
    const modules = document.querySelectorAll('#modules article');
    const next = get('#next-category');
    function filterFeatures(category) {
      const index = categories.findIndex(button => button.dataset.category === category);
      const following = categories[(index+1) % categories.length];
      next.textContent = 'Dalej → ' + following.textContent;
      next.onclick = () => {
        following.click();
        following.focus({preventScroll:true});
        filters.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
      };
      next.hidden = false;
      categories.forEach(button => button.setAttribute('aria-pressed', button.dataset.category === category));
      let order = 0;
      for (const card of modules) {
        card.hidden = card.dataset.group !== category;
        if (!card.hidden) card.style.setProperty('--order', order++);
      }
    }
    categories.forEach(button => button.addEventListener('click', () => filterFeatures(button.dataset.category)));
    filterFeatures('plan');
    filters.hidden = false;

    for (const section of document.querySelectorAll('.scenarios')) {
      const details = section.querySelectorAll('details');
      const previews = section.querySelectorAll('figure');
      details.forEach((detail, i) => {
        detail.querySelector('summary').addEventListener('click', event => {
          event.preventDefault();
          details.forEach((item, j) => { item.open = j === i; });
          previews.forEach((item, j) => { item.hidden = j !== i; });
        });
      });
    }
  }
  if (get('#count')) initPricing();
  function initPricing() {
    const rows = [...get('#tiers').querySelectorAll('tr')];
    const pricing = rows.map(row => [Number(row.dataset.max), row.cells[0].textContent,
      row.dataset.net ? Number(row.dataset.net) : null]);
    const count = get('#count');
    const choices = rows.map((row, i) => {
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'price-tier';
      radio.value = i ? pricing[i - 1][0] + 1 : count.min;
      const label = pricing[i][1] + (i ? ' instruktorów' : ' instruktor');
      radio.setAttribute('aria-label', label + ', ' + row.cells[1].textContent + (pricing[i][2] ? ' netto miesięcznie' : ''));
      radio.setAttribute('aria-controls', 'count price');
      radio.addEventListener('change', () => {
        count.value = radio.value;
        calculate();
      });
      row.cells[0].prepend(radio);
      row.addEventListener('click', event => {
        if (event.target !== radio) radio.click();
      });
      return radio;
    });
    const widePricing = matchMedia('(min-width:861px)');
    get('.rates').open = widePricing.matches;
    widePricing.addEventListener('change', event => { get('.rates').open = event.matches; });

    const options = [...document.querySelectorAll('.module-option input')];
    const comparison = get('#comparison');
    const quantity = get('#quantity');
    const price = get('#price');
    let previousCount, previousTier;
    const motions = new Map();
    function animatePart(element, frames, duration, delay = 0) {
      if (reduced.matches || !element.animate) return;
      motions.get(element)?.cancel();
      const motion = element.animate(frames, {
        duration, delay, fill: 'backwards', easing: 'cubic-bezier(.16,.76,.22,1)'
      });
      motions.set(element, motion);
      motion.onfinish = () => {
        if (motions.get(element) === motion) motions.delete(element);
      };
    }
    reduced.addEventListener('change', () => {
      for (const motion of motions.values()) motion.cancel();
      motions.clear();
    });
    function animateCount(direction, entering = false) {
      animatePart(quantity, [
        {transform: 'translateY(' + direction * (entering ? 20 : 8) + 'px) scale(.86)', opacity: .48},
        {transform: 'translateY(0) scale(1.09)', opacity: 1, offset: .48},
        {transform: 'none', opacity: 1}
      ], entering ? 760 : 290, entering ? 100 : 0);
      if (entering) {
        animatePart(count, [
          {clipPath: 'inset(0 100% 0 0 round 12px)'},
          {clipPath: 'inset(0 0 0 0 round 12px)'}
        ], 820, 130);
      } else {
        motions.get(count)?.cancel();
      }
    }
    function animatePrice(direction, entering = false) {
      // Kwoty i opis progu od razu pokazują wynik, także przy szybkim przesuwaniu suwaka.
      const rise = [
        {transform: 'translateY(' + direction * (entering ? 22 : 10) + 'px)', opacity: .28},
        {transform: 'none', opacity: 1}
      ];
      animatePart(price, rise, entering ? 720 : 360, entering ? 140 : 0);
      const details = price.classList.contains('individual') ? [get('#custom')]
        : comparison.hidden ? get('#bill').children : comparison.children;
      Array.from(details).forEach((line, i) => {
        animatePart(line, rise, entering ? 560 : 300, entering ? 230 + i * 75 : 45 + i * 25);
      });
    }
    // Oba panele mogą wchodzić w kadr w różnych momentach na telefonie.
    if ('IntersectionObserver' in window) {
      const pricingObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.intersectionRatio < .5 || reduced.matches) continue;
          if (entry.target === quantity) animateCount(1, true);
          else animatePrice(1, true);
        }
      }, {threshold: .5, rootMargin: '-8% 0px -10% 0px'});
      pricingObserver.observe(quantity);
      pricingObserver.observe(price);
    }
    function calculate(optionsChanged = false) {
      const n = count.valueAsNumber;
      const tier = pricing.findIndex(([limit]) => n <= limit);
      const rate = pricing[tier][2];
      const last = n === Number(count.max);
      quantity.value = last ? n + '+' : String(n);
      count.setAttribute('aria-valuetext', last ? n + ' lub więcej' : String(n));
      get('#less').disabled = n <= Number(count.min);
      get('#more').disabled = n >= Number(count.max);
      count.style.setProperty('--pos', ((n - Number(count.min)) / (Number(count.max) - Number(count.min))) * 100 + '%');
      const direction = Math.sign(n - previousCount);
      previousCount = n;
      if (direction) animateCount(direction);
      if (!optionsChanged && tier === previousTier) return;
      const selected = drivePlannerPricing.modules.filter(item =>
        options.some(input => input.checked && input.value === item.id));
      const custom = rate === null;
      get('#price span').hidden = custom;
      get('#gross').hidden = custom;
      get('#bill').hidden = custom || selected.length > 0;
      comparison.hidden = custom || !selected.length;
      get('#custom').hidden = !custom;
      price.classList.toggle('individual', custom);
      if (custom) {
        get('#net').textContent = 'Wycena indywidualna';
        comparison.replaceChildren();
        for (const id of ['gross','band','vat','yearNet','yearGross']) get('#' + id).textContent = '';
      } else {
        const result = drivePlannerPricing.quote(rate, selected);
        for (const id of ['net','gross','vat','yearNet','yearGross']) get('#' + id).textContent = result[id];
        get('#band').textContent = pricing[tier][1] + (n === 1 ? ' instruktor' : ' instruktorów');
        comparison.innerHTML = result.comparison;
      }
      rows.forEach((row, i) => row.classList.toggle('selected', i === tier));
      choices[tier].checked = true;
      if (direction || optionsChanged) animatePrice(direction || 1);
      previousTier = tier;
    }
    get('#less').addEventListener('click', () => { count.stepDown(); calculate(); });
    get('#more').addEventListener('click', () => { count.stepUp(); calculate(); });
    count.addEventListener('input', () => calculate());
    options.forEach(input => input.addEventListener('change', () => calculate(true)));
    calculate();
  }
  function initReviews() {
    const track = get('.quotes');
    const viewport = get('.review-window');
    const toggle = get('#pause');
    const cards = [...track.children];
    for (const card of cards) {
      const copy = card.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      track.append(copy);
    }
    let paused = reduced.matches;
    let hovering = false, visible = false, position = 0, last = 0, frame;
    let step = 0;
    let move, timer;
    const single = matchMedia('(max-width:610px)');
    function draw() {
      const index = (position % cards.length + cards.length) % cards.length;
      track.style.transform = 'translate3d(' + -index * step + 'px,0,0)';
    }
    function tick(time) {
      frame = 0;
      if (move) {
        const t = Math.max(0, Math.min(1, (time - move.start) / move.duration));
        position = move.from + (move.to - move.from) * (1 - (1 - t) ** 3);
        if (t >= 1) move = null;
      } else if (!single.matches && last && step) {
        position += Math.min(time - last, 50) * .023 / step;
      }
      last = time;
      draw();
      schedule();
    }
    function schedule() {
      clearTimeout(timer);
      if (visible && (move || (!paused && !hovering && !single.matches))) {
        if (!frame) frame = requestAnimationFrame(tick);
        return;
      }
      cancelAnimationFrame(frame);
      frame = last = 0;
      if (visible && single.matches && !paused && !hovering) {
        timer = setTimeout(() => {
          move = {from:position,to:Math.round(position)+1,start:performance.now(),duration:820};
          schedule();
        }, 8400);
      }
    }
    function setPaused(value) {
      paused = value;
      toggle.setAttribute('aria-label', paused ? 'Wznów przewijanie opinii' : 'Zatrzymaj przewijanie opinii');
      toggle.querySelector('path').setAttribute('d', paused ? 'M5 2l12 8L5 18Z' : 'M5 3h3v14H5zM12 3h3v14h-3z');
      schedule();
    }
    function advance(direction) {
      setPaused(true);
      const target = Math.round(move?.to ?? position) + direction;
      if (reduced.matches) {
        position = target;
        draw();
      } else {
        move = {from:position,to:target,start:performance.now(),duration:420};
        schedule();
      }
    }
    single.addEventListener('change', () => {
      position = Math.round(position);
      move = null;
      draw();
      schedule();
    });
    new ResizeObserver(() => {
      step = cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
      draw();
    }).observe(viewport);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    }).observe(viewport);
    toggle.addEventListener('click', () => setPaused(!paused));
    reduced.addEventListener('change', () => setPaused(reduced.matches));
    document.querySelectorAll('[data-direction]').forEach(button => {
      button.addEventListener('click', () => advance(Number(button.dataset.direction)));
    });
    viewport.addEventListener('pointerenter', event => { hovering = event.pointerType === 'mouse'; schedule(); });
    viewport.addEventListener('pointerleave', () => { hovering = false; schedule(); });
    let touch;
    viewport.addEventListener('touchstart', event => { touch = event.touches[0]; }, {passive:true});
    viewport.addEventListener('touchend', event => {
      const end = event.changedTouches[0];
      const delta = touch.clientX - end.clientX;
      if (Math.abs(delta) > Math.max(36,Math.abs(touch.clientY - end.clientY))) advance(Math.sign(delta));
    });
    setPaused(paused);
  }
  if (get('.quotes')) initReviews();

  const moreFaq = get('#more-faq');
  if (moreFaq) {
    const extra = get('#extra-faq');
    function expand(expanded) {
      extra.hidden = !expanded;
      moreFaq.setAttribute('aria-expanded', expanded);
      moreFaq.textContent = expanded ? 'Zwiń listę pytań' : 'Pokaż wszystkie pytania';
    }
    expand(false);
    moreFaq.hidden = false;
    moreFaq.addEventListener('click', () => {
      expand(extra.hidden);
      const target = extra.hidden ? moreFaq : extra.querySelector('summary');
      target.focus({preventScroll:true});
      target.scrollIntoView({block:extra.hidden?'center':'start',behavior:reduced.matches?'instant':'smooth'});
    });
  }
  const screens = [
    ['grafik', 'Grafik jazd', 'Widok całego tygodnia w panelu szkoły'],
    ['filtry', 'Filtry grafiku', 'Grupowanie zajęć, zakres godzin i wybór instruktora, kursanta lub pojazdu'],
    ['przesuwanie', 'Zmiana terminu', 'Podgląd zmiany godziny i instruktora po przeciągnięciu jazdy'],
    ['seria', 'Serie lekcji', 'Powtarzanie jazd w wybrane dni i sprawdzanie kolizji przed zapisem'],
    ['tydzien', 'Plan instruktora', 'Zaplanowane jazdy i wolne terminy w kalendarzu instruktora'],
    ['flota', 'Grafik pojazdów', 'Jazdy i dostępność samochodów w kolumnach według pojazdu'],
    ['widoki', 'Na urządzeniach', 'Drive Planner na komputerze, tablecie i telefonie'],
    ['terminarz', 'Terminarz kursanta', 'Trzy wolne terminy i zaplanowana jazda w terminarzu kursanta'],
    ['rezerwacja', 'Rezerwacja jazdy', 'Kursant sprawdza godzinę, instruktora i pojazd przed rezerwacją'],
    ['przybycie', 'Potwierdzenie przybycia', 'Kursant potwierdza, że przyjdzie na jazdę'],
    ['dostepnosc', 'Dostępność', 'Kursant wskazuje, kiedy może jeździć'],
    ['podsumowanie', 'Moje kursy', 'Godziny jazd i rozliczenie kursu na telefonie'],
    ['kursanci', 'Kursanci', 'Lista kursantów i ich kursów'],
    ['kursy', 'Typy kursów', 'Konfiguracja oferty szkoły'],
    ['teoria', 'Zajęcia teoretyczne', 'Wybór uczestników wykładu w formularzu zajęć'],
    ['grupa', 'Zajęcia grupowe', 'Różny czas jazdy dla poszczególnych uczestników'],
    ['postep', 'Postępy', 'Ocena umiejętności kursanta w panelu szkoły'],
    ['karta', 'Karta kursanta', 'Uzupełniona karta kursanta z podpisami po zajęciach'],
    ['ekk', 'Brakujące podpisy', 'Sprawdzanie brakujących danych i podpisów przed zakończeniem szkolenia'],
    ['podpis', 'Potwierdzenie zajęć', 'Instruktor sprawdza dane jazdy i wpisuje przebieg przed potwierdzeniem'],
    ['ewidencja', 'Książka ewidencji', 'Pozycje w książce ewidencji osób szkolonych w przykładowej szkole'],
    ['wpis', 'Wpis do książki', 'Ręczny wpis do ewidencji bez zakładania konta kursanta'],
    ['raty', 'Wpłaty i raty', 'Historia wpłat kursanta i postęp w spłacie rat'],
    ['oplaty', 'Późne odwołania', 'Rozliczenie opłaty za późne odwołanie jazdy w płatnościach kursanta'],
    ['statystyki', 'Statystyki', 'Zestawienia dla właściciela szkoły'],
    ['raport', 'Raport godzin', 'Przykładowa karta pracy instruktora za wybrany okres'],
    ['komunikacja', 'Komunikacja', 'Wiadomości do kursantów i instruktorów'],
    ['powiadomienia', 'Powiadomienia', 'Wybór zdarzeń i kanałów powiadomień osobno dla kursanta, instruktora i biura'],
    ['biuro', 'Uprawnienia biura', 'Dostęp do podglądu i zmiany ustawień szkoły'],
    ['instruktorzy', 'Uprawnienia instruktorów', 'Szkoła wybiera, czy instruktor może dodawać kursantów i zapisywać ich na kurs'],
    ['jezyk', 'Język aplikacji', 'Zmiana języka i instalacja aplikacji na obsługiwanym urządzeniu'],
    ['pomoc', 'Samouczki', 'Pierwsza konfiguracja szkoły i samouczki w panelu pomocy'],
    ['krok', 'Pierwsza konfiguracja', 'Dodawanie instruktora z pomocą interaktywnego samouczka']
  ];
  // Ścieżka skryptu uwzględnia podkatalog repozytorium i poziom bieżącej podstrony.
  const assetRoot = typeof embedded === 'undefined' ? new URL('assets/', document.currentScript.src).href : '';
  function imageSource(key) {
    return typeof embedded === 'undefined' ? assetRoot + key + '.webp' : embedded[key];
  }
  const picker = get('.picker');
  const lightbox = get('#lightbox');
  const collections = [
    ['Grafik i rezerwacje', 'grafik filtry przesuwanie seria tydzien rezerwacja przybycie'],
    ['Kursanci i szkolenia', 'kursanci kursy teoria grupa postep'],
    ['Szkoła i flota', 'flota biuro instruktorzy komunikacja powiadomienia pomoc krok'],
    ['Dokumentacja', 'karta ekk podpis ewidencja wpis'],
    ['Finanse i raporty', 'raty oplaty statystyki raport'],
    ['Aplikacja mobilna', 'terminarz dostepnosc podsumowanie widoki jezyk']
  ];
  let slides, current = 0;
  function show(index) {
    current = (index + slides.length) % slides.length;
    const [key, title, caption] = slides[current];
    get('#slide').toggleAttribute('data-portrait', ['filtry','terminarz','rezerwacja','dostepnosc','podsumowanie','przybycie'].includes(key));
    const slide = get('#slide');
    const responsive = typeof embedded === 'undefined' && Object.hasOwn(slide.dataset,key);
    if (responsive) slide.srcset = assetRoot + key + '-720.webp 720w, ' + imageSource(key) + ' ' + slide.dataset[key] + 'w';
    else slide.removeAttribute('srcset');
    slide.src = imageSource(key);
    slide.alt = caption;
    if (!reduced.matches && get('#slide').animate) {
      get('#slide').animate([{opacity: .45, transform: 'scale(.98)'}, {opacity: 1, transform: 'none'}], {duration: 320, easing: 'ease-out'});
    }
    const counter = document.createElement('span');
    counter.textContent = (current + 1) + ' / ' + slides.length;
    get('#caption').replaceChildren(counter, ' ' + caption);
    Array.from(picker.children).forEach((button, i) => button.setAttribute('aria-pressed', i === current));
    if (picker.scrollHeight > picker.clientHeight) {
      const active = picker.children[current];
      picker.scrollTop = active.offsetTop - (picker.clientHeight - active.offsetHeight) / 2;
    }
    if (picker.scrollWidth > picker.clientWidth) {
      const active = picker.children[current];
      picker.scrollLeft = active.offsetLeft - (picker.clientWidth - active.offsetWidth) / 2;
    }
  }
  const zoom = get('#lightbox .zoom');
  const detailView = get('#lightbox .detail-view');
  function setZoom(full) {
    detailView.classList.toggle('full', full);
    zoom.setAttribute('aria-pressed', full);
    zoom.textContent = full ? '−' : '+';
    zoom.setAttribute('aria-label', full ? 'Dopasuj do ekranu' : 'Pokaż w pełnej rozdzielczości');
    detailView.scrollTo(0,0);
  }
  zoom.addEventListener('click', () => setZoom(!detailView.classList.contains('full')));
  function enlarge(key) {
    setZoom(false);
    const [, title, caption] = screens.find(([id]) => id === key);
    const img = lightbox.querySelector('img');
    img.src = imageSource(key);
    img.alt = caption;
    lightbox.querySelector('p').textContent = caption;
    lightbox.showModal();
  }
  if (picker) {
    const tabs = get('.gallery-tabs');
    function choose(index) {
      slides = collections[index][1].split(' ').map(key => screens.find(([id]) => id === key));
      Array.from(tabs.children).forEach((tab,i) => tab.setAttribute('aria-pressed', i === index));
      picker.replaceChildren(...slides.map(([, title], i) => {
        const button = document.createElement('button');
        button.textContent = title;
        button.addEventListener('click', () => show(i));
        return button;
      }));
      show(0);
    }
    collections.forEach(([label],i) => {
      const button = document.createElement('button');
      button.textContent = label;
      button.addEventListener('click', () => choose(i));
      tabs.append(button);
    });
    tabs.hidden = false;
    choose(0);
    const frame = get('.frame');
    let touch;
    frame.addEventListener('touchstart', e => {
      touch = e.touches.length === 1 ? e.touches[0] : null;
    }, {passive:true});
    frame.addEventListener('touchcancel', () => { touch = null; });
    frame.addEventListener('touchend', e => {
      if (!touch) return;
      const end = e.changedTouches[0];
      const dx = touch.clientX - end.clientX;
      const dy = touch.clientY - end.clientY;
      touch = null;
      if (Math.abs(dx) <= Math.max(38, Math.abs(dy)*1.3)) return;
      if (e.cancelable) e.preventDefault();
      show(current + Math.sign(dx));
    }, {passive:false});
    frame.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        show(current + (e.key === 'ArrowLeft' ? -1 : 1));
      }
    });
  }
  document.querySelectorAll('[data-change]').forEach(button => {
    button.addEventListener('click', () => show(current + Number(button.dataset.change)));
  });
  document.querySelectorAll('[data-shot]').forEach(button => {
    button.addEventListener('click', () => enlarge(button.dataset.shot));
  });
  get('.frame')?.addEventListener('click', () => enlarge(slides[current][0]));
  get('#lightbox .close').addEventListener('click', () => lightbox.close());
  lightbox.addEventListener('click', event => {
    if (event.target === lightbox) lightbox.close();
  });
  const progress = get('.reading-progress');
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  for (const link of nav.querySelectorAll('a[href]:not([href^="#"])')) {
    if (link.href === location.href.split('#')[0]) link.setAttribute('aria-current','page');
  }
  const targets = links.map(a => get(a.hash));
  let scheduled = false;
  function paintProgress() {
    scheduled = false;
    const length = document.documentElement.scrollHeight - innerHeight;
    const ratio = length > 0 ? Math.min(1, Math.max(0, scrollY / length)) : 0;
    progress.style.transform = 'scaleX(' + ratio + ')';
    const currentSection = targets.findLastIndex(section => section.getBoundingClientRect().top <= innerHeight * .42);
    links.forEach((item, i) => {
      if (currentSection === i) item.setAttribute('aria-current','location');
      else item.removeAttribute('aria-current');
    });
  }
  function scheduleProgress() {
    if (!scheduled) requestAnimationFrame(paintProgress);
    scheduled = true;
  }
  window.addEventListener('scroll', scheduleProgress, {passive:true});
  window.addEventListener('resize', scheduleProgress);
  paintProgress();

  if ('IntersectionObserver' in window && !reduced.matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    }, {rootMargin:'0px 0px -6% 0px'});
    document.querySelectorAll('.heading, .filters, #modules, .split > *, .gallery-body, .review-window, .together, .calc, .steps li, #dp-contact, .faq details').forEach(element => {
      element.classList.add('reveal');
      observer.observe(element);
    });
    const stats = [...document.querySelectorAll('.numbers b')].slice(0,2);
    const countObserver = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      countObserver.disconnect();
      const formatter = new Intl.NumberFormat('pl-PL', {useGrouping:'always'});
      for (const stat of stats) {
        const finalLabel = stat.textContent;
        const max = Number(finalLabel.replace(/\D/g,''));
        const start = performance.now();
        function frame(time) {
          const t = Math.max(0,(time - start) / 1150);
          if (t >= 1 || reduced.matches) {
            stat.textContent = finalLabel;
            return;
          }
          stat.textContent = formatter.format(Math.floor(max * (1 - (1-t)**3))) + '+';
          requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      }
    });
    if (stats.length) countObserver.observe(get('.numbers'));
  }
})();
