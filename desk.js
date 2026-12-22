(() => {
'use strict';
// Seated desk view: walk-in film → still frame you can look around → computer or phone.
// All positions are in the film's 1920x1080 pixels (measured on desk-still.png).
const W = 1920, H = 1080;
const MONITOR = [[642,238],[1312,240],[1308,553],[646,553]];   // main monitor glass: TL, TR, BR, BL
const PHONE   = [[468,725],[577,724],[472,845],[335,843]];     // phone glass
const ZOOM_PC    = {cx: 977, cy: 445, w: 760, h: 440};          // using the PC: close on the monitor (about 85% of the width), bezel in view
const PHONE_FACE = [[470,722],[578,724],[478,845],[333,843]];   // phone's top face incl. rim: TL, TR, BR, BL
const LOOK = {zoom: 1.1, panX: 4.2, panY: 2.6, turn: 2.2};      // how far the head turns with the mouse (% / deg)

const $ = s => document.querySelector(s);
const room = $('#room'), frame = $('#frame'), look = $('#look'), video = $('#walk'), still = $('#still');
const screenUi = $('#screen-ui'), phoneUi = $('#phone-ui'), hotspots = $('#hotspots'), tag = $('#tag'), hint = $('#hint'), skip = $('#skip');
const pc = $('#pc'), phone = $('#phone');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- cover-fit the frame to the window ---------- */
// On a portrait phone the room is wider than the screen; `pan` slides it sideways (swipe to look around).
const touch = matchMedia('(hover: none) and (pointer: coarse)').matches;
let fitS = 1, pan = 0, panMax = 0, panT = 0;   // pan: where the view is; panT: where the swipe wants it
function fit() {
  fitS = Math.max(innerWidth / W, innerHeight / H);
  panMax = Math.max(0, (W * fitS - innerWidth) / 2);
  pan = Math.max(-panMax, Math.min(panMax, pan)); panT = pan;
  placeFrame();
}
function placeFrame() { frame.style.transform = `translate(${-W / 2 * fitS + (touch ? 0 : pan)}px, ${-H / 2 * fitS}px) scale(${fitS})`; }
addEventListener('resize', fit); fit();
if (touch) room.classList.add('touch');
video.src = touch || innerWidth < 900 ? 'walk-to-desk-mobile.mp4' : 'walk-to-desk.mp4';

/* ---------- warp an element of size w x h onto four corners (TL,TR,BR,BL) ---------- */
function fitQuad(el, w, h, q) {
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]] = q;
  // square -> quad homography (Heckbert), then scale the unit square to w x h
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den, hh = (dx1 * sy - sx * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, c = x0;
  const d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3, f = y0;
  const m = [a / w, d / w, 0, g / w,  b / h, e / h, 0, hh / h,  0, 0, 1, 0,  c, f, 0, 1];
  el.style.transform = `matrix3d(${m.map(v => +v.toFixed(10)).join(',')})`;
}
fitQuad(screenUi, 1000, 470, MONITOR);
fitQuad(phoneUi, 200, 420, PHONE);
// the portrait monitor: VS Code (vscode.js), lit once you've signed in
const MONITOR2 = [[1352,164.5],[1625.5,162],[1614,587.5],[1344.5,588.5]];
const screen2 = window.makeVSCode(document.querySelector('script[src^="desk.js"]').src);
screenUi.after(screen2);
const fitScreen2 = q => fitQuad(screen2, 520, 820, q);
fitScreen2(MONITOR2);
// where points of the room land when the main monitor's glass moves from MONITOR to q (the camera drift in the phone clips)
function drift(q, pts) {
  const A = MONITOR.flatMap(([x, y], i) => { const [u, v] = q[i]; return [[x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]]; });
  for (let i = 0; i < 8; i++) {                             // Gauss-Jordan
    let p = i; for (let k = i + 1; k < 8; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
    [A[i], A[p]] = [A[p], A[i]];
    for (let k = 0; k < 8; k++) if (k !== i) { const f = A[k][i] / A[i][i]; for (let j = i; j < 9; j++) A[k][j] -= f * A[i][j]; }
  }
  const h = A.map((row, i) => row[8] / row[i]);
  return pts.map(([x, y]) => { const w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; });
}

/* ---------- clock ---------- */
function tick() {
  const now = new Date();
  const t = now.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});
  const d = now.toLocaleDateString([], {weekday: 'long', month: 'long', day: 'numeric'});
  document.querySelectorAll('[data-clock]').forEach(n => n.textContent = t);
  document.querySelectorAll('[data-date]').forEach(n => n.textContent = d);
  const short = now.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'}).replace(/\s?[AP]M$/i, '');
  document.querySelectorAll('[data-clock-short]').forEach(n => n.textContent = short);
  document.querySelectorAll('[data-dow]').forEach(n => n.textContent = now.toLocaleDateString([], {weekday: 'short'}));
  document.querySelectorAll('[data-dow-long]').forEach(n => n.textContent = now.toLocaleDateString([], {weekday: 'long'}));
  document.querySelectorAll('[data-dom]').forEach(n => n.textContent = now.getDate());
}
tick(); setInterval(tick, 15000);

/* ---------- head movement ---------- */
let mode = 'film';            // film | desk | zooming | lock (at the computer, not signed in yet) | pc | phone
let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
// yaw/roll: on touch screens swiping turns your head. That's a rotation of the view around your eye (2200 frame px in
// front of the photo, the same depth as the perspective), not a slide: the side you turn toward swings in and grows,
// the far side recedes. On a desktop yaw stays 0 and the mouse look below is unchanged.
const EYE = 2200;
let yaw = 0, roll = 0;
const headTransform = (px, py, k = LOOK.zoom, cx = 0, cy = 0) =>
  `perspective(${EYE}px) rotateZ(${roll.toFixed(3)}deg) translate(${cx}px, ${cy}px) translate(${(-px * LOOK.panX).toFixed(3)}%, ${(-py * LOOK.panY).toFixed(3)}%) rotateY(${(px * LOOK.turn).toFixed(3)}deg) rotateX(${(-py * LOOK.turn * .6).toFixed(3)}deg) translateZ(${EYE}px) rotateY(${yaw.toFixed(3)}deg) translateZ(-${EYE}px) scale(${k})`;
function follow() {
  raf = 0;
  if (mode !== 'desk' && mode !== 'phone') return;
  const g = mode === 'phone' ? .45 : 1;                       // holding the phone: the head moves less
  x += (tx * g - x) * .08; y += (ty * g - y) * .08;
  look.style.transform = headTransform(x, y);
  if (Math.abs(tx * g - x) > .001 || Math.abs(ty * g - y) > .001) raf = requestAnimationFrame(follow);
}
const kick = () => { if (!raf) raf = requestAnimationFrame(follow); };
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch' || reduced || grab) return;   // hold the head still while dragging the desk mouse
  tx = Math.max(-1, Math.min(1, e.clientX / innerWidth * 2 - 1));
  ty = Math.max(-1, Math.min(1, e.clientY / innerHeight * 2 - 1));
  kick();
  if (tag.classList.contains('on')) { tag.style.left = e.clientX + 'px'; tag.style.top = e.clientY + 'px'; }
}, {passive: true});

/* ---------- film → desk ---------- */
function settle() {
  if (mode !== 'film') return;
  still.hidden = false; video.hidden = true; video.pause();
  screenUi.hidden = false; phoneUi.hidden = false; hotspots.removeAttribute('hidden'); skip.hidden = true;
  $('#desk-mouse').hidden = false; $('#desk-phone').hidden = false; setTimeout(drawKeys);
  setTimeout(() => dispatchEvent(new Event('desk-settled')), reduced ? 0 : 700);   // the hand comes to the mouse
  mode = 'desk';
  // start exactly on the film's framing, then ease into the slightly zoomed "head" view
  look.classList.remove('tracking');
  look.style.transform = headTransform(0, 0, 1);
  if (!reduced) {
    void look.offsetWidth;
    look.style.transform = headTransform(x, y);
    setTimeout(() => { look.classList.add('tracking'); kick(); }, 900);
  }
  if (phoneOnly()) {
    // phones: the computer is off limits; you get the phone, picked up for you once the room has settled
    hint.textContent = 'Swipe to look around · tap the phone';
    document.querySelectorAll('.dot').forEach((d, i) => d.hidden = i === 0);   // only the phone's dot
    setTimeout(() => { if (mode === 'desk' && phoneOnly()) enter('phone'); }, reduced ? 300 : 1400);
  } else if (touch) {
    hint.textContent = 'Swipe to look around · tap the glowing dots';
    $('.lock-hint').textContent = 'Tap the screen to log in';
    document.querySelectorAll('.dot').forEach(d => d.hidden = false);
    if (panMax > 0 && !reduced) setTimeout(peek, 900);           // show there is more room to either side
  }
  hint.hidden = false; setTimeout(() => hint.classList.add('fade'), touch ? 8000 : 6000);
}
video.addEventListener('ended', settle);
skip.addEventListener('click', settle);
if (reduced || new URLSearchParams(location.search).has('skip')) settle();
else video.play().catch(settle);

/* ---------- touch: swipe to look around ---------- */
// Not a flat slide: your finger sets where you want to look, the view eases there with a little weight, and the
// head turns with it (perspective rotation that lags slightly behind) and dips a touch while it's moving.
let swipe = null, swiped = false, panV = 0, glideRaf = 0, headRaf = 0;
function headStep() {
  headRaf = 0;
  const d = panT - pan;
  pan += d * .12; if (Math.abs(d) < .3) pan = panT;
  // how far the swipe wants to look (screen px at the middle of the view) -> a yaw angle about the eye
  yaw = -Math.atan(pan / fitS / EYE) * 180 / Math.PI;          // drag right: the room comes with your finger (you look left)
  roll = Math.max(-.8, Math.min(.8, d * .004));                 // a slight lean into the turn while it moves
  ty = Math.min(.3, Math.abs(d) / 300);                         // and a small dip of the head
  if (mode === 'desk' || mode === 'phone') { look.style.transform = headTransform(x, y); kick(); }
  if (pan !== panT || roll) headRaf = requestAnimationFrame(headStep);
  else if (ty) { ty = 0; kick(); }
}
const turnTo = to => { panT = Math.max(-panMax * 1.08, Math.min(panMax * 1.08, to)); if (!headRaf) headRaf = requestAnimationFrame(headStep); };
function glideTo(to, dur = 600) {                              // a deliberate glance (peek, re-centring)
  cancelAnimationFrame(glideRaf);
  const from = panT, t0 = performance.now();
  const step = now => {
    const p = Math.min(1, (now - t0) / dur), e = p < .5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
    turnTo(from + (to - from) * e);
    if (p < 1) glideRaf = requestAnimationFrame(step);
  };
  glideRaf = requestAnimationFrame(step);
}
function peek() {                                               // a slow glance toward the phone and back
  if (mode !== 'desk' || swipe) return;
  glideTo(panMax * .75, 1300);
  setTimeout(() => { if (mode === 'desk' && !swipe) glideTo(0, 1300); }, 1800);
}
room.addEventListener('pointerdown', e => {
  swiped = false;
  if (e.pointerType !== 'touch' || mode !== 'desk' || !panMax) return;
  cancelAnimationFrame(glideRaf);
  swipe = {id: e.pointerId, x: e.clientX, pan: panT, lx: e.clientX, lt: performance.now(), moved: 0}; panV = 0;
});
room.addEventListener('pointermove', e => {
  if (!swipe || e.pointerId !== swipe.id) return;
  const dx = e.clientX - swipe.x; swipe.moved = Math.max(swipe.moved, Math.abs(dx));
  let p = swipe.pan + dx * 1.15;
  if (p > panMax) p = panMax + (p - panMax) * .25;              // the neck only turns so far
  if (p < -panMax) p = -panMax + (p + panMax) * .25;
  turnTo(p);
  const now = performance.now(); panV = (e.clientX - swipe.lx) / Math.max(1, now - swipe.lt); swipe.lx = e.clientX; swipe.lt = now;
});
const endSwipe = e => {
  if (!swipe || e.pointerId !== swipe.id) return;
  swiped = swipe.moved > 10; swipe = null;
  turnTo(Math.max(-panMax, Math.min(panMax, panT + panV * 220)));   // carry on a little, then settle in range
};
room.addEventListener('pointerup', endSwipe); room.addEventListener('pointercancel', endSwipe);
room.addEventListener('click', e => { if (swiped) { e.stopPropagation(); e.preventDefault(); swiped = false; } }, true);   // a swipe is not a tap

/* ---------- hotspots ---------- */
const spots = {
  pc:    {el: $('#hs-pc'),    label: 'Use computer', cls: 'hover-pc'},
  phone: {el: $('#hs-phone'), label: 'Check phone',  cls: 'hover-phone'},
};
for (const [name, s] of Object.entries(spots)) {
  const on = e => {
    if (mode !== 'desk' || name === 'pc' && phoneOnly()) return;   // phones: no "Use computer" invitation
    room.classList.add(s.cls);
    if (touch) return;                                          // no hover labels on touch screens; the dots do that job
    tag.textContent = s.label; tag.classList.add('on');
    const r = e.clientX ? {x: e.clientX, y: e.clientY} : centerOf(s.el);
    tag.style.left = r.x + 'px'; tag.style.top = r.y + 'px';
  };
  const off = () => { room.classList.remove(s.cls); tag.classList.remove('on'); };
  s.el.addEventListener('pointerenter', on); s.el.addEventListener('focus', on);
  s.el.addEventListener('pointerleave', off); s.el.addEventListener('blur', off);
  s.el.addEventListener('click', () => enter(name));
  s.el.addEventListener('keydown', e => { if (mode === 'desk' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); enter(name); } });
}
function centerOf(el) { const r = el.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; }

/* ---------- zoom in / out ---------- */
// zoom so the region z fits the part of the room the window actually shows (the frame is cover-fitted,
// so a tall or narrow window already crops the room's sides)
const zoomK = z => Math.min(innerWidth / fitS / z.w, innerHeight / fitS / z.h);
function zoomTo(z) {
  const k = zoomK(z);
  // keep the zoomed view inside the room: never centre so close to an edge that the window shows past it
  const hw = innerWidth / fitS / k / 2, hh = innerHeight / fitS / k / 2;
  z = {...z, cx: Math.max(hw, Math.min(W - hw, z.cx)), cy: Math.max(hh, Math.min(H - hh, z.cy))};
  look.classList.remove('tracking');
  look.style.transform = headTransform(0, 0, k, -(z.cx - W / 2) * k, -(z.cy - H / 2) * k);
}
// After you sign in, the monitor in the room shows the desktop: a scaled copy of the computer view (#pc), refreshed
// whenever you leave it, on resize and every so often for the clock. Zooming in and out then shows the same screen.
let signedIn = false;
const mirror = $('#mirror');
function updateMirror() {
  if (!signedIn) return;
  // the desktop's own size (same shape as the monitor), from placePC: offsetWidth reads 0 while #pc is hidden,
  // which blanked the monitor every time you zoomed in
  const vw = parseFloat(pc.style.width), vh = parseFloat(pc.style.height);
  if (!vw || !vh) return;
  const c = pc.cloneNode(true);
  c.removeAttribute('id'); c.hidden = false; c.classList.add('on'); c.classList.remove('full'); c.inert = true; c.style.transform = 'none';
  c.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
  c.querySelector('.start')?.classList.remove('open');
  Object.assign(c.style, {width: vw + 'px', height: vh + 'px'});
  mirror.replaceChildren(c);
  mirror.style.transform = `scale(${1000 / vw})`;
}
function signIn() { if (signedIn) return; signedIn = true; screenUi.classList.add('signed-in'); }
// The desktop runs on the monitor itself: #pc lives in the room's frame, warped onto the screen's corners, and is laid
// out at about the size it appears at once zoomed in, so text stays crisp.
look.append(pc);
function placePC() {
  const kz = zoomK(ZOOM_PC), fs = fitS;
  const wv = Math.max(560, Math.round((MONITOR[1][0] - MONITOR[0][0]) * kz * fs)), hv = Math.round(wv * 470 / 1000);
  pc.style.width = wv + 'px'; pc.style.height = hv + 'px';
  // a real screen doesn't keep full-size bars when it gets smaller: --c shrinks the taskbar, title bars, Start and the note with it
  const c = Math.max(.6, Math.min(1, wv / 1150));
  pc.style.setProperty('--c', c.toFixed(3));
  pc.classList.toggle('narrow', wv / c < 1000);                   // cramped taskbar: drop the weather, shorten search
  fitQuad(pc, wv, hv, MONITOR);
}
placePC();
// Small or portrait screens: the monitor is too small to use, so once you've zoomed in the desktop leaves the monitor
// and fills the screen (windows open full size); standing up puts it back on the monitor.
const smallScreen = () => innerWidth < 760 || innerWidth < innerHeight * .9;
function pcFull(on) {
  if (on === pc.classList.contains('full')) return;
  if (on) { document.body.append(pc); pc.classList.add('full', 'narrow'); }
  else { look.append(pc); pc.classList.remove('full'); placePC(); }
}
addEventListener('resize', () => {
  if (mode === 'pc') pcFull(smallScreen());
  if (!pc.classList.contains('full')) placePC();
  if (mode === 'lock' && phoneOnly()) leave();
  else if (mode === 'pc' || mode === 'lock') zoomTo(ZOOM_PC);
});
// using the computer: your pointer on the desktop moves the desk mouse across the pad (and the hand with it)
let padTarget = null;
addEventListener('pointermove', e => {
  if (mode !== 'pc' || e.pointerType === 'touch') return;
  const r = pc.getBoundingClientRect();
  const u = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), v = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
  padTarget = [1262 + u * 118, 756 + v * 66];               // the part of the pad the mouse can roam (frame px)
  if (!padRaf) padRaf = requestAnimationFrame(padStep);
}, {passive: true});
let padRaf = 0;
function padStep() {
  padRaf = 0; if (!padTarget || mode !== 'pc') return;
  mx += (padTarget[0] - mx) * .35; my += (padTarget[1] - my) * .35; clampMouse(); placeMouse();
  if (Math.abs(padTarget[0] - mx) + Math.abs(padTarget[1] - my) > .2) padRaf = requestAnimationFrame(padStep);
}
// at the lock screen: the arrow signs in, the rest of the monitor just waits for a password (touch screens have no
// keyboard, so a tap types one), and anywhere else stands you up
look.addEventListener('click', e => {
  if (mode !== 'lock' || e.target.closest('#hotspots')) return;   // the click that sat you down isn't a click on the lock screen
  const inside = (el, m = 0) => { const b = el.getBoundingClientRect(); return e.clientX >= b.left - m && e.clientX <= b.right + m && e.clientY >= b.top - m && e.clientY <= b.bottom + m; };
  if (!inside(screenUi)) { leave(); return; }
  if (touch && !pw) { autoType(); return; }
  if (inside(pwGo, 6)) login(); else wake();
});
// click anywhere off the monitor to stand up
look.addEventListener('click', e => { if (mode === 'pc' && !e.composedPath().includes(pc)) leave(); });   // composedPath: a closed window's button is already gone from the page
addEventListener('resize', updateMirror);
setInterval(() => { if (mode !== 'pc') updateMirror(); }, 30000);

// Small screens (phones) only get the phone: the monitor can't be used, and tapping it reaches for the phone instead.
function phoneOnly() { return innerWidth < 760 || innerWidth < innerHeight * .9; }
function enter(name) {
  if (mode !== 'desk') return;
  if (name === 'pc' && phoneOnly()) name = 'phone';
  const locked = name === 'pc' && !signedIn;                 // first time: you still have to type a password
  if (name === 'pc' && !locked) updateMirror();
  mode = 'zooming'; room.classList.add('busy');
  tag.classList.remove('on'); room.classList.remove('hover-pc', 'hover-phone');
  if (name === 'phone') { pickUpPhone(); return; }
  if (pan || panT) { cancelAnimationFrame(glideRaf); cancelAnimationFrame(headRaf); headRaf = 0; pan = panT = 0; yaw = roll = 0; ty = 0; placeFrame(); }   // face the monitor before zooming in
  const panel = name === 'pc' ? pc : phone;
  zoomTo(ZOOM_PC);
  if (name === 'pc') room.classList.add('hover-pc');
  if (locked) { mode = 'lock'; room.classList.add('at-lock'); wake(); return; }   // login() opens the desktop
  setTimeout(() => {
    if (name === 'pc') pcFull(smallScreen());
    panel.hidden = false; requestAnimationFrame(() => panel.classList.add('on'));
    mode = name;
    if (name === 'pc') setTimeout(() => { if (mode === 'pc') room.classList.add('at-pc'); }, reduced ? 0 : 600);   // fully covers its copy now
    if (name === 'phone') resetPhone();
    panel.querySelector('button')?.focus({preventScroll: true});
  }, reduced ? 0 : 850);
}
function leave() {
  if (mode === 'lock') {                                    // stood up without signing in
    mode = 'zooming'; room.classList.remove('hover-pc', 'at-lock'); endBoot();
    look.style.transform = headTransform(x, y);
    setTimeout(() => { mode = 'desk'; room.classList.remove('busy'); look.classList.add('tracking'); kick(); spots.pc.el.focus({preventScroll: true}); }, reduced ? 0 : 900);
    return;
  }
  if (mode !== 'pc' && mode !== 'phone') return;
  if (mode === 'phone') { putDownPhone(); return; }
  const panel = mode === 'pc' ? pc : phone, spot = mode === 'pc' ? spots.pc.el : spots.phone.el;
  if (mode === 'pc') endBoot();
  room.classList.remove('at-pc');
  updateMirror();                                           // the monitor keeps showing what you left open
  mode = 'zooming';
  panel.classList.remove('on');
  setTimeout(() => {
    panel.hidden = true; room.classList.remove('hover-pc'); pcFull(false);
    look.style.transform = headTransform(x, y);
    setTimeout(() => { mode = 'desk'; room.classList.remove('busy'); look.classList.add('tracking'); kick(); spot.focus({preventScroll: true}); }, reduced ? 0 : 900);
  }, reduced ? 0 : 400);
}
document.querySelectorAll('[data-leave]').forEach(b => b.addEventListener('click', leave));
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (mode === 'pc' && window.PC?.closeTop()) return;
  if (mode === 'phone' && !$('#p-app').hidden) { showPhone('home'); return; }
  leave();
});

/* ---------- computer: see pc.js (Windows-style desktop) ---------- */

/* ---------- phone ---------- */
// Picking it up: the device is warped (fitQuad) from the phone's outline on the desk to an upright
// rectangle in the middle of the window, corner by corner. The flattened photo of the phone covers it
// at first and fades as the screen comes up to you.
const device = $('.device'), devPhoto = $('#device-photo');
const faceMarks = PHONE_FACE.map(([px, py]) => {
  const m = document.createElement('i');
  m.style.cssText = `position:absolute;left:${px}px;top:${py}px;width:0;height:0`;
  look.append(m); return m;
});
const faceOnScreen = () => faceMarks.map(m => { const r = m.getBoundingClientRect(); return [r.left, r.top]; });
const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const inOut = p => p < .5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
const liftEase = p => inOut(p) + .045 * Math.sin(Math.PI * clamp01((p - .55) / .45));   // ease in/out, small overshoot near the end
// Picking up the phone is a short clip (MAGI-2, generated between this page's own start frame - phone on the desk,
// right hand on the mouse - and an end frame with the left hand holding the phone up). It plays over the room,
// stops on its last frame, and the phone UI (.device) is warped onto the phone's screen there. Putting it down
// plays the reversed clip. phone-end.js holds the screen corners in that last frame (frame px).
const clipUp = $('#clip-up'), clipDown = $('#clip-down');
// The clips were made from the photo, where the monitor is off. So they aren't shown directly: each frame is drawn on
// a canvas with the monitor glass cut out, so the live screen (lock screen or desktop) shows through, and the hand and
// phone are painted back where they pass in front of it. The screen follows the glass as the clip's camera drifts.
// phone-clip-track.js has the glass corners and occluders per frame (src/phone_clip_track.py).
const TRACK = window.PHONE_CLIP_TRACK, clipCanvas = document.createElement('canvas'), cctx = clipCanvas.getContext('2d');
clipCanvas.className = 'phone-clip-canvas'; clipCanvas.width = W; clipCanvas.height = H;
clipUp.after(clipCanvas);
let clipSrc = null, clipRaf = 0, clipRaf0 = false;      // clipRaf0: this run's first picture has been painted
function clipFrame(v) {
  // the outlines are tight, so they must belong to the very frame on screen: the browser reports that frame's own time
  // (mediaTime); currentTime can already be a frame ahead, so it is only the fallback
  const n = TRACK.frames.length, exact = v.shownTime != null;
  const i = Math.max(0, Math.min(n - 1, exact ? Math.round(v.shownTime * TRACK.fps) : Math.floor(v.currentTime * TRACK.fps + .01)));
  return TRACK.frames[v === clipDown ? n - 1 - i : i];
}
for (const v of [clipUp, clipDown]) if (v.requestVideoFrameCallback) {
  const shown = (_, m) => { v.shownTime = m.mediaTime; if (v === clipSrc && clipCanvas.classList.contains('show')) paintClip(v); v.requestVideoFrameCallback(shown); };
  v.requestVideoFrameCallback(shown);
}
function drawClip() {
  clipRaf = 0;
  const v = clipSrc; if (!v || v.readyState < 2) { if (v) clipRaf = requestAnimationFrame(drawClip); return; }
  if (v.shownTime == null || !clipRaf0) { paintClip(v); clipRaf0 = true; }     // first picture, and browsers without frame callbacks
  if (clipCanvas.classList.contains('show')) clipRaf = requestAnimationFrame(drawClip);
}
function paintClip(v) {
  const fr = clipFrame(v), path = pts => { cctx.beginPath(); pts.forEach(([px, py], k) => k ? cctx.lineTo(px, py) : cctx.moveTo(px, py)); cctx.closePath(); };
  cctx.setTransform(clipCanvas.width / W, 0, 0, clipCanvas.height / H, 0, 0);
  cctx.globalCompositeOperation = 'copy'; cctx.drawImage(v, 0, 0, W, H);
  cctx.globalCompositeOperation = 'destination-out'; path(fr.q); cctx.fill();          // the glass: let the live screen through
  if (signedIn) { fr.q2 ||= drift(fr.q, MONITOR2); path(fr.q2); cctx.fill(); fitScreen2(fr.q2); }   // and VS Code on the other monitor
  cctx.globalCompositeOperation = 'source-over';
  for (const p of fr.occ) { cctx.save(); path(p); cctx.clip(); cctx.drawImage(v, 0, 0, W, H); cctx.restore(); }   // hand and phone in front
  fitQuad(screenUi, 1000, 470, fr.q);
}
function showClip(v, on) {
  if (on && !clipCanvas.classList.contains('show')) {          // no more pixels than the screen can show
    const k = Math.min(1, fitS * LOOK.zoom * (devicePixelRatio || 1)), cw = Math.round(W * k), ch = Math.round(H * k);
    if (clipCanvas.width !== cw) { clipCanvas.width = cw; clipCanvas.height = ch; }
  }
  v.classList.toggle('show', on); clipCanvas.classList.toggle('show', on);
  if (on) { clipSrc = v; clipRaf0 = false; v.shownTime = null; if (!clipRaf) clipRaf = requestAnimationFrame(drawClip); }
  else setTimeout(() => { if (!clipCanvas.classList.contains('show')) { fitQuad(screenUi, 1000, 470, MONITOR); fitScreen2(MONITOR2); } }, 220);   // back on the live room
}
if (!TRACK) clipCanvas.remove();
// Once the clip has played, the scene is rebuilt live: the real room behind (it keeps its life and follows your head
// a little) and your left hand + phone as their own layer (hold.webp, the same picture the clip ends on), which
// sways gently in your hand. The phone UI rides on that layer's screen.
const HOLD = window.HOLD_RIG, held = $('#held'), heldImg = held.querySelector('img'), heldMarks = [...held.querySelectorAll('i')];
{ const {k, ox, oy} = HOLD.place, sc = HOLD.screen;           // same placement the clip was made with (src/hold_prep.py)
  Object.assign(heldImg.style, {width: HOLD.w + 'px', height: HOLD.h + 'px', transform: `matrix(${k},0,0,${k},${ox},${oy})`});
  window.PHONE_END.screen.forEach(([px, py], i) => Object.assign(heldMarks[i].style, {left: px + 'px', top: py + 'px'}));
  held.style.transformOrigin = `${(sc[0][0] + sc[2][0]) / 2 * k + ox}px ${1080 * .62}px`;   // the wrist-ish: sways like a held phone
}
let flight = {A: null, raf: 0}, heldRaf = 0;
const heldFingers = $('#held-fingers');
heldFingers.width = HOLD.w; heldFingers.height = HOLD.h;
function affine3(src, dst) {                                 // affine matrix (CSS order) taking 3 src points to 3 dst points
  const [[x0, y0], [x1, y1], [x2, y2]] = src, [[u0, v0], [u1, v1], [u2, v2]] = dst;
  const det = x0 * (y1 - y2) - y0 * (x1 - x2) + (x1 * y2 - x2 * y1);
  const solve = (r0, r1, r2) => [(r0 * (y1 - y2) - y0 * (r1 - r2) + (r1 * y2 - r2 * y1)) / det,
                                 (x0 * (r1 - r2) - r0 * (x1 - x2) + (x1 * r2 - x2 * r1)) / det,
                                 (x0 * (y1 * r2 - y2 * r1) - y0 * (x1 * r2 - x2 * r1) + r0 * (x1 * y2 - x2 * y1)) / det];
  const [a, c, e] = solve(u0, u1, u2), [b, d, f] = solve(v0, v1, v2);
  return [a, b, c, d, e, f];
}
function placeDevice() {                                     // phone UI onto the held phone's screen (client px)
  if (phone.classList.contains('full')) { device.style.transform = 'none'; devPhoto.style.opacity = 0; return; }   // phones: it fills the screen
  const q = heldMarks.map(m => { const r = m.getBoundingClientRect(); return [r.left, r.top]; });
  fitQuad(device, device.offsetWidth, device.offsetHeight, q);
  devPhoto.style.opacity = 0;
  // fingertips over the screen edge sit on top of the UI, locked to the same screen corners
  const M = affine3([HOLD.screen[0], HOLD.screen[1], HOLD.screen[3]], [q[0], q[1], q[3]]);
  heldFingers.style.transform = `matrix(${M.map(v => +v.toFixed(5)).join(',')})`;
}
let swayK = 0, swayTo = 1;
function heldLoop(now) {
  heldRaf = requestAnimationFrame(heldLoop);
  const t = now / 1000;
  // handheld: slow sway + a little tremor + breathing, and it lags behind your head (moves against the room a bit)
  swayK += (swayTo - swayK) * .08;                           // the sway eases in after the pick-up and out before the put-down
  const dx = (Math.sin(t * .8) * 4 + Math.sin(t * 2.1 + 1) * 1.2 - x * 26) * swayK;
  const dy = (Math.sin(t * 1.05 + .5) * 3 + Math.sin(t * .35) * 5 - y * 16) * swayK;
  const r = (Math.sin(t * .6 + 2) * .45 + Math.sin(t * 1.7) * .12 - x * .6) * swayK;
  held.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) rotate(${r.toFixed(3)}deg)`;
  placeDevice();
}
// Small screens: the held phone in the photo is bigger than a phone browser, so once it's in your hand it's brought
// into view (scaled and centred), keeping its screen on the actual phone glass. Desktop keeps the photo's framing.
function fitHeld(on) {
  held.style.transition = reduced ? '' : 'scale .55s cubic-bezier(.25,.9,.3,1), translate .55s cubic-bezier(.25,.9,.3,1)';
  if (!on || !smallScreen()) { held.style.scale = ''; held.style.translate = ''; return; }
  const prevT = held.style.transition; held.style.transition = 'none'; held.style.scale = ''; held.style.translate = '';
  const box = () => { const r = heldMarks.map(m => m.getBoundingClientRect()); const xs = r.map(q => q.left), ys = r.map(q => q.top);
    return {l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys)}; };
  const b0 = box(), fx = window.PHONE_END.screen.map(p => p[0]), frameW = Math.max(...fx) - Math.min(...fx);
  const toLocal = (b0.r - b0.l) / frameW || 1;               // client px per frame px (everything the room is scaled by)
  const k = Math.min(1, innerHeight * .64 / (b0.b - b0.t), innerWidth * .8 / (b0.r - b0.l));
  held.style.scale = k; const b1 = box();
  const dx = (innerWidth / 2 - (b1.l + b1.r) / 2) / toLocal, dy = (innerHeight * .46 - (b1.t + b1.b) / 2) / toLocal;
  held.style.scale = ''; void held.offsetWidth;              // start from the clip's framing, then glide into place
  held.style.transition = prevT;
  requestAnimationFrame(() => { held.style.scale = k; held.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`; });
}
function showHeld(on) {
  held.hidden = !on; cancelAnimationFrame(heldRaf);
  if (on) heldRaf = requestAnimationFrame(heldLoop);
}
function playClip(v, done) {
  v.hidden = false; requestAnimationFrame(() => showClip(v, true));   // fades in: its first frame is the room as it is
  try { v.currentTime = 0; } catch (_) {}
  // some browsers sit on the last frame without firing 'ended': also finish when playback reaches the end,
  // and after the clip's length (plus slack) whatever happens
  let finished = false, guard = 0;
  const finish = () => {
    if (finished) return; finished = true;
    v.removeEventListener('ended', finish); v.removeEventListener('timeupdate', near); clearTimeout(guard); done();
  };
  const near = () => { if (v.duration && v.currentTime >= v.duration - .05) finish(); };
  v.addEventListener('ended', finish); v.addEventListener('timeupdate', near);
  guard = setTimeout(finish, ((v.duration || 2.1) + 1.5) * 1000);
  const p = v.play(); if (p) p.catch(finish);                 // if it cannot play, skip straight to the end state
  if (reduced) { v.pause(); try { v.currentTime = v.duration || 0; } catch (_) {} finish(); }
}
function pickUpPhone() {
  resetPhone();
  if (typing.active) stopTyping(true);
  mx = M0.cx; my = M0.cy; placeMouse();                      // the clip starts with the mouse where the photo has it
  clipDown.hidden = true;
  playClip(clipUp, () => {
    swayK = 0; swayTo = 1;                                    // start exactly where the clip ended, then come alive
    showHeld(true); room.classList.add('holding'); phone.hidden = false; placeDevice();   // live layers take over underneath the clip's last frame (phone off the desk)
    fitHeld(true);                                            // small screens: bring the phone into view
    mode = 'phone'; requestAnimationFrame(() => phone.classList.add('on'));
    showClip(clipUp, false); setTimeout(() => { if (mode === 'phone') clipUp.hidden = true; }, 220);
    look.classList.add('tracking'); kick();
    $('#p-unlock').focus({preventScroll: true});
  });
}
function putDownPhone() {
  // like a real phone: the screen goes dark, the hand settles back to where the clip starts (and, on a phone browser,
  // the phone glides back to the clip's framing), and only then does the put-down clip take over, on a matching frame
  mode = 'zooming'; phone.classList.remove('on'); swayTo = 0;
  const fitted = !!held.style.scale && held.style.scale !== '1';
  fitHeld(false);
  const settle = reduced ? 0 : fitted ? 620 : 380;
  setTimeout(() => {
    clipDown.hidden = false; clipUp.hidden = true;            // the reversed clip starts on the same frame the first one ended on
    try { clipDown.currentTime = 0; } catch (_) {}
    requestAnimationFrame(() => showClip(clipDown, true));    // fades in over the live layers, which now match it
    setTimeout(() => {
      phone.hidden = true; showHeld(false);
      playClip(clipDown, () => {
        room.classList.remove('holding');                     // phone is back on the desk under the clip's last frame
        showClip(clipDown, false); setTimeout(() => { clipDown.hidden = true; }, 220);   // fades out onto the live room
        mode = 'desk'; room.classList.remove('busy'); look.classList.add('tracking'); kick();
        spots.phone.el.focus({preventScroll: true});
      });
    }, reduced ? 0 : 230);
  }, settle);
}
addEventListener('resize', () => { if (mode === 'phone') { fitHeld(true); placeDevice(); } });

const APPS = {
  contact:  () => `<div class="imsg"></div>`,                // drawn by initMessages
  github:   () => gitHubHTML(),
  linkedin: () => linkedInHTML(),
  resume:   () => resumeHTML(),
  photos:   () => photosHTML(),
  calendar: () => calendarHTML(),
  weather: () => weatherHTML(),
  clock:    () => clockHTML(),
  camera:   `<h3>Camera</h3><p>No camera needed here. Smile anyway 🙂</p>`,
  maps:     () => mapsHTML(),
  notes: () => notesHTML(),
  settings: () => settingsHTML(),
  phonecall:() => dialerHTML(),
  mail:     () => mailAppHTML(),
  web:      () => browserHTML(),
  projects: () => projectsHTML(),
  music:    () => musicHTML(),
};
// Opening and closing apps like an iPhone: the app grows out of its icon (rounded corners, the home screen shrinking
// and blurring behind it); going home shrinks it back into the icon it came from.
let appIcon = null, appAnim = false;
const APP_EASE = 'cubic-bezier(.2,.9,.25,1)';
// Where the icon sits, as a transform of the whole app window (top-left origin): the window is the app shrunk down to
// about the icon's size, slightly taller, with corners that match the icon's.
function iconBox(icon) {
  const app = $('#p-app'), ar = app.getBoundingClientRect(), ir = icon.getBoundingClientRect();
  if (!ar.width || !ir.width) return null;
  const W = app.offsetWidth, H = app.offsetHeight, k = W / ar.width;   // client px -> the app's own px (the phone may be scaled)
  const w = ir.width * k, h = ir.height * k * 1.35, x = (ir.left - ar.left) * k, y = (ir.top - ar.top) * k - (h - ir.height * k) / 2;
  const sx = w / W, sy = h / H, r = w * .23;
  return {t: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${sx.toFixed(4)},${sy.toFixed(4)})`, r: `${(r / sx).toFixed(1)}px / ${(r / sy).toFixed(1)}px`};
}
function showPhone(which) {
  const lock = $('#p-lock'), home = $('#p-home'), app = $('#p-app');
  if (which === 'home' && !app.hidden && home.hidden && !reduced && !appAnim) { closeApp(); return; }
  lock.hidden = which !== 'lock'; home.hidden = which !== 'home'; app.hidden = which !== 'app';
}
function openApp(icon) {
  const app = $('#p-app'), home = $('#p-home');
  if (reduced || home.hidden || !icon) { showPhone('app'); return; }
  appIcon = icon; appAnim = true;
  const ic = icon.querySelector('.ic') || icon;
  ic.animate([{transform: 'none'}, {transform: 'scale(1.18)', offset: .5}, {transform: 'scale(1.1)'}], {duration: 160, easing: 'ease-out'});   // the icon pops first
  app.hidden = false;
  const box = iconBox(ic); if (!box) { appAnim = false; showPhone('app'); return; }
  const R = getComputedStyle(app).borderRadius || '0px', d = 520;
  app.style.transformOrigin = '0 0';
  app.animate([{transform: box.t, borderRadius: box.r, opacity: 0}, {opacity: 1, offset: .12}, {transform: 'none', borderRadius: R, opacity: 1}],
    {duration: d, delay: 60, easing: 'cubic-bezier(.25,.95,.3,1)', fill: 'backwards'});
  const ha = home.animate([{transform: 'none', filter: 'none'}, {transform: 'scale(.92)', filter: 'blur(8px) brightness(.55)'}], {duration: d, easing: 'cubic-bezier(.25,.95,.3,1)', fill: 'forwards'});
  let done = false; const end = () => { if (done) return; done = true; home.hidden = true; ha.cancel(); appAnim = false; };
  ha.onfinish = end; setTimeout(end, d + 140);                // the timer is a backstop if the finish event never comes
}
function closeApp() {
  const app = $('#p-app'), home = $('#p-home'), d = 480;
  appAnim = true; home.hidden = false;
  const icon = appIcon && appIcon.isConnected && appIcon.closest('#p-home') ? appIcon : null;
  const ic = icon && (icon.querySelector('.ic') || icon), box = ic ? iconBox(ic) : null;
  const R = getComputedStyle(app).borderRadius || '0px';
  // the whole window minimises down into its icon (or, with no icon to go to, into the middle of the screen)
  const to = box ? box.t : `translate(${app.offsetWidth * .35}px,${app.offsetHeight * .4}px) scale(.3)`;
  app.style.transformOrigin = '0 0';
  home.animate([{transform: 'scale(.92)', filter: 'blur(8px) brightness(.55)'}, {transform: 'none', filter: 'none'}], {duration: d, easing: 'cubic-bezier(.3,.8,.3,1)'});
  const aa = app.animate([{transform: 'none', borderRadius: R, opacity: 1}, {opacity: 1, offset: .82}, {transform: to, borderRadius: box ? box.r : '60px', opacity: 0}],
    {duration: d, easing: 'cubic-bezier(.3,.8,.3,1)', fill: 'forwards'});
  if (ic) ic.animate([{opacity: 0}, {opacity: 0, offset: .7}, {opacity: 1}], {duration: d});
  let done = false; const end = () => { if (done) return; done = true; app.hidden = true; aa.cancel(); appAnim = false; };
  aa.onfinish = end; setTimeout(end, d + 80);
}
function resetPhone() { showPhone('lock'); }
$('#p-unlock').addEventListener('click', () => showPhone('home'));
$('#p-back').addEventListener('click', () => showPhone('home'));
document.querySelectorAll('[data-app]').forEach(b => b.addEventListener('click', () => {
  const id = b.dataset.app, h = APPS[id]; if (h === undefined) return;
  if (id === 'linkedin') window.open(LINKEDIN_URL, '_blank', 'noopener');   // the real profile, in a new tab (LinkedIn can't be shown inside a page)
  $('#p-app').classList.toggle('bare', ['contact', 'linkedin', 'github', 'maps', 'phonecall', 'mail', 'clock', 'web', 'music', 'weather', 'notes', 'calendar', 'settings', 'projects', 'resume', 'photos'].includes(id));   // these draw their own top bar
  $('#p-app').classList.toggle('light', id === 'linkedin');                     // white app: dark home bar
  $('#p-app-body').innerHTML = typeof h === 'function' ? h() : h; openApp(b);
  if (id === 'contact') initMessages($('#p-app-body .imsg'));
  if (id === 'maps') initMaps($('#p-app-body .mp'));
  if (id === 'phonecall') initDialer($('#p-app-body .ph'));
  if (id === 'mail') initMailApp($('#p-app-body .ml'));
  if (id === 'clock') initClock($('#p-app-body .ck'));
  if (id === 'web') initBrowser($('#p-app-body .br'));
  if (id === 'music') initMusic($('#p-app-body .mu'));
  if (id === 'weather') initWeather($('#p-app-body .wx'));
  if (id === 'notes') initNotes($('#p-app-body .nt'));
  if (id === 'calendar') initCalendar($('#p-app-body .cl'));
  if (id === 'settings') initSettings($('#p-app-body .st'));
  if (id === 'projects') initProjects($('#p-app-body .pj'));
  if (id === 'resume') initResume($('#p-app-body .cv'));
  if (id === 'photos') initPhotos($('#p-app-body .ph2'));
}));
// Messages: an iPhone-style Messages app, for people only. The thread with Paul lets you write to him (sending opens
// your own email app with the message filled in).
const P_EMAIL = 'annanpaul@icloud.com', LINKEDIN_URL = 'https://www.linkedin.com/in/paul-annan-2a33a120b/';
const escH = t => String(t ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const hostOf = u => { try { return new URL(u).host.replace(/^www\./, ''); } catch { return ''; } };
const initials = n => n.replace(/[^A-Za-zÀ-ÿ ]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
// The other threads are made-up, light-hearted texts from family and friends (it's Paul's phone): out bubbles are
// Paul. Writing in one of them gets a playful reply that points you to Paul's own thread.
function msgThreads() {
  const now = new Date();
  const at = (k, h, m) => { const d = new Date(now); d.setDate(d.getDate() - k); if (h != null) d.setHours(h, m || 0); return d; };
  const time = d => d.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});
  const label = (k, d) => k === 0 ? time(d) : k === 1 ? 'Yesterday' : d.toLocaleDateString([], {weekday: 'long'});
  const stamp = (k, d) => (k === 0 ? 'Today' : k === 1 ? 'Yesterday' : d.toLocaleDateString([], {weekday: 'short', month: 'short', day: 'numeric'})) + ' at ' + time(d);
  const T = (k, h, m, o) => { const d = k === 0 && h == null ? now : at(k, h, m); return {...o, when: label(k, d), stamp: stamp(k, d), preview: o.preview || [...o.msgs].reverse().map(x => x.out || x)[0]}; };
  const earlier = new Date(now.getTime() - 47 * 60000);
  return [
    T(0, null, 0, {id: 'paul', name: 'Paul Annan', av: 'PA', me: true, preview: 'Want to work together? Send me a message.',
     msgs: ['Hey! 👋 Thanks for checking out my desk.', 'I’m a software developer in Montreal, open to developer roles here or remote.', 'Want to work together? Send me a message.']}),
    T(0, earlier.getHours(), earlier.getMinutes(), {id: 'mom', name: 'Mom ❤️', av: '👩🏾',
     msgs: ['Did you eat today?', {out: 'Yes mom 😅 right after I ship this feature'}, 'That’s what you said yesterday', 'Also when are you getting a real job', {out: 'I’m literally building my portfolio right now'}, 'Ok. Proud of you ❤️', 'Eat something'],
     reply: 'Who is this?? 😂 If you want Paul, text him in his own chat.'}),
    T(1, 23, 48, {id: 'bro', name: 'Bro 🏀', av: '🧢',
     msgs: ['You coming out tonight?', {out: 'Can’t. This div won’t center'}, 'Bro it’s been 3 days', {out: 'It’s a very stubborn div'}, 'Just use flexbox 💀', {out: '…it worked'}],
     reply: 'lol who’s this 😂 Paul’s in his own chat, go text him.'}),
    T(2, 19, 12, {id: 'dad', name: 'Dad', av: '👨🏾',
     msgs: ['The wifi is not working again', {out: 'Did you try turning it off and on again?'}, 'Yes', 'Ok now it works', 'Wow. You’re a real computer guy now 👍'],
     reply: 'Is this the wifi company?'}),
    T(3, 14, 5, {id: 'grandma', name: 'Grandma 👵🏾', av: '👵🏾',
     msgs: ['Paul are you a hacker now??', {out: 'No grandma, I’m a software developer 😂'}, 'So you can fix my Facebook?', {out: '…yes grandma'}, 'God bless you 🙏🏾'],
     reply: 'Who is this? Paul, is this one of your computers?'}),
    T(4, 16, 30, {id: 'sis', name: 'Little Sis', av: '👧🏾',
     msgs: ['Can you make me a website for my slime business', {out: 'What’s the budget'}, '$5 and a hug', {out: 'Deal 🤝'}, 'Can it have sparkles', {out: 'It will have so many sparkles ✨'}],
     reply: 'ew who is this 😭 text Paul in his chat'}),
  ];
}
// AI replies. In the claude.ai viewer the page asks Claude through the artifact's `sample` capability (the viewer's
// own account); on Paul's own site it calls the chat worker (chat-worker/, which holds the API key) at CHAT_ENDPOINT.
// With neither, the threads fall back to their scripted replies. The prompts come from chat-personas.mjs.
const CHAT_ENDPOINT = '';                                      // e.g. 'https://paul-phone-chat.<you>.workers.dev'
const CHATS_KEY = 'paul-phone-chats';
let samplerP = null;
function getSampler() {
  if (!samplerP) samplerP = window.claude?.use
    ? Promise.race([window.claude.use('sample').catch(() => null), new Promise(r => setTimeout(() => r(null), 6000))])
    : Promise.resolve(null);
  return samplerP;
}
async function askAI(id, transcript, onText) {
  const prompt = window.CHAT_PROMPT?.(id, transcript);
  if (!prompt) return null;
  const sample = await getSampler();
  if (sample) {
    try { const r = await sample(prompt, {modelTier: 'default', cache: false, onText: ({text}) => onText?.(text)}); return r.text; }
    catch (e) { if (e?.code === 'not_granted') samplerP = Promise.resolve(null); if (e?.text) return e.text; }
  }
  if (CHAT_ENDPOINT) {
    try {
      const r = await fetch(CHAT_ENDPOINT, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({persona: id, transcript})});
      if (r.ok) { const j = await r.json(); if (j.text) return j.text; }
    } catch {}
  }
  return null;
}
function initMessages(root) {
  const threads = msgThreads(), saved = store(CHATS_KEY) || {};
  threads.forEach(t => { if (Array.isArray(saved[t.id])) t.msgs = t.msgs.concat(saved[t.id]); });
  const remember = (t, m) => { (saved[t.id] = saved[t.id] || []).push(m); saved[t.id] = saved[t.id].slice(-40); store(CHATS_KEY, saved); };
  const avatar = (t, big) => `<span class="m-av${big ? ' big' : ''}${t.me ? ' me' : /^[A-Z]/.test(t.av) ? '' : ' emo'}">${escH(t.av)}</span>`;
  function list() {
    root.innerHTML = `<div class="m-list">
      <div class="m-top"><button class="m-pill" data-home>Edit</button><button class="m-round" aria-label="Filter"><svg viewBox="0 0 24 24"><path d="M5 7h14M8 12h8M10.5 17h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>
      <h2>Messages</h2>
      <ul>${threads.map(t => `<li><button data-t="${t.id}">${avatar(t)}<span class="m-row"><span class="m-line"><b>${escH(t.name)}</b><time>${escH(t.when)}</time><i>›</i></span><span class="m-prev">${escH(t.preview)}</span></span></button></li>`).join('')}</ul>
      <div class="m-bottom"><label class="m-search"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 15l5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>Search</span><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></label>
        <button class="m-round" data-t="paul" aria-label="New message"><svg viewBox="0 0 24 24"><path d="M14 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M18.5 3.5l2 2L12 14l-3 1 1-3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></button></div>
    </div>`;
  }
  function open(id) {
    const t = threads.find(x => x.id === id);
    root.innerHTML = `<div class="m-thread">
      <div class="m-head"><button class="m-round m-back" data-list aria-label="Back"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <div class="m-who">${avatar(t, true)}<span class="m-name">${escH(t.name)} <i>›</i></span></div></div>
      <div class="m-scroll"><p class="m-stamp">${escH(t.stamp)}</p>
        <p class="m-ai">${t.me ? `Replies here are written by AI from Paul’s portfolio. To reach the real Paul: <button class="m-mailchat" type="button">email this chat</button>` : `${escH(t.name)} is a made-up character. Replies are written by AI, just for fun.`}</p>
        ${t.msgs.map(m => m.out ? `<p class="m-b out">${escH(m.out)}</p>` : m.v ? `<p class="m-b out">${escH(m.v)}</p>` : `<p class="m-b in">${escH(m.in ?? m)}</p>`).join('')}
        ${t.link ? `<a class="m-b in m-link" href="${escH(t.link)}" target="_blank" rel="noopener"><span class="m-lk-img">${escH(t.av)}</span><span class="m-lk-txt"><b>${escH(t.name)}</b><small>${escH(hostOf(t.link))}</small></span></a>` : ''}
        ${t.me ? `<div class="m-quick"><button data-q="I have a job opportunity for you">Job opportunity</button><button data-q="I have a freelance project">Freelance project</button><button data-q="Just saying hi!">Say hi</button></div>` : ''}
      </div>
      <form class="m-compose"><button type="button" class="m-plus" aria-label="More">+</button>
        <label class="m-field"><input name="t" placeholder="iMessage" autocomplete="off" aria-label="Message"><button class="m-send" aria-label="Send">↑</button></label></form>
    </div>`;
    const sc = root.querySelector('.m-scroll'); sc.scrollTop = sc.scrollHeight;
    const form = root.querySelector('.m-compose'), input = form.elements.namedItem('t');
    const bubble = (cls, html) => { const p = document.createElement('p'); p.className = 'm-b ' + cls; p.innerHTML = html; sc.append(p); sc.scrollTop = sc.scrollHeight; return p; };
    const transcript = () => t.msgs.map(m => m.out ? {who: 'paul', text: m.out} : m.v ? {who: 'visitor', text: m.v} : {who: 'them', text: m.in ?? m});
    let busy = false;
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const text = input.value.trim(); if (!text || busy) return;
      busy = true; bubble('out', escH(text)); input.value = ''; root.querySelector('.m-quick')?.remove();
      t.msgs.push({v: text}); remember(t, {v: text});
      const wait = ms => new Promise(r => setTimeout(r, ms));
      await wait(500 + Math.random() * 700);                       // they "read" it first, then start typing
      let typing = bubble('in typing', '<i></i><i></i><i></i>');
      const reply = await askAI(t.id, transcript());
      if (reply) {
        // like real texting: one message at a time, each after its own "typing…", longer for longer messages
        const lines = reply.split(/\n+/).map(x => x.trim()).filter(Boolean).slice(0, 4);
        for (let k = 0; k < lines.length; k++) {
          if (k) { await wait(350 + Math.random() * 400); typing = bubble('in typing', '<i></i><i></i><i></i>'); }
          await wait(Math.min(2600, 500 + lines[k].length * 28));
          typing.remove(); bubble('in', escH(lines[k])); t.msgs.push({in: lines[k]}); remember(t, {in: lines[k]});
        }
        busy = false; return;
      }
      typing.remove(); busy = false;
      // no AI here (offline, or the site has no chat worker yet): the old scripted replies
      if (!t.me) { bubble('in', `${escH(t.reply)} <button class="copy m-go" type="button" data-t="paul">Text Paul</button>`); return; }
      const href = `mailto:${P_EMAIL}?subject=${encodeURIComponent('Hello from your portfolio')}&body=${encodeURIComponent(text + String.fromCharCode(10, 10))}`;
      goTo(href);
      bubble('in', `Thanks! Your email app should open with that message; add your name and hit send there. Or write me at <a href="${href}">${P_EMAIL}</a> <button class="copy" type="button">Copy</button>`);
    });
    root.querySelector('.m-mailchat')?.addEventListener('click', () => {
      const body = transcript().filter(m => m.who !== 'paul').map(m => (m.who === 'visitor' ? 'Me: ' : 'AI Paul: ') + m.text).join('\n');
      goTo(`mailto:${P_EMAIL}?subject=${encodeURIComponent('Hello from your portfolio')}&body=${encodeURIComponent('Hi Paul,\n\nI was chatting with the phone on your portfolio:\n\n' + body + '\n\n')}`);
    });
  }
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-t]'); if (t) { open(t.dataset.t); return; }
    if (e.target.closest('[data-list]')) { list(); return; }
    if (e.target.closest('[data-home]')) { showPhone('home'); return; }
    const q = e.target.closest('[data-q]'); if (q) { const i = root.querySelector('.m-compose input'); i.value = q.dataset.q + ' '; i.focus(); return; }
    const c = e.target.closest('.copy');
    if (c) navigator.clipboard?.writeText(P_EMAIL).then(() => { c.textContent = 'Copied ✓'; }, () => prompt('Copy my email:', P_EMAIL));
  });
  list();
}
// LinkedIn: tapping it opens the real profile in a new tab (LinkedIn can't be shown inside another site), and the phone
// shows a copy of Paul's profile as it looks in the LinkedIn mobile app (photo and banner in linkedin/). Every
// button leads to the real profile.
function linkedInHTML() {
  const L = `href="${LINKEDIN_URL}" target="_blank" rel="noopener"`;
  const ic = {
    search: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    msg: '<svg viewBox="0 0 24 24"><path d="M12 3.5c-5 0-8.8 3.3-8.8 7.6 0 2.4 1.2 4.5 3.2 5.9L5.6 21l4.3-2.4c.7.1 1.4.2 2.1.2 5 0 8.8-3.3 8.8-7.7S17 3.5 12 3.5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="8.2" cy="11.2" r="1.1"/><circle cx="12" cy="11.2" r="1.1"/><circle cx="15.8" cy="11.2" r="1.1"/></svg>',
    pen: '<svg viewBox="0 0 24 24"><path d="M15.5 4.5l4 4L8.5 19.5 3.8 20.5l1-4.8z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M13.5 6.5l4 4" stroke="currentColor" stroke-width="1.6"/></svg>',
    shield: '<svg viewBox="0 0 24 24"><path d="M12 2.8 19.5 5.6v5.6c0 4.8-3.2 8.6-7.5 10-4.3-1.4-7.5-5.2-7.5-10V5.6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8.3 12.2l2.5 2.5 4.9-5.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    home: '<svg viewBox="0 0 24 24"><path d="M3.5 11 12 4l8.5 7M6 9.5V20h4.5v-5.5h3V20H18V9.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    net: '<svg viewBox="0 0 24 24"><circle cx="8.5" cy="8.5" r="3.3" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="16.5" cy="9.5" r="2.7" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M2.8 19.5c.6-3.4 2.9-5.3 5.7-5.3s5.1 1.9 5.7 5.3zM14.5 14.3c.6-.3 1.3-.4 2-.4 2.5 0 4.3 1.7 4.8 4.6h-5.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    post: '<svg viewBox="0 0 24 24"><rect x="3.8" y="3.8" width="16.4" height="16.4" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    bell: '<svg viewBox="0 0 24 24"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.6 2H4.4zM10 20.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    jobs: '<svg viewBox="0 0 24 24"><rect x="3.5" y="7" width="17" height="12.5" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9 7V5.5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5.5V7M3.5 12.5h17" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  };
  const exp = [['Galerie d’art L’Original', 'Full-Stack Developer Intern', '2025 – Present', 'LO'], ['Interact Health PRO', 'Database Developer Intern', '2025', 'IH']];
  return `<div class="li">
    <div class="li-top"><a class="li-me" ${L}><img src="linkedin/pfp.webp" alt=""></a><a class="li-search" ${L}>${ic.search}<span>Search</span></a><a class="li-msg" href="mailto:${P_EMAIL}" aria-label="Messaging">${ic.msg}</a></div>
    <div class="li-scroll">
      <div class="li-card">
        <div class="li-banner"><img src="linkedin/banner.webp" alt=""></div>
        <a class="li-av" ${L}><img src="linkedin/pfp.webp" alt="Paul Annan"></a>
        <a class="li-pen" ${L} aria-label="Edit">${ic.pen}</a>
        <div class="li-id">
          <h3>Paul Annan <span class="li-shield">${ic.shield}</span><small>He/Him</small></h3>
          <p class="li-headline">Database Developer Intern at Interact Health PRO</p>
          <p class="li-orgs">Loriginal · CDI College</p>
          <p class="li-loc">Montreal, Quebec, Canada <span>·</span> <a href="mailto:${P_EMAIL}">Contact info</a></p>
          <a class="li-conn" ${L}>16 connections</a>
          <div class="li-btns"><a class="li-primary" ${L}>Open to</a><a class="li-ghost" ${L}>Add section</a><a class="li-more" ${L} aria-label="More">•••</a></div>
          <a class="li-wide" ${L}>Enhance profile</a>
          <div class="li-cards">
            <a class="li-otw" ${L}><b>Open to work · Recruiters only</b><span>Montreal, QC | On-site · Hybrid</span><em>Show details</em><i>${ic.pen}</i></a>
            <a class="li-otw li-hire" ${L}><b>Share that you’re hiring</b><span>and attract qualified candidates.</span><em>Get started</em></a>
            <span class="li-next">›</span>
          </div>
        </div>
      </div>
      <section><h4>About</h4><p>Software developer with internship experience spanning full-stack web development, database engineering, and production application delivery. Comfortable across the stack, from React/TypeScript frontends to .NET and Node.js backends to SQL Server, MySQL and DynamoDB.</p></section>
      <section><h4>Experience</h4>${exp.map(([o, r, d, a]) => `<div class="li-item"><span class="li-logo-sq">${a}</span><div><b>${r}</b><span>${o}</span><small>${d}</small></div></div>`).join('')}</section>
      <section><h4>Education</h4><div class="li-item"><span class="li-logo-sq">CDI</span><div><b>CDI College</b><span>Programmer Analyst Diploma</span><small>2023 – 2025</small></div></div></section>
      <a class="li-full" ${L}>Open my full LinkedIn profile ↗</a>
    </div>
    <nav class="li-nav"><a ${L}>${ic.home}<i class="dot"></i></a><a ${L}>${ic.net}</a><a ${L}>${ic.post}</a><a ${L}>${ic.bell}<i class="badge">4</i></a><a ${L}>${ic.jobs}</a></nav>
  </div>`;
}
// GitHub: Paul's repositories as they look on GitHub's mobile site. Private repos would 404 for visitors, so those
// link to the live site (or the profile); the public ones open the real repo.
const GH = 'https://github.com/PaulAnnan';
function gitHubHTML() {
  const LANG = {JavaScript: '#f1e05a', HTML: '#e34c26', CSS: '#663399'};
  const repos = [
    ['followbase', 'Private', 'JavaScript', '2w', 'https://followbase.app/', 'M0 40 L40 40 L46 2 L50 30 L54 8 L58 36 L66 40 L74 32 L78 40 L84 20 L88 40 L112 40'],
    ['Odile-Beaute', 'Private', 'HTML', '1mo', 'https://odilebeaute.com/', 'M0 40 L84 40 L88 4 L92 34 L96 38 L104 36 L112 40'],
    ['Blesskuts', 'Private', 'CSS', '1mo', 'https://blesskuts.cc/', 'M0 40 L88 40 L92 36 L96 40 L100 38 L104 40 L112 40'],
    ['nails-by-sally', 'Public', 'CSS', '4mo', GH + '/nails-by-sally', 'M0 40 L64 40 L68 38 L72 40 L74 36 L78 40 L112 40'],
    ['mygitactions', 'Public', '', '7mo', GH + '/mygitactions', 'M0 40 L46 40 L48 32 L50 40 L112 40'],
    ['HoopSpot', 'Private', 'JavaScript', '5mo', GH, 'M0 40 L62 40 L64 38 L66 40 L112 40'],
  ];
  const i = {
    fork: '<svg viewBox="0 0 16 16"><path d="M5 5.4a1.9 1.9 0 1 0 0-.1M11 5.4a1.9 1.9 0 1 0 0-.1M8 14.6a1.9 1.9 0 1 0 0-.1M5 6v1a1.6 1.6 0 0 0 1.6 1.6h2.8A1.6 1.6 0 0 0 11 7V6M8 8.6v2.8" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
    star: '<svg viewBox="0 0 16 16"><path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
    issue: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="8" cy="8" r="1.3" fill="currentColor"/></svg>',
    pr: '<svg viewBox="0 0 16 16"><circle cx="4" cy="3.5" r="1.7" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="4" cy="12.5" r="1.7" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="12" cy="12.5" r="1.7" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M4 5.2v5.6M12 10.8V6.5A1.8 1.8 0 0 0 10.2 4.7H7.5M9 3.2 7.4 4.7 9 6.2" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
    gear: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 1.5l1.1 1.7 2-.5.4 2 1.9.9-.9 1.9.9 1.9-1.9.9-.4 2-2-.5L8 14.5l-1.1-1.7-2 .5-.4-2-1.9-.9.9-1.9-.9-1.9 1.9-.9.4-2 2 .5z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>',
  };
  const L = u => `href="${u}" target="_blank" rel="noopener"`;
  const dot = '<span class="gh-sep">•</span>';
  const row = ([name, vis, lang, ago, url, spark]) => `<li>
      <div class="gh-r1"><a class="gh-name" ${L(url)}><span>PaulAnnan/</span><b>${name}</b></a><span class="gh-vis">${vis}</span>
        <svg class="gh-spark" viewBox="0 0 112 42" preserveAspectRatio="none"><path d="${spark}" fill="none" stroke="#2ea043" stroke-width="1.6"/></svg></div>
      <div class="gh-meta">${lang ? `<span><i class="gh-lang" style="background:${LANG[lang]}"></i>${lang}</span>${dot}` : ''}
        <span>${i.fork}0</span>${dot}<span>${i.star}0</span>${dot}<span>${i.issue}0</span>${dot}<span>${i.pr}0</span>${dot}<span>${ago}</span>${dot}<span>${i.gear}</span></div>
    </li>`;
  return `<div class="gh">
    <div class="gh-top"><a class="gh-btn" ${L(GH)} aria-label="Menu"><svg viewBox="0 0 16 16"><path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></a>
      <b>Repositories</b>
      <span class="gh-grp"><a ${L(GH)} aria-label="Search"><svg viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M10.4 10.4 14 14" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></a><a ${L(GH)} aria-label="Command palette"><svg viewBox="0 0 16 16"><path d="M2.5 3.5 6.5 8l-4 4.5M8 12.5h5.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></a></span>
      <a class="gh-btn" ${L(GH)} aria-label="Copilot"><svg viewBox="0 0 16 16"><path d="M3 7.5c0-2.6 1.8-4.3 5-4.3s5 1.7 5 4.3v3.2c0 1-2.2 2.3-5 2.3s-5-1.3-5-2.3z" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="4.6" y="5.2" width="2.6" height="2.4" rx="1" fill="none" stroke="currentColor" stroke-width="1.1"/><rect x="8.8" y="5.2" width="2.6" height="2.4" rx="1" fill="none" stroke="currentColor" stroke-width="1.1"/><path d="M6.5 10v1M9.5 10v1" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg></a>
      <a class="gh-btn" ${L(GH)} aria-label="Inbox"><svg viewBox="0 0 16 16"><path d="M2.5 9.5 4 3.5h8l1.5 6v3h-11zM2.5 9.5h3.2l.8 1.5h3l.8-1.5h3.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg></a>
      <a class="gh-me" ${L(GH)} aria-label="Profile"><svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="#e6e6e6"/><circle cx="16" cy="12.5" r="5.5" fill="#fff"/><path d="M6.5 27c1.5-5 5.2-7.5 9.5-7.5s8 2.5 9.5 7.5a15.5 15.5 0 0 1-19 0z" fill="#fff"/></svg></a></div>
    <div class="gh-scroll">
      <div class="gh-title"><svg viewBox="0 0 16 16"><rect x="2" y="2" width="12" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M6 2v12" stroke="currentColor" stroke-width="1.3"/><path d="M9.5 6 8 8l1.5 2" fill="none" stroke="currentColor" stroke-width="1.2"/></svg><h3>My contributions</h3><a class="gh-new" ${L(GH)}>New repository</a></div>
      <div class="gh-filter"><span>contributed-by:<em>@me</em></span><i class="gh-x">✕</i><a ${L(GH)} aria-label="Search"><svg viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M10.4 10.4 14 14" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></a></div>
      <div class="gh-box">
        <div class="gh-boxhead"><b>6 repositories</b><svg class="gh-sort" viewBox="0 0 16 16"><path d="M2 4h7M2 8h5M2 12h3M12 3v10M9.5 10.5 12 13l2.5-2.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>
          <span class="gh-views"><i class="on"><svg viewBox="0 0 16 16"><rect x="2" y="2.5" width="12" height="4.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="2" y="9" width="12" height="4.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></i><i><svg viewBox="0 0 16 16"><path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></i></span></div>
        <ul>${repos.map(row).join('')}</ul>
      </div>
      <p class="gh-tip"><b>💡 ProTip!</b> Using a comma within certain filters will aggregate the results. For example: <code>language:Go,Ruby</code> will show all repositories that have either Go or Ruby as their primary language.</p>
      <footer class="gh-foot"><div><span>Terms</span><span>Privacy</span><span>Security</span><span>Status</span><span>Community</span><span>Docs</span><span>Contact</span></div>
        <div><span>Manage cookies</span><span>Do not share my personal information</span></div>
        <p><svg viewBox="0 0 16 16"><path d="M8 .9a7.1 7.1 0 0 0-2.2 13.9c.4.1.5-.2.5-.4v-1.3c-2 .4-2.4-.9-2.4-.9-.3-.8-.8-1.1-.8-1.1-.7-.5 0-.5 0-.5.7.1 1.1.8 1.1.8.6 1.1 1.7.8 2.1.6.1-.5.3-.8.5-1-1.6-.2-3.2-.8-3.2-3.5 0-.8.3-1.4.7-1.9-.1-.2-.3-.9.1-1.9 0 0 .6-.2 2 .7a6.8 6.8 0 0 1 3.6 0c1.4-.9 2-.7 2-.7.4 1 .2 1.7.1 1.9.5.5.7 1.1.7 1.9 0 2.7-1.6 3.3-3.2 3.5.3.2.5.6.5 1.3v1.9c0 .2.1.5.5.4A7.1 7.1 0 0 0 8 .9z" fill="currentColor"/></svg>©2026 GitHub, Inc.</p></footer>
    </div>
  </div>`;
}

// Maps: an Apple Maps-style satellite map of Montreal. The imagery is bundled (maps/, Esri World Imagery tiles at
// zoom 13, stitched), since an artifact page can't load tiles from other servers. Drag, pinch, scroll or double-tap
// to zoom; 3D tilts the view; the globe button shows/hides place names; the arrow flies back to the blue dot;
// search finds the places on the map.
const MAP = {z: 13, x0: 2411, y0: 2922, w: 3840, h: 4096};
const mapXY = (lat, lon) => { const n = 2 ** MAP.z; return [((lon + 180) / 360 * n - MAP.x0) * 256, ((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n - MAP.y0) * 256]; };
const PLACES = [
  ['Montréal', 45.522, -73.528, 'big'], ['Laval', 45.5697, -73.7500, 'big'], ['Île de Montréal', 45.535, -73.700, 'island'],
  ['Bois-des-Filion', 45.666, -73.758], ['Rosemère', 45.636, -73.800], ['Ste-Rose', 45.611, -73.790], ['Val des Arbres', 45.596, -73.700],
  ['St-François', 45.663, -73.583], ['Duvernay-Est', 45.622, -73.640], ['St-Michel', 45.566, -73.617], ['Abord à Plouffe', 45.540, -73.742],
  ['Westmount', 45.4833, -73.6000], ['Côte-Saint-Luc', 45.465, -73.665], ['Montréal-Ouest', 45.453, -73.648], ['Dorval', 45.447, -73.744],
  ['Pointe-Claire', 45.449, -73.817], ['Kahnawake', 45.402, -73.700], ['Châteauguay', 45.361, -73.750], ['Léry', 45.343, -73.800],
  ['Ste-Catherine', 45.401, -73.580], ['Longueuil', 45.531, -73.518], ['Verdun', 45.458, -73.570], ['Mont Royal', 45.506, -73.587, 'park'],
  ['Montréal–Trudeau International Airport (YUL)', 45.4706, -73.7408, 'poi'],
];
const ME = [45.5017, -73.5673];                                 // the blue dot: downtown Montreal (not anyone's real location)
function mapsHTML() {
  return `<div class="mp">
    <div class="mp-view"><div class="mp-stage"><div class="mp-world"><img class="mp-img" src="maps/montreal-lo.webp" alt="Satellite map of Montreal" draggable="false"></div>
      <div class="mp-labels"></div></div></div>
    <div class="mp-wx"><b>☁︎ -2°</b><small>AQI 2 <i></i></small></div>
    <div class="mp-ctl"><button class="mp-3d" aria-label="Tilt">3D</button><div class="mp-pair"><button class="mp-globe" aria-label="Map labels"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5 9c3 1 4 3 3 5s1 3 3 3M13 4c-1 2 0 3 2 4s3 3 2 5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button>
      <button class="mp-loc" aria-label="Show my location"><svg viewBox="0 0 24 24"><path d="M20 4 4 11l7 2 2 7z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></button></div></div>
    <div class="mp-sheet"><i class="mp-grab"></i><form class="mp-search"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 15l5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
      <input name="q" placeholder="Apple Maps" autocomplete="off" aria-label="Search places"><img src="linkedin/pfp.webp" alt=""></form><ul class="mp-results"></ul></div>
    <p class="mp-attr">Imagery: Esri, Maxar, Earthstar Geographics</p>
  </div>`;
}
function initMaps(root) {
  const view = root.querySelector('.mp-view'), stage = root.querySelector('.mp-stage'), world = root.querySelector('.mp-world'),
    img = root.querySelector('.mp-img'), labels = root.querySelector('.mp-labels'), list = root.querySelector('.mp-results'), form = root.querySelector('.mp-search');
  const pts = PLACES.map(([n, la, lo, k]) => ({n, k: k || '', xy: mapXY(la, lo)})), me = mapXY(...ME);
  labels.innerHTML = pts.map(p => `<span class="mp-pl ${p.k}">${p.k === 'poi' ? '<i>✈︎</i>' : p.k ? '' : '<i class="d"></i>'}${escH(p.n)}</span>`).join('') + '<span class="mp-me"><i></i></span>';
  const els = [...labels.children];
  let W = view.clientWidth, H = view.clientHeight, s = W / 2700, tx = 0, ty = 0, hiRes = false, anim = 0, showLabels = true;
  const clampS = v => Math.max(W / MAP.w, H / MAP.h, Math.min(1.6, v));   // never smaller than the screen
  const center = ([x, y], k) => { s = clampS(k ?? s); tx = W / 2 - x * s; ty = H * .46 - y * s; };
  function draw() {
    s = clampS(s); tx = Math.min(0, Math.max(W - MAP.w * s, tx)); ty = Math.min(0, Math.max(H - MAP.h * s, ty));   // imagery always covers the screen
    world.style.transform = `translate(${tx}px,${ty}px) scale(${s})`;
    if (!hiRes && s > .42) { hiRes = true; const hi = new Image(); hi.onload = () => { img.src = hi.src; }; hi.src = 'maps/montreal.webp'; }
    pts.forEach((p, i) => { const e = els[i]; e.style.transform = `translate(${tx + p.xy[0] * s}px,${ty + p.xy[1] * s}px)`;
      e.hidden = !showLabels || (p.k === '' && s < .12) || (p.k === 'park' && s < .25) || (p.k === 'poi' && s < .3); });
    els[els.length - 1].style.transform = `translate(${tx + me[0] * s}px,${ty + me[1] * s}px)`;
  }
  function fly([x, y], k) {
    cancelAnimationFrame(anim);
    const s0 = s, tx0 = tx, ty0 = ty, s1 = clampS(k), tx1 = W / 2 - x * s1, ty1 = H * .46 - y * s1, t0 = performance.now();
    const step = now => { const p = Math.min(1, (now - t0) / 650), e = 1 - (1 - p) ** 3;
      s = s0 + (s1 - s0) * e; tx = tx0 + (tx1 - tx0) * e; ty = ty0 + (ty1 - ty0) * e; draw(); if (p < 1) anim = requestAnimationFrame(step); };
    anim = requestAnimationFrame(step);
  }
  const zoomAt = (cx, cy, f) => { const ns = clampS(s * f); tx = cx - (cx - tx) * ns / s; ty = cy - (cy - ty) * ns / s; s = ns; draw(); };
  center(mapXY(45.515, -73.69), W / 2300); draw();
  new ResizeObserver(() => { W = view.clientWidth; H = view.clientHeight; draw(); }).observe(view);
  // drag and pinch
  const ptr = new Map(); let pinch = 0, lastTap = 0;
  view.addEventListener('pointerdown', e => { view.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); cancelAnimationFrame(anim);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); }
    const now = performance.now(); if (now - lastTap < 300 && ptr.size === 1) { const r = view.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, 2); } lastTap = now; });
  view.addEventListener('pointermove', e => {
    if (!ptr.has(e.pointerId)) return;
    const prev = ptr.get(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 1) { tx += e.clientX - prev[0]; ty += e.clientY - prev[1]; draw(); }
    else if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = view.getBoundingClientRect();
      if (pinch) zoomAt((a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top, d / pinch); pinch = d; }
  });
  const up = e => { ptr.delete(e.pointerId); if (ptr.size < 2) pinch = 0; };
  view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
  view.addEventListener('wheel', e => { e.preventDefault(); const r = view.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * .0016)); }, {passive: false});
  // buttons
  root.querySelector('.mp-3d').addEventListener('click', e => { const on = root.classList.toggle('tilt'); e.currentTarget.textContent = on ? '2D' : '3D'; });
  root.querySelector('.mp-globe').addEventListener('click', e => { showLabels = !showLabels; e.currentTarget.classList.toggle('off', !showLabels); draw(); });
  root.querySelector('.mp-loc').addEventListener('click', () => fly(me, .55));
  // search the places on the map
  const results = q => { q = q.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    return q ? pts.filter(p => p.n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q)).slice(0, 5) : []; };
  const go = p => { list.innerHTML = ''; form.elements.namedItem('q').value = p.n; form.elements.namedItem('q').blur(); fly(p.xy, p.k === 'big' ? .32 : .6); };
  form.elements.namedItem('q').addEventListener('input', e => {
    const r = results(e.target.value);
    list.innerHTML = r.map((p, i) => `<li><button type="button" data-i="${pts.indexOf(p)}"><span>📍</span>${escH(p.n)}<small>Montreal area</small></button></li>`).join('')
      || (e.target.value.trim() ? '<li class="none">No results on this map</li>' : '');
  });
  list.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) go(pts[+b.dataset.i]); });
  form.addEventListener('submit', e => { e.preventDefault(); const r = results(form.elements.namedItem('q').value); if (r[0]) go(r[0]); });
}

// Phone: the iPhone Phone app. Keypad dials (press and hold 0 for +), the green button calls: Paul's number gets a
// call screen with a real tel: link (and the number as text, since some viewers block tel: links); any other
// number "fails" and offers Paul. Favorites, Recents, Contacts and Voicemail all work; voicemails "play".
const PAUL_TEL = '+15145709548', PAUL_NUM = '(514) 570-9548';
const PEOPLE = [
  {n: 'Paul Annan', av: 'PA', num: PAUL_NUM, tel: PAUL_TEL, me: true},
  {n: 'Mom ❤️', av: '👩🏾', num: 'mobile'}, {n: 'Bro 🏀', av: '🧢', num: 'mobile'}, {n: 'Dad', av: '👨🏾', num: 'home'},
  {n: 'Grandma 👵🏾', av: '👵🏾', num: 'home'}, {n: 'Little Sis', av: '👧🏾', num: 'mobile'},
];
function dialerHTML() {
  const keys = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['*', ''], ['0', '+'], ['#', '']];
  const tab = (id, label, icon) => `<button data-tab="${id}"${id === 'keypad' ? ' class="on"' : ''}>${icon}<span>${label}</span>${id === 'voicemail' ? '<i class="ph-badge">2</i>' : ''}</button>`;
  return `<div class="ph">
    <section class="ph-pane ph-keypad on" data-pane="keypad">
      <div class="ph-display"><b class="ph-num"></b><button class="ph-add" hidden>Add Number</button></div>
      <div class="ph-keys">${keys.map(([d, l]) => `<button class="ph-key" data-d="${d}"><b>${d === '*' ? '✱' : d}</b>${l ? `<small>${l}</small>` : ''}</button>`).join('')}</div>
      <div class="ph-actions"><span></span><button class="ph-call" aria-label="Call"><svg viewBox="0 0 24 24"><path d="M7.6 3.5l2.2 3.6-1.6 2a10 10 0 0 0 6.7 6.7l2-1.6 3.6 2.2-.9 3c-.2.6-.8 1-1.4 1A15.5 15.5 0 0 1 3.6 6.8c0-.6.4-1.2 1-1.4z" fill="#fff"/></svg></button>
        <button class="ph-del" aria-label="Delete" hidden><svg viewBox="0 0 24 24"><path d="M9 5h11v14H9l-6-7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 9l6 6M18 9l-6 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button></div>
    </section>
    <section class="ph-pane" data-pane="favorites"><h2>Favorites</h2><ul class="ph-list">${PEOPLE.slice(0, 2).map((p, i) => `<li><button data-call="${i}"><span class="ph-av${p.me ? ' me' : ''}">${p.av}</span><span class="ph-who"><b>${p.n}</b><small>${p.me ? 'mobile' : p.num}</small></span><i class="ph-info">ⓘ</i></button></li>`).join('')}</ul></section>
    <section class="ph-pane" data-pane="recents"><h2>Recents</h2><ul class="ph-list">${[[1, 'Missed', '12:41 PM', 1], [0, 'mobile', '11:02 AM'], [2, 'mobile', 'Yesterday'], [3, 'home', 'Thursday', 1], [4, 'home', 'Wednesday'], [5, 'mobile', 'Tuesday']]
      .map(([i, t, w, miss]) => `<li><button data-call="${i}"><span class="ph-who"><b${miss ? ' class="miss"' : ''}>${PEOPLE[i].n}</b><small>${miss ? 'Missed call' : t}</small></span><time>${w}</time><i class="ph-info">ⓘ</i></button></li>`).join('')}</ul></section>
    <section class="ph-pane" data-pane="contacts"><h2>Contacts</h2>
      <div class="ph-card"><span class="ph-av me big">PA</span><div><b>Paul Annan</b><small>My Card · ${PAUL_NUM}</small></div></div>
      <ul class="ph-list ph-abc">${PEOPLE.map((p, i) => [p, i]).sort((a, b) => a[0].n.localeCompare(b[0].n)).map(([p, i]) => `<li><button data-call="${i}"><span class="ph-who"><b>${p.n}</b></span></button></li>`).join('')}</ul></section>
    <section class="ph-pane" data-pane="voicemail"><h2>Voicemail</h2><ul class="ph-list ph-vm">${[[1, 'Today', '0:24', 'Hi baby, it’s Mom. Did you eat? Call me back when you’re done with your computer. Love you.'],
      [3, 'Thursday', '0:11', 'Paul, the wifi stopped again. Never mind, I unplugged it. It works. Okay bye.']].map(([i, w, d, txt], k) => `<li data-vm="${k}"><button class="ph-vmhead"><i class="ph-dot"></i><span class="ph-who"><b>${PEOPLE[i].n}</b><small>${w}</small></span><time>${d}</time></button>
        <div class="ph-vmbody"><div class="ph-play"><button aria-label="Play">▶︎</button><span class="ph-track"><i></i></span><time>${d}</time></div><p>“${txt}”</p></div></li>`).join('')}</ul></section>
    <section class="ph-callscr" hidden><span class="ph-av big ph-callav"></span><h3 class="ph-callname"></h3><p class="ph-status">calling…</p>
      <p class="ph-real"></p>
      <div class="ph-grid">${['mute', 'keypad', 'audio', 'add call', 'FaceTime', 'contacts'].map(n => `<span><i></i>${n}</span>`).join('')}</div>
      <button class="ph-end" aria-label="End call"><svg viewBox="0 0 24 24"><path d="M3 13.5c5-4.6 13-4.6 18 0l-2.4 2.6-3.4-1.6v-2.4a11 11 0 0 0-6.4 0v2.4l-3.4 1.6z" fill="#fff"/></svg></button></section>
    <nav class="ph-tabs">${tab('favorites', 'Favorites', '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z" fill="currentColor"/></svg>')}${tab('recents', 'Recents', '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="currentColor"/><path d="M12 7v5H8" fill="none" stroke="#1c1c1e" stroke-width="2" stroke-linecap="round"/></svg>')}${tab('contacts', 'Contacts', '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="10" r="3.4" fill="currentColor"/><path d="M5.5 18.5c1.4-2.6 3.8-3.8 6.5-3.8s5.1 1.2 6.5 3.8" fill="currentColor"/></svg>')}${tab('keypad', 'Keypad', '<svg viewBox="0 0 24 24">' + [5, 12, 19].map(y => [5, 12, 19].map(x => `<circle cx="${x}" cy="${y}" r="2.7" fill="currentColor"/>`).join('')).join('') + '</svg>')}${tab('voicemail', 'Voicemail', '<svg viewBox="0 0 24 24"><circle cx="6.5" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.5" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6.5 16h11" stroke="currentColor" stroke-width="1.8"/></svg>')}</nav>
  </div>`;
}
function initDialer(root) {
  const num = root.querySelector('.ph-num'), del = root.querySelector('.ph-del'), add = root.querySelector('.ph-add'), scr = root.querySelector('.ph-callscr');
  let digits = '', holdT = 0, callT = 0;
  const fmt = d => { const n = d.replace(/^\+?1(?=\d{10}$)/, ''); return /^\d{10}$/.test(n) ? `(${n.slice(0, 3)}) ${n.slice(3, 6)}-${n.slice(6)}` : /^\d{7}$/.test(d) ? `${d.slice(0, 3)}-${d.slice(3)}` : d; };
  const show = () => { num.textContent = fmt(digits); del.hidden = add.hidden = !digits; };
  root.querySelectorAll('.ph-key').forEach(k => {
    k.addEventListener('pointerdown', () => { if (k.dataset.d === '0') holdT = setTimeout(() => { holdT = -1; digits += '+'; show(); }, 550); });
    k.addEventListener('click', () => { if (holdT === -1) { holdT = 0; return; } clearTimeout(holdT); holdT = 0; if (digits.length < 18) { digits += k.dataset.d; show(); } });
  });
  del.addEventListener('click', () => { digits = digits.slice(0, -1); show(); });
  function call(person, raw) {
    clearTimeout(callT);
    const isPaul = person ? !!person.me : raw.replace(/\D/g, '').replace(/^1/, '') === PAUL_TEL.slice(2);
    const p = isPaul ? PEOPLE[0] : person;
    scr.querySelector('.ph-callav').textContent = p ? p.av : '👤';
    scr.querySelector('.ph-callav').classList.toggle('me', !!(p && p.me));
    scr.querySelector('.ph-callname').textContent = p ? p.n : fmt(raw);
    const st = scr.querySelector('.ph-status'), real = scr.querySelector('.ph-real');
    st.textContent = 'calling…';
    real.innerHTML = isPaul ? `Calling from your own phone? <a href="tel:${PAUL_TEL}">Call ${PAUL_NUM}</a>` : '';
    scr.hidden = false;
    if (isPaul) { const a = document.createElement('a'); a.href = 'tel:' + PAUL_TEL; document.body.append(a); a.click(); a.remove(); }
    else callT = setTimeout(() => { st.textContent = p ? 'No answer. They’re probably busy 😄' : 'Call Failed'; real.innerHTML = `<button class="ph-trypaul">Call Paul instead</button>`; }, 2600);
  }
  root.querySelector('.ph-call').addEventListener('click', () => { if (!digits) { digits = PAUL_TEL; show(); return; } call(null, digits); });   // empty: recall Paul's number, like redial
  root.querySelector('.ph-end').addEventListener('click', () => { clearTimeout(callT); scr.hidden = true; });
  add.addEventListener('click', () => { root.querySelector('[data-tab="contacts"]').click(); });
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-tab]');
    if (t) { root.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b === t)); root.querySelectorAll('.ph-pane').forEach(p => p.classList.toggle('on', p.dataset.pane === t.dataset.tab)); return; }
    const c = e.target.closest('[data-call]'); if (c) { call(PEOPLE[+c.dataset.call]); return; }
    if (e.target.closest('.ph-trypaul')) { call(PEOPLE[0]); return; }
    const vh = e.target.closest('.ph-vmhead');
    if (vh) { const li = vh.parentElement; li.classList.toggle('open'); if (!li.classList.contains('heard')) { li.classList.add('heard');
      const b = root.querySelector('.ph-badge'), n = root.querySelectorAll('.ph-vm li:not(.heard)').length; b.textContent = n; b.hidden = !n; } return; }
    const pl = e.target.closest('.ph-play button');
    if (pl) { const tr = pl.parentElement.querySelector('.ph-track i'), secs = pl.parentElement.querySelector('time').textContent.split(':').reduce((a, b) => a * 60 + +b, 0);
      tr.style.transition = 'none'; tr.style.width = '0'; void tr.offsetWidth; tr.style.transition = `width ${secs}s linear`; tr.style.width = '100%'; pl.textContent = '❚❚';
      setTimeout(() => { pl.textContent = '▶︎'; }, secs * 1000); }
  });
  show();
}

// Mail: the iPhone Mail app. The inbox is made up (a welcome from Paul with his links, and family emails in the same
// spirit as Messages); the category tabs, search, Select and the unread filter work. New Message is addressed to Paul:
// Send opens the visitor's own email app with it filled in (the page can't send email itself). On a computer an
// on-screen keyboard is shown and can be clicked; on a phone the phone's own keyboard is used.
const MAIL_ICON = {
  primary: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" fill="currentColor"/><path d="M4 20c1-4.2 4.2-6.2 8-6.2s7 2 8 6.2z" fill="currentColor"/></svg>',
  transactions: '<svg viewBox="0 0 24 24"><path d="M2.5 4h3l2.4 10.5h10.6L21 7H7" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="9.5" cy="19" r="1.6" fill="currentColor"/><circle cx="17" cy="19" r="1.6" fill="currentColor"/></svg>',
  updates: '<svg viewBox="0 0 24 24"><path d="M4 4.5h16a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 3.5v-3.5H4A1.5 1.5 0 0 1 2.5 16V6A1.5 1.5 0 0 1 4 4.5z" fill="currentColor"/><path d="M6.5 9h11M6.5 12.5h7" stroke="#2c2c2e" stroke-width="1.6" stroke-linecap="round"/></svg>',
  promotions: '<svg viewBox="0 0 24 24"><path d="M3 9.5v5h3l8 4.5V5L6 9.5z" fill="currentColor"/><path d="M17 9a4 4 0 0 1 0 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M6.5 14.5 8 20h2.5L9.5 15" fill="currentColor"/></svg>',
};
function mailItems() {
  const now = new Date(), day = k => { const d = new Date(now); d.setDate(d.getDate() - k); return d; };
  const when = k => k === 0 ? new Date(now.getTime() - 26 * 60000).toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'}) : k === 1 ? 'Yesterday' : day(k).toLocaleDateString([], {weekday: 'long'});
  const link = (h, t) => `<a href="${h}" target="_blank" rel="noopener">${t}</a>`;
  return [
    {cat: 'primary', k: 0, from: 'Paul Annan', av: 'PA', me: true, subj: 'Thanks for stopping by 👋', prev: 'Everything in one place: my CV, LinkedIn, GitHub and website.', unread: true,
     body: `<p>Hi! Thanks for checking out my desk.</p><p>I’m a software developer in Montreal, open to developer roles here or remote. Here’s everything in one place:</p>
       <ul><li>${link(CV_URL, 'My CV (PDF)')}</li><li>${link(LINKEDIN_URL, 'LinkedIn')}</li><li>${link(GH, 'GitHub')}</li><li>${link('https://paulcodes.org/', 'paulcodes.org')}</li></ul>
       <p>Want to talk? Tap the compose button and write me a line, or email <b>${P_EMAIL}</b>.</p><p>— Paul</p>`},
    {cat: 'primary', k: 0, from: 'Mom ❤️', av: '👩🏾', subj: 'Fwd: Fwd: Fwd: you need to see this', prev: 'LOOK AT THIS DOG 😂😂😂 he plays the piano', unread: true,
     body: '<p>LOOK AT THIS DOG 😂😂😂 he plays the piano</p><p>Also did you eat</p><p>Love, Mom</p><p class="ml-fwd">---------- Forwarded message ----------<br>Subject: Fwd: Fwd: you need to see this</p>'},
    {cat: 'primary', k: 1, from: 'Grandma 👵🏾', av: '👵🏾', subj: '(no subject)', prev: 'Paul how do I make the letters bigger on this. Love Grandma', unread: true,
     body: '<p>Paul how do I make the letters bigger on this.</p><p>Love Grandma</p><p class="ml-sig">Sent from my iPad</p>'},
    {cat: 'primary', k: 2, from: 'Little Sis', av: '👧🏾', subj: 'website ideas!!!', prev: '1. sparkles 2. more sparkles 3. a slime of the week section',
     body: '<p>ok here are my ideas for the slime website:</p><p>1. sparkles<br>2. more sparkles<br>3. a slime of the week section<br>4. a page about my cat</p><p>the $5 is coming soon</p>'},
    {cat: 'primary', k: 3, from: 'Bro 🏀', av: '🧢', subj: 'saturday', prev: 'court at 2. bring the good ball. no excuses about css this time',
     body: '<p>court at 2. bring the good ball.</p><p>no excuses about css this time</p>'},
    {cat: 'primary', k: 4, from: 'Dad', av: '👨🏾', subj: 'Wifi', prev: 'What is the wifi password again. Dad',
     body: '<p>What is the wifi password again.</p><p>Dad</p>'},
    {cat: 'transactions', k: 2, from: 'Keycap Corner', av: '⌨️', subj: 'Your order is on its way', prev: 'Your new keycaps have shipped and will arrive in 3–5 days.',
     body: '<p>Good news! Your new keycaps have shipped and will arrive in 3–5 business days.</p><p>Happy typing ⌨️</p>'},
    {cat: 'updates', k: 1, from: 'mygitactions CI', av: '✅', subj: 'All checks passed on main', prev: 'Build, lint and tests completed successfully.',
     body: '<p>✅ All checks passed on <b>main</b>.</p><p>Build · Lint · Tests: completed successfully.</p>'},
    {cat: 'promotions', k: 3, from: 'Café Lune', av: '☕', subj: 'A free cookie with your latte this week', prev: 'Show this email at the counter. Valid until Sunday.',
     body: '<p>Treat yourself: get a free cookie with any latte this week. Show this email at the counter.</p><p>Valid until Sunday ☕</p>'},
  ].map((m, i) => ({...m, i, when: when(m.k)}));
}
const CV_URL = 'resume/Paul_Annan_CV.pdf';
function mailAppHTML() {
  return `<div class="ml">
    <section class="ml-inbox">
      <div class="ml-top"><button class="ml-round" data-home aria-label="Mailboxes"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <span></span><button class="ml-pill ml-select">Select</button><button class="ml-round ml-more" aria-label="More">•••</button></div>
      <h2>Inbox</h2><p class="ml-sub">iCloud · Updated Just Now</p>
      <div class="ml-tabs">${['primary', 'transactions', 'updates', 'promotions'].map((c, k) => `<button data-cat="${c}"${k ? '' : ' class="on"'} aria-label="${c}">${MAIL_ICON[c]}${k ? '' : '<span>Primary</span>'}</button>`).join('')}</div>
      <ul class="ml-list"></ul>
      <div class="ml-bottom"><button class="ml-round ml-filter" aria-label="Unread only"><svg viewBox="0 0 24 24"><path d="M5 7h14M8 12h8M10.5 17h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
        <label class="ml-search"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 15l5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input placeholder="Search" aria-label="Search mail"></label>
        <button class="ml-round ml-compose" aria-label="New message"><svg viewBox="0 0 24 24"><path d="M14 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M18.5 3.5l2 2L12 14l-3 1 1-3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></button></div>
    </section>
    <section class="ml-read" hidden></section>
    <section class="ml-new" hidden>
      <i class="ml-grab"></i>
      <div class="ml-newtop"><button class="ml-round ml-x" aria-label="Cancel"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>
        <button class="ml-round ml-send" aria-label="Send" disabled><svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
      <h2>New Message</h2>
      <div class="ml-field"><span>To:</span><b class="ml-to">Paul Annan</b><i class="ml-plus">+</i></div>
      <label class="ml-field"><span>Cc/Bcc, From:</span><input class="ml-from" type="email" placeholder="your email" autocomplete="email"></label>
      <label class="ml-field"><span>Subject:</span><input class="ml-subj" autocomplete="off"></label>
      <textarea class="ml-body" aria-label="Message">\n\nSent from my iPhone</textarea>
      <p class="ml-note" hidden></p>
      <div class="ml-kb" aria-hidden="true"></div>
    </section>
  </div>`;
}
function initMailApp(root) {
  const items = mailItems(), list = root.querySelector('.ml-list'), read = root.querySelector('.ml-read'), inbox = root.querySelector('.ml-inbox'), nw = root.querySelector('.ml-new');
  let cat = 'primary', unreadOnly = false, selecting = false, q = '', focusEl = null;
  const av = m => `<span class="ml-av${m.me ? ' me' : ''}">${escH(m.av)}</span>`;
  function render() {
    const rows = items.filter(m => (q ? true : m.cat === cat) && (!unreadOnly || m.unread) && (!q || (m.from + m.subj + m.prev).toLowerCase().includes(q)));
    list.innerHTML = rows.map(m => `<li><button data-m="${m.i}">${selecting ? '<i class="ml-check"></i>' : ''}${m.unread ? '<i class="ml-dot"></i>' : ''}${av(m)}
      <span class="ml-row"><span class="ml-line"><b>${escH(m.from)}</b><time>${escH(m.when)}</time><i>›</i></span><span class="ml-s">${escH(m.subj)}</span><span class="ml-p">${escH(m.prev)}</span></span>
      <span class="ml-cat">${MAIL_ICON[m.cat]}</span></button></li>`).join('') || `<li class="ml-empty">${q ? 'No results' : unreadOnly ? 'No unread mail' : 'No mail'}</li>`;
    root.querySelector('.ml-filter').classList.toggle('on', unreadOnly);
  }
  function open(i) {
    const m = items[i]; m.unread = false;
    read.innerHTML = `<div class="ml-top"><button class="ml-round ml-back" aria-label="Inbox"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><span></span>
        <button class="ml-round ml-reply" aria-label="Reply"><svg viewBox="0 0 24 24"><path d="M10 6 4 12l6 6M4 12h10a6 6 0 0 1 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
      <div class="ml-head">${av(m)}<div><b>${escH(m.from)}</b><small>To: Paul Annan</small></div><time>${escH(m.when)}</time></div>
      <h3>${escH(m.subj)}</h3><div class="ml-text">${m.body}</div>`;
    inbox.hidden = true; read.hidden = false;
  }
  function compose(subject = '') {
    nw.querySelector('.ml-subj').value = subject; nw.querySelector('.ml-note').hidden = true; nw.hidden = false; check();
    focusEl = nw.querySelector(subject ? '.ml-body' : '.ml-subj'); if (!touch) focusEl.focus();
  }
  const check = () => { nw.querySelector('.ml-send').disabled = !(nw.querySelector('.ml-subj').value.trim() || nw.querySelector('.ml-body').value.replace('Sent from my iPhone', '').trim()); };
  nw.addEventListener('input', check);
  nw.addEventListener('focusin', e => { if (e.target.matches('input,textarea')) focusEl = e.target; });
  nw.querySelector('.ml-send').addEventListener('click', async () => {
    const subj = nw.querySelector('.ml-subj').value.trim() || 'Hello from your portfolio', from = nw.querySelector('.ml-from').value.trim();
    const body = nw.querySelector('.ml-body').value.replace(/\n*Sent from my iPhone\s*$/, '').trim() + (from ? `\n\n— ${from}` : '');
    const href = `mailto:${P_EMAIL}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
    const note = nw.querySelector('.ml-note'), btn = nw.querySelector('.ml-send'); note.hidden = false;
    if (!/^\S+@\S+\.\S+$/.test(from)) { note.textContent = 'Add your email in the From line so Paul can reply.'; nw.querySelector('.ml-from').focus(); return; }
    note.textContent = 'Sending… this can take a few seconds'; btn.disabled = true;
    try { await sendToPaul({name: from, from, subj, body}); nw.querySelector('.ml-body').value = ''; nw.querySelector('.ml-subj').value = ''; note.textContent = 'Sent. Paul will reply by email.'; return; }
    catch { btn.disabled = false; location.href = href; }        // not delivered: use their own email app
    note.innerHTML = `Your email app should open with this message: hit send there. If nothing opened, write to <a href="${href}">${P_EMAIL}</a> <button type="button" class="ml-copy">Copy</button>`;
  });
  nw.querySelector('.ml-x').addEventListener('click', () => { nw.hidden = true; });
  // on-screen keyboard (computers only: phones show their own)
  const kb = nw.querySelector('.ml-kb');
  if (touch) kb.remove(); else {
    const rows = ['qwertyuiop', 'asdfghjkl', '⇧zxcvbnm⌫', ['123', '☺', ' ', '@', '.', '⏎']];
    let shift = false;
    kb.innerHTML = rows.map(r => `<div>${[...(Array.isArray(r) ? r : r)].map(k => `<button type="button" data-k="${escH(k)}" class="${k.length > 1 || '⇧⌫⏎'.includes(k) ? 'w' : ''}${k === ' ' ? ' sp' : ''}">${k === ' ' ? '<small>EN</small>' : escH(k)}</button>`).join('')}</div>`).join('');
    kb.addEventListener('pointerdown', e => e.preventDefault());   // keep the text field focused
    kb.addEventListener('click', e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const el = focusEl || nw.querySelector('.ml-body'); el.focus();
      let k = b.dataset.k;
      if (k === '⇧') { shift = !shift; kb.classList.toggle('caps', shift); return; }
      if (k === '123' || k === '☺') return;
      const [a0, a1] = [el.selectionStart, el.selectionEnd];
      if (k === '⌫') { const st = a0 === a1 ? Math.max(0, a0 - 1) : a0; el.setRangeText('', st, a1, 'end'); }
      else { if (k === '⏎') k = el.tagName === 'TEXTAREA' ? '\n' : ''; else if (shift) { k = k.toUpperCase(); shift = false; kb.classList.remove('caps'); } el.setRangeText(k, a0, a1, 'end'); }
      check();
    });
  }
  root.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-home]')) { showPhone('home'); return; }
    const c = t.closest('[data-cat]'); if (c) { cat = c.dataset.cat; root.querySelectorAll('[data-cat]').forEach(b => { const on = b === c; b.classList.toggle('on', on);
      b.querySelector('span')?.remove(); if (on) b.insertAdjacentHTML('beforeend', `<span>${cat[0].toUpperCase() + cat.slice(1)}</span>`); }); render(); return; }
    const m = t.closest('[data-m]'); if (m) { if (selecting) { m.classList.toggle('sel'); } else open(+m.dataset.m); return; }
    if (t.closest('.ml-back')) { read.hidden = true; inbox.hidden = false; render(); return; }
    if (t.closest('.ml-reply')) { const s = read.querySelector('h3').textContent; compose('Re: ' + s); return; }
    if (t.closest('.ml-select')) { selecting = !selecting; t.closest('.ml-select').textContent = selecting ? 'Done' : 'Select'; render(); return; }
    if (t.closest('.ml-filter')) { unreadOnly = !unreadOnly; render(); return; }
    if (t.closest('.ml-compose')) { compose(); return; }
    if (t.closest('.ml-copy')) { const b = t.closest('.ml-copy'); navigator.clipboard?.writeText(P_EMAIL).then(() => { b.textContent = 'Copied ✓'; }, () => {}); }
  });
  root.querySelector('.ml-search input').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); render(); });
  render();
}

/* ---------- phone: Clock (World Clock, Alarms, Stopwatch, Timers) ---------- */
// Alarms are kept in this browser (localStorage) and ring on the phone while the page is open.
const ALARM_KEY = 'paul-phone-alarms';
const DEFAULT_ALARMS = [[5, 0], [6, 12], [12, 30], [14, 12], [14, 55], [21, 0]].map(([h, m]) => ({h, m, on: false, label: 'Alarm'}));
let alarms = (() => { try { const a = JSON.parse(localStorage.getItem(ALARM_KEY)); if (Array.isArray(a)) return a; } catch {} return DEFAULT_ALARMS.map(a => ({...a})); })();
const saveAlarms = () => { try { localStorage.setItem(ALARM_KEY, JSON.stringify(alarms)); } catch {} };
let audioCtx = null;
function beep(times = 4) {                                     // a short chime (Web Audio, allowed once the visitor has tapped)
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume?.();
    for (let i = 0; i < times; i++) {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime + i * .5;
      o.frequency.value = i % 2 ? 1046 : 880; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .35);
      o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t + .4);
    }
  } catch {}
}
let lastRing = '';
setInterval(() => {                                            // ring any alarm that's on, at its minute
  const d = new Date(), key = d.getHours() + ':' + d.getMinutes();
  if (key === lastRing || !alarms.some(a => a.on && a.h === d.getHours() && a.m === d.getMinutes())) return;
  lastRing = key; beep(8);
  const ov = document.createElement('div'); ov.className = 'ck-ring';
  ov.innerHTML = `<p>Alarm</p><b>${d.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'})}</b><button>Stop</button>`;
  $('.device').append(ov); ov.querySelector('button').addEventListener('click', () => ov.remove());
}, 5000);
const fmtHM = (h, m) => [`${h % 12 || 12}:${String(m).padStart(2, '0')}`, h >= 12 ? 'PM' : 'AM'];
function clockHTML() {
  const tab = (id, label, svg) => `<button data-ctab="${id}"${id === 'alarms' ? ' class="on"' : ''}>${svg}<span>${label}</span></button>`;
  return `<div class="ck">
    <section class="ck-pane" data-cp="world"><div class="ck-top"><button class="ck-pill">Edit</button><span></span></div><h2>World Clock</h2><ul class="ck-world"></ul></section>
    <section class="ck-pane on" data-cp="alarms"><div class="ck-top"><button class="ck-pill ck-editbtn">Edit</button><span></span><button class="ck-round ck-add" aria-label="Add alarm">+</button></div>
      <h2>Alarms</h2>
      <h4 class="ck-sleep"><svg viewBox="0 0 24 24"><path d="M2 18V8h2v5h7V9h7a4 4 0 0 1 4 4v5h-2v-2H4v2z" fill="currentColor"/><circle cx="7" cy="10.5" r="2" fill="currentColor"/></svg>Sleep | Wake Up</h4>
      <div class="ck-norow"><span>No Alarm</span><button class="ck-setup">SET UP</button></div>
      <h4>Other</h4><ul class="ck-alarms"></ul></section>
    <section class="ck-pane" data-cp="stopwatch"><b class="ck-big ck-swt">00:00.00</b>
      <div class="ck-btns"><button class="ck-cbtn grey ck-lap">Reset</button><button class="ck-cbtn green ck-start">Start</button></div><ul class="ck-laps"></ul></section>
    <section class="ck-pane" data-cp="timers"><b class="ck-big ck-tmt">00:05:00</b>
      <div class="ck-presets">${[1, 3, 5, 10, 15, 25].map(m => `<button data-min="${m}">${m} min</button>`).join('')}</div>
      <div class="ck-btns"><button class="ck-cbtn grey ck-tcancel">Cancel</button><button class="ck-cbtn green ck-tstart">Start</button></div></section>
    <div class="ck-new" hidden><div class="ck-newtop"><button class="ck-cancel">Cancel</button><b>Add Alarm</b><button class="ck-save">Save</button></div>
      <input type="time" class="ck-time" value="07:00" aria-label="Alarm time">
      <label class="ck-lbl">Label<input class="ck-label" value="Alarm"></label></div>
    <nav class="ck-tabs">${tab('world', 'World Clock', '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18M5 7.5h14M5 16.5h14" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>')}${tab('alarms', 'Alarms', '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8" fill="currentColor"/><path d="M12 9v4h-3" fill="none" stroke="#000" stroke-width="1.8" stroke-linecap="round"/><path d="M4 6l3-2.5M20 6l-3-2.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>')}${tab('stopwatch', 'Stopwatch', '<svg viewBox="0 0 24 24"><circle cx="12" cy="13.5" r="8" fill="currentColor"/><path d="M12 13.5V9" stroke="#000" stroke-width="1.8" stroke-linecap="round"/><path d="M10 2.5h4M18.5 6l1.5-1.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>')}${tab('timers', 'Timers', '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 12 8 7.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>')}</nav>
  </div>`;
}
function initClock(root) {
  const list = root.querySelector('.ck-alarms'); let editing = false;
  function renderAlarms() {
    list.innerHTML = alarms.map((a, i) => { const [t, ap] = fmtHM(a.h, a.m); return `<li class="${a.on ? 'on' : ''}">${editing ? `<button class="ck-del" data-del="${i}" aria-label="Delete">−</button>` : ''}
      <div class="ck-at"><b>${t}<small>${ap}</small></b><span>${escH(a.label)}</span></div>
      <button class="ck-tg${a.on ? ' on' : ''}" data-tog="${i}" role="switch" aria-checked="${a.on}" aria-label="Alarm ${t} ${ap}"><i></i></button></li>`; }).join('');
  }
  const cities = [['Montréal', 'America/Toronto'], ['Vancouver', 'America/Vancouver'], ['London', 'Europe/London'], ['Paris', 'Europe/Paris'], ['Lagos', 'Africa/Lagos'], ['Tokyo', 'Asia/Tokyo']];
  function renderWorld() {
    const now = new Date(), base = new Date(now.toLocaleString('en-US'));
    root.querySelector('.ck-world').innerHTML = cities.map(([c, tz]) => {
      const local = new Date(now.toLocaleString('en-US', {timeZone: tz})), diff = Math.round((local - base) / 3600000);
      const day = local.getDate() === base.getDate() ? 'Today' : local > base ? 'Tomorrow' : 'Yesterday';
      const [hm, ap] = fmtHM(local.getHours(), local.getMinutes());
      return `<li><div><small>${day}, ${diff >= 0 ? '+' : ''}${diff}HRS</small><span>${c}</span></div><b>${hm}<small>${ap}</small></b></li>`; }).join('');
  }
  renderAlarms(); renderWorld();
  const wt = setInterval(() => { if (!root.isConnected) return clearInterval(wt); renderWorld(); }, 20000);
  // stopwatch
  let swStart = 0, swAcc = 0, swRun = false, swRaf = 0, laps = [];
  const swT = root.querySelector('.ck-swt'), startB = root.querySelector('.ck-start'), lapB = root.querySelector('.ck-lap');
  const fmtSW = ms => `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(Math.floor(ms / 10) % 100).padStart(2, '0')}`;
  const swNow = () => swAcc + (swRun ? performance.now() - swStart : 0);
  const swTick = () => { swT.textContent = fmtSW(swNow()); if (swRun && root.isConnected) swRaf = requestAnimationFrame(swTick); };
  startB.addEventListener('click', () => {
    swRun = !swRun;
    if (swRun) { swStart = performance.now(); swTick(); } else { swAcc += performance.now() - swStart; cancelAnimationFrame(swRaf); }
    startB.textContent = swRun ? 'Stop' : 'Start'; startB.className = 'ck-cbtn ck-start ' + (swRun ? 'red' : 'green'); lapB.textContent = swRun ? 'Lap' : 'Reset';
  });
  lapB.addEventListener('click', () => {
    if (swRun) laps.unshift(swNow()); else { swAcc = 0; laps = []; swT.textContent = fmtSW(0); }
    root.querySelector('.ck-laps').innerHTML = laps.map((l, i) => `<li><span>Lap ${laps.length - i}</span><span>${fmtSW(l - (laps[i + 1] || 0))}</span></li>`).join('');
  });
  // timer
  let tmLeft = 300000, tmEnd = 0, tmRun = false, tmInt = 0;
  const tmT = root.querySelector('.ck-tmt'), tB = root.querySelector('.ck-tstart');
  const fmtTM = ms => { const t = Math.ceil(ms / 1000); return [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60].map(v => String(v).padStart(2, '0')).join(':'); };
  const tmShow = () => { tmT.textContent = fmtTM(tmRun ? Math.max(0, tmEnd - Date.now()) : tmLeft); };
  const tmReset = () => { clearInterval(tmInt); tmRun = false; tmLeft = 300000; tB.textContent = 'Start'; tB.className = 'ck-cbtn ck-tstart green'; };
  root.querySelector('.ck-presets').addEventListener('click', e => { const b = e.target.closest('[data-min]'); if (!b || tmRun) return; tmLeft = +b.dataset.min * 60000; tmShow(); });
  tB.addEventListener('click', () => {
    beep(0); tmRun = !tmRun;
    if (tmRun) tmInt = setInterval(() => { tmShow(); if (Date.now() >= tmEnd) { tmReset(); beep(6); tmT.textContent = 'Done!'; } }, 250), tmEnd = Date.now() + tmLeft;
    else { clearInterval(tmInt); tmLeft = Math.max(0, tmEnd - Date.now()); }
    tB.textContent = tmRun ? 'Pause' : 'Resume'; tB.className = 'ck-cbtn ck-tstart ' + (tmRun ? 'orange' : 'green');
  });
  root.querySelector('.ck-tcancel').addEventListener('click', () => { tmReset(); tmShow(); });
  // tabs, toggles, edit, add
  const nw = root.querySelector('.ck-new');
  root.addEventListener('click', e => {
    const t = e.target;
    const tb = t.closest('[data-ctab]');
    if (tb) { root.querySelectorAll('[data-ctab]').forEach(b => b.classList.toggle('on', b === tb)); root.querySelectorAll('.ck-pane').forEach(p => p.classList.toggle('on', p.dataset.cp === tb.dataset.ctab)); return; }
    const tg = t.closest('[data-tog]'); if (tg) { const a = alarms[+tg.dataset.tog]; a.on = !a.on; saveAlarms(); renderAlarms(); if (a.on) beep(0); return; }
    const dl = t.closest('[data-del]'); if (dl) { alarms.splice(+dl.dataset.del, 1); saveAlarms(); renderAlarms(); return; }
    if (t.closest('.ck-editbtn')) { editing = !editing; t.closest('.ck-editbtn').textContent = editing ? 'Done' : 'Edit'; renderAlarms(); return; }
    if (t.closest('.ck-add') || t.closest('.ck-setup')) { nw.hidden = false; nw.querySelector('.ck-label').value = t.closest('.ck-setup') ? 'Wake Up' : 'Alarm'; return; }
    if (t.closest('.ck-cancel')) { nw.hidden = true; return; }
    if (t.closest('.ck-save')) {
      const [h, m] = nw.querySelector('.ck-time').value.split(':').map(Number);
      if (!isNaN(h)) { alarms.push({h, m, on: true, label: nw.querySelector('.ck-label').value.trim() || 'Alarm'}); alarms.sort((a, b) => a.h * 60 + a.m - b.h * 60 - b.m); saveAlarms(); renderAlarms(); beep(0); }
      nw.hidden = true;
    }
  });
}

/* ---------- phone: Browser (a Google search start page) ---------- */
// Pages from other sites can't be shown inside this one, so searches, trending items and typed addresses open in a
// new tab (on a phone: the real browser).
const goTo = url => { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); };
const gSearch = (q, img) => 'https://www.google.com/search?q=' + encodeURIComponent(q) + (img ? '&udm=2' : '');
function browserHTML() {
  const trends = [['paul annan software developer', ''], ['how to center a div', ''], ['montreal snow forecast', ''], ['best poutine in montreal', ''],
    ['react vs vue 2026', 'Web frameworks'], ['toronto maple leafs', 'Ice hockey team'], ['followbase app', '']];
  const up = '<svg viewBox="0 0 24 24"><path d="M3 17l6-6 4 4 7-7M15 8h5v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const marks = [['paulcodes.org', 'https://paulcodes.org/'], ['LinkedIn · Paul Annan', LINKEDIN_URL], ['GitHub · PaulAnnan', GH], ['Followbase', 'https://followbase.app/']];
  return `<div class="br">
    <div class="br-page">
      <div class="br-top"><button class="br-ic" aria-label="Menu"><svg viewBox="0 0 24 24"><path d="M3 6h16M3 11h16M3 16h9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M18 14l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z" fill="currentColor"/></svg></button>
        <button class="br-tab on" data-mode="all">ALL</button><button class="br-tab" data-mode="images">IMAGES</button><span></span>
        <button class="br-ic br-bell" aria-label="Notifications"><svg viewBox="0 0 24 24"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.6 2H4.4zM10 20.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg><i></i></button>
        <button class="br-ic" aria-label="Apps"><svg viewBox="0 0 24 24">${[5, 12, 19].map(y => [5, 12, 19].map(x => `<circle cx="${x}" cy="${y}" r="2.1" fill="currentColor"/>`).join('')).join('')}</svg></button>
        <span class="br-me"><img src="linkedin/pfp.webp" alt=""></span></div>
      <h1 class="br-logo">Google</h1>
      <form class="br-search"><button type="button" class="br-plus" aria-label="Add">+</button><input name="q" aria-label="Search" autocomplete="off">
        <button aria-label="Search"><svg viewBox="0 0 24 24"><circle cx="10" cy="11" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14.5 15.5 20 21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M18 2.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="currentColor"/></svg></button>
        <span><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span>
        <span><svg viewBox="0 0 24 24"><path d="M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg></span></form>
      <p class="br-lang">Google offered in: <a href="https://www.google.ca/?hl=fr" target="_blank" rel="noopener">Français</a></p>
      <div class="br-trend"><h3>Trending searches <i>⋮</i></h3><ul>${trends.map(([t, sub]) => `<li><button data-q="${escH(t)}">${up}<span><b>${escH(t)}</b>${sub ? `<small>${escH(sub)}</small>` : ''}</span></button></li>`).join('')}</ul></div>
      <footer class="br-foot"><b>Canada</b><p><span>Dark theme: on</span><span>Settings</span><span>Privacy</span><span>Terms</span></p><p><span>How Search works</span><span>About</span></p></footer>
    </div>
    <div class="br-bar"><button class="br-round br-back" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
      <form class="br-url"><svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 18h16M4 21h16" stroke="currentColor" stroke-width="1.8"/></svg><input name="u" value="google.com" aria-label="Address"><button type="button" class="br-reload" aria-label="Reload"><svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2-4.9M19 4v4h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form>
      <button class="br-round br-menu" aria-label="More">•••</button></div>
    <div class="br-sheet" hidden><b>Bookmarks</b>${marks.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${escH(t)}<small>${escH(hostOf(u))}</small></a>`).join('')}<button class="br-close">Done</button></div>
  </div>`;
}
function initBrowser(root) {
  let images = false; const page = root.querySelector('.br-page');
  root.querySelector('.br-search').addEventListener('submit', e => { e.preventDefault(); const q = e.target.elements.namedItem('q').value.trim(); if (q) goTo(gSearch(q, images)); });
  root.querySelector('.br-url').addEventListener('submit', e => {
    e.preventDefault(); const u = e.target.elements.namedItem('u').value.trim(); if (!u) return;
    goTo(/^https?:\/\//.test(u) ? u : /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(u) ? 'https://' + u : gSearch(u)); e.target.elements.namedItem('u').blur();
  });
  root.addEventListener('click', e => {
    const t = e.target;
    const q = t.closest('[data-q]'); if (q) { goTo(gSearch(q.dataset.q, images)); return; }
    const m = t.closest('[data-mode]'); if (m) { images = m.dataset.mode === 'images'; root.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b === m)); root.querySelector('.br-logo').classList.toggle('img', images); return; }
    if (t.closest('.br-reload')) { page.style.opacity = .3; setTimeout(() => { page.style.opacity = ''; }, 250); return; }
    if (t.closest('.br-back')) { showPhone('home'); return; }
    if (t.closest('.br-menu')) { root.querySelector('.br-sheet').hidden = false; return; }
    if (t.closest('.br-close')) { root.querySelector('.br-sheet').hidden = true; return; }
    if (t.closest('.br-bell')) t.closest('.br-bell').querySelector('i')?.remove();
  });
  root.querySelector('.br-url input').addEventListener('focus', e => e.target.select());
}

/* ---------- phone: Music (an Apple Music-style app that really plays) ---------- */
// The album is original: each track is composed live in the browser with Web Audio (chords, bass, drums and a melody,
// from a seed), so there are no audio files and nothing copyrighted. Playback lives outside the app's screen, so it
// keeps going when you close the app or put the phone down, like a real iPhone.
const ARTIST = 'Desk Radio', ALBUM = 'Late Night Commits';
const SONGS = [
  {t: 'Late Night Commit', bpm: 76, key: 50, minor: true, prog: [0, 5, 2, 6], swing: .18, lead: 'sine', d: 150, c: ['#3a1c71', '#d76d77']},
  {t: 'Merge Conflict', bpm: 88, key: 45, minor: true, prog: [0, 3, 4, 0], swing: .12, lead: 'triangle', d: 142, c: ['#0f2027', '#2c5364']},
  {t: 'Café Lune', bpm: 72, key: 53, minor: false, prog: [0, 5, 3, 4], swing: .22, lead: 'sine', d: 158, c: ['#c79081', '#dfa579']},
  {t: 'Montréal Snow', bpm: 68, key: 48, minor: false, prog: [0, 4, 5, 3], swing: .15, lead: 'triangle', d: 166, c: ['#8e9eab', '#eef2f3']},
  {t: 'Flexbox Blues', bpm: 82, key: 52, minor: true, prog: [0, 3, 0, 4], swing: .24, lead: 'square', d: 138, c: ['#1e3c72', '#2a5298']},
  {t: 'Deploy on Friday', bpm: 96, key: 55, minor: false, prog: [0, 4, 5, 3], swing: .08, lead: 'triangle', d: 132, c: ['#f12711', '#f5af19']},
  {t: '404 Lo-fi', bpm: 74, key: 47, minor: true, prog: [0, 6, 5, 4], swing: .2, lead: 'sine', d: 150, c: ['#232526', '#414345']},
  {t: 'Stack Overflow', bpm: 90, key: 49, minor: true, prog: [5, 6, 0, 0], swing: .1, lead: 'triangle', d: 140, c: ['#f7971e', '#ffd200']},
  {t: 'Rubber Duck', bpm: 80, key: 57, minor: false, prog: [0, 2, 3, 4], swing: .18, lead: 'sine', d: 146, c: ['#56ab2f', '#a8e063']},
  {t: 'Hello, World', bpm: 70, key: 51, minor: false, prog: [3, 4, 0, 5], swing: .16, lead: 'sine', d: 170, c: ['#4568dc', '#b06ab3']},
].map(s => ({...s, a: ARTIST}));
const RADIO = [['Coding Focus', s => s.bpm >= 80], ['Late Night Lo-fi', s => s.bpm < 80], ['Sunny Side', s => !s.minor], ['Moody Keys', s => s.minor]];

/* the synth: one bus per play, so pausing or skipping cuts every note cleanly */
const mus = {i: 0, playing: false, shuffle: false, pos: 0, vol: .7, startAt: 0, step: 0, timer: 0, bus: null, ctx: null, noise: null, out: null, ui: null, queue: null};
function musCtx() {
  if (mus.ctx) { mus.ctx.resume?.(); return mus.ctx; }
  const c = mus.ctx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx = c;
  const n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1; mus.noise = n;
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
  mus.out = c.createGain(); mus.out.gain.value = mus.vol; mus.out.connect(comp).connect(c.destination);
  return c;
}
const mtof = m => 440 * 2 ** ((m - 69) / 12);
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function note(bus, type, f, t, dur, vol, {a = .01, cut = 0, det = 0} = {}) {
  const c = mus.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  let node = o; if (cut) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; o.connect(fl); node = fl; }
  node.connect(g).connect(bus); o.start(t); o.stop(t + dur + .05);
}
function hit(bus, kind, t, vol) {
  const c = mus.ctx;
  if (kind === 'kick') { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .12);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .32); o.connect(g).connect(bus); o.start(t); o.stop(t + .35); return; }
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = mus.noise;
  f.type = kind === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'hat' ? 7500 : 1700; f.Q.value = kind === 'hat' ? .7 : .9;
  const len = kind === 'hat' ? .05 : .18; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  s.connect(f).connect(g).connect(bus); s.start(t, Math.random() * .5); s.stop(t + len + .02);
}
function scheduleStep(s, k, t) {                               // k = 16th-note index from the start of the track
  const bus = mus.bus, bar = Math.floor(k / 16), st = k % 16, sd = 60 / s.bpm / 4, r = rng(s.key * 1000 + bar * 31 + st);
  const scale = s.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11], deg = s.prog[bar % s.prog.length];
  const sc = n => s.key + scale[((deg + n) % 7 + 7) % 7] + 12 * Math.floor((deg + n) / 7);
  const bars = Math.floor(s.d * s.bpm / 240), intro = bar < 2, outro = bar >= bars - 2, fade = outro ? .55 : 1;
  if (st === 0) [0, 2, 4, 6].forEach((n, j) => { note(bus, 'triangle', mtof(sc(n) + 12), t + j * .012, sd * 16 * .98, .05 * fade, {a: .08, cut: 1600}); note(bus, 'sine', mtof(sc(n) + 12), t, sd * 16, .03 * fade, {a: .1, det: 7}); });
  if (st === 0 || st === 10 || (st === 7 && r() < .4)) note(bus, 'sine', mtof(sc(0) - 12), t, sd * (st === 0 ? 6 : 3), .22 * fade, {a: .02, cut: 600});
  if (!intro) {
    if (st === 0 || st === 8 || (st === 11 && r() < .5)) hit(bus, 'kick', t, .6 * fade);
    if (st === 4 || st === 12) hit(bus, 'snare', t, .17 * fade);
    if (st % 2 === 0) hit(bus, 'hat', t, (st % 4 ? .035 : .06) * fade);
    if (bar % 4 !== 3 && r() < (st % 2 ? .18 : .34)) {           // the melody: pentatonic, seeded per bar and step
      const pent = s.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9];
      note(bus, s.lead, mtof(s.key + 24 + pent[Math.floor(r() * 5)] + (r() < .2 ? 12 : 0)), t, sd * (2 + Math.floor(r() * 3)), (s.lead === 'square' ? .025 : .07) * fade, {a: .015, cut: 2600});
    }
  }
}
function musSchedule() {
  const s = SONGS[mus.i], c = mus.ctx, sd = 60 / s.bpm / 4, total = Math.floor(s.d * s.bpm / 240) * 16;
  while (true) {
    const swing = mus.step % 2 ? s.swing * sd : 0, t = mus.startAt + mus.step * sd + swing;
    if (t > c.currentTime + .15) break;
    if (mus.step >= total) { musNext(1, true); return; }
    if (t >= c.currentTime - .02) scheduleStep(s, mus.step, t);
    mus.step++;
  }
}
function musStop() { clearInterval(mus.timer); mus.timer = 0; if (mus.bus) { const b = mus.bus, t = mus.ctx.currentTime; b.gain.setTargetAtTime(0, t, .02); setTimeout(() => b.disconnect(), 200); mus.bus = null; } }
function musPos() { const s = SONGS[mus.i]; return mus.playing && mus.ctx ? Math.min(s.d, mus.ctx.currentTime - mus.startAt) : mus.pos; }
function musPlay(i = mus.i, from = null) {
  const c = musCtx(); musStop();
  if (i !== mus.i) mus.pos = 0; mus.i = i; if (from !== null) mus.pos = from;
  const s = SONGS[i], sd = 60 / s.bpm / 4;
  mus.startAt = c.currentTime + .05 - mus.pos; mus.step = Math.ceil(mus.pos / sd);
  mus.bus = c.createGain(); mus.bus.gain.value = 1; mus.bus.connect(mus.out);
  mus.playing = true; mus.timer = setInterval(musSchedule, 25); musSchedule(); mus.ui?.();
}
function musPause() { mus.pos = musPos(); mus.playing = false; musStop(); mus.ui?.(); }
function musNext(dir = 1, auto = false) {
  const q = mus.queue || SONGS.map((_, k) => k), at = q.indexOf(mus.i);
  const n = mus.shuffle ? q[Math.floor(Math.random() * q.length)] : q[(at + dir + q.length) % q.length];
  mus.pos = 0; if (mus.playing || auto) musPlay(n, 0); else { mus.i = n; mus.ui?.(); }
}
function musSeek(sec) { mus.pos = Math.max(0, Math.min(SONGS[mus.i].d - .5, sec)); if (mus.playing) musPlay(mus.i, mus.pos); else mus.ui?.(); }
setInterval(() => { if (mus.playing) mus.ui?.(true); }, 500);
window.DESK_MUSIC = {state: mus, pos: () => musPos()};          // for debugging from the console

function musicHTML() {
  const back = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const nextI = '<svg viewBox="0 0 24 24"><path d="M2 5v14l10-7zM12 5v14l10-7z" fill="currentColor"/></svg>';
  const art = (s, cls = '') => `<span class="mu-art ${cls}" style="--a:${s.c[0]};--b:${s.c[1]}"></span>`;
  const tabs = [['home', 'Home', '<svg viewBox="0 0 24 24"><path d="M3 11 12 3.5 21 11v9.5h-6.5v-6h-5v6H3z" fill="currentColor"/></svg>'],
    ['radio', 'Radio', '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.5 5.5a9.2 9.2 0 0 0 0 13M18.5 5.5a9.2 9.2 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'],
    ['library', 'Library', '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="16" rx="3.5" fill="currentColor"/><path d="M6.5 3h11" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M10.5 17V9.5l5-1V15" fill="none" stroke="#000" stroke-width="1.6"/><circle cx="9.3" cy="17" r="1.5" fill="#000"/><circle cx="14.3" cy="15" r="1.5" fill="#000"/></svg>']];
  return `<div class="mu">
    <section class="mu-pane on" data-mp="library">
      <div class="mu-top"><button class="mu-round" data-home aria-label="Back">${back}</button><span></span>
        <span class="mu-pair"><button aria-label="Sort"><svg viewBox="0 0 24 24"><path d="M4 7h16M7 12h10M10 17h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><button aria-label="More">•••</button></span></div>
      <div class="mu-pp"><button class="mu-big mu-playall"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>Play</button><button class="mu-big mu-shuf"><svg viewBox="0 0 24 24"><path d="M3 7h3.5c4.5 0 6.5 10 11 10H21M3 17h3.5c2 0 3.3-2 4.4-4.2M13.6 11.2C14.7 9 16 7 18 7h3M18.5 4.5 21 7l-2.5 2.5M18.5 14.5 21 17l-2.5 2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Shuffle</button></div>
      <ul class="mu-list mu-lib"></ul></section>
    <section class="mu-pane" data-mp="home"><h2>Home</h2><p class="mu-h">Top Picks for You</p>
      <button class="mu-card" data-go="library"><span class="mu-art big mu-cover">${SONGS.slice(0, 4).map(s => `<i style="background:linear-gradient(135deg,${s.c[0]},${s.c[1]})"></i>`).join('')}</span><b>${ALBUM}</b><small>${ARTIST} · ${SONGS.length} songs</small></button>
      <p class="mu-h">Made for Coding</p><div class="mu-hrow">${SONGS.slice(4).map((s, k) => `<button class="mu-sq" data-song="${k + 4}">${art(s, 'big2')}<b>${escH(s.t)}</b><small>${s.bpm} BPM</small></button>`).join('')}</div></section>
    <section class="mu-pane" data-mp="radio"><h2>Radio</h2><ul class="mu-radio">${RADIO.map(([r], k) => `<li><button data-radio="${k}"><span class="mu-art" style="--a:${SONGS[k * 2].c[0]};--b:${SONGS[k * 2 + 1].c[1]}"></span><span><b>${r}</b><small>Live station · tap to tune in</small></span></button></li>`).join('')}</ul></section>
    <section class="mu-pane" data-mp="search"><h2>Search</h2><label class="mu-find"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 15l5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input placeholder="Artists, Songs, Lyrics and More" aria-label="Search songs"></label><ul class="mu-list mu-results"></ul></section>
    <div class="mu-mini" role="button" tabindex="0" aria-label="Now playing"><span class="mu-art sm mu-nart"></span><span class="mu-mt"><b></b><small>${ARTIST}</small></span>
      <button class="mu-mplay" aria-label="Play or pause"></button><button class="mu-mnext" aria-label="Next">${nextI}</button></div>
    <nav class="mu-tabs"><span class="mu-tgrp">${tabs.map(([id, l, i]) => `<button data-mtab="${id}"${id === 'library' ? ' class="on"' : ''}>${i}<span>${l}</span></button>`).join('')}</span>
      <button class="mu-round mu-stab" data-mtab="search" aria-label="Search"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M15 15l5 5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></nav>
    <section class="mu-np" hidden><i class="mu-grab"></i><span class="mu-art huge mu-nart"></span>
      <div class="mu-npt"><span><b></b><small>${ARTIST} — ${ALBUM}</small></span></div>
      <input type="range" class="mu-seek" min="0" max="1000" value="0" aria-label="Position"><div class="mu-times"><span class="mu-cur">0:00</span><span class="mu-rem">-0:00</span></div>
      <div class="mu-ctl"><button class="mu-prev" aria-label="Previous"><svg viewBox="0 0 24 24"><path d="M22 5v14l-10-7zM12 5v14L2 12z" fill="currentColor"/></svg></button><button class="mu-bplay" aria-label="Play or pause"></button><button class="mu-next" aria-label="Next">${nextI}</button></div>
      <div class="mu-vol"><svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" fill="currentColor"/></svg><input type="range" class="mu-volr" min="0" max="100" value="${Math.round(mus.vol * 100)}" aria-label="Volume"><svg viewBox="0 0 24 24"><path d="M3 9.5h3.5L11 6v12l-4.5-3.5H3z" fill="currentColor"/><path d="M14.5 9a4 4 0 0 1 0 6M17.5 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></div>
      <p class="mu-silent">Original tracks, made live in your browser</p></section>
  </div>`;
}
function initMusic(root) {
  const PLAY = '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>';
  const PAUSE = '<svg viewBox="0 0 24 24"><rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor"/></svg>';
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const row = (s, i) => `<li><button data-song="${i}" class="${i === mus.i ? 'cur' : ''}"><span class="mu-art sm" style="--a:${s.c[0]};--b:${s.c[1]}">${i === mus.i && mus.playing ? '<i class="mu-eq"><b></b><b></b><b></b></i>' : ''}</span><span class="mu-st"><b>${escH(s.t)}</b><small>${s.a} · ${mmss(s.d)}</small></span><i class="mu-dots">•••</i></button></li>`;
  const lib = root.querySelector('.mu-lib'), res = root.querySelector('.mu-results'); let q = '', seeking = false;
  function pos() {
    const d = SONGS[mus.i].d, p = musPos();
    if (!seeking) root.querySelector('.mu-seek').value = Math.round(p / d * 1000);
    root.querySelector('.mu-cur').textContent = mmss(p); root.querySelector('.mu-rem').textContent = '-' + mmss(d - p);
  }
  function paint(tickOnly) {
    if (!root.isConnected) { if (mus.ui === paint) mus.ui = null; return; }
    if (tickOnly) { pos(); return; }
    const s = SONGS[mus.i];
    lib.innerHTML = SONGS.map(row).join('');
    res.innerHTML = q ? SONGS.map((x, i) => [x, i]).filter(([x]) => (x.t + ' ' + x.a + ' ' + ALBUM).toLowerCase().includes(q)).map(([x, i]) => row(x, i)).join('') || '<li class="mu-none">No results</li>' : '';
    root.querySelector('.mu-mt b').textContent = s.t; root.querySelector('.mu-npt b').textContent = s.t;
    root.querySelectorAll('.mu-nart').forEach(a => { a.style.setProperty('--a', s.c[0]); a.style.setProperty('--b', s.c[1]); a.classList.toggle('playing', mus.playing); });
    root.querySelector('.mu-mplay').innerHTML = root.querySelector('.mu-bplay').innerHTML = mus.playing ? PAUSE : PLAY;
    root.querySelector('.mu-shuf').classList.toggle('on', mus.shuffle); pos();
  }
  mus.ui = paint;
  root.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-home]')) { showPhone('home'); return; }
    if (t.closest('.mu-mplay') || t.closest('.mu-bplay')) { mus.playing ? musPause() : musPlay(); return; }
    if (t.closest('.mu-mnext') || t.closest('.mu-next')) { musNext(1); if (!mus.playing) musPlay(); return; }
    if (t.closest('.mu-prev')) { if (musPos() > 3) musSeek(0); else { musNext(-1); if (!mus.playing) musPlay(); } return; }
    const sg = t.closest('[data-song]'); if (sg && !t.closest('.mu-dots')) { mus.queue = null; musPlay(+sg.dataset.song, 0); return; }
    const rd = t.closest('[data-radio]');
    if (rd) { const pick = RADIO[+rd.dataset.radio][1]; mus.queue = SONGS.map((s, k) => [s, k]).filter(([s]) => pick(s)).map(([, k]) => k); mus.shuffle = true;
      musPlay(mus.queue[Math.floor(Math.random() * mus.queue.length)], 0); root.querySelector('.mu-np').hidden = false; return; }
    const tb = t.closest('[data-mtab]') || t.closest('[data-go]');
    if (tb) { const id = tb.dataset.mtab || tb.dataset.go;
      root.querySelectorAll('[data-mtab]').forEach(b => b.classList.toggle('on', b.dataset.mtab === id));
      root.querySelectorAll('.mu-pane').forEach(p => p.classList.toggle('on', p.dataset.mp === id));
      if (id === 'search') root.querySelector('.mu-find input').focus(); return; }
    if (t.closest('.mu-playall')) { mus.shuffle = false; mus.queue = null; musPlay(0, 0); return; }
    if (t.closest('.mu-shuf')) { mus.shuffle = true; mus.queue = null; musPlay(Math.floor(Math.random() * SONGS.length), 0); return; }
    if (t.closest('.mu-mini')) { root.querySelector('.mu-np').hidden = false; return; }
    if (t.closest('.mu-grab') || t.closest('.mu-np .mu-art')) root.querySelector('.mu-np').hidden = true;
  });
  const seek = root.querySelector('.mu-seek');
  seek.addEventListener('input', () => { seeking = true; const d = SONGS[mus.i].d; root.querySelector('.mu-cur').textContent = mmss(seek.value / 1000 * d); });
  seek.addEventListener('change', () => { seeking = false; musSeek(seek.value / 1000 * SONGS[mus.i].d); });
  root.querySelector('.mu-volr').addEventListener('input', e => { mus.vol = e.target.value / 100; if (mus.out) mus.out.gain.setTargetAtTime(mus.vol, mus.ctx.currentTime, .03); });
  root.querySelector('.mu-find input').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); paint(); });
  paint();
}

/* ---------- phone: shared bits for Weather, Notes, Calendar and Settings ---------- */
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const BACK = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CHEV = '<svg class="chev" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const SEARCH = '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 15l5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const COMPOSE = '<svg viewBox="0 0 24 24"><path d="M14 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M18.5 3.5l2 2L12 14l-3 1 1-3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const daysAgo = k => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - k); return d; };

/* ---------- Weather ---------- */
// Live forecast from Open-Meteo (free, no key) where the page may reach it; inside the claude.ai viewer outside
// requests are blocked, so it falls back to a sample forecast and says so.
const W_CITIES = [['Montréal', 45.5017, -73.5673], ['Toronto', 43.6532, -79.3832], ['Vancouver', 49.2827, -123.1207], ['Paris', 48.8566, 2.3522], ['Lagos', 6.5244, 3.3792]];
const W_ICON = {
  cloud: '<svg viewBox="0 0 32 24"><path d="M9 21a6 6 0 0 1-.6-12A8 8 0 0 1 23.6 8.5 6.3 6.3 0 0 1 24 21z" fill="#fff"/></svg>',
  sun: '<svg viewBox="0 0 32 24"><circle cx="16" cy="12" r="5.5" fill="#ffd60a"/><g stroke="#ffd60a" stroke-width="2" stroke-linecap="round"><path d="M16 1.5v2.5M16 20v2.5M5.5 12H8M24 12h2.5M8.6 4.6l1.7 1.7M21.7 17.7l1.7 1.7M8.6 19.4l1.7-1.7M21.7 6.3l1.7-1.7"/></g></svg>',
  partly: '<svg viewBox="0 0 32 24"><circle cx="11" cy="9" r="5" fill="#ffd60a"/><path d="M12 22a5 5 0 0 1-.5-10 6.8 6.8 0 0 1 13 .5 4.8 4.8 0 0 1 .5 9.5z" fill="#fff"/></svg>',
  snow: '<svg viewBox="0 0 32 24"><g stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M16 2v20M7.3 7l17.4 10M7.3 17l17.4-10"/><path d="M13 3.5 16 6l3-2.5M13 20.5 16 18l3 2.5"/></g></svg>',
  rain: '<svg viewBox="0 0 32 24"><path d="M9 15a5.5 5.5 0 0 1-.6-11A7.5 7.5 0 0 1 22.8 3.7 5.7 5.7 0 0 1 23.4 15z" fill="#d1d1d6"/><g stroke="#64d2ff" stroke-width="1.8" stroke-linecap="round"><path d="M11 18l-1.2 3M16 18l-1.2 3M21 18l-1.2 3"/></g></svg>',
  fog: '<svg viewBox="0 0 32 24"><g stroke="#fff" stroke-width="2.2" stroke-linecap="round"><path d="M5 8h22M8 13h18M5 18h20"/></g></svg>',
  storm: '<svg viewBox="0 0 32 24"><path d="M9 14a5.5 5.5 0 0 1-.6-11A7.5 7.5 0 0 1 22.8 2.7 5.7 5.7 0 0 1 23.4 14z" fill="#d1d1d6"/><path d="M17 13l-4 6h3.5l-2 4.5 5.5-7H16l2-3.5z" fill="#ffd60a"/></svg>',
  sunset: '<svg viewBox="0 0 32 24"><path d="M9 17a7 7 0 0 1 14 0z" fill="#ffd60a"/><path d="M4 20h24" stroke="#fff" stroke-width="2" stroke-linecap="round"/><g stroke="#ffd60a" stroke-width="2" stroke-linecap="round"><path d="M5.5 15l2 1M26.5 15l-2 1M10 9.5l1.3 1.6M22 9.5l-1.3 1.6"/></g><path d="M16 2v7M13 6.5 16 9.5l3-3" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
const wKind = c => c === 0 ? 'sun' : c <= 2 ? 'partly' : c === 3 ? 'cloud' : c <= 48 ? 'fog' : c <= 67 || (c >= 80 && c <= 82) ? 'rain' : c <= 77 || c === 85 || c === 86 ? 'snow' : 'storm';
const W_NAME = {sun: 'Clear', partly: 'Partly Cloudy', cloud: 'Cloudy', fog: 'Foggy', rain: 'Rain', snow: 'Snow', storm: 'Thunderstorms'};
function sampleWeather(i) {                                     // a believable December forecast, shifted per city
  const off = [0, 3, 9, 6, 31][i], codes = [3, 71, 73, 3, 61, 63, 3, 2, 0, 3], pops = [0, 65, 80, 0, 65, 95, 10, 0, 0, 20];
  const now = new Date(), hourly = [];
  for (let h = 0; h < 24; h++) { const d = new Date(now); d.setMinutes(0, 0, 0); d.setHours(now.getHours() + h); hourly.push({t: d, temp: -1 + off - Math.round(Math.sin(h / 5) * 1.5), code: off > 20 ? 1 : 3}); }
  const sunset = new Date(now); sunset.setHours(16, 13, 0, 0);
  const lo = [-4, -4, -2, -4, -1, 2, -6, -8, -9, -5], hi = [0, 0, 1, 0, 4, 9, -1, -3, -4, 0];
  return {sample: true, temp: -1 + off, code: off > 20 ? 1 : 3, gust: 10, hourly, sunset,
    daily: lo.map((l, k) => ({d: daysAgo(-k), lo: l + off, hi: hi[k] + off, code: off > 20 ? (k % 3 ? 1 : 80) : codes[k], pop: off > 20 ? 30 : pops[k]}))};
}
const W_CACHE = {};
async function getWeather(i) {
  if (W_CACHE[i]) return W_CACHE[i];
  const [, la, lo] = W_CITIES[i];
  try {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 4000);
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=temperature_2m,weather_code,wind_gusts_10m&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunset&timezone=auto&forecast_days=10`, {signal: ctl.signal});
    clearTimeout(to); const j = await r.json(); if (!j.current) throw 0;
    const startH = j.hourly.time.findIndex(t => t.slice(0, 13) >= j.current.time.slice(0, 13));
    const parse = t => { const [d, hm] = t.split('T'), [y, m, dd] = d.split('-').map(Number), [h, mi] = (hm || '12:00').split(':').map(Number); return new Date(y, m - 1, dd, h, mi); };
    return W_CACHE[i] = {sample: false, temp: Math.round(j.current.temperature_2m), code: j.current.weather_code, gust: Math.round(j.current.wind_gusts_10m),
      hourly: j.hourly.time.slice(startH, startH + 24).map((t, k) => ({t: parse(t), temp: Math.round(j.hourly.temperature_2m[startH + k]), code: j.hourly.weather_code[startH + k]})),
      sunset: parse(j.daily.sunset[0]),
      daily: j.daily.time.map((t, k) => ({d: parse(t), lo: Math.round(j.daily.temperature_2m_min[k]), hi: Math.round(j.daily.temperature_2m_max[k]), code: j.daily.weather_code[k], pop: j.daily.precipitation_probability_max[k] || 0}))};
  } catch { return W_CACHE[i] = sampleWeather(i); }
}
function weatherHTML() {
  return `<div class="wx"><div class="wx-page"></div>
    <div class="wx-list" hidden><h2>Weather</h2><ul></ul><button class="wx-done">Done</button></div>
    <nav class="wx-bar"><button class="wx-round" data-wx="map" aria-label="Map"><svg viewBox="0 0 24 24"><path d="M3 6l6-2.5 6 2.5 6-2.5v15L15 21l-6-2.5L3 21z M9 3.5v15M15 6v15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></button>
      <span class="wx-dots">${W_CITIES.map((c, i) => `<button data-city="${i}" aria-label="${c[0]}">${i ? '<i></i>' : '<svg viewBox="0 0 24 24"><path d="M20 4 4 11l7 2 2 7z" fill="currentColor"/></svg>'}</button>`).join('')}</span>
      <button class="wx-round" data-wx="list" aria-label="All locations"><svg viewBox="0 0 24 24"><path d="M8 6h12M8 12h12M8 18h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="4" cy="6" r="1.3" fill="currentColor"/><circle cx="4" cy="12" r="1.3" fill="currentColor"/><circle cx="4" cy="18" r="1.3" fill="currentColor"/></svg></button></nav>
  </div>`;
}
function initWeather(root) {
  const page = root.querySelector('.wx-page'); let cur = 0;
  const hr = d => { const h = d.getHours(); return `${h % 12 || 12}<small>${h < 12 ? 'AM' : 'PM'}</small>`; };
  async function show(i) {
    cur = i; root.querySelectorAll('[data-city]').forEach(b => b.classList.toggle('on', +b.dataset.city === i));
    page.classList.add('fade'); const w = await getWeather(i); if (cur !== i) return;
    const kind = wKind(w.code), td = w.daily[0], lo = Math.min(...w.daily.map(d => d.lo)), hi = Math.max(...w.daily.map(d => d.hi)), span = Math.max(1, hi - lo);
    const hours = w.hourly.map((h, k) => ({label: k ? hr(h.t) : 'Now', icon: W_ICON[wKind(h.code)], v: h.temp + '°', t: h.t}));
    const ss = w.sunset; if (ss > w.hourly[0].t && ss < w.hourly[w.hourly.length - 1].t) {
      const at = hours.findIndex(h => h.t > ss); hours.splice(at, 0, {label: `${ss.getHours() % 12 || 12}:${String(ss.getMinutes()).padStart(2, '0')}<small>PM</small>`, icon: W_ICON.sunset, v: 'Sunset'}); }
    root.className = 'wx sky-' + kind;
    page.innerHTML = `<div class="wx-hero"><p class="wx-tag"><svg viewBox="0 0 24 24"><path d="M20 4 4 11l7 2 2 7z" fill="currentColor"/></svg>${i ? 'LOCATION' : 'MY CITY'}</p>
        <h2>${W_CITIES[i][0]}</h2><b class="wx-temp">${w.temp}°</b><p class="wx-cond">${W_NAME[kind]}</p><p class="wx-hl">H:${td.hi}°  L:${td.lo}°</p></div>
      <section class="wx-card"><p class="wx-sum">${W_NAME[kind]} conditions will continue for the rest of the day. Wind gusts are up to ${w.gust} km/h.</p>
        <div class="wx-hours">${hours.map(h => `<div><span>${h.label}</span>${h.icon}<b>${h.v}</b></div>`).join('')}</div></section>
      <section class="wx-card"><h4><svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3.5 9.5h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>10-DAY FORECAST</h4>
        <ul class="wx-days">${w.daily.map((d, k) => { const kk = wKind(d.code), wet = kk === 'rain' || kk === 'snow' || kk === 'storm';
          return `<li><span class="wx-dn">${k ? d.d.toLocaleDateString([], {weekday: 'short'}) : 'Today'}</span><span class="wx-di">${W_ICON[kk]}${wet && d.pop ? `<small>${d.pop}%</small>` : ''}</span>
            <span class="wx-lo">${d.lo}°</span><span class="wx-range"><i style="left:${(d.lo - lo) / span * 100}%;right:${(hi - d.hi) / span * 100}%"></i>${k ? '' : `<em style="left:${(w.temp - lo) / span * 100}%"></em>`}</span><span class="wx-hi">${d.hi}°</span></li>`; }).join('')}</ul></section>
      <p class="wx-src">${w.sample ? 'Sample forecast: live weather loads where the site is hosted' : 'Weather data by Open-Meteo.com'}</p>`;
    page.scrollTop = 0; requestAnimationFrame(() => page.classList.remove('fade'));
  }
  root.addEventListener('click', e => {
    const c = e.target.closest('[data-city]'); if (c) { root.querySelector('.wx-list').hidden = true; show(+c.dataset.city); return; }
    const b = e.target.closest('[data-wx]');
    if (b?.dataset.wx === 'map') { $('#p-home .app[data-app="maps"]').click(); return; }
    if (b?.dataset.wx === 'list') {
      const ul = root.querySelector('.wx-list ul'); root.querySelector('.wx-list').hidden = false;
      ul.innerHTML = W_CITIES.map((c, k) => `<li><button data-city="${k}"><span><b>${k ? c[0] : 'My City'}</b><small>${k ? '' : c[0]}</small></span><b class="wx-lt">…</b></button></li>`).join('');
      W_CITIES.forEach((c, k) => getWeather(k).then(w => { const el = ul.querySelectorAll('.wx-lt')[k]; if (el) el.textContent = w.temp + '°'; }));
      return;
    }
    if (e.target.closest('.wx-done')) root.querySelector('.wx-list').hidden = true;
  });
  let sx = 0; page.addEventListener('pointerdown', e => { sx = e.clientX; });
  page.addEventListener('pointerup', e => { const dx = e.clientX - sx; if (Math.abs(dx) > 50) show((cur + (dx < 0 ? 1 : -1) + W_CITIES.length) % W_CITIES.length); });
  show(0);
}

/* ---------- Notes ---------- */
const NOTES_KEY = 'paul-phone-notes';
const DEFAULT_NOTES = [
  [2, 'Portfolio to-do ✅', 'Phone apps: done\nMobile layout: done\nAdd more projects\nRecord a demo video'],
  [6, 'Things I’m learning', 'Rust\nSystem design\nThree.js for the 3D room\nBetter SQL indexing'],
  [18, 'Followbase launch checklist', 'Landing page copy\nStripe test mode → live\nPush alerts\nOnboarding email'],
  [24, 'Interview prep', 'STAR stories: L’Original sprint, Interact Health migration\nSQL joins + window functions\nQuestions to ask them'],
  [33, 'App idea: room portfolio', 'A portfolio you walk into: sit at the desk, use the computer, pick up the phone.\nEverything clickable.'],
  [47, 'Grocery list', 'Eggs\nRice\nPlantain\nCoffee ☕\nHot sauce'],
  [61, 'Books to read', 'Clean Code\nDesigning Data-Intensive Applications\nThe Pragmatic Programmer'],
].map(([k, t, b], i) => ({id: 'n' + i, at: daysAgo(k).getTime(), title: t, body: b}));
const notesGet = () => store(NOTES_KEY) || DEFAULT_NOTES.map(n => ({...n}));
function notesHTML() {
  return `<div class="nt"><section class="nt-list">
      <div class="nt-top"><button class="nt-round" data-home aria-label="Back">${BACK}</button><div class="nt-title"><b>Notes</b><small>iCloud</small></div><button class="nt-round nt-more" aria-label="More">•••</button></div>
      <div class="nt-groups"></div>
      <div class="nt-bottom"><label class="nt-search">${SEARCH}<input placeholder="Search" aria-label="Search notes"></label><button class="nt-round nt-new" aria-label="New note">${COMPOSE}</button></div></section>
    <section class="nt-edit" hidden><div class="nt-top"><button class="nt-back">${BACK}<span>Notes</span></button><span></span><button class="nt-del" aria-label="Delete note"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></button><button class="nt-done">Done</button></div>
      <p class="nt-when"></p><textarea class="nt-text" aria-label="Note"></textarea></section></div>`;
}
function initNotes(root) {
  let notes = notesGet(), q = '', open = null;
  const ed = root.querySelector('.nt-edit'), ta = root.querySelector('.nt-text'), list = root.querySelector('.nt-list');
  const groupOf = t => { const days = (Date.now() - t) / 864e5; if (days < 1) return 'Today'; if (days < 7) return 'Previous 7 Days'; if (days < 30) return 'Previous 30 Days';
    const d = new Date(t); return d.getFullYear() === new Date().getFullYear() ? d.toLocaleDateString([], {month: 'long'}) : String(d.getFullYear()); };
  const stamp = t => { const d = new Date(t), days = (Date.now() - t) / 864e5;
    return days < 1 ? d.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'}) : days < 7 ? d.toLocaleDateString([], {weekday: 'long'}) : dayKey(d); };
  function render() {
    const rows = notes.filter(n => !q || (n.title + n.body).toLowerCase().includes(q)).sort((a, b) => b.at - a.at), groups = [];
    rows.forEach(n => { const g = groupOf(n.at); (groups.find(x => x[0] === g) || (groups.push([g, []]), groups[groups.length - 1]))[1].push(n); });
    root.querySelector('.nt-groups').innerHTML = groups.map(([g, ns]) => `<h3>${g}</h3><ul>${ns.map(n => `<li><button data-note="${n.id}"><b>${escH(n.title || 'New Note')}</b><span><em>${stamp(n.at)}</em> ${escH(n.body.split('\n')[0] || 'No additional text')}</span></button></li>`).join('')}</ul>`).join('')
      || `<p class="nt-empty">${q ? 'No results' : 'No notes'}</p>`;
  }
  const save = () => store(NOTES_KEY, notes);
  function edit(n) { open = n; ed.hidden = false; list.hidden = true; ta.value = n.title + (n.body ? '\n' + n.body : ''); root.querySelector('.nt-when').textContent = new Date(n.at).toLocaleString([], {dateStyle: 'long', timeStyle: 'short'}); if (!n.title) ta.focus(); }
  function close() {
    if (open) { const [t, ...b] = ta.value.split('\n'); if (!ta.value.trim()) notes = notes.filter(n => n !== open); else if (t !== open.title || b.join('\n') !== open.body) { open.title = t.trim(); open.body = b.join('\n').trim(); open.at = Date.now(); } save(); }
    open = null; ed.hidden = true; list.hidden = false; render();
  }
  root.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-home]')) { showPhone('home'); return; }
    const n = t.closest('[data-note]'); if (n) { edit(notes.find(x => x.id === n.dataset.note)); return; }
    if (t.closest('.nt-new')) { const nn = {id: 'n' + Date.now(), at: Date.now(), title: '', body: ''}; notes.push(nn); edit(nn); return; }
    if (t.closest('.nt-back') || t.closest('.nt-done')) { close(); return; }
    if (t.closest('.nt-del')) { notes = notes.filter(x => x !== open); open = null; save(); close(); return; }
  });
  root.querySelector('.nt-search input').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); render(); });
  render();
}

/* ---------- Calendar ---------- */
const CAL_KEY = 'paul-phone-events';
function calEvents() {
  const y = new Date().getFullYear(), ev = [];
  [[y, 11, 24, 'Christmas Eve'], [y, 11, 25, 'Christmas Day'], [y, 11, 26, 'Boxing Day'], [y + 1, 0, 1, 'New Year’s Day'], [y, 11, 31, 'New Year’s Eve'], [y + 1, 1, 14, 'Valentine’s Day'],
    [y + 1, 6, 1, 'Canada Day'], [y + 1, 5, 24, 'Saint-Jean-Baptiste'], [y, 9, 31, 'Halloween'], [y, 10, 11, 'Remembrance Day']]
    .forEach(([yy, m, d, t]) => ev.push({d: dayKey(new Date(yy, m, d)), t, k: 'hol'}));
  [[-9, 'Followbase update shipped'], [-2, 'Portfolio: phone apps'], [0, 'Open to new roles'], [3, 'Coffee chat ☕'], [5, 'Gym'], [12, 'Gym'], [8, 'Mom’s birthday 🎂']]
    .forEach(([k, t]) => ev.push({d: dayKey(daysAgo(-k)), t, k: 'me'}));
  return ev.concat(store(CAL_KEY) || []);
}
function calendarHTML() {
  return `<div class="cl"><div class="cl-top"><button class="cl-pill cl-year">${BACK}<span>${new Date().getFullYear()}</span></button><span></span>
      <span class="cl-pair"><button class="cl-listv" aria-label="List">${'<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="7" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="4" y="13" width="16" height="7" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>'}</button><button class="cl-find" aria-label="Search">${SEARCH}</button><button class="cl-add" aria-label="Add event">+</button></span></div>
    <h2 class="cl-month"></h2><div class="cl-dow">${'SMTWTFS'.split('').map(d => `<span>${d}</span>`).join('')}</div>
    <div class="cl-scroll"></div>
    <div class="cl-yearv" hidden></div>
    <div class="cl-sheet" hidden></div>
    <div class="cl-bottom"><button class="cl-pill cl-today">Today</button><span></span><span class="cl-pair"><button aria-label="Calendars"><svg viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="17" height="16" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 9h17" stroke="currentColor" stroke-width="1.8"/></svg></button><button class="cl-inbox" aria-label="Inbox"><svg viewBox="0 0 24 24"><path d="M3 13 5 5h14l2 8v6H3zM3 13h5l1 2h6l1-2h5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></button></span></div>
  </div>`;
}
function initCalendar(root) {
  const scroll = root.querySelector('.cl-scroll'), sheet = root.querySelector('.cl-sheet'), now = new Date(), today = dayKey(now);
  let ev = calEvents();
  const MON = i => new Date(2000, i, 1).toLocaleDateString([], {month: 'short'});
  function month(y, m) {
    const first = new Date(y, m, 1).getDay(), n = new Date(y, m + 1, 0).getDate(), cells = [];
    for (let i = 0; i < first; i++) cells.push('<div class="cl-d empty"></div>');
    for (let d = 1; d <= n; d++) {
      const key = dayKey(new Date(y, m, d)), es = ev.filter(e => e.d === key), wd = (first + d - 1) % 7;
      cells.push(`<button class="cl-d${key === today ? ' today' : ''}${wd === 0 || wd === 6 ? ' we' : ''}" data-day="${key}"><b>${d}</b>${es.slice(0, 3).map(e => `<i class="${e.k}">${escH(e.t)}</i>`).join('')}</button>`);
    }
    return `<section class="cl-m" data-ym="${y}-${m}"><h5 style="margin-left:${first / 7 * 100}%">${MON(m)}</h5><div class="cl-grid">${cells.join('')}</div></section>`;
  }
  function render() {
    const out = []; for (let k = -2; k <= 12; k++) { const d = new Date(now.getFullYear(), now.getMonth() + k, 1); out.push(month(d.getFullYear(), d.getMonth())); }
    scroll.innerHTML = out.join('');
  }
  const label = () => { const ms = [...scroll.querySelectorAll('.cl-m')], top = scroll.getBoundingClientRect().top;
    const m = ms.find(s => s.getBoundingClientRect().bottom > top + 60) || ms[0]; const [y, mo] = m.dataset.ym.split('-').map(Number);
    root.querySelector('.cl-month').textContent = new Date(y, mo, 1).toLocaleDateString([], {month: 'long'}); root.querySelector('.cl-year span').textContent = y; };
  const goMonth = (y, m, smooth) => { const s = scroll.querySelector(`[data-ym="${y}-${m}"]`); if (s) scroll.scrollTo({top: s.offsetTop - scroll.offsetTop, behavior: smooth ? 'smooth' : 'auto'}); };
  function day(key) {
    const [y, m, d] = key.split('-').map(Number), es = ev.filter(e => e.d === key);
    sheet.hidden = false;
    sheet.innerHTML = `<div class="cl-sh"><button class="cl-x">Close</button><b>${new Date(y, m - 1, d).toLocaleDateString([], {weekday: 'long', month: 'long', day: 'numeric'})}</b><span></span></div>
      <ul class="cl-evs">${es.map(e => `<li class="${e.k}"><i></i><span>${escH(e.t)}</span><small>${e.k === 'hol' ? 'Holiday' : 'All-day'}</small></li>`).join('') || '<li class="none">No Events</li>'}</ul>
      <form class="cl-form"><input name="t" placeholder="New event title" aria-label="New event title" autocomplete="off"><input name="d" type="date" value="${key}" aria-label="Date"><button>Add</button></form>`;
  }
  function search() {
    sheet.hidden = false;
    sheet.innerHTML = `<div class="cl-sh"><button class="cl-x">Close</button><b>Search</b><span></span></div><label class="cl-q">${SEARCH}<input placeholder="Search events" aria-label="Search events"></label><ul class="cl-evs cl-res"></ul>`;
    const inp = sheet.querySelector('input'), res = sheet.querySelector('.cl-res');
    const draw = () => { const q = inp.value.trim().toLowerCase(); res.innerHTML = (q ? ev.filter(e => e.t.toLowerCase().includes(q)) : ev.slice().sort((a, b) => a.d < b.d ? -1 : 1).filter(e => e.d >= today).slice(0, 12))
      .map(e => `<li class="${e.k}" data-day="${e.d}"><i></i><span>${escH(e.t)}</span><small>${e.d}</small></li>`).join('') || '<li class="none">No Results</li>'; };
    inp.addEventListener('input', draw); draw(); inp.focus();
  }
  function yearView() {
    const yv = root.querySelector('.cl-yearv'), y = +root.querySelector('.cl-year span').textContent; yv.hidden = false;
    yv.innerHTML = `<h2>${y}</h2><div class="cl-ygrid">${Array.from({length: 12}, (_, m) => { const f = new Date(y, m, 1).getDay(), n = new Date(y, m + 1, 0).getDate();
      return `<button data-ym="${y}-${m}"><b${y === now.getFullYear() && m === now.getMonth() ? ' class="cur"' : ''}>${MON(m)}</b><span>${Array.from({length: f}, () => '<i></i>').join('')}${Array.from({length: n}, (_, d) => `<i${dayKey(new Date(y, m, d + 1)) === today ? ' class="t"' : ''}>${d + 1}</i>`).join('')}</span></button>`; }).join('')}</div>`;
  }
  root.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('.cl-x')) { sheet.hidden = true; return; }
    const ym = t.closest('.cl-yearv [data-ym]'); if (ym) { root.querySelector('.cl-yearv').hidden = true; const [y, m] = ym.dataset.ym.split('-').map(Number); goMonth(y, m); return; }
    const dd = t.closest('[data-day]'); if (dd) { const [y, m] = dd.dataset.day.split('-').map(Number); goMonth(y, m - 1, true); day(dd.dataset.day); return; }
    if (t.closest('.cl-year')) { const yv = root.querySelector('.cl-yearv'); if (yv.hidden) yearView(); else yv.hidden = true; return; }
    if (t.closest('.cl-today')) { root.querySelector('.cl-yearv').hidden = true; goMonth(now.getFullYear(), now.getMonth(), true); return; }
    if (t.closest('.cl-add')) { day(today); sheet.querySelector('input').focus(); return; }
    if (t.closest('.cl-find') || t.closest('.cl-listv') || t.closest('.cl-inbox')) search();
  });
  root.addEventListener('submit', e => {
    e.preventDefault(); const f = e.target, title = f.elements.namedItem('t').value.trim(), d = f.elements.namedItem('d').value;
    if (!title || !d) return; const mine = store(CAL_KEY) || []; mine.push({d, t: title, k: 'add'}); store(CAL_KEY, mine); ev = calEvents(); render(); label(); day(d);
  });
  scroll.addEventListener('scroll', label, {passive: true});
  render(); requestAnimationFrame(() => { goMonth(now.getFullYear(), now.getMonth()); label(); });
}

/* ---------- Settings (they change the phone itself) ---------- */
const SET_KEY = 'paul-phone-settings';
const settings = Object.assign({airplane: false, wifi: true, bt: true, cell: true, hotspot: false, pct: false, bold: false, bright: 100, wall: 'sunset', lowpower: false}, store(SET_KEY) || {});
function applySettings() {
  const dev = $('.device'); if (!dev) return;
  dev.classList.toggle('airplane', settings.airplane); dev.classList.toggle('no-wifi', !settings.wifi || settings.airplane);
  dev.classList.toggle('bold', settings.bold); dev.classList.toggle('lowpower', settings.lowpower); dev.dataset.wp = settings.wall;
  dev.style.setProperty('--bright', settings.bright / 100); dev.classList.toggle('dimmed', settings.bright < 100);
  document.querySelectorAll('.sb-bat').forEach(b => { b.dataset.pct = settings.pct ? '80' : ''; });
  store(SET_KEY, settings);
}
applySettings();
const S_ICON = (bg, path) => `<span class="st-ic" style="background:${bg}"><svg viewBox="0 0 24 24">${path}</svg></span>`;
const S_ROWS = {
  airplane: ['Airplane Mode', S_ICON('#ff9500', '<path d="M21 15.5v-2L13.5 9V4a1.5 1.5 0 0 0-3 0v5L3 13.5v2l7.5-2.3V18l-2 1.5V21l3.5-1 3.5 1v-1.5l-2-1.5v-4.8z" fill="#fff"/>'), 'toggle'],
  wifi: ['Wi-Fi', S_ICON('#0a84ff', '<path d="M12 19.5l2.6-3a3.6 3.6 0 0 0-5.2 0zM6.6 13.7l1.8 2a5.2 5.2 0 0 1 7.2 0l1.8-2a7.8 7.8 0 0 0-10.8 0zM3.2 10l1.8 2a10.2 10.2 0 0 1 14 0l1.8-2a12.8 12.8 0 0 0-17.6 0z" fill="#fff"/>'), 'page'],
  bt: ['Bluetooth', S_ICON('#0a84ff', '<path d="M7 7.5l10 9-5 4.5V3l5 4.5-10 9" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>'), 'page'],
  cell: ['Cellular', S_ICON('#34c759', '<circle cx="12" cy="10" r="2" fill="#fff"/><path d="M12 12v8M8.5 6.5a5 5 0 0 0 0 7M15.5 6.5a5 5 0 0 1 0 7M5.8 4a8.6 8.6 0 0 0 0 12M18.2 4a8.6 8.6 0 0 1 0 12" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>'), 'page'],
  hotspot: ['Personal Hotspot', S_ICON('#34c759', '<path d="M9.5 13.5a3.5 3.5 0 0 1 0-5h3M14.5 10.5a3.5 3.5 0 0 1 0 5h-3M6 16a5.5 5.5 0 0 1 0-9M18 8a5.5 5.5 0 0 1 0 9" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>'), 'page'],
  battery: ['Battery', S_ICON('#34c759', '<rect x="3" y="8" width="16" height="8" rx="2" fill="none" stroke="#fff" stroke-width="1.6"/><rect x="5" y="10" width="11" height="4" rx=".8" fill="#fff"/><path d="M20.5 10.5v3" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>'), 'page'],
  general: ['General', S_ICON('#8e8e93', '<circle cx="12" cy="12" r="7" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="2.2 1.6"/><circle cx="12" cy="12" r="3" fill="none" stroke="#fff" stroke-width="1.7"/>'), 'page'],
  access: ['Accessibility', S_ICON('#0a84ff', '<circle cx="12" cy="12" r="9" fill="none" stroke="#fff" stroke-width="1.6"/><circle cx="12" cy="7.5" r="1.4" fill="#fff"/><path d="M7.5 10l4.5 1 4.5-1M12 11v3.5l-2.5 4M12 14.5l2.5 4" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>'), 'page'],
  display: ['Display & Brightness', S_ICON('#0a84ff', '<circle cx="12" cy="12" r="4" fill="#fff"/><g stroke="#fff" stroke-width="1.7" stroke-linecap="round"><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/></g>'), 'page'],
  wallpaper: ['Wallpaper', S_ICON('#32ade6', '<path d="M12 3l1.8 5.4L19.5 7l-3.6 4.5 3.6 4.5-5.7-1.4L12 21l-1.8-5.4L4.5 17l3.6-4.5L4.5 8l5.7 1.4z" fill="#fff"/>'), 'page'],
  control: ['Control Center', S_ICON('#8e8e93', '<rect x="4" y="6" width="16" height="5" rx="2.5" fill="none" stroke="#fff" stroke-width="1.6"/><circle cx="15" cy="8.5" r="1.6" fill="#fff"/><rect x="4" y="13" width="16" height="5" rx="2.5" fill="none" stroke="#fff" stroke-width="1.6"/><circle cx="9" cy="15.5" r="1.6" fill="#fff"/>'), 'page'],
  privacy: ['Privacy & Security', S_ICON('#0a84ff', '<path d="M8 4.5a2 2 0 0 1 4 0v6M12 10.5V3.5a2 2 0 0 1 4 0V12M16 9a2 2 0 0 1 4 0v4.5A7.5 7.5 0 0 1 12.5 21 6.5 6.5 0 0 1 6 16l-2-4a1.8 1.8 0 0 1 3.2-1.6L8 12V4.5" fill="none" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/>'), 'page'],
};
function settingsHTML() {
  const val = k => k === 'wifi' ? (settings.airplane || !settings.wifi ? 'Off' : 'Studio 5G') : k === 'bt' ? (settings.bt ? 'On' : 'Off') : k === 'hotspot' ? (settings.hotspot ? 'On' : 'Off') : '';
  const row = k => { const [n, ic, kind] = S_ROWS[k]; return `<li data-row="${k}" data-name="${n.toLowerCase()}"><button class="st-r" ${kind === 'page' ? `data-page="${k}"` : ''}>${ic}<span class="st-n">${n}</span>${kind === 'toggle'
    ? `<i class="st-tg${settings[k] ? ' on' : ''}" data-tg="${k}" role="switch" aria-checked="${!!settings[k]}"></i>` : `<span class="st-v">${val(k)}</span>${CHEV}`}</button></li>`; };
  return `<div class="st"><section class="st-main">
      <h2>Settings</h2>
      <ul class="st-g"><li><button class="st-r st-me" data-page="account"><img src="linkedin/pfp.webp" alt=""><span class="st-n"><b>Paul Annan</b><small>Apple Account, iCloud+, and more</small></span>${CHEV}</button></li>
        <li><button class="st-r st-sug" data-page="suggest"><span class="st-n">Apple Account Suggestions</span><i class="st-badge">2</i>${CHEV}</button></li></ul>
      <ul class="st-g">${['airplane', 'wifi', 'bt', 'cell', 'hotspot', 'battery'].map(row).join('')}</ul>
      <ul class="st-g">${['general', 'access', 'control', 'display', 'wallpaper', 'privacy'].map(row).join('')}</ul>
      <p class="st-none" hidden>No Results</p>
    </section><section class="st-sub" hidden></section>
    <label class="st-search">${SEARCH}<input placeholder="Search" aria-label="Search settings"></label></div>`;
}
function initSettings(root) {
  const main = root.querySelector('.st-main'), sub = root.querySelector('.st-sub');
  const tg = (k, label, note = '') => `<li><div class="st-r"><span class="st-n">${label}</span><i class="st-tg${settings[k] ? ' on' : ''}" data-tg="${k}" role="switch" aria-checked="${!!settings[k]}"></i></div></li>${note ? `<li class="st-note">${note}</li>` : ''}`;
  const info = rows => rows.map(([a, b]) => `<li><div class="st-r"><span class="st-n">${a}</span><span class="st-v">${b}</span></div></li>`).join('');
  const PAGES = {
    account: () => ['Apple Account', `<div class="st-hero"><img src="linkedin/pfp.webp" alt=""><b>Paul Annan</b><small>${P_EMAIL}</small></div>
      <ul class="st-g">${info([['Name', 'Paul Annan'], ['Role', 'Software developer'], ['Location', 'Montréal, QC']])}</ul>
      <ul class="st-g"><li><a class="st-r st-link" href="mailto:${P_EMAIL}">Email Paul</a></li><li><a class="st-r st-link" href="${LINKEDIN_URL}" target="_blank" rel="noopener">LinkedIn</a></li><li><a class="st-r st-link" href="${GH}" target="_blank" rel="noopener">GitHub</a></li></ul>`],
    suggest: () => ['Suggestions', `<ul class="st-g"><li><button class="st-r" data-go="contact"><span class="st-n"><b>Say hi to Paul</b><small>Send a message in Messages</small></span>${CHEV}</button></li>
      <li><button class="st-r" data-go="resume"><span class="st-n"><b>Read Paul’s résumé</b><small>Open the Résumé app</small></span>${CHEV}</button></li></ul>`],
    wifi: () => ['Wi-Fi', `<ul class="st-g">${tg('wifi', 'Wi-Fi')}</ul>${settings.wifi && !settings.airplane ? `<h6>MY NETWORKS</h6><ul class="st-g"><li><div class="st-r"><span class="st-n">✓  Studio 5G</span><span class="st-v">🔒 ᯤ</span></div></li></ul><h6>OTHER NETWORKS</h6><ul class="st-g">${info([['Café Lune Guest', 'ᯤ'], ['Neighbours 2.4G', '🔒 ᯤ']])}</ul>` : ''}`],
    bt: () => ['Bluetooth', `<ul class="st-g">${tg('bt', 'Bluetooth', 'This iPhone is discoverable as “Paul’s iPhone” while Bluetooth is on.')}</ul>${settings.bt ? `<h6>MY DEVICES</h6><ul class="st-g">${info([['Paul’s AirPods', 'Not Connected'], ['Keyboard', 'Connected']])}</ul>` : ''}`],
    cell: () => ['Cellular', `<ul class="st-g">${tg('cell', 'Cellular Data')}</ul><ul class="st-g">${info([['Current Period', '4.2 GB'], ['Roaming', 'Off']])}</ul>`],
    hotspot: () => ['Personal Hotspot', `<ul class="st-g">${tg('hotspot', 'Allow Others to Join', 'Others can join your hotspot as “Paul’s iPhone”.')}</ul>`],
    battery: () => ['Battery', `<ul class="st-g">${tg('pct', 'Battery Percentage')}${tg('lowpower', 'Low Power Mode', 'Low Power Mode dims the screen a little, like on a real iPhone.')}</ul><div class="st-batt"><b>80%</b><span><i></i></span><small>Last charged to 100% · 9:12 AM</small></div>`],
    general: () => ['About', `<ul class="st-g">${info([['Name', 'Paul’s iPhone'], ['Owner', 'Paul Annan'], ['Role', 'Software developer'], ['Location', 'Montréal, QC'], ['Model', 'Portfolio Pro'], ['Software', 'PaulOS 26.2']])}</ul>`],
    access: () => ['Accessibility', `<ul class="st-g">${tg('bold', 'Bold Text', 'Makes the phone’s text heavier.')}</ul>`],
    control: () => ['Control Center', `<ul class="st-g">${tg('airplane', 'Airplane Mode')}${tg('wifi', 'Wi-Fi')}${tg('bt', 'Bluetooth')}</ul>`],
    display: () => ['Display & Brightness', `<h6>BRIGHTNESS</h6><ul class="st-g"><li><div class="st-r st-slide">☀︎<input type="range" min="45" max="100" value="${settings.bright}" class="st-bright" aria-label="Brightness">☀</div></li></ul>`],
    wallpaper: () => ['Wallpaper', `<div class="st-walls">${['sunset', 'ocean', 'forest', 'mono'].map(w => `<button class="wall-${w}${settings.wall === w ? ' on' : ''}" data-wall="${w}"><span></span>${w[0].toUpperCase() + w.slice(1)}</button>`).join('')}</div>`],
    privacy: () => ['Privacy & Security', `<ul class="st-g">${info([['Location Services', 'Off'], ['Tracking', 'Off'], ['Analytics', 'Off']])}</ul><p class="st-foot">This phone keeps your notes, alarms and events only in your own browser.</p>`],
  };
  let page = null;
  function openPage(k) { page = k; const [title, body] = PAGES[k](); sub.innerHTML = `<div class="st-top"><button class="st-back">${BACK}</button><b>${title}</b><span></span></div>${body}`; sub.hidden = false; main.hidden = true; root.classList.add('in-sub'); }
  const refresh = () => { applySettings(); const st = main.scrollTop, html = settingsHTML(), tmp = document.createElement('div'); tmp.innerHTML = html;
    main.innerHTML = tmp.querySelector('.st-main').innerHTML; main.scrollTop = st; if (page) openPage(page); filter(); };
  const filter = () => { const q = root.querySelector('.st-search input').value.trim().toLowerCase(); let any = false;
    main.querySelectorAll('[data-row]').forEach(li => { const on = !q || li.dataset.name.includes(q); li.hidden = !on; any = any || on; });
    main.querySelectorAll('.st-g').forEach((g, i) => { if (i === 0) g.hidden = !!q; }); main.querySelector('.st-none').hidden = any; };
  root.addEventListener('click', e => {
    const t = e.target;
    const g = t.closest('[data-tg]'); if (g) { e.preventDefault(); const k = g.dataset.tg; settings[k] = !settings[k]; if (k === 'airplane' && settings.airplane) settings.wifi = settings.wifi; refresh(); return; }
    const w = t.closest('[data-wall]'); if (w) { settings.wall = w.dataset.wall; refresh(); return; }
    const go = t.closest('[data-go]'); if (go) { $(`#p-home .app[data-app="${go.dataset.go}"]`).click(); return; }
    const p = t.closest('[data-page]'); if (p) { openPage(p.dataset.page); return; }
    if (t.closest('.st-back')) { page = null; sub.hidden = true; main.hidden = false; root.classList.remove('in-sub'); return; }
  });
  root.addEventListener('input', e => { if (e.target.matches('.st-bright')) { settings.bright = +e.target.value; applySettings(); } });
  root.querySelector('.st-search input').addEventListener('input', () => { if (page) root.querySelector('.st-back').click(); filter(); });
}
// the home-screen Weather widget shows the same live forecast as the app, when the page can reach it
getWeather(0).then(w => {
  if (w.sample) return;
  const el = $('#p-home .w-weather'); if (!el) return;
  el.querySelector('strong').textContent = w.temp + '°';
  el.querySelector('small').innerHTML = `${W_NAME[wKind(w.code)]}<br>H:${w.daily[0].hi}° L:${w.daily[0].lo}°`;
});

/* ---------- phone: Projects (an App Store-style app: Today, Projects, Stack, Search; tap any project for its story) ---------- */
const thumbOf = p => ((p.full || p.clip || '').replace(/-full\.webp$|\.mp4$/, '') || '') + '-thumb.webp';
const storyOf = p => thumbOf(p).replace('-thumb.webp', '-story.webp');   // portrait capture of the site on a phone, for the tall Today cards
const PJ_TABS = [
  ['today', 'Today', '<svg viewBox="0 0 24 24"><rect x="4" y="3.5" width="16" height="17" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 8h8M8 12h8M8 16h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'],
  ['grid', 'Projects', '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2" fill="currentColor"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="2" fill="currentColor"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="2" fill="currentColor"/><rect x="13" y="13" width="7.5" height="7.5" rx="2" fill="currentColor"/></svg>'],
  ['stack', 'Stack', '<svg viewBox="0 0 24 24"><path d="M12 3 21 8l-9 5-9-5z" fill="currentColor"/><path d="M3 12.5l9 5 9-5M3 16.5l9 5 9-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>'],
  ['search', 'Search', SEARCH],
];
function projectsHTML() {
  return `<div class="pj">
    <section class="pj-tab on" data-pt="today"></section>
    <section class="pj-tab" data-pt="grid"></section>
    <section class="pj-tab" data-pt="stack"></section>
    <section class="pj-tab" data-pt="search"><div class="pj-head"><h2>Search</h2></div>
      <label class="pj-find">${SEARCH}<input placeholder="Projects, tech, clients" aria-label="Search projects"></label><div class="pj-results"></div></section>
    <section class="pj-case" hidden></section>
    <nav class="pj-tabs">${PJ_TABS.map(([id, l, i], k) => `<button data-ptab="${id}"${k ? '' : ' class="on"'}>${i}<span>${l}</span></button>`).join('')}</nav>
  </div>`;
}
function initProjects(root) {
  const ps = window.PROJECTS || [], cs = root.querySelector('.pj-case');
  const kind = p => p.intern ? 'Internship' : p.tag === 'Concept' ? 'Concept' : 'Client site';
  const me = `<button class="pj-me" data-home aria-label="Home"><img src="linkedin/pfp.webp" alt=""></button>`;
  const today = new Date().toLocaleDateString([], {weekday: 'long', month: 'long', day: 'numeric'}).toUpperCase();
  const row = i => { const p = ps[i]; return `<button class="pj-row" data-pj="${i}"><img src="${escH(thumbOf(p))}" alt="" loading="lazy">
      <span><b>${escH(p.name)}</b><small>${escH(p.line || '')}</small></span><i class="pj-get">VIEW</i></button>`; };
  // Today: one big story card per project
  root.querySelector('[data-pt="today"]').innerHTML = `<div class="pj-head"><div><small>${today}</small><h2>Today</h2></div>${me}</div>
    ${ps.map((p, i) => `<button class="pj-story" data-pj="${i}"><img src="${escH(storyOf(p))}" alt="" loading="lazy">
      <span class="pj-story-t"><small>${escH(i === 0 ? 'FEATURED PROJECT' : kind(p).toUpperCase())}</small><b>${escH(p.name)}</b><em>${escH(p.line || '')}</em></span></button>`).join('')}
    <p class="pj-end">That’s everything for now. More projects soon.</p>`;
  // Projects: segmented filter + grid
  const filters = [['all', 'All'], ['client', 'Client sites'], ['intern', 'Internships']];
  root.querySelector('[data-pt="grid"]').innerHTML = `<div class="pj-head"><h2>Projects</h2>${me}</div>
    <div class="pj-seg">${filters.map(([k, l], j) => `<button data-filter="${k}"${j ? '' : ' class="on"'}>${l}</button>`).join('')}</div><div class="pj-grid"></div>`;
  const drawGrid = f => { root.querySelector('.pj-grid').innerHTML = ps.map((p, i) => [p, i]).filter(([p]) => f === 'all' || (f === 'intern') === !!p.intern)
    .map(([p, i]) => `<button class="pj-card" data-pj="${i}"><span class="pj-thumb"><img src="${escH(thumbOf(p))}" alt="" loading="lazy">${p.tag ? `<em>${escH(p.tag)}</em>` : ''}</span>
      <b>${escH(p.name)}</b><small>${escH(p.year ? p.year + ' · ' : '')}${escH(kind(p))}</small></button>`).join(''); };
  drawGrid('all');
  // Stack: every technology, with how many projects use it
  const tech = {}; ps.forEach((p, i) => (p.stack || []).forEach(s => (tech[s] = tech[s] || []).push(i)));
  const techs = Object.entries(tech).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  root.querySelector('[data-pt="stack"]').innerHTML = `<div class="pj-head"><h2>Stack</h2>${me}</div><p class="pj-sub">What the projects are built with. Tap one to see where it’s used.</p>
    <ul class="pj-tech">${techs.map(([t, is]) => `<li><button data-tech="${escH(t)}"><span class="pj-tico">${escH(t.slice(0, 2))}</span><b>${escH(t)}</b><small>${is.length} project${is.length > 1 ? 's' : ''}</small>${CHEV}</button><div class="pj-tlist" hidden>${is.map(row).join('')}</div></li>`).join('')}</ul>`;
  // Search
  const res = root.querySelector('.pj-results');
  const drawSearch = q => { q = q.trim().toLowerCase();
    const hits = ps.map((p, i) => [p, i]).filter(([p]) => !q || [p.name, p.line, p.role, p.tag, p.challenge, p.built, ...(p.stack || [])].join(' ').toLowerCase().includes(q));
    res.innerHTML = (q ? '' : '<h4>Suggested</h4>') + (hits.map(([, i]) => row(i)).join('') || '<p class="pj-none">No results</p>'); };
  drawSearch('');
  root.querySelector('.pj-find input').addEventListener('input', e => drawSearch(e.target.value));
  function open(i) {
    const p = ps[i];
    const note = p.intern ? 'Internship · team project. I contributed one part of this site; it was not built by me alone.'
      : p.tag === 'Concept' ? 'Concept · built for a real estate broker who decided not to launch it.' : '';
    cs.innerHTML = `<div class="pj-hero"><img src="${escH(thumbOf(p))}" alt="${escH(p.name)} website"><button class="pj-round pj-back" aria-label="Back">${BACK}</button></div>
      <div class="pj-body"><div class="pj-app"><img src="${escH(thumbOf(p))}" alt=""><div><h3>${escH(p.name)}</h3><p>${escH(p.role || '')}${p.year ? ' · ' + escH(p.year) : ''}</p>
        ${p.live ? `<a class="pj-open" href="${escH(p.live)}" target="_blank" rel="noopener">OPEN</a>` : ''}</div></div>
        <div class="pj-facts"><span><small>TYPE</small><b>${escH(kind(p))}</b></span><span><small>YEAR</small><b>${escH(p.year || '—')}</b></span><span><small>STACK</small><b>${(p.stack || []).length} tools</b></span></div>
        <p class="pj-line">${escH(p.line || '')}</p>${note ? `<p class="pj-note">${escH(note)}</p>` : ''}
        ${[['The challenge', p.challenge], ['What I did', p.built], ['Result', p.result], ...(p.deep || [])].filter(x => x[1]).map(([h, t]) => `<h4>${h}</h4><p>${escH(t)}</p>`).join('')}
        ${p.stack?.length ? `<h4>Built with</h4><div class="pj-chips">${p.stack.map(s => `<span>${escH(s)}</span>`).join('')}</div>` : ''}
        ${p.live ? `<a class="pj-visit" href="${escH(p.live)}" target="_blank" rel="noopener">Visit ${escH(hostOf(p.live))} ↗</a>` : ''}
        <div class="pj-nav">${i > 0 ? `<button data-pj="${i - 1}">‹ ${escH(ps[i - 1].name)}</button>` : '<span></span>'}${i < ps.length - 1 ? `<button data-pj="${i + 1}">${escH(ps[i + 1].name)} ›</button>` : ''}</div></div>`;
    cs.hidden = false; cs.scrollTop = 0; cs.classList.remove('in'); void cs.offsetWidth; cs.classList.add('in');
  }
  root.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-home]')) { showPhone('home'); return; }
    const c = t.closest('[data-pj]'); if (c) { open(+c.dataset.pj); return; }
    if (t.closest('.pj-back')) { cs.hidden = true; return; }
    const tb = t.closest('[data-ptab]');
    if (tb) { cs.hidden = true; root.querySelectorAll('[data-ptab]').forEach(b => b.classList.toggle('on', b === tb));
      root.querySelectorAll('.pj-tab').forEach(s => s.classList.toggle('on', s.dataset.pt === tb.dataset.ptab));
      if (tb.dataset.ptab === 'search') root.querySelector('.pj-find input').focus({preventScroll: true}); return; }
    const f = t.closest('[data-filter]'); if (f) { root.querySelectorAll('[data-filter]').forEach(b => b.classList.toggle('on', b === f)); drawGrid(f.dataset.filter); return; }
    const te = t.closest('[data-tech]'); if (te) { const l = te.nextElementSibling; l.hidden = !l.hidden; te.classList.toggle('open', !l.hidden); }
  });
}

/* ---------- phone: Résumé (the actual CV, rendered from the PDF, with Download / Open) ---------- */
// resume/cv-1.png is the PDF's page rendered at 200 dpi. Tap the page to zoom in; Download saves the real PDF
// (where the browser allows downloads) and Open shows it in the browser's own PDF viewer.
function resumeHTML() {
  const DL = '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 19h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  return `<div class="cv">
    <div class="cv-top"><button class="cv-round" data-home aria-label="Back">${BACK}</button>
      <div class="cv-title"><b>Paul_Annan_CV.pdf</b><small>1 page · PDF</small></div>
      <a class="cv-round" href="${CV_URL}" download="Paul_Annan_CV.pdf" aria-label="Download">${DL}</a></div>
    <div class="cv-view"><img class="cv-page" src="resume/cv-1.png" alt="Paul Annan’s CV: software developer, Montreal. Experience at Galerie d’art L’Original and Interact Health PRO, projects, skills and education."></div>
    <p class="cv-hint">Tap the page to zoom</p>
    <div class="cv-bar"><a class="cv-btn cv-dl" href="${CV_URL}" download="Paul_Annan_CV.pdf">${DL}Download PDF</a>
      <a class="cv-btn cv-open" href="${CV_URL}" target="_blank" rel="noopener">Open</a></div>
  </div>`;
}
function initResume(root) {
  const view = root.querySelector('.cv-view');
  root.addEventListener('click', e => {
    if (e.target.closest('[data-home]')) { showPhone('home'); return; }
    const pg = e.target.closest('.cv-page');
    if (pg) {
      const r = pg.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
      const z = view.classList.toggle('zoom'); root.querySelector('.cv-hint').textContent = z ? 'Tap to zoom out' : 'Tap the page to zoom';
      if (z) requestAnimationFrame(() => { view.scrollLeft = fx * view.scrollWidth - view.clientWidth / 2; view.scrollTop = fy * view.scrollHeight - view.clientHeight / 2; });
    }
  });
}

/* ---------- phone: Photos (Library + Collections, viewer, memories slideshow, favourites, search) ---------- */
// The pictures are the portfolio's own: headshot and banner, site captures, the desk, the CV, the wallpaper, the map.
const PH_FAV_KEY = 'paul-phone-photo-favs';
function photoItems() {
  const ps = window.PROJECTS || [], items = [];
  const add = (src, title, album, k, extra = {}) => items.push({src, title, album, at: daysAgo(k), ...extra});
  add('linkedin/pfp.webp', 'Headshot', 'Me', 3, {fav: true});
  add('photos/walk-poster.webp', 'Walking to the desk', 'Desk', 1, {video: 'walk-to-desk-mobile.mp4', dur: '0:08'});
  add('desk-still.jpg', 'The desk', 'Desk', 1, {fav: true});
  add('wallpaper.webp', 'Wallpaper', 'Desk', 9);
  add('maps/montreal-lo.webp', 'Montréal from above', 'Places', 12);
  add('linkedin/banner.webp', 'LinkedIn banner', 'Me', 20);
  add('resume/cv-1.png', 'CV', 'Documents', 11);
  ps.forEach((p, i) => {
    const t = thumbOf(p), s = storyOf(p);
    add(s, p.name + ' · phone', 'Projects', 14 + i * 9, {fav: i === 0});
    add(t, p.name + ' · desktop', 'Projects', 14 + i * 9);
  });
  const favs = store(PH_FAV_KEY);
  if (Array.isArray(favs)) items.forEach(it => { it.fav = favs.includes(it.src); });
  return items.sort((a, b) => a.at - b.at);              // oldest first, like the Library grid
}
function photosHTML() {
  const LIB = '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="15" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M6 3.5h13.5a2 2 0 0 1 2 2V16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="8" cy="10.5" r="1.6" fill="currentColor"/><path d="M4 18l4.5-4.5 3 3 2.5-2.5L18 18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
  const COL = '<svg viewBox="0 0 24 24"><rect x="4" y="8" width="16" height="12" rx="2.5" fill="currentColor"/><path d="M6 5.5h12M8 3h8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
  return `<div class="ph2">
    <section class="ph2-pane on" data-pp="library"><div class="ph2-libhead"><div><h2>Library</h2><p class="ph2-count"></p></div>
        <span class="ph2-hbtns"><button class="ph2-glass ph2-filter" aria-label="Filter"><svg viewBox="0 0 24 24"><path d="M4 7h16M7 12h10M10 17h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><button class="ph2-glass ph2-select">Select</button></span></div>
      <div class="ph2-grid"></div></section>
    <section class="ph2-pane" data-pp="collections"><div class="ph2-chead"><h2>Collections</h2><span class="ph2-hbtns"><button class="ph2-glass ph2-more" aria-label="More">•••</button><img class="ph2-me" src="linkedin/pfp.webp" alt=""></span></div>
      <div class="ph2-banner"><span class="ph2-bico"><svg viewBox="0 0 24 24"><path d="M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 8.5 4.8 4.8 0 0 1 17.5 18z" fill="#4aa3ff"/></svg></span>
        <div><small>PAUL’S PHOTOS</small><p>Everything here is from this portfolio: the desk, the projects and me.</p><button data-pgo="library">See all photos</button></div><button class="ph2-x" aria-label="Dismiss">✕</button></div>
      <h3 class="ph2-sec"><button data-pgo="memories">Memories ›</button></h3><div class="ph2-mems"></div>
      <h3 class="ph2-sec"><button data-pgo="favorites">Pinned ›</button></h3><div class="ph2-row ph2-pins"></div>
      <h3 class="ph2-sec"><button data-pgo="albums">Albums ›</button></h3><div class="ph2-row ph2-albums"></div></section>
    <section class="ph2-pane" data-pp="album"></section>
    <section class="ph2-pane" data-pp="search"><h2>Search</h2><label class="ph2-find">${SEARCH}<input placeholder="Photos, albums, places" aria-label="Search photos"></label><div class="ph2-grid ph2-sres"></div></section>
    <nav class="ph2-tabs"><span class="ph2-tgrp"><button data-ptab2="library" class="on">${LIB}<span>Library</span></button><button data-ptab2="collections">${COL}<span>Collections</span></button></span>
      <button class="ph2-glass ph2-stab" data-ptab2="search" aria-label="Search">${SEARCH}</button></nav>
    <section class="ph2-view" hidden></section>
    <section class="ph2-show" hidden></section>
  </div>`;
}
function initPhotos(root) {
  let items = photoItems(), favOnly = false, selecting = false, back = 'library', showT = 0;
  const fmtDay = d => d.toLocaleDateString([], {month: 'long', day: 'numeric', year: 'numeric'});
  const cell = (it, list) => `<button class="ph2-cell" data-ph="${items.indexOf(it)}" data-list="${list}"><img src="${escH(it.src)}" alt="${escH(it.title)}" loading="lazy">${it.video ? `<i class="ph2-dur">${it.dur}</i>` : ''}${it.fav ? '<i class="ph2-heart">♥</i>' : ''}${selecting ? '<i class="ph2-sel"></i>' : ''}</button>`;
  const lists = {};
  function drawLibrary() {
    const list = items.filter(it => !favOnly || it.fav); lists.library = list;
    root.querySelector('[data-pp="library"] .ph2-grid').innerHTML = list.map(it => cell(it, 'library')).join('') || '<p class="ph2-empty">No favorites yet</p>';
    root.querySelector('.ph2-count').textContent = `${list.length} ${favOnly ? 'Favorites' : 'Items'}`;
    root.querySelector('.ph2-filter').classList.toggle('on', favOnly);
  }
  const albums = () => { const m = {}; items.forEach(it => (m[it.album] = m[it.album] || []).push(it)); return Object.entries(m).sort((a, b) => b[1].length - a[1].length); };
  const MEMS = [
    {title: 'Projects', sub: '2024–2026', pick: it => it.album === 'Projects' && it.title.endsWith('phone')},
    {title: 'The Desk', sub: 'THIS MONTH', pick: it => it.album === 'Desk' || it.album === 'Places'},
    {title: 'Portraits', sub: 'FROM 2025–2026', pick: it => it.album === 'Me' || it.album === 'Documents'},
  ];
  function drawCollections() {
    root.querySelector('.ph2-mems').innerHTML = MEMS.map((m, k) => { const c = items.filter(m.pick)[0];
      return `<button class="ph2-mem" data-mem="${k}"><img src="${escH(c.src)}" alt=""><span><b>${m.title}</b><small>${m.sub}</small></span><i class="ph2-play">▶</i></button>`; }).join('');
    const fav = items.filter(it => it.fav), recent = items.slice().sort((a, b) => b.at - a.at);
    root.querySelector('.ph2-pins').innerHTML = [['favorites', 'Favorites', fav[0]], ['recent', 'Recently Saved', recent[0]], ['map', 'Map', {src: 'maps/montreal-lo.webp'}]]
      .map(([id, l, it]) => `<button class="ph2-tile" data-pin="${id}"><img src="${escH(it ? it.src : 'linkedin/pfp.webp')}" alt="">${id === 'favorites' ? '<i class="ph2-pheart">♥</i>' : ''}<b>${l}</b></button>`).join('');
    root.querySelector('.ph2-albums').innerHTML = albums().map(([a, its]) => `<button class="ph2-tile" data-album="${escH(a)}"><img src="${escH(its[its.length - 1].src)}" alt=""><b>${escH(a)}</b><small>${its.length}</small></button>`).join('');
  }
  function openAlbum(title, list) {
    lists.album = list; back = 'collections';
    const pane = root.querySelector('[data-pp="album"]');
    pane.innerHTML = `<div class="ph2-ahead"><button class="ph2-glass ph2-aback" aria-label="Back">${BACK}</button><div><h2>${escH(title)}</h2><p class="ph2-count">${list.length} Items</p></div></div>
      <div class="ph2-grid">${list.map(it => cell(it, 'album')).join('') || '<p class="ph2-empty">Nothing here yet</p>'}</div>`;
    showPane('album');
  }
  function showPane(id) {
    root.querySelectorAll('.ph2-pane').forEach(p => p.classList.toggle('on', p.dataset.pp === id));
    root.querySelectorAll('[data-ptab2]').forEach(b => b.classList.toggle('on', b.dataset.ptab2 === (id === 'album' ? 'collections' : id)));
  }
  // full-screen viewer: swipe or arrows to move, heart to favourite, info for details
  const view = root.querySelector('.ph2-view'); let vList = [], vi = 0;
  function openViewer(list, i) { vList = list; vi = i; view.hidden = false; drawViewer(); }
  function drawViewer() {
    const it = vList[vi];
    view.innerHTML = `<div class="ph2-vtop"><button class="ph2-glass ph2-vclose" aria-label="Close">${BACK}</button><div class="ph2-vt"><b>${fmtDay(it.at)}</b><small>${escH(it.title)}</small></div><span></span></div>
      <div class="ph2-stage">${it.video ? `<video src="${escH(it.video)}" poster="${escH(it.src)}" controls playsinline autoplay muted loop></video>` : `<img src="${escH(it.src)}" alt="${escH(it.title)}" draggable="false">`}</div>
      ${vi > 0 ? '<button class="ph2-nav prev" aria-label="Previous">‹</button>' : ''}${vi < vList.length - 1 ? '<button class="ph2-nav next" aria-label="Next">›</button>' : ''}
      <div class="ph2-vinfo" hidden><b>${escH(it.title)}</b><span>Album: ${escH(it.album)}</span><span>${fmtDay(it.at)}</span><span>Montréal, QC</span></div>
      <div class="ph2-vbar"><button class="ph2-glass ph2-share" aria-label="Open image">${'<svg viewBox="0 0 24 24"><path d="M12 15V4M8 8l4-4 4 4M6 11v8h12v-8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'}</button>
        <span class="ph2-vgrp"><button class="ph2-fav${it.fav ? ' on' : ''}" aria-label="Favorite">${it.fav ? '♥' : '♡'}</button><button class="ph2-info" aria-label="Info">ⓘ</button></span>
        <span class="ph2-pos">${vi + 1} of ${vList.length}</span></div>`;
  }
  const move = d => { const n = vi + d; if (n >= 0 && n < vList.length) { vi = n; drawViewer(); } };
  let sx = null;
  view.addEventListener('pointerdown', e => { if (e.target.closest('.ph2-stage')) sx = e.clientX; });
  view.addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 45) move(e.clientX < sx ? 1 : -1); sx = null; });
  // memories: a slideshow with a slow zoom, tap to pause
  const show = root.querySelector('.ph2-show');
  function playMemory(k) {
    const m = MEMS[k], list = items.filter(m.pick); let i = 0, paused = false;
    show.hidden = false;
    show.innerHTML = `<div class="ph2-slides">${list.map((it, j) => `<img class="${j ? '' : 'on'}" src="${escH(it.src)}" alt="">`).join('')}</div>
      <div class="ph2-stitle"><b>${m.title}</b><small>${m.sub}</small></div><div class="ph2-bars">${list.map((_, j) => `<i class="${j ? '' : 'on'}"><b></b></i>`).join('')}</div>
      <button class="ph2-glass ph2-sclose" aria-label="Close">✕</button><p class="ph2-paused" hidden>Paused</p>`;
    const imgs = [...show.querySelectorAll('.ph2-slides img')], bars = [...show.querySelectorAll('.ph2-bars i')];
    const go = n => { imgs[i].classList.remove('on'); bars.forEach((b, j) => { b.className = j < n ? 'done' : ''; }); i = n; imgs[i].classList.add('on'); bars[i].classList.add('on'); };
    clearInterval(showT);
    showT = setInterval(() => { if (!paused && root.isConnected && !show.hidden) go((i + 1) % list.length); }, 2800);
    show.onclick = e => { if (e.target.closest('.ph2-sclose')) { clearInterval(showT); show.hidden = true; return; }
      paused = !paused; show.classList.toggle('paused', paused); show.querySelector('.ph2-paused').hidden = !paused; };
  }
  root.addEventListener('click', e => {
    const t = e.target;
    const tb = t.closest('[data-ptab2]'); if (tb) { showPane(tb.dataset.ptab2); if (tb.dataset.ptab2 === 'search') root.querySelector('.ph2-find input').focus({preventScroll: true}); return; }
    const c = t.closest('[data-ph]');
    if (c) { if (selecting) { c.classList.toggle('picked'); const n = root.querySelectorAll('.picked').length; root.querySelector('.ph2-count').textContent = n ? `${n} Selected` : 'Select Items'; return; }
      const list = lists[c.dataset.list] || items; openViewer(list, list.indexOf(items[+c.dataset.ph])); return; }
    if (t.closest('.ph2-vclose')) { view.hidden = true; view.innerHTML = ''; return; }
    if (t.closest('.ph2-nav')) { move(t.closest('.next') ? 1 : -1); return; }
    if (t.closest('.ph2-fav')) { const it = vList[vi]; it.fav = !it.fav; store(PH_FAV_KEY, items.filter(x => x.fav).map(x => x.src)); drawViewer(); drawLibrary(); drawCollections(); return; }
    if (t.closest('.ph2-info')) { const inf = view.querySelector('.ph2-vinfo'); inf.hidden = !inf.hidden; return; }
    if (t.closest('.ph2-share')) { goTo(vList[vi].video || vList[vi].src); return; }
    if (t.closest('.ph2-filter')) { favOnly = !favOnly; drawLibrary(); return; }
    if (t.closest('.ph2-select')) { selecting = !selecting; t.closest('.ph2-select').textContent = selecting ? 'Cancel' : 'Select'; drawLibrary(); if (selecting) root.querySelector('.ph2-count').textContent = 'Select Items'; return; }
    if (t.closest('.ph2-x')) { t.closest('.ph2-banner').remove(); return; }
    if (t.closest('.ph2-me')) { showPhone('home'); return; }
    const m = t.closest('[data-mem]'); if (m) { playMemory(+m.dataset.mem); return; }
    const pin = t.closest('[data-pin]');
    if (pin) { const id = pin.dataset.pin; if (id === 'map') { $('#p-home .app[data-app="maps"]').click(); return; }
      openAlbum(id === 'favorites' ? 'Favorites' : 'Recently Saved', id === 'favorites' ? items.filter(it => it.fav) : items.slice().sort((a, b) => b.at - a.at)); return; }
    const al = t.closest('[data-album]'); if (al) { openAlbum(al.dataset.album, items.filter(it => it.album === al.dataset.album)); return; }
    const g = t.closest('[data-pgo]');
    if (g) { const k = g.dataset.pgo; if (k === 'library') showPane('library'); else if (k === 'memories') playMemory(0);
      else if (k === 'favorites') openAlbum('Favorites', items.filter(it => it.fav)); else openAlbum('All Albums', items); return; }
    if (t.closest('.ph2-aback')) showPane(back);
  });
  root.querySelector('.ph2-find input').addEventListener('input', e => {
    const q = e.target.value.trim().toLowerCase(), list = q ? items.filter(it => (it.title + ' ' + it.album).toLowerCase().includes(q)) : []; lists.search = list;
    root.querySelector('.ph2-sres').innerHTML = list.map(it => cell(it, 'search')).join('') || (q ? '<p class="ph2-empty">No results</p>' : '');
  });
  drawLibrary(); drawCollections();
  requestAnimationFrame(() => { const g = root.querySelector('[data-pp="library"]'); g.scrollTop = g.scrollHeight; });   // newest at the bottom, like Photos
}
document.addEventListener('click', e => { if (e.target.closest('[data-li-home]')) showPhone('home'); });
// the home bar at the bottom: tap (or swipe up) to go back to the home screen
$('.p-bar').addEventListener('click', () => { if (!$('#p-app').hidden) showPhone('home'); });
phone.addEventListener('click', e => { if (e.target === phone) leave(); });   // click outside the phone to put it down

/* ---------- keyboard: keys on the desk go down when you type ---------- */
// Each key is a quad on the photo (keys.js). A pressed key is redrawn from the photo
// nudged down ~1.5px and shaded, clipped to its outline.
const KEYS = window.KEYS || {};
const kb = $('#keys'), kctx = kb.getContext('2d');
const KB = {x: 700, y: 690, w: 500, h: 80, s: 3};                 // canvas area in frame px, and its pixel density
kb.width = KB.w * KB.s; kb.height = KB.h * KB.s;
Object.assign(kb.style, {left: KB.x + 'px', top: KB.y + 'px', width: KB.w + 'px', height: KB.h + 'px'});
const down = new Set();
function drawKeys() {
  kctx.setTransform(1, 0, 0, 1, 0, 0); kctx.clearRect(0, 0, kb.width, kb.height);
  if (mode === 'film' || !still.complete) return;
  kctx.setTransform(KB.s, 0, 0, KB.s, -KB.x * KB.s, -KB.y * KB.s);   // draw in frame px
  for (const code of down) {
    const q = KEYS[code]; if (!q) continue;
    const top = q[0][1], bot = q[2][1], dip = 2;
    kctx.save();
    kctx.beginPath(); q.forEach(([px, py], i) => i ? kctx.lineTo(px, py) : kctx.moveTo(px, py)); kctx.closePath();
    kctx.fillStyle = '#050403'; kctx.fill();                          // the gap the cap sinks into
    kctx.clip();
    // cap, moved down and shrunk a touch toward its centre (it sinks into the board)
    const cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (top + bot) / 2, k = .93;
    kctx.save(); kctx.translate(cx, cy + dip); kctx.scale(k, k); kctx.translate(-cx, -cy);
    kctx.drawImage(still, 0, 0, W, H); kctx.restore();
    const g = kctx.createLinearGradient(0, top, 0, bot);
    g.addColorStop(0, 'rgba(0,0,0,.8)'); g.addColorStop(.3, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,.38)');
    kctx.fillStyle = g; kctx.fillRect(q[3][0] - 2, top - 2, q[1][0] - q[3][0] + 6, bot - top + 4);
    kctx.restore();
  }
}
still.addEventListener('load', drawKeys);
addEventListener('keydown', e => {
  if (KEYS[e.code] && !down.has(e.code)) { down.add(e.code); drawKeys(); }
  if (mode === 'desk' || mode === 'lock') typeOnLock(e);
});
addEventListener('keyup', e => { if (down.delete(e.code)) drawKeys(); });
addEventListener('blur', () => { down.clear(); drawKeys(); });

/* ---------- lock screen: type a "password", Enter logs in ---------- */
const pwDots = $('#pw-dots'), pwField = $('#pw-field'), pwGo = $('#pw-go'), lockEl = $('.lock');
let pw = '';
function typeOnLock(e) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || lockEl.classList.contains('welcome')) return;   // defaultPrevented: the Enter that sat you down
  if (mode === 'desk' && document.activeElement?.closest?.('#hotspots') && (e.key === 'Enter' || e.key === ' ')) return;   // hotspot handles it
  if (signedIn) { if (e.key === 'Enter') { e.preventDefault(); enter('pc'); } return; }   // already signed in: Enter just sits you at the computer
  if (e.key === 'Enter') { e.preventDefault(); login(); return; }
  if (e.key === 'Backspace') pw = pw.slice(0, -1);
  else if (e.key.length === 1 && e.key !== ' ') pw = (pw + e.key).slice(0, 14);
  else return;
  pwDots.textContent = '•'.repeat(pw.length);
  wake();
}
// any password is the right one, but there has to be one
function login() {
  if (mode !== 'desk' && mode !== 'lock' || lockEl.classList.contains('welcome')) return;
  if (!pw) { wake(); pwField.classList.remove('shake'); void pwField.offsetWidth; pwField.classList.add('shake'); return; }
  lockEl.classList.add('welcome');                          // the spinner and "Welcome"
  if (mode === 'desk') enter('pc');                         // typed from the desk: sit down while it loads
  // get the desktop drawn while "Welcome" spins (all but invisible), so revealing it doesn't stutter
  if (!reduced) warmT = setTimeout(() => { pcFull(smallScreen()); pc.classList.add('warming'); pc.hidden = false; }, 1000);
  // then like Windows: the lock screen fades away, the wallpaper fades up, and the icons and taskbar arrive last
  bootT = setTimeout(() => {
    signIn();                                               // the monitor's copy is made when you leave (updateMirror)
    mode = 'pc'; room.classList.remove('at-lock');
    screenUi.classList.add('revealing'); pc.classList.add('booting'); pc.classList.remove('warming');
    pcFull(smallScreen()); pc.hidden = false; requestAnimationFrame(() => { if (mode === 'pc') pc.classList.add('on'); });
    pc.tabIndex = -1; pc.focus({preventScroll: true});      // keyboard goes to the desktop, without a focus box on an icon
    bootT = setTimeout(endBoot, reduced ? 100 : 2300);
  }, reduced ? 600 : 2100);
}
let bootT = 0, warmT = 0;
// The first time a browser draws the desktop its graphics driver has to prepare, which froze the sign-in for up to half a
// second. So it's drawn once early, all but invisible, a piece at a time while you're looking around the room.
addEventListener('desk-settled', () => {
  if (reduced || phoneOnly()) return;
  const parts = [...pc.children], end = () => { parts.forEach(n => n.style.visibility = ''); if (!bootT) { pc.classList.remove('warming'); if (mode !== 'pc') pc.hidden = true; } };
  let i = 0;
  const step = () => {
    if (mode !== 'desk' || bootT || i > parts.length) return i ? end() : undefined;
    if (!i) { parts.forEach(n => n.style.visibility = 'hidden'); pc.classList.add('warming'); pc.hidden = false; }
    else parts[i - 1].style.visibility = '';
    i++; setTimeout(step, 180);
  };
  setTimeout(step, 1200);
}, {once: true});
function endBoot() {                                        // finished, or you stood up halfway
  clearTimeout(bootT); clearTimeout(warmT); bootT = 0;
  if (pc.classList.contains('warming')) { pc.classList.remove('warming'); pc.hidden = true; pcFull(false); }
  if (mode === 'pc') room.classList.add('at-pc');
  screenUi.classList.remove('revealing'); pc.classList.remove('booting'); lockEl.classList.remove('welcome');
  pw = ''; pwDots.textContent = '';
}
let autoT = 0;
function autoType() {
  if (autoT) return;
  let n = 0;
  autoT = setInterval(() => {
    if (mode !== 'lock') { clearInterval(autoT); autoT = 0; return; }
    pw += '•'; pwDots.textContent = pw;
    if (++n === 7) { clearInterval(autoT); autoT = 0; login(); }
  }, 110);
}

// the monitor "wakes" (full brightness, pointer shown) while you use the mouse or keyboard
let sleepT = 0;
function wake() { room.classList.add('awake'); clearTimeout(sleepT); sleepT = setTimeout(() => room.classList.remove('awake'), 5000); }

/* ---------- desk mouse: drag it on the pad, the pointer moves on the monitor ---------- */
const mouseEl = $('#desk-mouse'), cursor = $('#cursor');
const M0 = {x: 1230, y: 728, cx: 1288, cy: 772};      // sprite's top-left and body centre where the photo has it
const GAIN = 6.5;                                     // frame px on the pad → screen-ui px
let mx = M0.cx, my = M0.cy, sx = 500, sy = 360;       // mouse centre (frame px), pointer (screen-ui px, 1000x470)
const clampMouse = () => {
  const right = 1440 + (my - 712) * .29 - 54;         // pad's slanted right edge
  my = Math.max(752, Math.min(830, my));
  const left = my < 812 ? 1250 : 760;                 // stay clear of the keyboard
  mx = Math.max(left, Math.min(right, mx));
};
function placeMouse() {
  const k = 1 + (my - M0.cy) * .0016;                 // a touch bigger nearer the camera
  mouseEl.style.transform = `translate(${(M0.x + mx - M0.cx).toFixed(2)}px, ${(M0.y + my - M0.cy).toFixed(2)}px) scale(${k.toFixed(4)})`;
  placeHand();
}

/* ---------- your arm: rests on the mouse, swings from an elbow just off-screen ---------- */
// hand.png holds the arm, hand and the mouse under it. The arm turns about the elbow (PIV) so the
// hand stays on the mouse, and stretches a little along the forearm when the mouse goes further away.
const handEl = $('#desk-hand');
const PIV = [2150, 1045];                             // elbow, frame px (hand.png's transform-origin is PIV - its top-left)
const V0 = [M0.cx - PIV[0], M0.cy - PIV[1]], PHI = Math.atan2(V0[1], V0[0]), L0 = Math.hypot(...V0);
let reach = 0;                                        // 0 = arm off-screen, 1 = hand on the mouse
// 2D affine helpers, CSS order [a,b,c,d,e,f]: x' = a x + c y + e, y' = b x + d y + f
const Mx = {
  I: [1, 0, 0, 1, 0, 0],
  T: (x, y) => [1, 0, 0, 1, x, y],
  R: r => [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0],
  S: (sx, sy = sx) => [sx, 0, 0, sy, 0, 0],
  mul: (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
                  A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]],
  chain: (...ms) => ms.reduce((A, B) => Mx.mul(A, B)),
  apply: (A, [x, y]) => [A[0] * x + A[2] * y + A[4], A[1] * x + A[3] * y + A[5]],
  inv: A => { const det = A[0] * A[3] - A[1] * A[2], a = A[3] / det, b = -A[1] / det, c = -A[2] / det, d = A[0] / det;
              return [a, b, c, d, -(a * A[4] + c * A[5]), -(b * A[4] + d * A[5])]; },
  // a frame-space matrix as the CSS transform of an element whose transform-origin sits at frame point P
  css: (F, [px, py]) => { const G = Mx.chain(Mx.T(-px, -py), F, Mx.T(px, py)); return `matrix(${G.map(v => +v.toFixed(6)).join(',')})`; },
};
const HAND_ORIGIN = [PIV[0], PIV[1]];                  // hand.png's transform-origin in frame px
let handPose = Mx.I, handExtra = Mx.I;                 // pose from the mouse/reach, and an extra move used when blending with the typing hand
function placeHand() {
  const vx = mx - PIV[0], vy = my - PIV[1];
  const th = Math.atan2(vy, vx) - PHI, k = Math.hypot(vx, vy) / L0;
  const off = 1 - reach, tx = -V0[0] * off * .75, ty = -V0[1] * off * .75 + off * 60;
  handPose = Mx.chain(Mx.T(tx, ty), Mx.R(th + PHI), Mx.S(k, 1), Mx.R(-PHI));   // about HAND_ORIGIN
  renderHand();
}
const aboutP = (X, [px, py]) => Mx.chain(Mx.T(px, py), X, Mx.T(-px, -py));      // local-about-P -> frame matrix

/* ---------- life: breathing, small nudges, reacting to your real mouse, finger clicks ---------- */
const life = {x: 0, y: 0, nx: 0, ny: 0, tnx: 0, tny: 0, vx: 0, vy: 0, press: 0, nextNudge: 0, nextFidget: 0, raf: 0};
function renderHand() {
  const t = performance.now() / 1000;
  const bx = Math.sin(t * 1.5) * .35, by = Math.sin(t * 1.5 + 1.2) * .6;           // breathing: a slow, tiny drift
  const rot = Math.sin(t * .9) * .12;
  const x = bx + life.nx + life.vx, y = by + life.ny + life.vy + life.press * .5;
  const X = Mx.chain(Mx.T(x, y), Mx.R(rot * Math.PI / 180), handPose);
  handFrame = aboutP(X, HAND_ORIGIN);
  handEl.style.transform = Mx.css(Mx.mul(handExtra, handFrame), HAND_ORIGIN);
}
let handFrame = Mx.I;                                  // the mouse hand's frame-space matrix without handExtra
let handSeen = true, handSeenAt = 0;
function lifeLoop(now) {
  life.raf = requestAnimationFrame(lifeLoop);
  if (handEl.hidden || mode !== 'desk' && mode !== 'zooming' && mode !== 'phone' && mode !== 'pc' && mode !== 'lock') return;   // alive at the desk, the computer and the phone
  if (mode === 'pc' || mode === 'lock') {                       // zoomed into the monitor: the hand is usually out of view
    if (now > handSeenAt) { handSeenAt = now + 500; handSeen = handEl.getBoundingClientRect().top < innerHeight; }
    if (!handSeen) return;
  }
  if (now > life.nextNudge) {                                   // every few seconds the resting hand shifts a little
    life.tnx = (Math.random() - .5) * 5; life.tny = (Math.random() - .5) * 3;
    life.nextNudge = now + 3500 + Math.random() * 5000;
  }
  if (now > life.nextFidget && !grab && !press.l.held && !press.r.held) {   // now and then a finger lifts a touch and settles
    const f = Math.random() < .7 ? press.l : press.r;
    f.target = -3.5; setTimeout(() => { if (!f.held) f.target = 0; }, 280 + Math.random() * 300);
    life.nextFidget = now + 6000 + Math.random() * 8000;
  }
  let busy = false;
  for (const f of Object.values(press)) {                      // fingers bend toward their target, quick down, softer up
    f.v += (f.target - f.v) * (f.target > f.v ? .55 : .22);
    if (Math.abs(f.target - f.v) < .02) f.v = f.target;
    f.el.setAttribute('scale', f.v.toFixed(2));
    if (f.v !== 0) busy = true;
  }
  handEl.classList.toggle('pressing', busy);                   // the bend filter runs only while a finger moves
  life.nx += (life.tnx - life.nx) * .03; life.ny += (life.tny - life.ny) * .03;
  life.vx *= .9; life.vy *= .9;                                 // reaction to your real mouse fades out
  renderHand();
}
// press.l = index on the left button, press.r = middle finger on the right button; v is the bend (SVG displacement scale)
const press = {l: {el: $('#press-l'), v: 0, target: 0, held: false}, r: {el: $('#press-r'), v: 0, target: 0, held: false}};
const PRESS = 7;                                               // ~3.5px at the fingertip
life.nextNudge = performance.now() + 2500; life.nextFidget = performance.now() + 5000;
life.raf = requestAnimationFrame(lifeLoop);
// the hand twitches with your own mouse: a small echo of how you move it
addEventListener('pointermove', e => {
  if (grab || mode !== 'desk' || e.pointerType !== 'mouse') return;
  life.vx = Math.max(-4, Math.min(4, life.vx + e.movementX * .05));
  life.vy = Math.max(-3, Math.min(3, life.vy + e.movementY * .04));
}, {passive: true});
// your real clicks: left button → index finger, right button → middle finger
const fingerFor = b => b === 0 ? press.l : b === 2 ? press.r : null;
addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' || handEl.hidden || (mode !== 'desk' && mode !== 'zooming' && mode !== 'pc' && mode !== 'lock')) return;
  const f = fingerFor(e.button); if (!f) return;
  f.held = true; f.target = PRESS; life.press = 1;
}, true);
addEventListener('pointerup', e => {
  const f = fingerFor(e.button); if (!f) return;
  f.held = false; f.target = 0; life.press = 0;
}, true);
addEventListener('contextmenu', e => { if (mode === 'desk' || mode === 'pc' || mode === 'lock') e.preventDefault(); });   // right-click clicks the desk mouse instead
let reachRaf = 0;
function setReach(to, dur) {                          // tween the mouse arm in (1) or out (0)
  cancelAnimationFrame(reachRaf);
  handEl.hidden = false;
  const from = reach, t0 = performance.now();
  if (reduced) dur = 0;
  const step = now => {
    const p = dur ? Math.min(1, (now - t0) / dur) : 1;
    const e = to > from ? 1 - (1 - p) ** 3 : p * p * (3 - 2 * p);   // arrives gently, leaves smoothly
    reach = from + (to - from) * e;
    placeHand();
    mouseEl.classList.toggle('covered', reach > .8);  // hand.png carries the mouse under the palm
    if (p < 1) reachRaf = requestAnimationFrame(step); else if (to === 0) handEl.hidden = true;
  };
  reachRaf = requestAnimationFrame(step);
}
function reachForMouse() { setReach(1, 1100); }
addEventListener('desk-settled', reachForMouse);
function placeCursor() {
  sx = Math.max(0, Math.min(996, sx)); sy = Math.max(0, Math.min(466, sy));
  cursor.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
  const r = pwGo.getBoundingClientRect(), c = cursor.getBoundingClientRect();
  pwGo.classList.toggle('hot', c.left >= r.left && c.left <= r.right && c.top >= r.top && c.top <= r.bottom);
}
placeMouse(); placeCursor();

let grab = null;
mouseEl.addEventListener('pointerdown', e => {
  if (mode !== 'desk') return;
  e.preventDefault();
  if (typing.active) stopTyping(true);
  mouseEl.setPointerCapture(e.pointerId); mouseEl.classList.add('grabbed');
  const k = mouseEl.getBoundingClientRect().width / 118 || 1;   // client px per frame px (includes the head zoom)
  grab = {id: e.pointerId, lx: e.clientX, ly: e.clientY, k, moved: 0};
  tag.classList.remove('on');
  wake();
});
mouseEl.addEventListener('pointermove', e => {
  if (!grab || e.pointerId !== grab.id) return;
  const dx = (e.clientX - grab.lx) / grab.k, dy = (e.clientY - grab.ly) / grab.k;
  grab.lx = e.clientX; grab.ly = e.clientY; grab.moved += Math.abs(dx) + Math.abs(dy);
  const ox = mx, oy = my; mx += dx; my += dy; clampMouse();
  sx += (mx - ox) * GAIN; sy += (my - oy) * GAIN * 1.6;           // the pad is foreshortened, so forward/back moves count more
  placeMouse(); placeCursor(); wake();
});
const release = e => {
  if (!grab || e.pointerId !== grab.id) return;
  const click = grab.moved < 3; grab = null; mouseEl.classList.remove('grabbed');
  if (click) {                                                    // a tap on the desk mouse is a click at the pointer
    pwGo.classList.add('press'); setTimeout(() => pwGo.classList.remove('press'), 120);
    if (pwGo.classList.contains('hot')) login();
  }
};
mouseEl.addEventListener('pointerup', release);
mouseEl.addEventListener('pointercancel', release);
mouseEl.addEventListener('pointerenter', () => { if (mode === 'desk') { tag.textContent = 'Drag me'; tag.classList.add('on'); } });
mouseEl.addEventListener('pointerleave', () => { if (!grab && tag.textContent === 'Drag me') tag.classList.remove('on'); });

/* ---------- typing: both hands on the keyboard ---------- */
// Two arms (typing-rig.js, built by src/typing_cut.py + typing_fit.py + typing_maps.py) sized to this keyboard,
// fingertips resting on the home row. Each key goes to the finger a touch typist would use: the hand moves most of
// the way to the key, the finger stretches the rest and presses (SVG displacement), the other fingers lift a hair.
// After a pause the hands drop away and the right one goes back to the mouse.
const RIG = window.TYPING_RIG;
const FINGERS = {
  l: {pinky: 'Escape Backquote Digit1 Tab KeyQ CapsLock KeyA ShiftLeft KeyZ ControlLeft F1', ring: 'Digit2 KeyW KeyS KeyX F2 MetaLeft',
      middle: 'Digit3 KeyE KeyD KeyC F3', index: 'Digit4 Digit5 KeyR KeyT KeyF KeyG KeyV KeyB F4 F5', thumb: 'Space AltLeft'},
  r: {index: 'Digit6 Digit7 KeyY KeyU KeyH KeyJ KeyN KeyM F6 F7', middle: 'Digit8 KeyI KeyK Comma F8', ring: 'Digit9 KeyO KeyL Period F9 AltRight',
      pinky: 'Digit0 Minus Equal Backspace KeyP BracketLeft BracketRight Backslash Semicolon Quote Enter Slash ShiftRight ControlRight ContextMenu MetaRight F10 F11 F12',
      thumb: ''},
};
const FINGER_OF = {};
for (const side in FINGERS) for (const f in FINGERS[side]) for (const c of FINGERS[side][f].split(' ').filter(Boolean)) FINGER_OF[c] = [side, f];
const keyC = c => { const q = KEYS[c]; return q ? [(q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4] : null; };
function typingFinger(code) {
  if (FINGER_OF[code]) return FINGER_OF[code];
  const c = keyC(code); if (!c) return null;
  if (c[0] > 1010) return ['r', 'index'];                    // arrows, nav keys, numpad: the right hand travels, index leads
  return c[0] < 860 ? ['l', 'index'] : ['r', 'index'];
}
const SVGNS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs, parent) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent?.append(e); return e; };
function buildArm(side) {
  const R = RIG[side], [ox, oy] = R.origin, [w, h] = R.size;
  const el = document.createElement('div'); el.className = 'type-arm'; el.hidden = true;
  Object.assign(el.style, {left: ox + 'px', top: oy + 'px', width: w + 'px', height: h + 'px', transformOrigin: `${R.elbow[0] - ox}px ${R.elbow[1] - oy}px`});
  el.innerHTML = `<img src="${R.src}" alt="" draggable="false">`;
  $('#type-arms').append(el);
  // bend filter: per finger an x and a y displacement, reading that finger's channel of its map (B is neutral)
  const flt = svgEl('filter', {id: 'tf-' + side, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', x: 0, y: 0, width: w, height: h, 'color-interpolation-filters': 'sRGB'}, $('#fx'));
  R.maps.forEach((m, i) => svgEl('feImage', {href: m, x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'm' + i}, flt));
  let last = 'SourceGraphic', n = 0;
  const fingers = {};
  for (const f of ['pinky', 'ring', 'middle', 'index', 'thumb']) {
    const [mi, ch] = R.channels[f];
    const fx = svgEl('feDisplacementMap', {in: last, in2: 'm' + mi, scale: 0, xChannelSelector: ch, yChannelSelector: 'B', result: 'd' + ++n}, flt); last = 'd' + n;
    const fy = svgEl('feDisplacementMap', {in: last, in2: 'm' + mi, scale: 0, xChannelSelector: 'B', yChannelSelector: ch, result: 'd' + ++n}, flt); last = 'd' + n;
    fingers[f] = {fx, fy, tip: R.tips[f], x: 0, y: 0, tx: 0, ty: 0};   // x/y: fingertip offset in px (displacement scale = 2x)
  }
  return {el, side, piv: R.elbow, hand: R.hand, off: [0, 0], to: [0, 0], fingers, filterOn: false, drop: 1, dropTo: 1, trav: 0, travTo: 0, engaged: false};
}
const arms = {l: buildArm('l'), r: buildArm('r')};
const typing = {active: false, fast: false, last: 0, held: new Map()};
// The right arm also travels between the keyboard (trav 0) and the mouse (trav 1). Near the mouse it cross-fades
// into the hand-on-mouse picture, so the hand that types is the hand that goes back to the mouse.
const TRAVEL_S = .6;                                        // seconds for keyboard <-> mouse
const handOnMouse = () => !handEl.hidden && reach > .95;
// Each hand only comes to the keyboard when one of its keys is pressed: left keys bring the left hand up,
// right keys bring the right hand over from the mouse. The other hand stays where it is.
function engage(side) {
  typing.active = true;
  const a = arms[side];
  if (a.engaged) return;
  a.engaged = true; a.el.hidden = false;
  if (side === 'l') { a.dropTo = 0; return; }
  if (handOnMouse() || a.trav > 0) { a.travTo = 0; a.drop = a.dropTo = 0; if (!(a.trav > 0)) a.trav = 1; }
  else { a.trav = a.travTo = 0; a.dropTo = 0; }             // hand wasn't on the mouse: just bring it up
}
function stopTyping(fast) {
  if (!typing.active) return;
  typing.active = false; typing.fast = !!fast;
  for (const a of Object.values(arms)) { a.to = [0, 0]; a.engaged = false; }
  arms.l.dropTo = 1;                                        // left hand lowers out of view
  if (!arms.r.el.hidden) arms.r.travTo = 1;                 // right hand (if it came over) goes back to the mouse
  if (handEl.hidden) { handEl.hidden = false; reach = 1; placeHand(); }
}
const HAND_SHARE = .72, REACH_MAX = 9, PRESS_DEPTH = 2.6;    // hand covers ~3/4 of the way, the finger the rest
addEventListener('keydown', e => {
  if ((mode !== 'desk' && mode !== 'pc' && mode !== 'lock') || !KEYS[e.code] || e.repeat && typing.held.has(e.code)) return;   // at the desk or using the computer
  const ff = typingFinger(e.code); if (!ff) return;
  engage(ff[0]);
  const [side, f] = ff, arm = arms[side], fg = arm.fingers[f], kc = keyC(e.code);
  const dx = kc[0] - fg.tip[0], dy = kc[1] - fg.tip[1];      // from where this fingertip rests to the key
  if (f === 'thumb') { arm.to = [0, 0]; fg.tx = 0; fg.ty = PRESS_DEPTH; }
  else {
    arm.to = [dx * HAND_SHARE, dy * HAND_SHARE];
    const rx = dx - arm.to[0], ry = dy - arm.to[1], r = Math.hypot(rx, ry), k = r > REACH_MAX ? REACH_MAX / r : 1;
    if (r > REACH_MAX) arm.to = [dx - rx * k, dy - ry * k];  // anything the finger can't stretch, the hand takes
    fg.tx = rx * k; fg.ty = ry * k + PRESS_DEPTH;
  }
  for (const o of Object.values(arm.fingers)) if (o !== fg && !typing.held.has(o)) o.ty = -.8;   // the others lift a little
  const other = arms[side === 'l' ? 'r' : 'l']; if (other.engaged) other.to = [other.to[0] * .4, other.to[1] * .4];
  typing.held.set(e.code, fg); typing.last = performance.now();
});
addEventListener('keyup', e => {
  const fg = typing.held.get(e.code); if (!fg) return;
  typing.held.delete(e.code); fg.tx = 0; fg.ty = 0; typing.last = performance.now();
  if (!typing.held.size) for (const a of Object.values(arms)) for (const o of Object.values(a.fingers)) o.ty = 0;
});
addEventListener('blur', () => { for (const fg of typing.held.values()) fg.tx = fg.ty = 0; typing.held.clear(); });
// in-between frames for the hand switch (src/hand_morph.py), preloaded
const MORPH = window.HAND_MORPH, MORPH_SRC = Array.from({length: MORPH.n}, (_, i) => `hand-morph-${i}.webp`);
MORPH_SRC.forEach(src => { const im = new Image(); im.src = src; });
const morphImg = handEl.querySelector('.morph');
Object.assign(morphImg.style, {left: MORPH.box[0] + 'px', top: MORPH.box[1] + 'px', width: MORPH.box[2] + 'px', height: MORPH.box[3] + 'px'});
// landmarks (frame px, at rest) for lining the typing right hand up with the mouse hand: wrist centre, middle knuckle
const LM_TYPE = {w: [1051, 872], k: [966, 777]}, LM_MOUSE = {w: [1460, 845], k: [1330, 742]};
function placeArm(a, t) {
  const [hx, hy] = a.hand, [px, py] = a.piv;
  const v0x = hx - px, v0y = hy - py, vx = v0x + a.off[0], vy = v0y + a.off[1];
  const phi = Math.atan2(v0y, v0x), th = Math.atan2(vy, vx) - phi, k = Math.hypot(vx, vy) / Math.hypot(v0x, v0y);
  const bx = Math.sin(t * 1.4 + (a.side === 'l' ? 0 : 2)) * .3, by = Math.sin(t * 1.4 + (a.side === 'l' ? 1 : 3)) * .45;   // breathing
  const drop = a.drop * a.drop * 420;
  const H = aboutP(Mx.chain(Mx.T(bx, by + drop), Mx.R(th + phi), Mx.S(k, 1), Mx.R(-phi)), a.piv);   // home-row pose, frame space
  if (a.side !== 'r' || !a.trav) { a.el.style.transform = Mx.css(H, a.piv); if (a.side === 'r') { a.el.style.opacity = 1; handEl.classList.remove('moving', 'morphing'); } return; }
  // travel to the mouse: a similarity that carries this hand's wrist+knuckle onto the mouse hand's wrist+knuckle
  // ease in/out, but with a brisk arrival (no long crawl at the end): blend of smoothstep and ease-out
  const tt = a.trav, e = .5 * (tt * tt * (3 - 2 * tt)) + .5 * (1 - (1 - tt) ** 2);
  const wT = Mx.apply(H, LM_TYPE.w), kT = Mx.apply(H, LM_TYPE.k);
  const wM = Mx.apply(handFrame, LM_MOUSE.w), kM = Mx.apply(handFrame, LM_MOUSE.k);
  const s1 = Math.hypot(kM[0] - wM[0], kM[1] - wM[1]) / Math.hypot(kT[0] - wT[0], kT[1] - wT[1]);
  const r1 = Math.atan2(kM[1] - wM[1], kM[0] - wM[0]) - Math.atan2(kT[1] - wT[1], kT[0] - wT[0]);
  const lift = Math.sin(Math.PI * e) * 16;                                   // the hand rises a little on the way over
  const A = e => Mx.chain(Mx.T(wT[0] + (wM[0] - wT[0]) * e, wT[1] + (wM[1] - wT[1]) * e - (e < 1 ? lift : 0)),
                          Mx.R(r1 * e), Mx.S(1 + (s1 - 1) * e), Mx.T(-wT[0], -wT[1]));
  const Ae = A(e);
  a.el.style.transform = Mx.css(Mx.mul(Ae, H), a.piv);
  // the mouse hand rides along, lined up with this one, and the two dissolve over the second half of the trip
  handExtra = Mx.mul(Ae, Mx.inv(A(1)));
  // the last stretch of the trip plays the in-between frames (typing hand -> grip), riding along with the hand,
  // so the fingers curl onto the mouse as it arrives (and uncurl as it leaves)
  const f = Math.min(1, Math.max(0, (e - .55) / .42));
  const mk = Math.round(f * (MORPH.n + 1));                  // 0 = typing hand, n+1 = grip, 1..n = in-betweens
  a.el.style.opacity = mk === 0 ? 1 : 0;
  handEl.style.opacity = mk === 0 ? 0 : 1;
  handEl.classList.toggle('morphing', mk > 0 && mk <= MORPH.n);
  if (mk > 0 && mk <= MORPH.n && morphImg.dataset.k !== String(mk)) { morphImg.src = MORPH_SRC[mk - 1]; morphImg.dataset.k = mk; }
  handEl.classList.add('moving'); mouseEl.classList.remove('covered');   // while moving: hand without its mouse, real mouse stays put
  handEl.style.transform = Mx.css(Mx.mul(handExtra, handFrame), HAND_ORIGIN);
}
let typePrev = 0;
const ease = (rate, dt) => 1 - Math.pow(1 - rate, dt * 60);   // per-frame rate at 60fps, made frame-rate independent
function typeLoop(now) {
  requestAnimationFrame(typeLoop);
  const dt = Math.min(.25, (now - (typePrev || now)) / 1000); typePrev = now;
  if (arms.l.el.hidden && arms.r.el.hidden) return;
  if (typing.active && !typing.held.size && now - typing.last > 2600) stopTyping();
  for (const a of Object.values(arms)) {
    a.drop += (a.dropTo - a.drop) * ease(a.dropTo > a.drop ? .08 : .15, dt);
    const sp = dt / (typing.fast ? TRAVEL_S * .55 : TRAVEL_S);
    if (a.trav < a.travTo) a.trav = Math.min(a.travTo, a.trav + sp); else if (a.trav > a.travTo) a.trav = Math.max(a.travTo, a.trav - sp);
  }
  if (!typing.active) {
    if (arms.l.drop > .985 && !arms.l.phoneHold) { arms.l.el.hidden = true; arms.l.drop = 1; }
    if (arms.r.trav >= 1) { arms.r.el.hidden = true; handEl.style.opacity = 1; handExtra = Mx.I; handEl.classList.remove('moving', 'morphing'); mouseEl.classList.add('covered'); }
    else if (arms.r.trav === 0 && arms.r.drop > .985) { arms.r.el.hidden = true; }
  }
  const t = now / 1000;
  for (const a of Object.values(arms)) {
    if (a.el.hidden || a.phoneHold) continue;
    if (typing.active && !typing.held.size && now - typing.last > 240) a.to = [0, 0];   // drift back to the home row
    const k = ease(.3, dt); a.off[0] += (a.to[0] - a.off[0]) * k; a.off[1] += (a.to[1] - a.off[1]) * k;
    let busy = false;
    for (const fg of Object.values(a.fingers)) {
      const kx = ease(.45, dt), ky = ease(fg.ty > fg.y ? .6 : .32, dt);
      fg.x += (fg.tx - fg.x) * kx; fg.y += (fg.ty - fg.y) * ky;
      if (Math.abs(fg.tx - fg.x) < .02) fg.x = fg.tx; if (Math.abs(fg.ty - fg.y) < .02) fg.y = fg.ty;
      fg.fx.setAttribute('scale', (2 * fg.x).toFixed(2)); fg.fy.setAttribute('scale', (2 * fg.y).toFixed(2));
      if (fg.x || fg.y) busy = true;
    }
    if (busy !== a.filterOn) { a.filterOn = busy; a.el.style.filter = busy ? `url(#tf-${a.side}) drop-shadow(0 6px 8px rgba(0,0,0,.45))` : ''; }
    placeArm(a, t);
  }
}
requestAnimationFrame(typeLoop);

// expose for debugging
window.desk = {get mode() { return mode; }, enter, leave, settle, keys: down, drawKeys, phoneAt: placeDevice, typing, arms};
})();
