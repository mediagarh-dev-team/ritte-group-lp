(() => {
    'use strict';
    if (window.__riteeLoaded) return;   // file do baar load ho to double submit na ho
    window.__riteeLoaded = true;

    /* ========== CONFIG ========== */
    const SCROLL_LIMIT = 60;    // desktop: itne px scroll par form close ho jayega

    /* ---- CRM API (commented out — Google Sheet se connect hai abhi) ----
    const API_URL      = 'https://ritcrm.bloombyte.io/api/enquiry/create_application/';
    const API_KEY      = 'CRMAdmin';
    const SECRET_KEY   = '7#Ea92HR7t34Y15*9#2%62s';
    const THANK_YOU_URL = './thank-you/';
    -------------------------------------------------------------------- */

    /* ---- Google Sheet config ---- */
    const SHEET_URL = 'https://script.google.com/macros/s/AKfycbzbSuKN5XGpC7wGILnf8D5xQOnmaMbIXAZFrtt8QiBFtEo7LMtVqeKrCzbd7PAT4JFhiA/exec';

    const $ = selector => document.querySelector(selector);
    const $$ = selector => document.querySelectorAll(selector);
    const desktop = matchMedia('(min-width: 992px)');
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ========== UTM (CRM ke liye tha — commented out) ==========
    const UTM_MAP = { UTMSource: 'utm_source', UTMMedium: 'utm_medium', UTMCampaign: 'utm_campaign', UTMGCLID: 'gclid' };
    const params = new URLSearchParams(location.search);
    let utm = {};
    try { utm = JSON.parse(sessionStorage.getItem('utm')) || {}; } catch { }
    if (Object.values(UTM_MAP).some(p => params.has(p))) {
        utm = {};
        Object.entries(UTM_MAP).forEach(([key, p]) => { utm[key] = params.get(p) || ''; });
        try { sessionStorage.setItem('utm', JSON.stringify(utm)); } catch { }
    }
    ============================================================ */

    /* ========== FORM PANEL ========== */
    const panel = $('#enquiryPanel');
    const tab = $('#formTab');
    const form = $('#enquiryForm');
    const status = $('#formStatus');
    const course = form.elements.courseID;

    let open = false;
    let manualClose = false;
    let leftHeroOnce = false;
    let lastScrollY = window.scrollY;
    let ignoreScrollUntil = 0;

    const isInHero = () => window.scrollY <= SCROLL_LIMIT;

    function render() {
        const show = open && desktop.matches;
        panel.classList.toggle('is-open', show);
        panel.inert = desktop.matches && !open;
        tab.setAttribute('aria-expanded', String(show));
    }

    function setOpen(value, { manual = false } = {}) {
        if (!value && panel.contains(document.activeElement)) document.activeElement.blur();
        open = value;
        if (manual) {
            manualClose = !value;
            if (value) {
                leftHeroOnce = false;
                lastScrollY = window.scrollY;
                ignoreScrollUntil = performance.now() + 250;
            }
        }
        render();
    }

    function onScroll() {
        if (!desktop.matches) return;
        const currentY = window.scrollY;
        const deltaY = Math.abs(currentY - lastScrollY);
        lastScrollY = currentY;
        if (performance.now() < ignoreScrollUntil) return;

        if (!isInHero()) {
            leftHeroOnce = true;
            if (open) setOpen(false);
            return;
        }
        if (open && deltaY > 2 && !manualClose) {
            setOpen(false);
            return;
        }
        if (leftHeroOnce) {
            manualClose = false;
            leftHeroOnce = false;
            if (!open) setOpen(true);
        } else if (!manualClose && !open) {
            setOpen(true);
        }
    }

    tab.addEventListener('click', () => setOpen(!open, { manual: true }));
    $('#formClose').addEventListener('click', () => setOpen(false, { manual: true }));
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && open) setOpen(false, { manual: true });
    });
    window.addEventListener('scroll', onScroll, { passive: true });
    desktop.addEventListener('change', () => {
        lastScrollY = window.scrollY;
        render();
        onScroll();
    });

    if (desktop.matches && isInHero()) open = true;
    render();
    setTimeout(() => {
        lastScrollY = window.scrollY;
        onScroll();
    }, 700);

    // CTA buttons aur branch cards
    document.addEventListener('click', e => {
        const trigger = e.target.closest('[data-open-form], [data-branch]');
        if (!trigger) return;
        e.preventDefault();
        if (trigger.dataset.branch) {
            const programme = form.elements.programme;
            if (programme) {
                const match = [...programme.options].find(o => o.textContent.trim().includes(trigger.dataset.branch));
                programme.value = match ? match.value : '';
            }
        }
        if (desktop.matches) {
            setOpen(true, { manual: true });
            form.elements.name.focus({ preventScroll: true });
        } else {
            panel.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
        }
    });

    /* ========== SUBMIT ========== */
    if (form.elements.phone) {
        form.elements.phone.addEventListener('input', e => {
            e.target.value = e.target.value.replace(/\D/g, '');
        });
    }

    /* ---- CRM submit (commented out) ----
    form.elements.mobileNumber.addEventListener('input', e => {
        e.target.value = e.target.value.replace(/\D/g, '');
    });
    ---- END CRM submit ---- */

    let sending = false;
    form.addEventListener('submit', async e => {
        e.preventDefault();
        if (sending) return;
        status.textContent = '';
        ['name', 'email'].forEach(n => { if (form.elements[n]) form.elements[n].value = form.elements[n].value.trim(); });
        form.classList.add('was-validated');
        if (!form.checkValidity()) return;

        const { website, ...fields } = Object.fromEntries(new FormData(form));
        if (website) return;   // spam bot

        const button = form.querySelector('[type="submit"]');
        sending = true;
        button.disabled = true;
        status.textContent = 'Submitting...';

        const payload = {
            name: fields.name || '',
            phone: fields.phone || '',
            email: fields.email || '',
            city: fields.city || '',
            course: fields.course || 'B.Tech',
            programme: fields.programme || '',
            pageUrl: window.location.href,
            date: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
            leadType: 'btech',
        };

        /* ---- CRM fetch (commented out) ----
        const data = {
            ...fields,
            courseID: Number(fields.courseID),
            stateID: Number(fields.stateID),
            country: 'INDIA', countryCode: '91', leadSourceID: 5,
            UTMSource: '', UTMMedium: '', UTMCampaign: '', UTMGCLID: '',
            ...utm
        };
        const body = { apiKey: API_KEY, secretKey: SECRET_KEY, ...data };
        const response = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message);
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push({ event: 'enquiry_submitted', courseID: data.courseID });
        const query = new URLSearchParams({ name: data.name, phone: data.mobileNumber, email: data.emailID });
        location.assign(`${THANK_YOU_URL}?${query}`);
        ---- END CRM fetch ---- */

        try {
            fetch(SHEET_URL, {
                method: 'POST',
                mode: 'no-cors',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            form.reset();
            form.classList.remove('was-validated');
            window.location.href =
                'https://admission.riteegroup.in/thank-you' +
                '?name=' + encodeURIComponent(payload.name) +
                '&phone=' + encodeURIComponent(payload.phone) +
                '&email=' + encodeURIComponent(payload.email);
        } catch (err) {
            console.error('[Enquiry] fail:', err);
            status.textContent = 'Could not submit. Please try again or call us.';
        } finally {
            sending = false;
            button.disabled = false;
        }
    });

    /* ========== SWIPER ========== */
    if (window.Swiper) {
        const autoplay = options => (reduceMotion ? false : { disableOnInteraction: false, ...options });
        [['.tickerSwiper', 4000, 20, 32], ['.logoSwiper', 3000, 10, 16], ['.gallerySwiper', 6000, 10, 16]]
            .forEach(([selector, speed, gap, desktopGap]) => {
                $$(selector).forEach(el => {
                    const track = el.querySelector('.swiper-wrapper');
                    track.innerHTML = track.innerHTML.repeat(3);
                    new Swiper(el, {
                        slidesPerView: 'auto',
                        spaceBetween: gap,
                        breakpoints: { 992: { spaceBetween: desktopGap } },
                        loop: true,
                        speed,
                        allowTouchMove: false,
                        autoplay: autoplay({ delay: 0, reverseDirection: el.hasAttribute('data-reverse') })
                    });
                });
            });

        new Swiper('.testiSwiper', {
            slidesPerView: 'auto',
            centeredSlides: true,
            loop: true,
            initialSlide: 1,
            speed: 700,
            spaceBetween: 12,
            breakpoints: { 992: { spaceBetween: 24 } },
            grabCursor: true,
            navigation: { prevEl: '.testi-prev', nextEl: '.testi-next' },
            autoplay: autoplay({ delay: 4000, pauseOnMouseEnter: true })
        });
    }

    /* ========== SCROLL ANIMATION + COUNT UP ========== */
    if (reduceMotion || !('IntersectionObserver' in window)) return;

    function countUp(el) {
        const end = Number(el.dataset.count);
        const start = performance.now();
        const tick = now => {
            const progress = Math.min((now - start) / 1500, 1);
            el.textContent = Math.round(end * progress);
            if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    }

    const observer = new IntersectionObserver(entries => {
        entries.filter(entry => entry.isIntersecting).forEach(({ target }, index) => {
            observer.unobserve(target);
            if (target.dataset.count) return countUp(target);
            const delay = Math.min(index, 5) * 100;
            target.style.transitionDelay = `${delay}ms`;
            target.classList.add('in');
            setTimeout(() => {
                target.classList.remove('will-anim', 'in');
                target.style.transitionDelay = '';
            }, delay + 1200);
        });
    }, { rootMargin: '0px 0px -8% 0px' });

    $$('[data-anim]').forEach(el => {
        el.classList.add('will-anim');
        observer.observe(el);
    });
    $$('[data-count]').forEach(el => observer.observe(el));
})();