(() => {
    const root = document.documentElement;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const $ = (selector) => document.querySelector(selector);
    const $$ = (selector) => [...document.querySelectorAll(selector)];

    /* ---------- Header: background, mobile menu, active link ---------- */
    const nav = $('.nav');
    const links = $$('.nav a');
    const menuBtn = $('.menu-btn');

    const onScroll = () => root.classList.toggle('scrolled', scrollY > 24);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const setMenu = (open) => {
        root.classList.toggle('menu-open', open);
        menuBtn.setAttribute('aria-expanded', open);
    };
    menuBtn.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
    nav.addEventListener('click', (e) => e.target.closest('a') && setMenu(false));
    addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && root.classList.contains('menu-open')) {
            setMenu(false);
            menuBtn.focus();
        }
    });
    matchMedia('(max-width: 50rem)').addEventListener('change', () => setMenu(false));

    const placeMark = () => {
        const link = $('.nav a[aria-current]');
        if (!link) return nav.style.setProperty('--w', 0);
        nav.style.setProperty('--x', `${link.offsetLeft}px`);
        nav.style.setProperty('--w', link.offsetWidth);
    };
    const spy = new IntersectionObserver((entries) => {
        entries.filter((e) => e.isIntersecting).forEach((e) => {
            links.forEach((a) => {
                if (a.hash === `#${e.target.id}`) a.setAttribute('aria-current', 'true');
                else a.removeAttribute('aria-current');
            });
            placeMark();
        });
    }, { rootMargin: '-45% 0px -55%' });
    $$('[data-section]').forEach((s) => spy.observe(s));

    /* ---------- One-time reveals (skill meters, certification drawings) ---------- */
    const reveal = new IntersectionObserver((entries) => {
        entries.filter((e) => e.isIntersecting).forEach((e) => {
            e.target.classList.add('in');
            reveal.unobserve(e.target);
        });
    }, { threshold: 0.25 });
    $$('[data-reveal]').forEach((el) => reveal.observe(el));

    /* ---------- Quotes: words light up while scrolling ---------- */
    $$('[data-words]').forEach((p) => {
        const words = p.textContent.trim().split(/\s+/);
        p.replaceChildren(...words.flatMap((word, i) => {
            const span = document.createElement('span');
            span.textContent = word;
            span.style.setProperty('--p', (i / words.length).toFixed(3));
            return [span, ' '];
        }));
    });

    /* ---------- Name: letters gain weight near the pointer ---------- */
    const name = $('.name');
    const fullName = name.textContent.trim();
    const letters = [];
    name.setAttribute('aria-label', fullName);
    name.replaceChildren(...fullName.split(' ').flatMap((word) => {
        const line = document.createElement('span');
        line.className = 'name-line';
        line.setAttribute('aria-hidden', 'true');
        for (const char of word) {
            const span = document.createElement('span');
            span.textContent = char;
            span.style.setProperty('--i', letters.length);
            letters.push({ span, weight: 600, target: 600 });
            line.append(span);
        }
        return [line, ' '];
    }));

    if (!calm && matchMedia('(hover: hover)').matches) {
        const hero = $('.hero');
        let frame = 0;

        const settle = () => {
            let moving = false;
            letters.forEach((l) => {
                l.weight += (l.target - l.weight) * 0.14;
                if (Math.abs(l.target - l.weight) > 1) moving = true;
                else l.weight = l.target;
                l.span.style.setProperty('--fw', Math.round(l.weight));
            });
            frame = moving ? requestAnimationFrame(settle) : 0;
        };
        const wake = () => { frame ||= requestAnimationFrame(settle); };

        hero.addEventListener('pointermove', (e) => {
            const reach = name.offsetHeight;
            letters.forEach((l) => {
                const r = l.span.getBoundingClientRect();
                const distance = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
                const near = Math.max(0, 1 - distance / reach);
                // Far letters thin out only while the pointer is close to the name.
                l.near = near;
            });
            const peak = Math.max(...letters.map((l) => l.near));
            letters.forEach((l) => { l.target = 600 + peak * (l.near * 650 - 350); });
            wake();
        });
        hero.addEventListener('pointerleave', () => {
            letters.forEach((l) => { l.target = 600; });
            wake();
        });
    }

    /* ---------- Typed roles ---------- */
    const typing = $('.typing');
    const roles = ['Cloud Engineer', 'DevOps Engineer', 'Fun Guy :)'];
    if (!calm) {
        const wait = (ms) => new Promise((done) => setTimeout(done, ms));
        (async () => {
            typing.textContent = '';
            await wait(900);
            for (let i = 0; ; i = (i + 1) % roles.length) {
                for (let n = 1; n <= roles[i].length; n++) {
                    typing.textContent = roles[i].slice(0, n);
                    await wait(70);
                }
                await wait(2200);
                for (let n = roles[i].length; n >= 0; n--) {
                    typing.textContent = roles[i].slice(0, n);
                    await wait(30);
                }
                await wait(250);
            }
        })();
    }

    /* ---------- Circuit traces routed from the portrait ---------- */
    const hero = $('.hero');
    const chip = $('.chip');
    const svg = $('.traces');
    const SVG_NS = 'http://www.w3.org/2000/svg';

    const make = (tag, attrs, vars = {}) => {
        const el = document.createElementNS(SVG_NS, tag);
        Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
        Object.entries(vars).forEach(([k, v]) => el.style.setProperty(k, v));
        return el;
    };

    // Returns [path, viaPoint | null] pairs. Corners are cut at 45°, like on a PCB.
    const route = () => {
        const box = hero.getBoundingClientRect();
        const c = chip.getBoundingClientRect();
        const W = box.width;
        const H = box.height;
        const L = c.left - box.left, R = L + c.width;
        const T = c.top - box.top, B = T + c.height;
        const stacked = matchMedia('(max-width: 50rem)').matches;

        const pins = stacked ? 7 : 11;            // odd, so each side has a middle pin
        const half = (pins - 1) / 2;
        const pitch = c.width / (pins + 1);
        const floor = stacked ? B + 44 : H;       // on phones, stop above the name
        const out = [];

        // Left and right sides: middle pin runs straight, the others turn up or down.
        [[-1, L, L], [1, R, W - R]].forEach(([dir, x, room]) => {
            const fit = Math.max(1, Math.min(half, Math.floor((room - 28) / 11)));   // skip pins that would crowd the edge
            const step = Math.min(pitch * 0.8, (room - 28) / fit);
            for (let k = 0; k < fit; k++) {
                const turn = x + dir * (22 + k * step);
                const cut = Math.min(12, 10 + k);
                const up = T + pitch * (k + 1);
                const down = B - pitch * (k + 1);
                const stopUp = k % 3 === 1 ? T * 0.45 : -4;
                const stopDown = stacked ? floor - k * 9 : k % 3 === 2 ? B + (H - B) * 0.5 : H + 4;
                out.push([`M${x} ${up}H${turn - dir * cut}L${turn} ${up - cut}V${stopUp}`, k % 3 === 1 && [turn, stopUp]]);
                out.push([`M${x} ${down}H${turn - dir * cut}L${turn} ${down + cut}V${stopDown}`, (stacked || k % 3 === 2) && [turn, stopDown]]);
            }
            const end = dir < 0 && !stacked ? x - 22 - half * step : dir < 0 ? -4 : W + 4;
            out.push([`M${x} ${T + c.height / 2}H${end}`, dir < 0 && !stacked && [end, T + c.height / 2]]);
        });

        // Top and bottom sides: outer pins shift outwards, then carry on.
        for (let k = 0; k < pins; k++) {
            const x = L + pitch * (k + 1);
            const side = Math.sign(k - half);
            const fromEdge = half - Math.abs(k - half);
            const shift = pitch * 0.55;
            const jog = 16 + fromEdge * 9;
            const x2 = x + side * shift;
            const stopUp = k % 4 === 1 ? T * 0.3 : -4;
            const stopDown = stacked ? floor - 14 + (k % 2) * 14 : k % 4 === 3 ? B + (H - B) * 0.65 : H + 4;
            out.push([`M${x} ${T}V${Math.max(T - jog, stopUp + shift)}l${side * shift} ${-shift}V${stopUp}`, k % 4 === 1 && [x2, stopUp]]);
            if (stacked) out.push([`M${x} ${B}V${stopDown}`, [x, stopDown]]);
            else out.push([`M${x} ${B}V${B + jog}l${side * shift} ${shift}V${stopDown}`, k % 4 === 3 && [x2, stopDown]]);
        }
        return out;
    };

    let lastSize = '';
    let firstDraw = 0;
    const drawTraces = () => {
        const size = [hero.clientWidth, hero.clientHeight, chip.offsetLeft, chip.offsetTop, chip.offsetWidth].join();
        if (size === lastSize) return;
        firstDraw ||= performance.now();
        svg.classList.toggle('drawing', performance.now() - firstDraw < 1500);
        lastSize = size;

        const nodes = [];
        const vias = [];
        route().forEach(([d, via], i) => {
            nodes.push(make('path', { class: 't', d, pathLength: 100 }, { '--in': `${0.3 + (i % 9) * 0.06}s` }));
            if (i % 2 === 0) {
                nodes.push(make('path', { class: 'p', d, pathLength: 100 }, {
                    '--dur': `${(4 + Math.random() * 5).toFixed(2)}s`,
                    '--delay': `${(1.6 + Math.random() * 6).toFixed(2)}s`,
                }));
            }
            if (via) vias.push(make('circle', { class: 'v', cx: via[0], cy: via[1], r: 3.5 }));
        });
        svg.replaceChildren(...nodes, ...vias);
    };
    const resized = new ResizeObserver(() => { drawTraces(); placeMark(); });
    resized.observe(hero);
    resized.observe($('.hero-text'));   // its height changes when the web font arrives
    resized.observe(nav);

    // No work while the hero is off screen.
    new IntersectionObserver(([e]) => svg.classList.toggle('paused', !e.isIntersecting)).observe(hero);
})();
