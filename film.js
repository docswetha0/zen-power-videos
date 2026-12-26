import { createScene } from "./film-scene.js";
const $ = i => document.getElementById(i), W = 1080, H = 1920;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), pr = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k, mv = (a, b, k) => a.map((x, i) => mix(x, b[i], k));
const io = k => k < .5 ? 16 * k ** 5 : 1 - (-2 * k + 2) ** 5 / 2, out = k => 1 - (1 - k) ** 4, back = k => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2, soft = k => k * k * (3 - 2 * k);
await document.fonts.load("800 100px Albert"); await document.fonts.load("600 40px Albert");
const night = await createScene($("n"), {}, { w: W, h: H, still: 1 }), dawn = await createScene($("d"), {}, { w: W, h: H, still: 1, dawn: 1 });
export const CUT = { rew: 1.6, click: 2.42, low: 3.0, on: 3.58, tank: 4.3, full: 5.05, dry: 5.78, volt: 6.4, safe: 7.18, end: 7.85 };
const C = CUT;
// cameras: position, target
const cam = (p, t, fov = 36, sy = 0, sx = 0) => ({ p, t, fov, sy, sx });
const lerpC = (a, b, k) => ({ p: mv(a.p, b.p, k), t: mv(a.t, b.t, k), fov: mix(a.fov, b.fov, k), sy: mix(a.sy, b.sy, k), sx: mix(a.sx, b.sx, k) });
const A0 = cam([-3.4, 1.5, 12.6], [.55, 3.9, .3], 36, .13), A1 = cam([-2.6, 1.3, 11.2], [.6, 3.95, .3], 36, .13);
const BOX = cam([-.62, 1.92, 4.25], [-.42, 1.80, 2.2], 34, .105), BOX2 = cam([-.36, 1.88, 4.1], [-.40, 1.80, 2.2], 34, .115), LAMP = cam([-.22, 1.9, 3.62], [-.30, 1.86, 2.3], 34, .125);
const PUMP = cam([-5.3, 1.5, 8.6], [-3.4, .55, 4.4], 36, -.03), PUMP2 = cam([-4.6, 1.3, 8.0], [-3.5, .55, 4.4], 36, -.03);
const TK0 = cam([-4.4, 5.3, 6.9], [.3, 5.1, -.1], 36, .06), TK1 = cam([-3.5, 5.7, 6.4], [.5, 5.1, -.1], 36, .06);
const SU0 = cam([-6.0, .4, 14.2], [-3.95, -.55, 4.8], 36, .02), SU1 = cam([-5.4, .35, 13.0], [-3.95, -.6, 4.8], 36, .02);
const HO0 = cam([-9, 4.6, 24], [1.6, 2.1, 0], 36, .13), HO1 = cam([-7.6, 4.2, 22], [1.8, 2.1, 0], 36, .13);

function show(id, t, a, b, spans = 1) { const e = $(id), on = t >= a && t < b; e.style.opacity = on ? 1 : 0; if (!on) return; [...e.children].forEach((s, i) => { const st = Array.isArray(spans) ? spans[i] ?? a : a + i * .09, k = pr(t, st, st + .26); s.style.transform = `translateY(${(1 - back(k)) * 90}px) scale(${mix(.82, 1, back(k))})`; s.style.opacity = cl(k * 4) }) }

function state(t) {
  const q = { time: t, amp: 1, tank: 60, sump: 74, flow: 0, motor: 0, lamps: { power: 1 }, rocker: -.13, lift: .25, hud: 0 };
  let c, blur = [0, 0];
  if (t < C.click) {
    // overflow, then the same water runs backwards while the camera dives to the controller
    const r = pr(t, C.rew, 2.3); q.wt = t < C.rew ? 3 + t : 3 + C.rew - 5.2 * (t - C.rew); q.over = 1 - pr(t, 2.05, 2.3); q.fall = t < C.rew ? 1 : 1 - pr(t, C.rew + .1, 2.15);
    q.tank = mix(100, 48, io(pr(t, C.rew, 2.3))); q.motor = t < C.rew ? 1 : 0; q.flow = q.motor; q.lamps = {}; q.rocker = .13; q.lift = .5;
    const k = io(pr(t, 1.72, 2.36)); c = lerpC(lerpC(A0, A1, pr(t, 0, C.rew)), BOX, k); blur = [0, 46 * Math.sin(Math.PI * k) ** 2]; q.close = k * .6;
    const sh = t < C.rew ? .02 : 0; c.p = [c.p[0] + sh * Math.sin(t * 31), c.p[1] + sh * Math.sin(t * 43), c.p[2]];
  } else if (t < C.on) {
    q.close = .6; q.tank = 48; const j = Math.exp(-(t - C.click) * 16) * Math.sin((t - C.click) * 60) * .02;
    q.rocker = mix(.13, -.13, pr(t, C.click - .02, C.click + .05)); const k = soft(pr(t, C.click, C.low + .1)); c = lerpC(BOX, BOX2, k); if (t > C.low - .12) c = lerpC(BOX2, LAMP, out(pr(t, C.low - .12, C.on))); c.p = [c.p[0], c.p[1] + j, c.p[2]];
    q.lamps = { power: pr(t, C.click + .03, C.click + .08), tankLow: pr(t, C.low, C.low + .05), sumpHigh: pr(t, C.click + .12, C.click + .18), motor: pr(t, C.on - .1, C.on - .05) };
  } else if (t < C.dry) {
    q.motor = t < C.full ? 1 : 0; q.flow = t < C.full ? pr(t, C.on, C.on + .15) : 1 - pr(t, C.full, C.full + .12); q.tank = mix(48, 93, pr(t, C.on + .1, C.full) ** 1.25); q.sump = mix(74, 62, pr(t, C.on, C.full)); q.amp = 1.6; q.hud = 1;
    if (t < C.tank + .2) { const k = io(pr(t, C.tank - .3, C.tank + .2)); c = lerpC(lerpC(PUMP, PUMP2, pr(t, C.on, C.tank)), TK0, k); blur = [10 * Math.sin(Math.PI * k) ** 2, 40 * Math.sin(Math.PI * k) ** 2] } else c = lerpC(TK0, TK1, out(pr(t, C.tank + .2, C.dry)));
  } else if (t < C.volt) {
    c = lerpC(SU0, SU1, out(pr(t, C.dry, C.volt))); q.sump = mix(34, 15, out(pr(t, C.dry, C.dry + .35))); q.tank = 47; q.motor = t < C.dry + .3 ? 1 : 0; q.flow = 0; q.red = 15 * pr(t, C.dry + .28, C.dry + .34); q.redAt = [-4, -1.4, 6.6]; q.hud = 1;
  } else if (t < C.safe) {
    c = lerpC(HO0, HO1, pr(t, C.volt, C.safe)); const u = t - C.volt; q.close = u < .42 ? .5 + .5 * Math.sin(u * 47) * Math.sin(u * 23 + 1) : .15; q.tank = 60; q.motor = u < .42 ? 1 : 0; q.hud = 1; q.volt = u;
  } else {
    c = lerpC(cam([-5.6, 1.7, 8.9], [-3.45, .5, 4.4], 36, -.03), cam([-5.0, 1.45, 8.2], [-3.45, .5, 4.4], 36, -.03), out(pr(t, C.safe, C.end))); q.tank = 60; q.hud = 1; q.lift = .8;
  }
  return { ...q, ...c, blur };
}
function renderAt(t) {
  const e = t >= C.end; $("n").style.display = e ? "none" : "block"; $("d").style.display = e ? "block" : "none"; $("bg").style.display = e ? "block" : "none"; $("shade").style.opacity = e ? 0 : 1;
  let q;
  if (e) {
    const u = t - C.end, k = out(pr(u, 0, .75)), tr = u * .5; const cp = [-15.5 + tr, 6.6, 34], tg = [.4, 3.1, 0];
    // the controller itself, turning into place in front of the house at first light
    const hero = { p: [mix(-2.6, -7.62, k) + tr * .55, mix(-3, 5.75, k) + Math.sin(u * 1.6) * .03, 17.5], r: [mix(.5, -.03, k), mix(2.3, -.62, k) + u * .09, mix(-.4, .0, k)], s: 2.7, key: 7 };
    q = { p: cp, t: tg, fov: 36, sy: .05, sx: 0, time: t, amp: 1, tank: 93, sump: 70, flow: 0, motor: 0, hero, blur: [0, 0], lamps: { power: pr(u, .35, .45), tankHigh: pr(u, .5, .6), sumpHigh: pr(u, .42, .52) }, rocker: -.13, hud: 0 };
    const g = $('bg').getContext('2d'), bl = 9 * out(pr(u, .1, .7)); q.copy = c => { g.filter = `blur(${bl.toFixed(2)}px) brightness(${mix(1, .86, pr(u, .1, .7))})`; g.drawImage(c, -20, -36, 1120, 1992) };
    dawn.frame(q);
  } else { q = state(t); night.frame(q) }
  $("mbg").setAttribute("stdDeviation", q.blur.map(x => x.toFixed(1)).join(" ")); $("n").style.filter = q.blur[0] + q.blur[1] > 1 ? "url(#mb)" : "none";
  show("a", t, 0, C.rew, [-1, -1]); show("b", t, 1.92, 2.95, [1.92, 2.46]); show("c", t, C.low, C.tank, [C.low, C.on]); show("e", t, C.tank + .06, C.dry, [C.tank + .06, C.full]);
  show("f", t, C.dry, C.volt, [C.dry, C.dry + .28]); show("g", t, C.volt, C.safe, [C.volt, C.volt + .1, C.volt + .2]); show("i", t, C.safe, C.end, [C.safe, C.safe + .1]);
  const rw = t >= C.rew && t < 1.92; $("rew").style.opacity = rw && Math.floor((t - C.rew) * 12) % 2 === 0 ? 1 : 0;
  $("hud").style.opacity = q.hud; $("hp").textContent = Math.round(q.tank) + "%"; $("hm").textContent = q.motor ? "Motor on" : "Motor off"; $("hd").style.background = q.motor ? "#ffb81c" : "#6b7d86";
  // supply voltage: normal, then a surge past the limit, then the supply to the motor is cut
  $("wave").style.opacity = q.volt !== undefined ? 1 : 0;
  if (q.volt !== undefined) { const u = q.volt; let g = "", r = "", pen = 0; for (let x = 0; x <= 1080; x += 6) { const xt = x / 1080 * .5; if (xt > u * 1.15 + .02) break; const sg = xt > .24 && xt < .46 ? 1 + 1.6 * Math.sin((xt - .24) / .22 * Math.PI) : 1, y = xt >= .46 ? 210 : 210 - Math.sin(x * .052) * 78 * sg, bad = Math.abs(y - 210) > 90; if (bad) { r += (pen ? "L" : "M") + x + " " + y; pen = 1 } else { pen = 0 } g += (g ? "L" : "M") + x + " " + y } $("wg").setAttribute("d", g || "M0 0"); $("wr").setAttribute("d", r || "M0 0") }
  $("end").style.opacity = e ? 1 : 0;
  if (e) { const u = t - C.end, k = back(pr(u, .06, .4)), b = back(pr(u, .4, .75)); document.querySelector("#end .h").style.transform = `translateY(${(1 - k) * 100}px)`; document.querySelector("#end .h").style.opacity = cl(pr(u, .06, .16)); const B = document.querySelector("#end .b"); B.style.transform = `translateY(${(1 - b) * 80}px)`; B.style.opacity = pr(u, .4, .5) }
  $("flash").style.opacity = .5 * (t >= C.click ? Math.exp(-(t - C.click) * 22) : 0) * (t < 3 ? 1 : 0) + (e ? .75 * Math.exp(-(t - C.end) * 14) : 0);
}
window.renderAt = renderAt; window.addEventListener("hf-seek", e => renderAt(e.detail.time)); renderAt(0); window.ready = true;
