(() => {
    'use strict';

    const FORM_ENDPOINT = '';   // apna CRM / PHP / API URL yahan daalein
    const SCROLL_LIMIT = 60;    // desktop: itne px scroll par form close ho jayega

    const $ = selector => document.querySelector(selector);
    const $$ = selector => document.querySelectorAll(selector);
    const desktop = matchMedia('(min-width: 992px)');
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ========== ENQUIRY FORM ========== */
    const panel = $('#enquiryPanel');
    const tab = $('#formTab');
    const form = $('#enquiryForm');
    const status = $('#formStatus');
    const branch = form.elements.branch;

    let open = false;
    let manualClose = false;    // user ne #formClose / Escape se band kiya ho
    let leftHeroOnce = false;   // hero se bahar jaakar wapas aane par reset ke liye
    let lastScrollY = window.scrollY;
    let ignoreScrollUntil = 0;

    // cards wali branches hi dropdown me
    // $$('.branch-btn').forEach(btn => branch.add(new Option(btn.dataset.branch)));

    function isInHero() {
        return window.scrollY <= SCROLL_LIMIT;
    }

    function render() {
        const show = open && desktop.matches;
        panel.classList.toggle('is-open', show);
        panel.inert = desktop.matches && !open;   // mobile par form hamesha page me
        tab.setAttribute('aria-expanded', String(show));
    }

    function setOpen(value, { manual = false } = {}) {
        if (!value && panel.contains(document.activeElement)) {
            document.activeElement.blur();
        }
        open = value;

        if (manual) {
            manualClose = !value;
            if (value) {
                leftHeroOnce = false;
                lastScrollY = window.scrollY;
                // button click / focus ke waqt browser ke auto-scroll se turant band na ho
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

        const atHero = isInHero();

        // Kisi bhi button se open hua ho ya hero ke bahar ho: scroll hote hi close
        if (!atHero) {
            leftHeroOnce = true;
            if (open) setOpen(false);
            return;
        }

        // Hero section ke andar: agar user ne actual scroll kiya hai aur form khula hai, to close
        if (open && deltaY > 2 && !manualClose) {
            setOpen(false);
            return;
        }

        // Hero section mein bahar se wapas aaye: manual close reset karke open karo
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

    // Initial state: desktop hero par open
    if (desktop.matches && isInHero()) {
        open = true;
    }
    render();
    setTimeout(() => {
        lastScrollY = window.scrollY;
        onScroll();
    }, 700);

    // Explore Programmes, Book a Campus Visit, Apply for this branch, Counsellor
    document.addEventListener('click', e => {
        const trigger = e.target.closest('[data-open-form], [data-branch]');
        if (!trigger) return;
        e.preventDefault();
        if (trigger.dataset.branch) branch.value = trigger.dataset.branch;

        if (desktop.matches) {
            setOpen(true, { manual: true });
            form.elements.name.focus({ preventScroll: true });
        } else {
            panel.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
        }
    });

    // form.elements.mobile.addEventListener('input', e => {
    //     e.target.value = e.target.value.replace(/\D/g, '');
    // });

    form.addEventListener('submit', async e => {
        e.preventDefault();
        status.textContent = '';
        form.classList.add('was-validated');
        if (!form.checkValidity()) return;

        if (!FORM_ENDPOINT) {
            status.textContent = 'Online enquiry is not available yet. Please call us.';
            return;
        }

        const button = form.querySelector('[type="submit"]');
        button.disabled = true;
        try {
            const response = await fetch(FORM_ENDPOINT, { method: 'POST', body: new FormData(form) });
            if (!response.ok) throw new Error(response.status);
            form.reset();
            form.classList.remove('was-validated');
            status.textContent = 'Thank you! We will contact you soon.';
        } catch {
            status.textContent = 'Something went wrong. Please try again.';
        } finally {
            button.disabled = false;
        }
    });

    /* ========== SWIPER ========== */
    if (window.Swiper) {
        const autoplay = options => (reduceMotion ? false : { disableOnInteraction: false, ...options });

        // lagatar chalne wale marquee: [selector, speed, mobile gap, desktop gap]
        [['.tickerSwiper', 4000, 20, 32], ['.logoSwiper', 3000, 10, 16], ['.gallerySwiper', 6000, 10, 16]]
            .forEach(([selector, speed, gap, desktopGap]) => {
                $$(selector).forEach(el => {
                    const track = el.querySelector('.swiper-wrapper');
                    track.innerHTML = track.innerHTML.repeat(3);   // loop me gap na aaye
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

            const delay = Math.min(index, 5) * 100;   // ek saath dikhne wale ek-ek karke
            target.style.transitionDelay = `${delay}ms`;
            target.classList.add('in');

            // animation ke baad class hata do, taaki hover effects apne aap chalein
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
