
/*  Botella Jaztea 3D · componente independiente
    Uso (por ejemplo en un elemento Custom HTML/JavaScript de GoHighLevel):
      <div id="jaztea-3d" style="height:600px"></div>
      <script type="module" src="https://cdn.jsdelivr.net/gh/USUARIO/REPO@1.0.0/botella.js"></script>
    Opciones en el contenedor (todas opcionales):
      data-label="URL"     arte plano de la etiqueta completa (desenrollada); sin esto se usa la etiqueta dibujada
      data-fill="0.95"     nivel del té, de 0.15 a 1
      data-drops="true"    gotas de condensación desde el inicio
      data-idle="0.32"     velocidad del giro automático (0 = quieta)
    API en window.jaztea: shake(), spin(v), setFill(f), setDroplets(on), setRotation(rad), auto(), setLabel(url)
    Eventos en el contenedor: "jaztea:ready" (detail = API) y "jaztea:error" (sin WebGL). */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.182.0/build/three.module.js';

const FONTS_URL = 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;800&family=Barlow+Semi+Condensed:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,700&display=swap';

function mountJaztea(host) {
const opt = host.dataset;
const LABEL_URL = opt.label || '';
if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
if (!host.clientHeight) host.style.minHeight = '480px';
const canvas = document.createElement('canvas'); canvas.tabIndex = 0;
canvas.setAttribute('aria-label', 'Botella 3D de Jaztea. Arrastra para girarla; las flechas también la giran y la barra espaciadora la agita.');
Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block', cursor: 'grab', touchAction: 'pan-y', outline: 'none' });
canvas.addEventListener('pointerdown', () => { canvas.style.cursor = 'grabbing'; });
addEventListener('pointerup', () => { canvas.style.cursor = 'grab'; });
host.appendChild(canvas);
const view = host;
let fontLink = document.querySelector('link[data-jaztea-fonts]');
if (!fontLink) { fontLink = document.createElement('link'); fontLink.rel = 'stylesheet'; fontLink.href = FONTS_URL; fontLink.dataset.jazteaFonts = ''; document.head.appendChild(fontLink); }
const fontsReady = new Promise(r => { if (fontLink.sheet) r(); fontLink.addEventListener('load', r); fontLink.addEventListener('error', r); setTimeout(r, 4000); });
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
catch (e) { canvas.remove(); host.dispatchEvent(new CustomEvent('jaztea:error', { bubbles: true })); console.warn('Botella Jaztea: este navegador no tiene WebGL activo.'); return null; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0);
// three.js pinta el búfer de transmisión en blanco al 50 % cuando el lienzo es transparente (plástico lechoso);
// lo dejamos transparente para que el PET deje ver el fondo real de la página.
{ const scc = renderer.setClearColor.bind(renderer); renderer.setClearColor = (c, a) => (c === 0xffffff && a === 0.5) ? scc(0x000000, 0) : scc(c, a); }
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
camera.position.set(0, 0.32, 5.9); camera.lookAt(0, 0, 0);

/* Estudio de fotografía: tiras de luz verticales dan los reflejos típicos de foto de producto */
{
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(12, 12, 12), new THREE.MeshBasicMaterial({ color: 0x2c2822, side: THREE.BackSide })));
  const panel = (w, h, x, y, z, col, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, y * 0.3, 0); s.add(m); };
  panel(1.3, 7, -4.6, 0.6, 1.8, 0xffffff, 7);
  panel(0.9, 7, 4.8, 0.4, 0.6, 0xffffff, 4.5);
  panel(6, 2.5, 0, 5.2, 0.5, 0xffffff, 2.6);
  panel(8, 3, 0, -5.4, 0, 0xffc21a, 0.35);
  panel(4, 4, 0, 0.8, -5.5, 0xffe2a8, 1.1);
  panel(6, 3, 0, 0, 5.6, 0xffffff, 0.8);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(s, 0.035).texture;
  pm.dispose();
}
const key = new THREE.DirectionalLight(0xffffff, 1.3); key.position.set(-3, 4, 5); scene.add(key);
const rim = new THREE.DirectionalLight(0xfff0c8, 1.6); rim.position.set(3, 2, -4); scene.add(rim);

/* Perfil de la botella medido de la foto (px de una imagen de 1000 px, botella de ~900 px) */
const PX = 1 / 400, BASE = 968;
const P = (y, r) => new THREE.Vector2(r * PX, (BASE - y) * PX);
const yU = yp => (BASE - yp) * PX;
// base redondeada · anillo inferior · ranura · anillo superior · ranura · aro · cintura de reloj de arena · cuerpo abombado en forma de huevo hasta el cuello
const BODY = [[945,0],[945.5,9],[948,26],[952.5,44],[958.6,61],[964.4,76],[967.2,87],[968,93.5],[967.4,98.5],[965.2,102.2],[961,104.8],[953.8,106.6],[942.8,108.3],[926.4,110.5],[899.1,111],[873.9,110],[862.9,106.5],[856.4,102],[850.9,101],[845.5,104.5],[836.7,109],[814.8,110.5],[793,109.5],[780.9,106.5],[774.4,102],[770,100.5],[765,101.5],[758,103],[746,103],[735,101.5],[717,97.5],[693,93.8],[662,92.5],[632,93.2],[606,95.5],[584,98.6],[563,102.4],[545,106.5],[530,111.5],[521,114.5],[498,118.5],[462,120],[430,120],[400,118.6],[373,115.8],[349,111.8],[326,106.8],[304,100.2],[285.5,93],[270,85],[257.4,77],[247.4,70],[240.2,64.5],[235.6,61.2],[232,59]];
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function bodyProfile(inset, n = 420) {
  const pts = new THREE.SplineCurve(BODY.map(([y, r]) => P(y + (inset ? -inset : 0), Math.max(0, r - (r > 1 ? inset : 0))))).getSpacedPoints(n);
  pts[0].x = 0;
  if (!inset) pts.push(P(230,59), P(228.5,64.5), P(222.5,64.5), P(221,59), P(195,59));
  else pts.push(P(212, 59 - inset), P(206, 0));
  return pts;
}
// cintura: 7 estrías hundidas en forma de gota (angostas arriba, anchas y redondeadas abajo)
const FL_TOP = yU(560), FL_BOT = yU(742), TAU = Math.PI * 2;
function flutes(r, y, phi) {
  if (y > FL_TOP || y < FL_BOT) return r;
  const s = (FL_TOP - y) / (FL_TOP - FL_BOT);
  let hw = 0.014 + 0.05 * Math.pow(s, 1.3);
  if (s > 0.86) hw *= Math.sqrt(Math.max(0, 1 - ((s - 0.86) / 0.14) ** 2));
  const k = TAU / 7, a = Math.abs(((phi + 0.22) % k + k) % k - k / 2);
  const q = 1 - (a / Math.max(hw, 1e-4)) ** 2;
  return q > 0 ? r - 0.016 * sm(0, 0.3, s) * Math.sqrt(q) : r;
}
/* Relieve de los anillos inferiores: 6 hojas de té arriba y 6 abajo, alternadas, dibujadas en un mapa de alturas */
const E_LO = yU(957), E_HI = yU(771), E_R = E_HI - E_LO, EW = 2048, EH = 512;
let embossDisp = null;
function boxBlur(src, w, h, rad, passes) {
  let a = src.slice(), b = new Float32Array(a.length);
  for (let p = 0; p < passes; p++) for (const horiz of [true, false]) {
    const n = horiz ? w : h, m = horiz ? h : w;
    for (let j = 0; j < m; j++) { let acc = 0;
      const at = i => horiz ? a[j * w + ((i % w) + w) % w] : a[Math.min(h - 1, Math.max(0, i)) * w + j];
      for (let i = -rad; i <= rad; i++) acc += at(i);
      for (let i = 0; i < n; i++) { (horiz ? (b[j * w + i] = acc / (2 * rad + 1)) : (b[i * w + j] = acc / (2 * rad + 1))); acc += at(i + rad + 1) - at(i - rad); }
    }
    [a, b] = [b, a];
  }
  return a;
}
function embossHeights() {
  const c = document.createElement('canvas'); c.width = EW; c.height = EH;
  const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, EW, EH); x.globalCompositeOperation = 'lighten';
  const Y = yp => (E_HI - yU(yp)) / E_R * EH;
  const L = 250, W = 86, g = v => `rgb(${v},${v},${v})`;
  const leaf = (cx, cy) => { for (const ox of [-EW, 0, EW]) {
    x.save(); x.translate(cx + ox, cy); x.rotate(-0.42); x.lineCap = 'round';
    x.beginPath(); x.moveTo(-L / 2, 0); x.bezierCurveTo(-L / 4, -W * 0.78, L / 4, -W * 0.62, L / 2, 0); x.bezierCurveTo(L / 4, W * 0.62, -L / 4, W * 0.78, -L / 2, 0);
    x.fillStyle = g(95); x.fill(); x.lineWidth = 7; x.strokeStyle = g(255); x.stroke();
    x.lineWidth = 5; x.beginPath(); x.moveTo(-L / 2 - 26, 6); x.quadraticCurveTo(-L / 2 + 10, 2, L / 2 - 14, 0); x.stroke();
    x.lineWidth = 4;
    for (let i = 1; i <= 6; i++) { const x0 = -L / 2 + i * L / 7.6, hw = Math.sin(Math.PI * (x0 / L + 0.5)) * W * 0.36;
      for (const sg of [-1, 1]) { x.beginPath(); x.moveTo(x0, 0); x.quadraticCurveTo(x0 + 14, sg * hw * 0.6, x0 + 30, sg * hw); x.stroke(); } }
    x.restore();
  } };
  for (let k = 0; k < 6; k++) leaf(k / 6 * EW, Y(813));
  for (let k = 0; k < 6; k++) leaf((k + 0.5) / 6 * EW, Y(907));
  const d = x.getImageData(0, 0, EW, EH).data, h = new Float32Array(EW * EH);
  for (let i = 0; i < h.length; i++) h[i] = d[i * 4] / 255;
  return h;
}
function embossNormalTexture(h) {
  const s = boxBlur(h, EW, EH, 1, 2), c = document.createElement('canvas'); c.width = EW; c.height = EH;
  const ctx = c.getContext('2d'), img = ctx.createImageData(EW, EH), k = 7;
  const H = (x, y) => s[Math.min(EH - 1, Math.max(0, y)) * EW + ((x % EW) + EW) % EW];
  for (let y = 0; y < EH; y++) for (let x = 0; x < EW; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), o = (y * EW + x) * 4;
    img.data[o] = (-dx / l * 0.5 + 0.5) * 255; img.data[o + 1] = (dy / l * 0.5 + 0.5) * 255; img.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.colorSpace = THREE.NoColorSpace;
  t.repeat.set(1, YTOP / E_R); t.offset.set(0, -E_LO / E_R); return t;
}
const YTOP = yU(195);
function embossAt(phi, y) {
  if (!embossDisp || y < E_LO || y > E_HI) return 0;
  const fx = (phi / TAU + 1) % 1 * EW, fy = (E_HI - y) / E_R * EH, x0 = Math.floor(fx), y0 = Math.min(EH - 2, Math.floor(fy)), tx = fx - x0, ty = fy - y0;
  const at = (x, y) => embossDisp[y * EW + (x % EW)];
  return (at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx) * (1 - ty) + (at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx) * ty;
}
// tres ranuras horizontales bajo la etiqueta: una en su borde inferior y dos que la dividen en tercios
const RINGS = [yU(517), yU(457), yU(396)];
const rings = (y, depthPx, sigmaPx) => RINGS.reduce((d, c) => d + depthPx * PX * Math.exp(-(((y - c) / (sigmaPx * PX)) ** 2)), 0);
function relief(r, y, phi) { return flutes(r, y, phi) + 0.0055 * embossAt(phi, y) - rings(y, 7, 4.5); }
function lathe(points, seg, deform, deformY) {
  const g = new THREE.LatheGeometry(points, seg), p = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); uv.setY(i, v.y / YTOP);
    const r = Math.hypot(v.x, v.z);
    if (deformY) { v.y += deformY(r, v.y, Math.atan2(v.x, v.z)); p.setY(i, v.y); }
    if (!deform || r < 1e-5) continue;
    const nr = deform(r, v.y, Math.atan2(v.x, v.z)); p.setXYZ(i, v.x / r * nr, v.y, v.z / r * nr);
  }
  g.computeVertexNormals();
  const n = points.length, nm = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let j = 0; j < n; j++) { a.fromBufferAttribute(nm, j); b.fromBufferAttribute(nm, seg * n + j); a.add(b).normalize(); nm.setXYZ(j, a.x, a.y, a.z); nm.setXYZ(seg * n + j, a.x, a.y, a.z); }
  return g;
}

/* Gotas de condensación: mapa de normales generado */
function dropletCanvas(size = 512) {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const h = new Float32Array(size * size);
  for (let k = 0; k < 520; k++) {
    const cx = rnd() * size, cy = rnd() * size, r = 1.5 + rnd() ** 3 * 13, ry = r * (rnd() < 0.15 ? 1.8 : 1.05);
    for (let y = -Math.ceil(ry); y <= ry; y++) for (let x = -Math.ceil(r); x <= r; x++) {
      const q = (x / r) ** 2 + (y / ry) ** 2; if (q >= 1) continue;
      const i = ((Math.floor(cy + y) + size) % size) * size + (Math.floor(cx + x) + size) % size;
      h[i] = Math.max(h[i], Math.sqrt(1 - q) * r * 0.6);
    }
  }
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d'), img = ctx.createImageData(size, size);
  const H = (x, y) => h[((y + size) % size) * size + (x + size) % size];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = H(x + 1, y) - H(x - 1, y), dy = H(x, y + 1) - H(x, y - 1), l = Math.hypot(dx, dy, 2), o = (y * size + x) * 4;
    img.data[o] = (-dx / l * 0.5 + 0.5) * 255; img.data[o + 1] = (dy / l * 0.5 + 0.5) * 255; img.data[o + 2] = (2 / l * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0); return c;
}
const dropC = dropletCanvas();
const dropTex = (rx, ry) => { const t = new THREE.CanvasTexture(dropC); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.NoColorSpace; return t; };

/* Etiqueta completa (envuelve 360°), reconstruida de las fotos de la botella real.
   Lienzo de 2048×500 unidades dibujado al doble de resolución. Orden alrededor, empezando por el frente:
   logo · sellos · declaración nutrimental · ingredientes y bloque verde · reciclaje y código de barras · emblema.
   Las partes de letra chica que no se alcanzan a leer en las fotos van como renglones simulados (barras). */
const LW = 2048, LH = 500, LS = 2, lc = document.createElement('canvas'); lc.width = LW * LS; lc.height = LH * LS;
function drawLabel() {
  const x = lc.getContext('2d'); x.setTransform(LS, 0, 0, LS, 0, 0);
  const B = '"Barlow Semi Condensed","Arial Narrow",Arial,sans-serif', R = '"Baloo 2","Arial Rounded MT Bold",sans-serif';
  const Y = '#f3e01b', G = '#2a8236', GB = '#20793a', INK = '#161616', W = '#fff';
  const font = (w, s, it) => `${it ? 'italic ' : ''}${w} ${s}px ${B}`;
  const txt = (t, px, py, f, c, al = 'left') => { x.font = f; x.fillStyle = c; x.textAlign = al; x.fillText(t, px, py); return x.measureText(t).width; };
  // texto con tramos de distinto peso en una línea; {g: n} = n caracteres ilegibles en la foto, como barras
  const runs = (parts, px, py, size, c) => {
    x.textAlign = 'left'; x.fillStyle = c;
    for (const p of parts) {
      if (p.g) { x.font = font(400, size); const cw = x.measureText('n').width * 0.95;
        for (let i = 0, wl = p.g; i < wl; ) { const n = Math.min(wl - i, 3 + ((i * 7 + px) % 4)); x.globalAlpha = 0.75;
          x.beginPath(); x.roundRect(px, py - size * 0.5, n * cw, size * 0.42, size * 0.2); x.fill(); x.globalAlpha = 1; px += (n + 1) * cw; i += n + 1; }
        continue; }
      x.font = font(p.w || 400, size, p.i); x.fillText(p.t, px, py); px += x.measureText(p.t).width;
    }
  };
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // fondo y franja verde: gruesa (frente, sellos, tabla), bloque alto (datos de contacto), delgada (código de barras)
  x.fillStyle = Y; x.fillRect(0, 0, LW, LH);
  x.fillStyle = GB;
  x.fillRect(800, 387, LW - 800, LH - 387); x.fillRect(0, 387, 14, LH - 387);
  x.fillRect(12, 296, 456, LH - 296);
  x.fillRect(466, 458, 340, LH - 458);

  // ── Frente: TÉ HELADO DE JAZMÍN · logo · ORIGINAL · Cont. Net.
  txt('TÉ HELADO DE JAZMÍN', 806, 60, font(800, 44), G);
  { const s = 165, bx = 809, by = 172; // J en forma de gancho con punto, como en el logo
    x.strokeStyle = G; x.fillStyle = G; x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = s * 0.15;
    x.beginPath(); x.moveTo(bx + s * 0.52, by - s * 0.58); x.lineTo(bx + s * 0.52, by - s * 0.2);
    x.bezierCurveTo(bx + s * 0.52, by + s * 0.06, bx + s * 0.08, by + s * 0.08, bx + s * 0.08, by - s * 0.3); x.stroke();
    x.beginPath(); x.arc(bx + s * 0.27, by - s * 0.5, s * 0.075, 0, 7); x.fill();
    x.font = `800 ${s}px ${R}`; x.textAlign = 'left'; x.fillText('az', bx + s * 0.66, by);
    x.fillText('tea', bx + s * 0.62, 309);
    x.font = `600 34px ${R}`; x.fillText('®', 1178, 228); }
  txt('ORIGINAL', 1206, 352, font(800, 38), G, 'right');
  txt('Cont. Net. 500 ml', 1412, 468, font(500, 52), W, 'right');

  // ── Sellos de advertencia
  { const a1 = 75, cy = 214, cxs = [1300, 1450];
    const oct = (cx, ap) => { const rr = ap / Math.cos(Math.PI / 8); x.beginPath();
      for (let i = 0; i < 8; i++) { const an = Math.PI / 8 + i * Math.PI / 4; x[i ? 'lineTo' : 'moveTo'](cx + rr * Math.cos(an), cy + rr * Math.sin(an)); } x.closePath(); };
    x.fillStyle = W; x.strokeStyle = INK; x.lineWidth = 2.5;
    x.beginPath(); x.moveTo(1300 - 20, cy + a1 - 6); x.lineTo(1450 + 20, cy + a1 - 6); x.lineTo(1450 - 6, cy + a1 + 30); x.lineTo(1300 + 6, cy + a1 + 30); x.closePath(); x.fill(); x.stroke();
    for (const c of cxs) { oct(c, a1 + 3); x.fill(); x.stroke(); }
    x.fillStyle = W; x.beginPath(); x.rect(1300, cy + a1 - 8, 150, 12); x.fill();
    for (const c of cxs) { oct(c, a1 - 5); x.fillStyle = '#1c1c1c'; x.fill(); }
    txt('EXCESO', 1300, cy - 4, font(600, 25), W, 'center'); txt('CALORÍAS', 1300, cy + 26, font(600, 25), W, 'center');
    txt('EXCESO', 1450, cy - 4, font(600, 25), W, 'center'); txt('AZÚCARES', 1450, cy + 26, font(600, 25), W, 'center');
    txt('SECRETARÍA DE SALUD', 1375, cy + a1 + 21, font(700, 14), INK, 'center'); }

  // ── Declaración nutrimental
  { const nx = 1566, s = 25;
    txt('Declaración Nutrimental', nx, 62, font(800, 34), INK);
    txt('Por 100 ml', nx, 92, font(700, 27), INK);
    x.fillStyle = INK; x.fillRect(nx, 103, 462, 3); x.fillRect(nx, 283, 462, 3);
    const L = [[[{ t: 'Contenido energético 30 kcal (130 kJ)', w: 700 }], 131],
      [[{ t: 'Grasas totales 0 g, ' }, { t: 'Grasas saturadas 0 g,', w: 700 }], 158],
      [[{ t: 'Grasas trans 0 mg, ', w: 700, i: 1 }, { t: 'Sodio 14 mg, ', w: 700 }, { t: 'Hidratos' }], 185],
      [[{ t: 'de carbono disponibles 7.5 g, Azúcares 7 g,' }], 212],
      [[{ t: 'Azúcares añadidos 7 g, ', w: 700 }, { t: 'Fibra dietética 0 g,' }], 239],
      [[{ t: 'Proteínas 0 g' }], 266],
      [[{ t: 'Contenido energético por envase:', w: 700, i: 1 }], 312],
      [[{ t: '150 kcal (640 kJ)', w: 700 }], 340]];
    for (const [p, py] of L) runs(p, nx, py, s, INK);
    for (const [t, py] of [['Consérvame refrigerado antes y después de abrir.', 418], ['No me consumas si el cintillo de seguridad ha', 441], ['sido removido o alterado.', 464]])
      txt(t, nx + 231, py, font(600, 19), W, 'center'); }

  // ── Ingredientes, datos del fabricante y bloque verde de contacto
  { const cx0 = 24, s = 21;
    const L = [[[{ t: 'Ingredientes:', w: 700 }], 30],
      [[{ t: 'Infusión de té de jazmín (' }, { t: 'Jasminum officinale', i: 1 }, { t: '),' }], 55],
      [[{ t: 'Azúcares añadidos (azúcar de caña, Jugo de limón)' }], 80],
      [[{ t: 'y Ácido cítrico. ' }, { g: 13 }, { t: ' original. El color y turbidez' }], 105],
      [[{ t: 'pueden variar por ser un producto de origen natural.' }], 130],
      [[{ t: 'Hecho en México', w: 700 }], 170],
      [[{ t: 'Elaborado y ', w: 700 }, { g: 9 }, { t: ' por:', w: 700 }], 194],
      [[{ t: 'Corporation ', w: 700 }, { g: 12 }, { t: ' S.A. de C.V.', w: 700 }], 218],
      [[{ t: 'Los Altos ', w: 700 }, { g: 8 }, { t: ', Fracc. Pradera Dorada', w: 700 }], 242],
      [[{ t: 'C.P. 80050 Culiacán, Sinaloa, México', w: 700 }], 266]];
    for (const [p, py] of L) runs(p, cx0, py, s, INK);
    for (const [p, py] of [[[{ t: 'Para más información', w: 600 }], 344], [[{ t: 'relacionada ', w: 600 }, { g: 10 }], 366],
      [[{ t: '800 505 ', w: 600 }, { g: 4 }], 398], [[{ t: '(667) 754-', w: 600 }, { g: 4 }], 421], [[{ t: '(667) 754-', w: 600 }, { g: 4 }], 444]])
      runs(p, cx0, py, 18, W);
    const rx = 448;
    txt('jaztea.com.mx', rx, 400, font(500, 28), W, 'right');
    const ic = (icx, icy, k) => { x.beginPath(); x.arc(icx, icy, 15, 0, 7); x.fillStyle = W; x.fill(); x.fillStyle = GB; x.strokeStyle = GB; x.lineWidth = 2.4;
      if (k === 0) { x.beginPath(); x.roundRect(icx - 8, icy - 8, 16, 16, 5); x.stroke(); x.beginPath(); x.arc(icx, icy, 3.8, 0, 7); x.stroke(); x.beginPath(); x.arc(icx + 4.6, icy - 4.6, 1.2, 0, 7); x.fill(); }
      if (k === 1) { x.font = `800 24px Arial,sans-serif`; x.textAlign = 'center'; x.fillText('f', icx + 1, icy + 9); }
      if (k === 2) { x.beginPath(); x.ellipse(icx + 1, icy + 1, 8, 5.5, -0.25, 0, 7); x.fill(); x.beginPath(); x.arc(icx + 6, icy - 4, 3.4, 0, 7); x.fill();
        x.beginPath(); x.moveTo(icx - 7, icy + 4); x.quadraticCurveTo(icx - 11, icy - 6, icx - 9, icy - 8); x.lineTo(icx - 3, icy - 2); x.fill(); } };
    ic(rx - 128, 432, 0); ic(rx - 88, 432, 1); ic(rx - 48, 432, 2);
    { const wx = rx - 160, wy = 471; x.strokeStyle = W; x.lineWidth = 2.2; x.beginPath(); x.arc(wx, wy - 6, 9, 0.2, Math.PI * 2 - 0.9); x.stroke();
      x.beginPath(); x.moveTo(wx - 7, wy + 1); x.lineTo(wx - 9, wy + 5); x.lineTo(wx - 4, wy + 3); x.fillStyle = W; x.fill();
      runs([{ t: '(33) 1602 2', w: 500 }, { g: 2 }], wx + 14, wy, 20, W); } }

  // ── Reciclaje, BEBIDA ARTESANAL y código de barras (UPC-A 6 84576 00004 8)
  x.save(); x.translate(503, 434); x.rotate(-Math.PI / 2); runs([{ t: 'ENVASE ', w: 700 }, { t: '100%', w: 800 }, { t: ' RECICLABLE', w: 700 }], 0, 0, 27, G); x.restore();
  txt('BEBIDA ARTESANAL', 636, 46, font(800, 35), G, 'center');
  txt('Agítame bien, tómame frío.', 636, 77, font(500, 27), G, 'center');
  { const bx = 511, by = 86, bw = 250, bh = 366; x.fillStyle = '#f7f7f4'; x.fillRect(bx, by, bw, bh);
    // íconos: reciclaje, persona tirando basura, ESR
    const rc = [547, 196]; x.fillStyle = INK; x.strokeStyle = INK; x.lineWidth = 6; x.lineCap = 'butt';
    for (let i = 0; i < 3; i++) { const a0 = -Math.PI / 2 + i * 2 * Math.PI / 3 + 0.35, a1 = a0 + 1.35;
      x.beginPath(); x.arc(rc[0], rc[1], 17, a0, a1); x.stroke();
      const hx = rc[0] + 17 * Math.cos(a1), hy = rc[1] + 17 * Math.sin(a1), tx = -Math.sin(a1), ty = Math.cos(a1), nx2 = Math.cos(a1), ny2 = Math.sin(a1);
      x.beginPath(); x.moveTo(hx + tx * 9, hy + ty * 9); x.lineTo(hx + nx2 * 8, hy + ny2 * 8); x.lineTo(hx - nx2 * 8, hy - ny2 * 8); x.closePath(); x.fill(); }
    const mx = 555, my = 268; x.beginPath(); x.arc(mx, my - 26, 6, 0, 7); x.fill();
    x.beginPath(); x.roundRect(mx - 7, my - 18, 14, 26, 4); x.fill(); x.fillRect(mx - 6, my + 4, 5, 22); x.fillRect(mx + 1, my + 4, 5, 22);
    x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(mx - 5, my - 12); x.lineTo(mx - 17, my - 2); x.stroke();
    x.lineWidth = 2.5; x.beginPath(); x.moveTo(mx - 30, my + 4); x.lineTo(mx - 27, my + 25); x.lineTo(mx - 16, my + 25); x.lineTo(mx - 13, my + 4); x.stroke();
    x.fillRect(mx - 24, my - 7, 3, 3); x.fillRect(mx - 20, my - 2, 3, 3);
    const ex = 547, ey = 334; x.lineWidth = 3.5; x.beginPath(); x.arc(ex, ey, 15, 0.5, Math.PI * 2 - 0.3); x.stroke();
    x.beginPath(); x.moveTo(ex + 15, ey - 10); x.lineTo(ex + 20, ey - 3); x.lineTo(ex + 11, ey - 3); x.closePath(); x.fill();
    txt('ESR', ex, ey + 5, font(800, 13), INK, 'center');
    for (const [t, py] of [['EMPRESA', 362], ['SOCIALMENTE', 372], ['RESPONSABLE', 382]]) txt(t, ex, py, font(800, 10), INK, 'center');
    // código de barras girado 90°: inicio arriba, números a la izquierda
    const Lc = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
    const d = '684576000048'.split('').map(Number);
    let bits = '101'; for (let i = 0; i < 6; i++) bits += Lc[d[i]]; bits += '01010';
    for (let i = 6; i < 12; i++) bits += Lc[d[i]].replace(/./g, b => b === '1' ? '0' : '1'); bits += '101';
    const m = 3.3, y0 = 110, xL = 618, xR = 748;
    const guard = i => i < 3 || i > 91 || (i >= 45 && i <= 49);
    x.fillStyle = '#111';
    for (let i = 0; i < bits.length; i++) if (bits[i] === '1') x.fillRect(guard(i) ? xL - 14 : xL, y0 + i * m, xR - (guard(i) ? xL - 14 : xL), m);
    const dg = (t, cy) => { x.save(); x.translate(xL - 36, cy); x.rotate(Math.PI / 2); txt(t, 0, 0, `500 22px ${B}`, '#111', 'center'); x.restore(); };
    dg('6', y0 - 14); dg('84576', y0 + 26 * m); dg('00004', y0 + 70 * m); dg('8', y0 + 95 * m + 14); }

  // ── Emblema circular sobre la franja verde
  x.beginPath(); x.arc(800, 452, 36, 0, 7); x.fillStyle = W; x.fill();
  txt('壽', 800, 469, '700 44px "Noto Sans SC","PingFang SC","Microsoft YaHei",serif', G, 'center');
}
drawLabel();
const labelTex = new THREE.CanvasTexture(lc);
labelTex.colorSpace = THREE.SRGBColorSpace; labelTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
fontsReady.then(() => Promise.all(['800 100px "Baloo 2"', '400 20px "Barlow Semi Condensed"', '700 20px "Barlow Semi Condensed"', '800 20px "Barlow Semi Condensed"', 'italic 700 20px "Barlow Semi Condensed"'].map(f => document.fonts?.load(f)))).then(() => {
  if (labelMat.map === labelTex) { drawLabel(); labelTex.needsUpdate = true; }
}).catch(() => {});

/* Materiales */
const bottleDrops = dropTex(3, 4), labelDrops = dropTex(3, 0.8);
const embossH = embossHeights(); embossDisp = boxBlur(embossH, EW, EH, 3, 2);
const embossTex = embossNormalTexture(embossH);
const petMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, roughness: 0.035, thickness: 0.05, ior: 1.46, specularIntensity: 0.85, envMapIntensity: 0.9, side: THREE.DoubleSide, normalMap: embossTex, normalScale: new THREE.Vector2(1, 1), clearcoat: 0.001, clearcoatRoughness: 0.04, clearcoatNormalMap: bottleDrops, clearcoatNormalScale: new THREE.Vector2(1, 1) });
const labelMat = new THREE.MeshPhysicalMaterial({ map: labelTex, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.12, envMapIntensity: 0.9, clearcoatNormalMap: labelDrops, clearcoatNormalScale: new THREE.Vector2(0, 0) });
const capMat = new THREE.MeshPhysicalMaterial({ color: 0x1d9640, roughness: 0.42, clearcoat: 0.3, side: THREE.DoubleSide });
const spoutMat = new THREE.MeshPhysicalMaterial({ color: 0xf4f4f0, roughness: 0.38, side: THREE.DoubleSide });
const coverMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, roughness: 0.08, thickness: 0.03, ior: 1.5, side: THREE.DoubleSide });

// Líquido: se recorta contra un plano en espacio mundo que se inclina con la física (oleaje)
const LU = { uFill: { value: 0 }, uWob: { value: new THREE.Vector2() }, uCenter: { value: new THREE.Vector3() }, uTime: { value: 0 }, uTop: { value: new THREE.Color(0xd88a2e) }, uGlow: { value: new THREE.Color(0xe0861f) } };
const liquidMat = new THREE.MeshPhysicalMaterial({ color: 0x9a5214, roughness: 0.12, side: THREE.DoubleSide, envMapIntensity: 0.9 });
liquidMat.onBeforeCompile = s => {
  Object.assign(s.uniforms, LU);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWPos; uniform float uFill, uTime; uniform vec2 uWob; uniform vec3 uCenter, uTop, uGlow;`)
    .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
vec3 rel = vWPos - uCenter; float amp = length(uWob);
float surf = uFill + uWob.x * rel.x + uWob.y * rel.z + (0.002 + 0.03 * amp) * sin(rel.x * 26.0 + uTime * 5.0) * sin(rel.z * 22.0 - uTime * 4.2);
if (vWPos.y > surf) discard;`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float fr = 1.0 - abs(dot(normal, normalize(vViewPosition)));
totalEmissiveRadiance += uGlow * (0.12 + 0.55 * fr * fr);`)
    .replace('#include <opaque_fragment>', `if (!gl_FrontFacing) outgoingLight = uTop * (0.8 + 0.12 * sin(rel.x * 30.0 + uTime * 3.0) + 0.08 * sin(rel.z * 34.0 - uTime * 2.6));
#include <opaque_fragment>`);
};

/* Ensamble */
const rig = new THREE.Group(), turn = new THREE.Group(), model = new THREE.Group();
scene.add(rig); rig.add(turn); turn.add(model);
const H = (BASE - 65) * PX; model.position.y = -H / 2;
const bodyPts = bodyProfile(0);
// fondo hundido: 5 nervios en estrella desde un botón central con un puntito, hasta el aro de apoyo
function baseRelief(r, y, phi) {
  if (y > yU(942)) return 0;
  const rp = r / PX, k = TAU / 5, a = Math.abs(((phi + 0.31) % k + k) % k - k / 2), d = a * rp;
  let h = 5.2 * sm(8, 18, rp) * (1 - sm(70, 88, rp)) * Math.exp(-((d / (3.6 + rp * 0.1)) ** 2));
  h += 3.5 * (1 - sm(7, 11, rp)) - 1.8 * (1 - sm(1.8, 3.6, rp));
  return -h * PX;
}
model.add(new THREE.Mesh(lathe(bodyPts, 384, relief, baseRelief), petMat));
const rAt = y => { for (let i = 1; i < bodyPts.length; i++) { const a = bodyPts[i - 1], b = bodyPts[i]; if (y >= a.y && y <= b.y) return a.x + (b.x - a.x) * (y - a.y) / Math.max(1e-6, b.y - a.y); } return 0; };
const liquid = new THREE.Mesh(lathe(bodyProfile(2.4, 300), 192, (r, y, phi) => flutes(r, y, phi) - rings(y, 6, 4.5)), liquidMat);
model.add(liquid);
// la etiqueta termoencogible sigue la curva del cuerpo, 1.8 px por fuera del plástico, y se hunde apenas sobre las ranuras
const labPts = []; for (let j = 0; j <= 160; j++) { const y = yU(519) + (yU(334) - yU(519)) * j / 160; labPts.push(new THREE.Vector2(rAt(y) + 1.8 * PX - rings(y, 2.6, 6), y)); }
const lab = new THREE.Mesh(new THREE.LatheGeometry(labPts, 192, Math.PI, Math.PI * 2), labelMat);
model.add(lab);
/* Tapa deportiva (medida de tus fotos): verde con estrías finas y una ranura que separa la banda de abajo,
   base transparente con dientes, capuchón transparente de orilla redondeada, boquilla blanca y punto verde */
const ribs = (n, amp) => th => amp * Math.pow(0.5 + 0.5 * Math.sin(th * n), 2);
const capRibs = ribs(90, 0.0026), baseTeeth = ribs(64, 0.0018);
model.add(new THREE.Mesh(lathe([P(221,57.5),P(221,63.8),P(219.6,64.6),P(205.6,64.6),P(204.6,63.2),P(203.6,63.2),P(202.6,64.6),P(165,64.6),P(161.6,63.7),P(159.9,61.6),P(159.3,58.6),P(159.3,50)], 256,
  (r, y, th) => (y > yU(202.2) && y < yU(163)) ? r + capRibs(th) : r), capMat));
model.add(new THREE.Mesh(lathe([P(164.5,54.8),P(151.5,54.8),P(145.2,54.8),P(144,54),P(143.2,50.6),P(142.4,50),P(75,50),P(69.4,48.7),P(66.4,45.8),P(65.3,42),P(65,37),P(65,0)], 192,
  (r, y, th) => (y > yU(163.5) && y < yU(151.5)) ? r + baseTeeth(th) : r), coverMat));
// la parte verde continúa hacia arriba por dentro del aro transparente, hasta la base de la boquilla blanca
model.add(new THREE.Mesh(lathe([P(160,53.4),P(142.2,53.4),P(141.2,52.4),P(140.8,46),P(140.8,0)], 192,
  (r, y, th) => (y > yU(158) && y < yU(143)) ? r + ribs(64, 0.0012)(th + 0.05) : r), capMat));
model.add(new THREE.Mesh(lathe([P(141,38.5),P(139.5,37),P(132,36.3),P(80,36.2),P(77.7,35.6),P(76.7,34.1),P(76.5,31),P(76.5,17.5),P(76.6,0)], 128), spoutMat));
model.add(new THREE.Mesh(lathe([P(76.6,16.6),P(76.1,16.6),P(75.8,15.9),P(75.8,0)], 64), new THREE.MeshPhysicalMaterial({ color: 0x157a55, roughness: 0.35, clearcoat: 0.4 })));

// sombra de contacto suave
const sc = document.createElement('canvas'); sc.width = sc.height = 128;
{ const g = sc.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(.5, 'rgba(0,0,0,.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; shadow.position.y = -H / 2 - 0.03; scene.add(shadow);

/* Estado y física */
const st = { spin: -0.35, spinVel: 0, idle: reduced ? 0.12 : 0.32, auto: true, rotTarget: null, tilt: 0, tiltV: 0, dragTilt: 0, lean: 0, drag: false, lx: 0, ly: 0, lt: 0, shake: 0, px: 0, py: 0, fill: 0.95, drops: 0, dropsT: 0 };
if (opt.fill) st.fill = Math.max(0.15, Math.min(1, parseFloat(opt.fill) || 0.95));
if (opt.drops === 'true') st.drops = st.dropsT = 1;
if (opt.idle !== undefined && !isNaN(parseFloat(opt.idle))) st.idle = parseFloat(opt.idle);
const MAXFILL = yU(240);
const ref = new THREE.Vector3(), prevRef = new THREE.Vector3(), vel = new THREE.Vector3(), prevVel = new THREE.Vector3(), acc = new THREE.Vector3();
const wob = new THREE.Vector2(), wobV = new THREE.Vector2(), target = new THREE.Vector2();
let prevSpinVel = 0, first = true;

canvas.addEventListener('pointerdown', e => { st.drag = true; st.auto = false; st.rotTarget = null; st.lx = e.clientX; st.ly = e.clientY; st.lt = performance.now(); canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => {
  const r = canvas.getBoundingClientRect(); st.px = ((e.clientX - r.left) / r.width) * 2 - 1; st.py = ((e.clientY - r.top) / r.height) * 2 - 1;
  if (!st.drag) return;
  const now = performance.now(), dt = Math.max(8, now - st.lt) / 1000, dx = e.clientX - st.lx, dy = e.clientY - st.ly;
  st.spin += dx * 0.009; st.spinVel = st.spinVel * 0.5 + (dx * 0.009 / dt) * 0.5;
  st.dragTilt = Math.max(-0.7, Math.min(0.7, st.dragTilt + dy * 0.004));
  st.lx = e.clientX; st.ly = e.clientY; st.lt = now;
});
const endDrag = () => { if (!st.drag) return; st.drag = false; st.dragTilt = 0; setTimeout(() => { if (!st.drag && st.rotTarget === null) st.auto = true; }, 1600); };
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('pointerleave', () => { st.px = st.py = 0; });
canvas.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') api.spin(-3); if (e.key === 'ArrowRight') api.spin(3); if (e.key === ' ') { e.preventDefault(); api.shake(); } });

const api = window.jaztea = {
  shake() { st.shake = 1; },
  spin(v = 6) { st.rotTarget = null; st.spinVel += v; },
  setFill(f) { st.fill = Math.max(0.15, Math.min(1, f)); },
  setDroplets(on) { st.dropsT = on ? 1 : 0; },
  setRotation(y) { st.auto = false; st.rotTarget = y; },
  auto() { st.rotTarget = null; st.auto = true; },
  setLabel(src) { new THREE.TextureLoader().load(src, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = labelTex.anisotropy; labelMat.map = t; labelMat.needsUpdate = true; }); }
};
if (LABEL_URL) api.setLabel(LABEL_URL);

function fit() {
  const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  const need = Math.max(2.55 / 2 / Math.tan(THREE.MathUtils.degToRad(14)), 0.9 / camera.aspect / 2 / Math.tan(THREE.MathUtils.degToRad(14)));
  camera.position.set(0, need * 0.055, need); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
}
const ro = new ResizeObserver(fit); ro.observe(view); fit();
let visible = true;
const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; }); io.observe(view);

const clock = new THREE.Clock(), tmp = new THREE.Vector3();
let ready = false;
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(Math.max(clock.getDelta(), 1 / 240), 1 / 30), t = clock.elapsedTime;
  if (!visible) return;
  // giro
  if (st.rotTarget !== null) st.spinVel = (st.rotTarget - st.spin) * 6;
  else if (!st.drag) st.spinVel += ((st.auto ? st.idle : 0) - st.spinVel) * Math.min(1, dt * 1.4);
  if (!st.drag) st.spin += st.spinVel * dt;
  turn.rotation.y = st.spin;
  // inclinación y balanceo
  const tiltT = st.drag ? st.dragTilt : st.py * 0.07;
  st.tiltV += ((tiltT - st.tilt) * 40 - st.tiltV * 7) * dt; st.tilt += st.tiltV * dt;
  const leanT = Math.max(-0.32, Math.min(0.32, -st.spinVel * 0.03)) - st.px * 0.06;
  st.lean += (leanT - st.lean) * Math.min(1, dt * 5);
  let sx = 0, sz = 0;
  if (st.shake > 0) { st.shake = Math.max(0, st.shake - dt * 1.1); const k = st.shake * st.shake; sx = Math.sin(t * 30) * 0.075 * k; sz = Math.sin(t * 30 + 1.4) * 0.25 * k; }
  rig.rotation.set(st.tilt, 0, st.lean + sz);
  rig.position.set(sx, reduced ? 0 : Math.sin(t * 1.25) * 0.035, 0);
  shadow.scale.setScalar(1 - rig.position.y * 2.5); shadow.material.opacity = 0.9 - rig.position.y * 4;
  // física del té: un resorte amortiguado sigue la aceleración del punto de llenado
  const fillLocal = 0.08 + (MAXFILL - 0.08) * st.fill;
  rig.updateMatrixWorld(true);
  ref.copy(model.localToWorld(tmp.set(0, fillLocal, 0)));
  if (first) { prevRef.copy(ref); first = false; }
  vel.subVectors(ref, prevRef).divideScalar(dt); acc.subVectors(vel, prevVel).divideScalar(dt);
  prevRef.copy(ref); prevVel.copy(vel);
  const spinAcc = (st.spinVel - prevSpinVel) / dt; prevSpinVel = st.spinVel;
  target.set(-acc.x * 0.012 - spinAcc * 0.0025, -acc.z * 0.012);
  target.x += Math.sin(t * 6.3) * Math.min(0.12, Math.abs(st.spinVel) * 0.012);
  target.clampScalar(-0.9, 0.9);
  wobV.x += ((target.x - wob.x) * 58 - wobV.x * 1.5) * dt; wobV.y += ((target.y - wob.y) * 58 - wobV.y * 1.5) * dt;
  wob.addScaledVector(wobV, dt).clampScalar(-1, 1);
  if (!Number.isFinite(wob.x + wob.y + wobV.x + wobV.y)) { wob.set(0, 0); wobV.set(0, 0); }
  LU.uCenter.value.copy(ref); LU.uFill.value = ref.y; LU.uWob.value.copy(wob); LU.uTime.value = t;
  // gotas
  st.drops += (st.dropsT - st.drops) * Math.min(1, dt * 3);
  petMat.clearcoat = 0.001 + st.drops; labelMat.clearcoatNormalScale.setScalar(st.drops * 0.6);
  petMat.roughness = 0.035 + st.drops * 0.05;
  renderer.render(scene, camera);
  if (!ready) { ready = true; host.dispatchEvent(new CustomEvent('jaztea:ready', { bubbles: true, detail: api })); }
}
frame();

return api;
}

// busca el contenedor; si la página lo crea después (constructores como GoHighLevel), lo espera hasta 15 s
const find = () => document.querySelector('[data-jaztea]') || document.getElementById('jaztea-3d');
const start = el => { if (!el.dataset.jazteaMounted) { el.dataset.jazteaMounted = '1'; mountJaztea(el); } };
const first = find();
if (first) start(first);
else {
  const mo = new MutationObserver(() => { const el = find(); if (el) { mo.disconnect(); start(el); } });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(() => { mo.disconnect(); if (!find()) console.warn('Botella Jaztea: no encontré un contenedor con id="jaztea-3d".'); }, 15000);
}

export { mountJaztea };
