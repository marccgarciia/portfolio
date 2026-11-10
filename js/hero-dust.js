/* ============================================================
   HERO · Pols de colors (MARC → explosió al fer scroll)
   · Three.js (paquet parcial, local) carregat de forma diferida
   · Progrés sincronitzat amb Lenis (window.__lenis)
   · Sense efecte (moviment reduït / sense WebGL / dades limitades):
     el titular es veu igual i es manté la quadrícula de punts
   ============================================================ */
(function () {
    'use strict';
    const root = document.documentElement;
    const track = document.querySelector('.hero-track');
    const canvas = track && track.querySelector('.hero-dust');
    if (!track || !canvas) return;

    const off = () => root.classList.add('dust-off');

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { off(); return; }
    const conn = navigator.connection;
    if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''))) { off(); return; }
    try {
        const t = document.createElement('canvas');
        const gl = t.getContext('webgl2') || t.getContext('webgl');
        if (!gl) { off(); return; }
        const lose = gl.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
    } catch (_) { off(); return; }

    const src = document.currentScript && document.currentScript.src;
    const threeUrl = new URL('vendor/three-lite.min.js', src || location.href).href;

    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 250));
    const start = () => import(threeUrl).then(init).catch(off);
    if (document.readyState === 'complete') idle(start, { timeout: 2500 });
    else window.addEventListener('load', () => idle(start, { timeout: 2500 }), { once: true });

    async function init(THREE) {
        const stage = track.querySelector('.hero-stage');
        const copy = stage.querySelector('.hero-inner');
        const hint = stage.querySelector('.hero-hint');
        const isMobile = () => window.matchMedia('(max-width: 860px)').matches;

        let COUNT = isMobile() ? 14000 : 32000;
        if ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4) COUNT = Math.round(COUNT * 0.6);
        const PR = Math.min(window.devicePixelRatio || 1, 1.5);

        /* ---------- 1. Forma: el text "MARC" mostrejat des d'un canvas 2D ---------- */
        try {
            await Promise.race([
                document.fonts.load('700 200px "Instrument Sans"'),
                new Promise((r) => setTimeout(r, 2500))
            ]);
        } catch (_) { /* es fa servir la tipografia de reserva */ }

        const W = 1600, H = 600;
        const cv = document.createElement('canvas');
        cv.width = W; cv.height = H;
        const cx = cv.getContext('2d', { willReadFrequently: true });
        cx.fillStyle = '#fff';
        cx.textAlign = 'center'; cx.textBaseline = 'middle';
        const FONT = (px) => `700 ${px}px "Instrument Sans", Helvetica, Arial, sans-serif`;
        cx.font = FONT(400);
        const w400 = cx.measureText('MARC').width || 1;
        const size = Math.min(520, (400 * W * 0.94) / w400);   // que quepi sempre
        cx.font = FONT(size);
        if ('letterSpacing' in cx) cx.letterSpacing = (-size * 0.04) + 'px';
        cx.fillText('MARC', W / 2, H / 2 + size * 0.04);
        const img = cx.getImageData(0, 0, W, H).data;
        const filled = [];
        let minX = W, maxX = 0;
        for (let y = 0; y < H; y += 2) {
            for (let x = 0; x < W; x += 2) {
                if (img[(y * W + x) * 4 + 3] > 128) {
                    filled.push(x, y);
                    if (x < minX) minX = x;
                    if (x > maxX) maxX = x;
                }
            }
        }
        if (!filled.length) { off(); return; }
        const textW = Math.max(1, maxX - minX);
        const BASE_W = 8.7;                         // amplada del text en unitats de món
        const SCALE = BASE_W / textW;
        const midX = (minX + maxX) / 2;

        /* ---------- 2. Atributs per partícula ---------- */
        const PALETTE = ['#ff3d7f', '#ff7a1a', '#ffd400', '#3d7bff', '#8b5cf6', '#00d4c8', '#ff4fd8', '#4ade80'].map((c) => new THREE.Color(c));
        const start = new Float32Array(COUNT * 3), dir = new Float32Array(COUNT * 3);
        const color = new Float32Array(COUNT * 3), rnd = new Float32Array(COUNT);
        const n = filled.length / 2;
        for (let i = 0; i < COUNT; i++) {
            const k = Math.floor(Math.random() * n) * 2;
            const x = (filled[k] - midX + (Math.random() - 0.5) * 2) * SCALE;
            const y = -(filled[k + 1] - H / 2 + (Math.random() - 0.5) * 2) * SCALE;
            const z = (Math.random() - 0.5) * 0.5;
            start[i * 3] = x; start[i * 3 + 1] = y; start[i * 3 + 2] = z;
            // direcció: cap enfora, amb força cap a la càmera i una mica cap amunt
            const rz = Math.random() * 2 - 1, ra = Math.random() * 6.2832, rr = Math.sqrt(1 - rz * rz);
            let vx = x * 0.7 + rr * Math.cos(ra) * 0.9;
            let vy = y * 0.7 + 0.3 + rr * Math.sin(ra) * 0.9;
            let vz = 0.45 + rz * 0.9;
            const len = Math.hypot(vx, vy, vz) || 1;
            const mag = 1.2 + Math.pow(Math.random(), 2.2) * 5.5;
            dir[i * 3] = (vx / len) * mag; dir[i * 3 + 1] = (vy / len) * mag; dir[i * 3 + 2] = (vz / len) * mag;
            // color per "núvols": partícules properes comparteixen pigment
            const zone = Math.floor((Math.sin(x * 0.9 + 1.3) + Math.cos(y * 1.3) + 2 + Math.random() * 0.9) * 1.6) % PALETTE.length;
            const c = PALETTE[zone];
            color[i * 3] = c.r; color[i * 3 + 1] = c.g; color[i * 3 + 2] = c.b;
            rnd[i] = Math.random();
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(start, 3));
        geo.setAttribute('aDir', new THREE.BufferAttribute(dir, 3));
        geo.setAttribute('aColor', new THREE.BufferAttribute(color, 3));
        geo.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 1));

        const uniforms = {
            uP: { value: 0 }, uT: { value: 0 }, uMouse: { value: new THREE.Vector2(99, 99) },
            uPR: { value: PR }, uBase: { value: new THREE.Color('#4ade80') }
        };
        const mat = new THREE.ShaderMaterial({
            uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
            vertexShader: /* glsl */`
                uniform float uP, uT, uPR; uniform vec2 uMouse; uniform vec3 uBase;
                attribute vec3 aDir, aColor; attribute float aRnd;
                varying vec3 vColor; varying float vA, vE;
                void main() {
                    // cada partícula surt amb un petit retard: l'explosió "s'esquinça"
                    float e = clamp((uP - aRnd * 0.25) / 0.75, 0.0, 1.0);
                    float ee = e * e * (3.0 - 2.0 * e);
                    vec3 p = position;
                    p += 0.02 * vec3(sin(uT * 1.3 + aRnd * 40.0), cos(uT * 1.1 + aRnd * 30.0), 0.0);
                    vec2 d = p.xy - uMouse; float f = smoothstep(1.3, 0.0, length(d)) * (1.0 - ee);
                    p.xy += normalize(d + 1e-4) * f * 0.55; p.z += f * 0.6;
                    p += aDir * ee;
                    p += ee * 0.6 * vec3(sin(p.y * 0.7 + uT * 0.5 + aRnd * 6.0), cos(p.x * 0.6 + uT * 0.4 + aRnd * 5.0), sin(p.x * 0.5 + p.y * 0.5 + uT * 0.3));
                    p.y -= ee * ee * 0.8 * aRnd;
                    vec4 mv = modelViewMatrix * vec4(p, 1.0);
                    gl_Position = projectionMatrix * mv;
                    gl_PointSize = (2.2 + ee * (5.0 + aRnd * 11.0)) * uPR * (14.0 / -mv.z);
                    vColor = mix(uBase, aColor * 1.25, smoothstep(0.02, 0.3, e));
                    vA = mix(0.75, 0.42, ee) * (1.0 - smoothstep(0.8, 1.0, e) * 0.55) + f * 0.4;
                    vE = ee;
                }`,
            fragmentShader: /* glsl */`
                varying vec3 vColor; varying float vA, vE;
                void main() {
                    float d = length(gl_PointCoord - 0.5);
                    float soft = mix(0.5, 0.15, vE);
                    float a = smoothstep(0.5, soft * 0.2, d) * vA;
                    if (a < 0.003) discard;
                    gl_FragColor = vec4(vColor * a, a);
                }`
        });

        const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(PR);
        renderer.setClearColor(0x000000, 0);
        const scene = new THREE.Scene();
        const CAM_Z = 14, FOV = 35;
        const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);
        camera.position.set(0, 0, CAM_Z);
        const dust = new THREE.Points(geo, mat);
        dust.frustumCulled = false;
        scene.add(dust);

        /* ---------- 3. Mida, posició i progrés ---------- */
        let trackTop = 0, runLen = 1, lastW = 0, lastH = 0;
        const layout = () => {
            const w = stage.clientWidth, h = stage.clientHeight;
            if (!w || !h) return;
            renderer.setSize(w, h, false);
            camera.aspect = w / h; camera.updateProjectionMatrix();
            const visH = 2 * Math.tan(FOV * Math.PI / 360) * CAM_Z, visW = visH * camera.aspect;
            const m = isMobile();
            const targetW = m ? visW * 0.88 : Math.min(visW * 0.58, visH * 1.9);
            dust.scale.setScalar(targetW / BASE_W);
            dust.position.set(m ? 0 : visW * 0.17, m ? visH * 0.2 : visH * 0.07, 0);
            trackTop = track.getBoundingClientRect().top + window.scrollY;
            runLen = Math.max(1, track.offsetHeight - h);
            lastW = w; lastH = h;
        };
        layout();

        // el progrés surt de Lenis; sense Lenis, del scroll natiu
        const lenis = window.__lenis;
        let sy = lenis && typeof lenis.scroll === 'number' ? lenis.scroll : window.scrollY;
        if (lenis && lenis.on) lenis.on('scroll', (e) => { sy = e.scroll; });
        else window.addEventListener('scroll', () => { sy = window.scrollY; }, { passive: true });
        const progress = () => Math.min(1, Math.max(0, (sy - trackTop) / runLen));

        // ratolí → coordenades locals de la pols
        const ndc = new THREE.Vector2(), ray = new THREE.Vector3(), hit = new THREE.Vector3();
        window.addEventListener('pointermove', (e) => {
            const r = canvas.getBoundingClientRect();
            if (e.clientY < r.top || e.clientY > r.bottom) { uniforms.uMouse.value.set(99, 99); return; }
            ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
            ray.set(ndc.x, ndc.y, 0.5).unproject(camera).sub(camera.position).normalize();
            hit.copy(camera.position).addScaledVector(ray, -camera.position.z / ray.z);
            const s = dust.scale.x || 1;
            uniforms.uMouse.value.set((hit.x - dust.position.x) / s, (hit.y - dust.position.y) / s);
        }, { passive: true });

        let ro = 0;
        window.addEventListener('resize', () => {
            // a mòbil, la barra del navegador canvia l'alçada: només es refà si canvia l'amplada
            const w = stage.clientWidth, h = stage.clientHeight;
            if (w === lastW && Math.abs(h - lastH) < lastH * 0.25) { trackTop = track.getBoundingClientRect().top + window.scrollY; return; }
            clearTimeout(ro); ro = setTimeout(layout, 120);
        }, { passive: true });

        /* ---------- 4. Bucle (només mentre la hero és a la pantalla) ---------- */
        let p = progress(), rx = 0, ry = 0, active = false, raf = 0, shown = false;
        let lastCopy = -1, lastDust = -1, lastHint = -1;
        const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
        const t0 = performance.now();

        const frame = () => {
            raf = 0;
            if (!active) return;
            const target = progress();
            p += (target - p) * 0.25;
            if (Math.abs(target - p) < 0.0005) p = target;

            const o = 1 - ease(0.78, 1, p);
            if (o !== lastDust) { canvas.style.opacity = o.toFixed(3); lastDust = o; }
            const c = Math.max(0, 1 - p * 3.5);
            if (copy && c !== lastCopy) { copy.style.opacity = c.toFixed(3); lastCopy = c; }
            const hv = Math.max(0, 1 - p * 6);
            if (hint && hv !== lastHint) { hint.style.opacity = hv.toFixed(3); lastHint = hv; }

            if (o > 0.004) {
                uniforms.uT.value = (performance.now() - t0) / 1000;
                uniforms.uP.value = p;
                ry += ((ndc.x * 0.25) - ry) * 0.04; rx += ((-ndc.y * 0.15) - rx) * 0.04;
                dust.rotation.set(rx, ry + p * 0.5, 0);
                renderer.render(scene, camera);
                if (!shown) { shown = true; root.classList.add('dust-on'); }
            }
            raf = requestAnimationFrame(frame);
        };
        const wake = () => { if (active && !raf) raf = requestAnimationFrame(frame); };

        let inView = true;
        const setActive = () => { active = inView && !document.hidden; wake(); };
        if ('IntersectionObserver' in window) {
            new IntersectionObserver((en) => { inView = en[0].isIntersecting; setActive(); }, { rootMargin: '80px 0px' }).observe(track);
        }
        document.addEventListener('visibilitychange', setActive);
        setActive();
    }
})();
