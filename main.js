
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (RM) document.documentElement.classList.add('reduced');
document.body.classList.add('grain');
const LIME = '#c1fc00';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const gsap = window.gsap;
if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

const say = () => {};

/* ---------- shared canvas runner ---------- */
function sketch(c, o) {
  const s = { c, ctx: o.gl ? null : c.getContext('2d'), w: 0, h: 0, dpr: 1, px: -9999, py: -9999, pvx: 0, pvy: 0,
    down: false, inside: false, t: 0, visible: false, rm: RM };
  const resize = () => {
    const r = c.getBoundingClientRect();
    s.dpr = Math.min(devicePixelRatio || 1, o.maxDpr || 2);
    s.w = r.width; s.h = r.height;
    c.width = Math.max(1, (r.width * s.dpr) | 0); c.height = Math.max(1, (r.height * s.dpr) | 0);
    s.ctx && s.ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    o.resize && o.resize(s);
    if (!s.visible && o.frame) o.frame(s, 0);
  };
  const pos = (e) => {
    const r = c.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    if (s.px > -9000) { s.pvx = x - s.px; s.pvy = y - s.py; }
    s.px = x; s.py = y;
  };
  c.addEventListener('pointermove', (e) => { pos(e); s.inside = true; o.move && o.move(s, e); });
  c.addEventListener('pointerdown', (e) => { pos(e); s.down = true; s.inside = true; try { c.setPointerCapture(e.pointerId); } catch {} o.down && o.down(s, e); });
  const up = (e) => { if (!s.down) return; s.down = false; o.up && o.up(s, e); if (e.pointerType !== 'mouse') { s.inside = false; s.px = s.py = -9999; } };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('pointerleave', () => { if (!s.down) { s.inside = false; s.px = s.py = -9999; } });
  o.setup && o.setup(s);
  new ResizeObserver(resize).observe(c);
  let last = 0, raf = 0;
  const loop = (now) => {
    const dt = Math.min((now - last) / 1000, 1 / 30); last = now; s.t += dt;
    o.frame(s, dt); s.pvx *= 0.8; s.pvy *= 0.8;
    raf = s.visible ? requestAnimationFrame(loop) : 0;
  };
  new IntersectionObserver(([en]) => {
    s.visible = en.isIntersecting;
    if (s.visible && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }, { rootMargin: '80px' }).observe(c);
  return s;
}

/* ---------- chrome: nav + progress ---------- */
const bar = $('.scrollbar i');
addEventListener('scroll', () => {
  const p = scrollY / (document.documentElement.scrollHeight - innerHeight);
  bar.style.transform = `scaleX(${p})`;
}, { passive: true });
const navLinks = [];
const navIO = new IntersectionObserver((ents) => ents.forEach((en) => {
  if (en.isIntersecting) navLinks.forEach((a) => a.classList.toggle('on', a.hash === '#' + en.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
$$('main > section').forEach((sec) => navIO.observe(sec));

/* ---------- text splitting ---------- */
function split(el, wrapClip) {
  const text = el.textContent; el.textContent = '';
  const chars = [];
  for (const word of text.split(' ')) {
    const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
    for (const ch of word) {
      const c = document.createElement('span'); c.className = 'ch'; c.textContent = ch;
      if (wrapClip) { const k = document.createElement('span'); k.className = 'clip'; k.appendChild(c); w.appendChild(k); }
      else w.appendChild(c);
      chars.push(c);
    }
    el.appendChild(w); el.appendChild(document.createTextNode(' '));
  }
  return chars;
}

/* ================= HOME ================= */
const heroChars = $$('[data-split]').flatMap((el) => split(el, true));
const hero = $('#home');
let heroCenters = [];
const measureHero = () => {
  const hr = hero.getBoundingClientRect();
  heroCenters = heroChars.map((c) => { const r = c.getBoundingClientRect(); return [r.left + r.width / 2 - hr.left, r.top + r.height / 2 - hr.top]; });
};
const heroW = heroChars.map(() => 300);
const intro = { r: RM ? 1 : 0 };

const lattice = sketch($('#lattice'), {
  resize(s) {
    const gap = s.w < 700 ? 22 : 26;
    const cols = Math.ceil(s.w / gap) + 1, rows = Math.ceil(s.h / gap) + 1;
    s.n = cols * rows; s.gap = gap;
    s.bx = new Float32Array(s.n); s.by = new Float32Array(s.n);
    s.ox = new Float32Array(s.n); s.oy = new Float32Array(s.n);
    s.vx = new Float32Array(s.n); s.vy = new Float32Array(s.n);
    const offX = (s.w - (cols - 1) * gap) / 2, offY = (s.h - (rows - 1) * gap) / 2;
    for (let j = 0, i = 0; j < rows; j++) for (let k = 0; k < cols; k++, i++) { s.bx[i] = offX + k * gap; s.by[i] = offY + j * gap; }
    measureHero();
  },
  frame(s) {
    const { ctx, w, h } = s;
    ctx.clearRect(0, 0, w, h);
    let px = s.px, py = s.py, str = 1;
    if (!s.inside && !RM) { // phantom wanderer keeps the field alive
      px = w * (0.5 + 0.38 * Math.sin(s.t * 0.23)); py = h * (0.45 + 0.3 * Math.sin(s.t * 0.31 + 1)); str = 0.35;
    }
    const R = Math.min(170, w * 0.22), R2 = R * R;
    const cx = w / 2, cy = h * 0.45, maxD = Math.hypot(w, h) * 0.6 * intro.r;
    const dim = new Path2D(), hot = new Path2D();
    for (let i = 0; i < s.n; i++) {
      let ox = s.ox[i], oy = s.oy[i];
      const x = s.bx[i] + ox, y = s.by[i] + oy;
      const dx = x - px, dy = y - py, d2 = dx * dx + dy * dy;
      if (d2 < R2 && d2 > 1) {
        const d = Math.sqrt(d2), f = (1 - d / R) ** 2 * 2.4 * str;
        s.vx[i] += (dx / d) * f + s.pvx * f * 0.05; s.vy[i] += (dy / d) * f + s.pvy * f * 0.05;
      }
      s.vx[i] = (s.vx[i] - ox * 0.045) * 0.88; s.vy[i] = (s.vy[i] - oy * 0.045) * 0.88;
      ox += s.vx[i]; oy += s.vy[i]; s.ox[i] = ox; s.oy[i] = oy;
      const bd = Math.hypot(s.bx[i] - cx, s.by[i] - cy);
      if (bd > maxD) continue;
      const m = Math.abs(ox) + Math.abs(oy);
      const r = 0.9 + Math.min(m * 0.07, 2.2);
      const p = m > 9 ? hot : dim;
      p.moveTo(x + r, y); p.arc(x, y, r, 0, 6.2832);
    }
    ctx.fillStyle = '#3a3f3c'; ctx.fill(dim);
    ctx.fillStyle = LIME; ctx.fill(hot);
    // variable-weight headline follows the same pointer
    if (heroCenters.length) {
      for (let i = 0; i < heroChars.length; i++) {
        const [hx, hy] = heroCenters[i];
        const d = Math.hypot(hx - px, hy - py);
        const target = 200 + 600 * Math.exp(-(d * d) / (2 * 260 * 260)) * (s.inside ? 1 : 0.6);
        heroW[i] += (target - heroW[i]) * 0.12;
        heroChars[i].style.fontVariationSettings = `"wght" ${heroW[i].toFixed(0)}, "wdth" ${(75 + (heroW[i] - 200) / 24).toFixed(1)}`;
      }
    }
  },
});
// let the hero headline react even though canvas is under it
hero.addEventListener('pointermove', (e) => {
  if (e.target === lattice.c) return;
  const r = lattice.c.getBoundingClientRect();
  lattice.px = e.clientX - r.left; lattice.py = e.clientY - r.top; lattice.inside = true;
});
document.fonts && document.fonts.ready.then(measureHero);

// entrance: one orchestrated moment
if (!RM && gsap) {
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.to(intro, { r: 1, duration: 2.2, ease: 'power2.inOut' }, 0)
    .from(heroChars, { yPercent: 115, duration: 1.3, stagger: 0.035 }, 0.25)
    .from('.hero-foot', { opacity: 0, y: 16, duration: 1 }, 1.0)
    .from('.bar', { opacity: 0, duration: 0.8 }, 1.2);
} else intro.r = 1;

/* ================= PLAYGROUND ================= */

/* --- sand letters --- */
const sand = sketch($('#sand'), {
  setup(s) { s.Q = []; s.word = 'touch'; },
  resize(s) { s.target(); },
  frame(s) {
    const { ctx, w, h, Q } = s; if (!Q.length) return;
    ctx.clearRect(0, 0, w, h);
    const R = 80, R2 = R * R, hot = new Path2D(), cool = new Path2D();
    for (const p of Q) {
      const dx = p.x - s.px, dy = p.y - s.py, d2 = dx * dx + dy * dy;
      if (d2 < R2) { const d = Math.sqrt(d2) || 1, f = (1 - d / R) * 3.2; p.vx += (dx / d) * f + s.pvx * 0.04; p.vy += (dy / d) * f + s.pvy * 0.04; }
      p.vx = (p.vx + (p.tx - p.x) * 0.035) * 0.86; p.vy = (p.vy + (p.ty - p.y) * 0.035) * 0.86;
      p.x += p.vx; p.y += p.vy;
      (Math.abs(p.vx) + Math.abs(p.vy) > 1.2 ? hot : cool).rect(p.x, p.y, 1.8, 1.8);
    }
    ctx.fillStyle = '#e9eae4'; ctx.fill(cool); ctx.fillStyle = LIME; ctx.fill(hot);
  },
});
sand.target = () => {
  const s = sand; if (!s.w) return;
  const off = document.createElement('canvas'); off.width = s.w | 0; off.height = s.h | 0;
  const o = off.getContext('2d');
  let fs = s.h * 0.82; o.font = `800 ${fs}px "Bricolage Grotesque"`;
  const tw = o.measureText(s.word).width; if (tw > s.w * 0.92) fs *= (s.w * 0.92) / tw;
  o.font = `800 ${fs}px "Bricolage Grotesque"`; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillStyle = '#fff';
  o.fillText(s.word, s.w / 2, s.h / 2 + fs * 0.04);
  const data = o.getImageData(0, 0, off.width, off.height).data, pts = [];
  const step = s.w < 700 ? 4 : 5;
  for (let y = 0; y < off.height; y += step) for (let x = 0; x < off.width; x += step) if (data[(y * off.width + x) * 4 + 3] > 128) pts.push([x, y]);
  pts.sort(() => Math.random() - 0.5);
  while (s.Q.length < pts.length) s.Q.push({ x: Math.random() * s.w, y: Math.random() * s.h, vx: 0, vy: 0, tx: 0, ty: 0 });
  s.Q.length = pts.length;
  pts.forEach(([x, y], i) => { s.Q[i].tx = x; s.Q[i].ty = y; });
  if (!s.visible) s.Q.forEach((p) => { p.x = p.tx; p.y = p.ty; });
};
document.fonts && document.fonts.ready.then(() => sand.target());

/* --- drift flow field --- */

const drift = sketch($('#drift'), {
  setup(s) { s.reseed = () => {
    s.seed = (Math.random() * 1e5) | 0; 
    let a = s.seed; const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
    s.k = [r() * 6, r() * 6, r() * 6, 0.004 + r() * 0.006, 0.004 + r() * 0.006, 0.002 + r() * 0.004];
    s.ctx.fillStyle = '#0a0b0a'; s.ctx.fillRect(0, 0, s.w, s.h);
    s.P = Array.from({ length: 3000 }, () => s.spawn({}));
    if (RM) for (let i = 0; i < 220; i++) s.step(1, true);
  }; s.spawn = (p) => { p.x = Math.random() * s.w; p.y = Math.random() * s.h; p.life = 60 + Math.random() * 200; return p; }; },
  resize(s) { s.reseed(); },
  down(s) { s.reseed(); },
  frame(s, dt) { if (!dt || RM) return; s.step(dt); },
});
drift.step = function (dt, still) {
  const s = drift, { ctx, w, h, k } = s;
  if (!still) { ctx.fillStyle = 'rgba(10,11,10,0.07)'; ctx.fillRect(0, 0, w, h); }
  const t = still ? 0 : s.t * 0.15, a = new Path2D(), b = new Path2D();
  for (let i = 0; i < s.P.length; i++) {
    const p = s.P[i];
    let ang = (Math.sin(p.x * k[3] + k[0]) + Math.sin(p.y * k[4] + k[1]) + Math.sin((p.x + p.y) * k[5] + k[2] + t)) * 1.6;
    let vx = Math.cos(ang) * 1.4, vy = Math.sin(ang) * 1.4;
    if (s.inside) { const dx = p.x - s.px, dy = p.y - s.py, d2 = dx * dx + dy * dy + 400, f = 2400 / d2; vx += -dy * f * 0.08; vy += dx * f * 0.08; }
    const path = i % 9 === 0 ? b : a;
    path.moveTo(p.x, p.y); p.x += vx; p.y += vy; path.lineTo(p.x, p.y);
    if (--p.life < 0 || p.x < 0 || p.x > w || p.y < 0 || p.y > h) s.spawn(p);
  }
  ctx.lineWidth = 1;
  ctx.strokeStyle = still ? 'rgba(241,241,236,.05)' : 'rgba(241,241,236,.22)'; ctx.stroke(a);
  ctx.strokeStyle = still ? 'rgba(193,252,0,.12)' : 'rgba(193,252,0,.6)'; ctx.stroke(b);
};
$('#drift').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); drift.reseed(); } });
$('#drift').tabIndex = 0;

/* --- contour warp shader --- */
const warpEl = $('#warp');
const gl = warpEl.getContext('webgl', { antialias: false, premultipliedAlpha: false });
if (gl) {
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `precision highp float;uniform vec2 R;uniform float T,D;uniform vec2 M;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
  void main(){vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;vec2 m=(M-.5*R)/R.y;
    float pull=exp(-dot(uv-m,uv-m)*6.);
    vec2 p=uv*2.2;vec2 q=vec2(fbm(p+T*.04),fbm(p+vec2(5.2,1.3)-T*.03));
    vec2 r=vec2(fbm(p+3.5*q+vec2(1.7,9.2)+pull*1.4),fbm(p+3.5*q+vec2(8.3,2.8)));
    float v=fbm(p+3.*r);
    float x=v*D;float d=abs(fract(x)-.5);float w=fwidth(x)*1.2;
    float line=smoothstep(.5-w,.5,d);
    bool major=mod(floor(x+.5),6.)<.5;
    vec3 base=mix(vec3(.055,.06,.058),vec3(.13,.14,.135),v);
    vec3 lc=major?vec3(.757,.988,0.):vec3(.55,.57,.55);
    gl_FragColor=vec4(mix(base,lc,line*(major?.9:.35)),1.);}`;
  gl.getExtension('OES_standard_derivatives');
  const sh = (t, src) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); return x; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, '#extension GL_OES_standard_derivatives : enable\n' + fs));
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(pr, n);
  
  const mx = { x: 0, y: 0 };
  sketch(warpEl, { gl: true, maxDpr: 1.5,
    frame(s) {
      const tx = s.inside ? s.px : s.w * 0.5, ty = s.inside ? s.py : s.h * 0.5;
      mx.x += (tx - mx.x) * 0.08; mx.y += (ty - mx.y) * 0.08;
      gl.viewport(0, 0, s.c.width, s.c.height);
      gl.uniform2f(U('R'), s.c.width, s.c.height);
      gl.uniform1f(U('T'), RM ? 0 : s.t);
      gl.uniform1f(U('D'), 9);
      gl.uniform2f(U('M'), mx.x * s.dpr, (s.h - mx.y) * s.dpr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } });
}

/* ================= MOTION LAB ================= */
/* --- scroll scrub --- */
const scrubChars = split($('.scrub-line'), false);
if (!RM && window.ScrollTrigger) {
  const rnd = gsap.utils.random;
  gsap.set(scrubChars, { x: () => rnd(-400, 400), y: () => rnd(-300, 300), rotation: () => rnd(-90, 90), opacity: 0 });
  gsap.timeline({ scrollTrigger: { trigger: '#scrub', start: 'top top', end: 'bottom bottom', scrub: 0.6 } })
    .to(scrubChars, { x: 0, y: 0, rotation: 0, opacity: 1, ease: 'power3.out', stagger: { each: 0.02, from: 'random' }, duration: 1 }, 0)
    .fromTo('.scrub-meter i', { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: 1.4 }, 0);
}

/* ---------- scroll reveals ---------- */
if (!RM && window.ScrollTrigger) {
  $$('.exp').forEach((art) => {
    const cv = $('canvas', art), tx = $('.exp-txt', art);
    if (!tx) { gsap.from(cv, { clipPath: 'inset(0 0 100% 0)', y: 60, duration: 1.6, ease: 'expo.out', clearProps: 'clipPath,transform', scrollTrigger: { trigger: art, start: 'top 82%', once: true } }); return; }
    gsap.from(cv, { clipPath: 'inset(0 0 100% 0)', y: 60, duration: 1.6, ease: 'expo.out', clearProps: 'clipPath,transform',
      scrollTrigger: { trigger: art, start: 'top 82%', once: true } });
    gsap.from(tx.children, { y: 28, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.12, delay: 0.25,
      scrollTrigger: { trigger: art, start: 'top 80%', once: true } });
  });
  $$('.sec-head h2, .about-lead').forEach((el) => gsap.from(el, { y: 60, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } }));
}
