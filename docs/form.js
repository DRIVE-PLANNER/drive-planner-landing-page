// Makieta lokalna. Żadne zgłoszenie nie opuszcza strony.
(() => {
    const root = document.getElementById('dp-contact');
    if (!root) return;

    const shapes = {
        list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5"/>',
        search: '<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
        social: '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/>',
        people: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a7 6 0 0 1 14 0v1M16 4a4 4 0 0 1 0 8m2 3q4 1 4 6"/>',
        chat: '<path d="M21 13a5 5 0 0 1-5 5H9l-6 4V8a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5Z"/><path d="M8 11h.2M12 11h.2M16 11h.2"/>',
        trial: '<rect x="3" y="4" width="18" height="13" rx="1.5"/><path d="M1 20h22"/>',
        demo: '<path d="M5 3.5v17a.7.7 0 0 0 1 .6L20.5 13a1.1 1.1 0 0 0 0-2L6 2.9a.7.7 0 0 0-1 .6Z"/>',
        check: '<path d="m5 12 4 4 10-10"/>',
        close: '<path d="m6 6 12 12M18 6 6 18"/>',
        board: '<path d="M2 4h20M4 4v13h16V4M12 17v2l-4 3m4-3 4 3"/>',
        edit: '<path d="M20 9V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6M7 8h8M7 12h4m2 9 1-4 6-6 3 3-6 6Z"/>',
        school: '<path d="M2 21h20M4 21V8l8-5 8 5v13M9 10h1m4 0h1m-6 4h1m4 0h1m-5 7v-4h4v4"/>',
        nip: '<rect x="2" y="4" width="20" height="16" rx="2"/><circle cx="8" cy="10" r="2"/><path d="M5 16q3-5 6 0m3-6h5m-5 4h4"/>',
        address: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
        email: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m3 6 9 7 9-7"/>',
        phone: '<path d="M5 3h4l2 5-3 3c1 2 3 4 5 5l3-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2Z"/>',
    };
    const icon = key => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[key]}</svg>`;
    const required = '<span class="df-star" aria-hidden="true">*</span>';
    const field = (name, title, placeholder, options = '', layout = '') => `
        <label class="df-field ${layout}">
            <span>${title}${name === 'referral_school' ? ' <small>(opcjonalnie)</small>' : required}</span>
            <span class="df-input">${icon(name === 'referral_school' ? 'school' : name)}
                <input name="${name}" placeholder="${placeholder}" ${options} ${name !== 'referral_school' ? 'required' : ''}>
            </span>
            ${name === 'nip' ? '<small class="df-hint">NIP pozwala nam zweryfikować dane Twojej szkoły jazdy.</small>' : ''}
        </label>`;
    const choice = (value, label) => `
        <label class="df-choice">
            <input type="radio" name="path" value="${value}" ${value === 'demo' ? 'checked' : ''}>
            <span>${icon(value)} ${label} <i>${icon('check')}</i></span>
        </label>`;
    const template = `
        <form class="df-form" method="dialog" autocomplete="off">
            <div class="df-choices" role="radiogroup" aria-label="Jak chcesz rozpocząć?">
                ${choice('demo', 'Prezentacja systemu')}
                ${choice('trial', 'Konto testowe (30 dni)')}
            </div>
            <p class="df-info"></p>
            <div class="df-fields">
                ${field('school', 'Nazwa szkoły', 'Wpisz nazwę OSK', 'autocomplete="organization"', 'df-wide')}
                ${field('nip', 'NIP', 'Wpisz 10-cyfrowy NIP', 'inputmode="numeric" pattern="[0-9]{10}" maxlength="10" title="Wpisz 10 cyfr."')}
                ${field('address', 'Adres szkoły', 'Ulica, nr, kod i miasto')}
                ${field('email', 'Adres e-mail', 'Wpisz adres e-mail', 'type="email" autocomplete="email"')}
                ${field('phone', 'Numer telefonu', 'Wpisz numer telefonu', 'type="tel" autocomplete="tel"')}
                <label class="df-field df-wide">
                    <span>Skąd o nas wiesz? <small>(opcjonalnie)</small></span>
                    <select name="source" class="df-source">
                        <button type="button"><selectedcontent></selectedcontent></button>
                        <option value="">${icon('list')}Wybierz z listy</option>
                        <option value="Google">${icon('search')}Google</option>
                        <option value="Facebook lub Instagram">${icon('social')}Facebook lub Instagram</option>
                        <option value="Polecenie">${icon('people')}Polecenie</option>
                        <option value="Inne">${icon('chat')}Inne</option>
                    </select>
                </label>
                ${field('referral_school', 'Szkoła polecająca', 'Wpisz nazwę szkoły polecającej', '', 'df-wide')}
            </div>
            <label class="df-consent">
                <input name="consent" type="checkbox" required>
                <span><span class="df-purpose"></span> Więcej w <a target="_blank" rel="noopener noreferrer"
                    href="https://start.drive-planner.pl/polityka-prywatnosci/">polityce prywatności</a>.${required}</span>
            </label>
            <button type="submit" class="df-submit app-btn app-btn-primary"></button>
            <p class="df-status" role="status"></p>
        </form>`;
    root.classList.add('df-surface');
    root.innerHTML = `
        <div class="df-intro">
            <span class="df-tag">${icon('board')} Bezpłatny start</span>
            <h2>Zacznij z Drive Planner</h2>
            <ul>
                <li>${icon('check')}Bezpłatna prezentacja systemu</li>
                <li>${icon('check')}Omówienie potrzeb Twojego OSK</li>
                <li>${icon('check')}Darmowe konto testowe na 30 dni</li>
                <li>${icon('check')}Pełny dostęp do funkcji i pomoc we wdrożeniu</li>
            </ul>
        </div>
        <div class="df-main">
            <h3>${icon('edit')} Wybierz, jak chcesz rozpocząć</h3>
            ${template}
        </div>`;

    const popup = document.createElement('dialog');
    popup.className = 'df-dialog df-surface';
    popup.setAttribute('aria-labelledby', 'df-title');
    popup.innerHTML = `
        <div class="df-top">
            <button type="button" class="df-close" aria-label="Zamknij formularz">${icon('close')}</button>
            <h2 id="df-title" tabindex="-1" autofocus>Zacznij z Drive Planner</h2>
        </div>
        ${template}`;
    document.body.append(popup);
    const forms = [root.querySelector('form'), popup.querySelector('form')];

    function showField(control, visible) {
        control.disabled = !visible;
        control.closest('label').hidden = !visible;
    }

    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    function selectPath(path, activeForm) {
        const trial = path === 'trial';
        for (const form of forms) {
            const fields = form.elements;
            const animate = form === activeForm && !reducedMotion.matches && !!form.animate;
            const optionalFields = form.querySelectorAll('.df-field:has([name="nip"],[name="address"])');
            const fieldsGrid = form.querySelector('.df-fields');
            const before = animate ? fieldsGrid.getBoundingClientRect().height : 0;
            if (animate) fieldsGrid.getAnimations().forEach(animation => animation.cancel());
            if (path !== fields.path.value) fields.consent.checked = false;
            fields.path.value = path;
            showField(fields.nip, trial);
            showField(fields.address, trial);
            form.querySelector('.df-info').textContent = trial
                ? 'Pełny dostęp do funkcji przez 30 dni. Link do aktywacji konta wyślemy Ci e-mailem.'
                : 'Skontaktujemy się z Tobą, żeby ustalić termin bezpłatnej prezentacji online.';
            form.querySelector('.df-purpose').textContent = trial
                ? 'Wyrażam zgodę na kontakt w celu przygotowania konta testowego w Drive Planner.'
                : 'Wyrażam zgodę na kontakt w celu umówienia prezentacji Drive Planner.';
            form.querySelector('.df-submit').textContent = trial ? 'Zamów konto testowe' : 'Umów prezentację';
            form.querySelector('.df-status').textContent = '';
            if (animate) {
                const timing = {duration: 340, easing: 'cubic-bezier(.22,.75,.22,1)'};
                const after = fieldsGrid.getBoundingClientRect().height;
                fieldsGrid.animate([
                    {height: before + 'px', overflow: 'clip'},
                    {height: after + 'px', overflow: 'clip'}
                ], timing);
                const enter = [{opacity: .3, transform: 'translateY(-5px)'}, {opacity: 1, transform: 'none'}];
                if (trial) optionalFields.forEach(field => field.animate(enter, timing));
                for (const element of form.querySelectorAll('.df-info, .df-purpose, .df-submit')) {
                    element.animate([{opacity: .45}, {opacity: 1}], timing);
                }
                form.querySelector('.df-choice input:checked + span i').animate([
                    {transform: 'scale(.5)'}, {transform: 'scale(1.12)', offset: .62}, {transform: 'scale(1)'}
                ], timing);
            }
        }
    }

    function validate(field) {
        field.setCustomValidity('');
        const value = field.value.trim();
        if (field.required && !value) field.setCustomValidity('Uzupełnij to pole.');
        else if (field.name === 'phone' && !/^\+?[0-9]{7,15}$/.test(value.replace(/[\s()-]/g, '')))
            field.setCustomValidity('Podaj poprawny numer telefonu.');
        else if (field.name === 'nip' && field.validity.patternMismatch)
            field.setCustomValidity('NIP powinien składać się z 10 cyfr.');
        else if (field.name === 'email' && field.validity.typeMismatch)
            field.setCustomValidity('Podaj poprawny adres e-mail.');
    }

    for (const form of forms) {
        showField(form.elements.referral_school, false);
        form.addEventListener('input', ({target}) => {
            if (target.name === 'path') {
                forms.forEach(f => f.elements.consent.checked = false);
                selectPath(target.value, form);
                return;
            }
            for (const f of forms) {
                f.querySelector('.df-status').textContent = '';
                const field = f.elements[target.name];
                if (field.type === 'checkbox') field.checked = target.checked;
                else {
                    if (field !== target) field.value = target.value;
                    validate(field);
                }
                if (target.name === 'source') showField(f.elements.referral_school, target.value === 'Polecenie');
            }
        });
        form.addEventListener('submit', event => {
            event.preventDefault();
            const status = form.querySelector('.df-status');
            status.textContent = 'Formularz wypełniony poprawnie. To podgląd lokalny, zgłoszenie nie zostało wysłane.';
            status.scrollIntoView({block: 'nearest'});
        });
    }
    selectPath('demo');
    const storageKey = 'dp-preview:contact-shown';
    const opening = document.querySelector('.opening');
    let shown = false;
    try { shown = sessionStorage.getItem(storageKey) === '1'; } catch {}
    function showContact(path) {
        shown = true;
        try { sessionStorage.setItem(storageKey, '1'); } catch {}
        selectPath(path);
        popup.showModal();
        popup.scrollTop = 0;
    }
    // Raz na sesję po minięciu sekcji z filmem. Przejście do kotwicy nie przerywa czytania.
    const fromTop = () => !location.hash || location.hash === '#top';
    if (opening && !shown && fromTop() && scrollY < 10) {
        const mast = document.querySelector('.mast');
        let previous = opening.getBoundingClientRect().bottom;
        function checkOpening() {
            const bottom = opening.getBoundingClientRect().bottom;
            const edge = mast.offsetHeight + 1;
            if (previous > edge && bottom <= edge) {
                window.removeEventListener('scroll', checkOpening);
                if (!shown && !document.querySelector('dialog[open]') && fromTop()) showContact('demo');
            }
            previous = bottom;
        }
        window.addEventListener('scroll', checkOpening, {passive:true});
    }
    document.addEventListener('click', event => {
        const trigger = event.target.closest('[data-start="trial"], [data-start="demo"]');
        if (!trigger) return;
        event.preventDefault();
        showContact(trigger.dataset.start);
    });
    popup.querySelector('.df-close').addEventListener('click', () => popup.close());
    popup.addEventListener('click', event => {
        if (event.target !== popup) return;
        const bounds = popup.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom) popup.close();
    });
})();
