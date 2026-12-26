// The night house. Everything is modelled here in code; the controller's face is the real product photo.
import * as T from "./three.js";

export async function createScene(canvas, state, opt = {}) {
  const small = matchMedia("(max-width:760px)").matches;
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: !!opt.still });
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.6 : 2);
  R.setPixelRatio(ratio);
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
  const S = new T.Scene(), dawn = !!opt.dawn;
  const FOG = dawn ? 0xdcb9a0 : 0x122029;
  S.fog = new T.Fog(FOG, dawn ? 17 : 24, dawn ? 52 : 74);
  const cam = new T.PerspectiveCamera(34, 1, .05, 200);

  // ---------- helpers ----------
  const std = (color, rough = .85, metal = 0, x = {}) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...x });
  const add = (geo, mat, x = 0, y = 0, z = 0, cast = true, recv = true, parent = S) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = recv; parent.add(m); return m };
  const box = (w, h, d, mat, x, y, z, c, r, p) => add(new T.BoxGeometry(w, h, d), mat, x, y, z, c, r, p);
  const cyl = (r, h, mat, x, y, z, s = 24, p) => add(new T.CylinderGeometry(r, r, h, s), mat, x, y, z, true, true, p);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tex = (w, h, f, rep) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep) } return t };
  const grain = (base, amt, n = 9000) => (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = rnd() > .5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${rnd() * amt})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2) } };
  const glowTex = tex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.25, "rgba(255,255,255,.35)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128) });
  const glow = (color, size, x, y, z, o = 1, p = S) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); s.position.set(x, y, z); p.add(s); return s };

  // ---------- sky ----------
  const sky = new T.Mesh(new T.SphereGeometry(150, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new T.Color(dawn ? 0xf3cbaa : 0x2a424d) }, b: { value: new T.Color(dawn ? 0x7f9dbb : 0x0e1c26) }, c: { value: new T.Color(dawn ? 0x34597f : 0x050b11) } },
    vertexShader: "varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec3 p;uniform vec3 a,b,c;void main(){float y=max(p.y,0.);vec3 k=mix(a,b,smoothstep(0.,.2,y));k=mix(k,c,smoothstep(.14,.6,y));gl_FragColor=vec4(k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" }));
  S.add(sky);
  if (!dawn) { const p = []; for (let i = 0; i < 420; i++) { const a = rnd() * 6.283, e = .12 + rnd() * 1.2; p.push(130 * Math.cos(a) * Math.cos(e), 130 * Math.sin(e), 130 * Math.sin(a) * Math.cos(e)) } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); S.add(new T.Points(g, new T.PointsMaterial({ color: 0xcfe6f2, size: 1.5, sizeAttenuation: false, transparent: true, opacity: .55, fog: false }))) }

  // ---------- light ----------
  const hemi = new T.HemisphereLight(dawn ? 0xffdcc0 : 0x8ea6b4, dawn ? 0x7a5a48 : 0x15191c, dawn ? 1.7 : .55); S.add(hemi);
  const moon = new T.DirectionalLight(dawn ? 0xffc08a : 0xb4cbdc, dawn ? 4.2 : 1.55);
  moon.position.set(...(dawn ? [-16, 8, 12] : [-9, 15, 13])); moon.castShadow = true;
  moon.shadow.mapSize.setScalar(small ? 1024 : 2048); moon.shadow.bias = -.0004; moon.shadow.normalBias = .03; moon.shadow.radius = 4;
  Object.assign(moon.shadow.camera, { left: -15, right: 15, top: 13, bottom: -9, near: 1, far: 50 }); S.add(moon);
  const warm = [];
  const pt = (c, i, d, x, y, z) => { const l = new T.PointLight(c, i, d, 2); l.position.set(x, y, z); S.add(l); warm.push([l, i]); return l };
  const D = dawn ? .15 : 1;
  pt(0xffa95c, 13 * D, 9, 1.7, 2.35, 3.0); pt(0xffb36b, 9 * D, 7, 4.3, 1.6, 2.9);
  pt(0xffd9ae, 3.4 * D, 4.5, -.9, 2.9, 3.5);
  pt(0x3fb4ff, 5, 5, -3.9, -1.3, 7.2);
  { // reflections
    const e = new T.Scene(); e.background = new T.Color(dawn ? 0x8a7f78 : 0x0e2029);
    const b = (c, i, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m) };
    b(0xbfe2f5, 5, -4, 5, 5, 4, 3); b(0xffb878, 3, 5, 1, 4, 2, 4); b(0x5aa5c8, 1.5, 0, 6, -3, 8, 3);
    const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(e, .03).texture; pm.dispose();
  }

  // ---------- earth, cut open at the front ----------
  const soilT = tex(1024, 512, (g, w, h) => {
    const k = g.createLinearGradient(0, 0, 0, h); [[0, "#4b3327"], [.12, "#5d3b2a"], [.45, "#4a3026"], [1, "#241b19"]].forEach(s => k.addColorStop(...s)); g.fillStyle = k; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 22000; i++) { g.fillStyle = `rgba(${rnd() > .5 ? "255,205,160" : "0,0,0"},${rnd() * .13})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 2) }
    for (let i = 0; i < 170; i++) { const x = rnd() * w, y = 40 + rnd() * h, r = 2 + rnd() * rnd() * 15; g.fillStyle = (v => `rgba(${v},${v * .84 | 0},${v * .72 | 0},.42)`)(92 + rnd() * 55 | 0); g.beginPath(); g.ellipse(x, y, r, r * .62, rnd(), 0, 7); g.fill() }
    for (let j = 0; j < 4; j++) { g.strokeStyle = "rgba(0,0,0,.16)"; g.lineWidth = 5 + rnd() * 12; g.beginPath(); const y = 110 + j * 95; g.moveTo(0, y); for (let x = 0; x <= w; x += 64) g.lineTo(x, y + Math.sin(x * .0184 + j) * 9); g.stroke() }
  });
  soilT.wrapS = soilT.wrapT = T.RepeatWrapping; soilT.repeat.set(1 / 9, 1 / 6); soilT.offset.y = 1;
  const soil = new T.MeshStandardMaterial({ map: soilT, roughness: 1 });
  const sh = new T.Shape([[-45, 0], [-45, -26], [45, -26], [45, 0]].map(p => new T.Vector2(...p)));
  const SX = -5.6, SW = 3.2, ST = -.42, SB = -2.7; // sump opening
  sh.holes.push(new T.Path([[SX, ST], [SX + SW, ST], [SX + SW, SB], [SX, SB]].map(p => new T.Vector2(...p))));
  add(new T.ExtrudeGeometry(sh, { depth: 2.6, bevelEnabled: false }), [soil, soil], 0, 0, 3.4, false);
  const groundT = tex(512, 512, grain("#2b332d", .1), [30, 26]);
  const ground = add(new T.PlaneGeometry(90, 76), new T.MeshStandardMaterial({ map: groundT, roughness: 1 }), 0, .005, -32, false); ground.rotation.x = -Math.PI / 2;
  const paveT = tex(512, 512, (g, w, h) => { grain("#7c7f7b", .1)(g, w, h); g.strokeStyle = "rgba(10,20,25,.4)"; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke() } }, [6, 2]);
  const pave = std(0xffffff, .8); pave.map = paveT;
  box(13.6, .12, 4.0, pave, .8, .05, 4.0, false);

  // ---------- sump ----------
  const conc = std(0x9a9d98, .9); conc.map = tex(256, 256, grain("#ffffff", .14, 5000));
  const t = .14, cx = SX + SW / 2, cy = (ST + SB) / 2;
  box(SW, t, 2.6, conc, cx, SB + t / 2, 4.69, false); box(SW, t, 2.6, conc, cx, ST - t / 2, 4.69, false);
  box(t, ST - SB, 2.6, conc, SX + t / 2, cy, 4.69, false); box(t, ST - SB, 2.6, conc, SX + SW - t / 2, cy, 4.69, false);
  box(SW, ST - SB, .1, conc, cx, cy, 3.45, false);
  box(.8, .08, .8, std(0x5b6468, .5, .6), SX + .8, .15, 4.7);

  // ---------- water ----------
  const wU = { t: { value: 0 }, amp: { value: 1 } };
  const waterMat = (deep, top) => new T.ShaderMaterial({ transparent: true, uniforms: { ...wU, d: { value: new T.Color(deep) }, c: { value: new T.Color(top) }, y0: { value: 0 }, y1: { value: 1 } }, side: T.DoubleSide,
    vertexShader: "varying vec3 w,n;uniform float t,amp,y1;void main(){vec4 p=modelMatrix*vec4(position,1.);if(p.y>y1-.01){p.y+=amp*.022*(sin(p.x*7.+t*2.)+sin(p.z*9.-t*1.6));}w=p.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}",
    fragmentShader: "varying vec3 w,n;uniform vec3 d,c;uniform float t,y0,y1;void main(){float h=clamp((w.y-y0)/max(y1-y0,.01),0.,1.);vec3 v=normalize(cameraPosition-w);float f=pow(1.-abs(dot(v,n)),2.);vec2 q=(w.xy+w.z*.6)*2.6;float k=0.;for(int i=0;i<4;i++){q+=.55*vec2(sin(q.y*1.35+t*.55+float(i)),cos(q.x*1.2-t*.45));}k=1.-abs(sin(q.x+q.y*.6));k=pow(k,5.)*.42*(.25+h);vec3 col=mix(d,c,pow(h,1.6))+k*c+f*.25*c;float e=smoothstep(y1-.05,y1,w.y);col+=e*vec3(.35,.5,.55)*step(abs(n.y),.5);if(n.y>.5)col=mix(c*.75,vec3(.7,.9,1.),.12+k+f*.4);gl_FragColor=vec4(col,.93);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" });
  const sumpW = add(new T.BoxGeometry(SW - 2 * t, 1, 2.44, 24, 1, 14), waterMat(0x04395e, 0x2ba3dc), cx, 0, 4.72, false, false);
  const sB = SB + t, sH = ST - SB - 2 * t - .12;

  // ---------- house ----------
  const wallT = tex(512, 512, grain("#ffffff", .05), [2, 1]);
  const wall = std(0xd8d3c6, .92); wall.map = wallT; const trim = std(0x9fb4b8, .85), dark = std(0x2c3a40, .6), wood = std(0x6b4129, .55), slab = std(0xb9bab3, .9);
  const H = 3.2, X0 = -1.2, X1 = 6.6, Z0 = -5, Z1 = 2;
  box(X1 - X0, H, Z1 - Z0, wall, (X0 + X1) / 2, H / 2, (Z0 + Z1) / 2);
  box(X1 - X0 + .24, .34, Z1 - Z0 + .24, std(0x5d6a6c, .9), (X0 + X1) / 2, .17, (Z0 + Z1) / 2);
  box(X1 - X0 + .5, .16, Z1 - Z0 + .5, slab, (X0 + X1) / 2, H + .08, (Z0 + Z1) / 2);
  const pH = .62, pY = H + .16 + pH / 2; [[(X0 + X1) / 2, Z1 - .06, X1 - X0, .12], [(X0 + X1) / 2, Z0 + .06, X1 - X0, .12]].forEach(([x, z, w, d]) => box(w, pH, d, wall, x, pY, z));
  [X0 + .06, X1 - .06].forEach(x => box(.12, pH, Z1 - Z0, wall, x, pY, (Z0 + Z1) / 2));
  box(X1 - X0 + .1, .07, .24, trim, (X0 + X1) / 2, H + .16 + pH, Z1 - .06); box(.24, .07, Z1 - Z0 + .1, trim, X0 + .06, H + .16 + pH, (Z0 + Z1) / 2);
  box(2.9, 2.4, 3.2, wall, 4.7, H + 1.36, -2.9); box(3.3, .14, 3.6, slab, 4.7, H + 2.63, -2.9); box(.85, 1.8, .06, wood, 4.0, H + 1.06, -1.28);
  // door and porch
  box(1.36, 2.36, .1, trim, 1.7, 1.5, 2.02); box(1.12, 2.18, .1, wood, 1.7, 1.43, 2.07);
  [[-.27, .52], [.27, .52], [-.27, -.45], [.27, -.45]].forEach(([x, y]) => box(.38, .72, .03, std(0x7d4e31, .5), 1.7 + x, 1.43 + y, 2.13)); add(new T.SphereGeometry(.045, 12, 8), std(0xe8b04a, .25, 1), 2.13, 1.4, 2.18);
  box(2.9, .15, 1.75, slab, 1.7, 2.92, 2.85); [.42, 2.98].forEach(x => { cyl(.085, 2.75, wall, x, 1.5, 3.55, 16) });
  box(2.6, .14, 1.5, std(0x8e918b, .8), 1.7, .16, 2.8); box(2.2, .12, .4, std(0x8e918b, .8), 1.7, .12, 3.75);
  const lampM = new T.MeshBasicMaterial({ color: new T.Color(0xffdca6).multiplyScalar(dawn ? .8 : 1.6) }); add(new T.CylinderGeometry(.16, .16, .05, 20), lampM, 1.7, 2.82, 2.9, false);
  // windows, lit
  const winT = tex(256, 256, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, "#ffd9a0"); k.addColorStop(1, "#f0954a"); g.fillStyle = k; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(120,55,20,.33)"; for (let i = 0; i < 9; i++) { g.fillRect(i * 11, 0, 5, h); g.fillRect(w - i * 11, 0, 5, h) } g.fillStyle = "rgba(90,40,18,.45)"; g.fillRect(100, 185, 80, 71); g.beginPath(); g.arc(140, 168, 24, 0, 7); g.fill() });
  const lit = new T.MeshBasicMaterial({ map: winT, color: new T.Color(1, 1, 1).multiplyScalar(dawn ? .45 : 1.15) });
  const win = (x, y, z, w, h, ry = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; S.add(g); add(new T.PlaneGeometry(w, h), lit, 0, 0, .035, false, false, g); const f = (a, b, c, d) => box(a, b, .1, dark, c, d, .05, true, true, g); f(w + .14, .07, 0, h / 2); f(w + .14, .07, 0, -h / 2); f(.07, h, -w / 2, 0); f(.07, h, w / 2, 0); f(.05, h, -w / 6, 0); f(.05, h, w / 6, 0); for (let i = 1; i < 6; i++) box(w, .018, .02, dark, 0, -h / 2 + i * h / 6, .11, false, false, g); box(w + .5, .09, .5, slab, 0, h / 2 + .2, .2, true, true, g); if (!dawn) glow(0xff9d4d, w * 2.3, 0, 0, .3, .3, g) };
  win(4.65, 1.75, Z1, 2.0, 1.35); win(X0, 1.75, -2.2, 1.5, 1.2, -Math.PI / 2);
  // compound wall
  const cw = std(0x8f9c9b, .95); box(15.4, 1.25, .16, cw, .8, .62, -7); box(.16, 1.25, 10.6, cw, 8.5, .62, -1.7); box(.16, 1.25, 10.6, cw, -6.9, .62, -1.7);

  // ---------- roof tank ----------
  const tk = new T.Group(); tk.position.set(.55, H + .16, -.1); S.add(tk);
  [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]].forEach(([x, z]) => box(.16, .75, .16, conc, x, .37, z, true, true, tk)); box(1.95, .13, 1.95, conc, 0, .8, 0, true, true, tk);
  const tB = .9, tR = .9, tH = 1.85, shellM = new T.MeshPhysicalMaterial({ color: 0x9fd0e6, roughness: .12, transparent: true, opacity: .17, side: T.DoubleSide, depthWrite: false, clearcoat: 1, envMapIntensity: 1.6 });
  const prof = [[tR - .05, 0], [tR, .05]]; for (let i = 0; i < 5; i++) { const y = .16 + i * .37; prof.push([tR, y], [tR + .045, y + .05], [tR + .045, y + .11], [tR, y + .16]) } prof.push([tR, tH], [tR - .12, tH + .14], [.36, tH + .32], [.34, tH + .4]);
  const shell = add(new T.LatheGeometry(prof.map(p => new T.Vector2(...p)), 56), shellM, 0, tB, 0, false, false, tk); shell.renderOrder = 3;
  const black = std(0x141c20, .4, .1); add(new T.CylinderGeometry(.4, .42, .14, 32), black, 0, tB + tH + .44, 0, true, true, tk); add(new T.CylinderGeometry(tR + .03, tR + .03, .09, 48), black, 0, tB + .03, 0, true, true, tk);
  { const r = new T.Mesh(new T.TorusGeometry(tR + .02, .035, 10, 56), black); r.rotation.x = Math.PI / 2; r.position.y = tB + tH; tk.add(r) }
  const caster = add(new T.CylinderGeometry(tR, tR, tH, 24), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), 0, tB + tH / 2, 0, true, false, tk); caster.renderOrder = -1;
  const tankW = add(new T.CylinderGeometry(tR - .05, tR - .05, 1, 56, 1), waterMat(0x06507f, 0x35b4ea), 0, 0, 0, false, false, tk);
  { const top = new T.Mesh(new T.CircleGeometry(tR - .05, 48), tankW.material); top.rotation.x = -Math.PI / 2; top.position.y = .5; tankW.add(top) }
  const tankGlow = glow(0x2aa5e8, 4.6, 0, tB + .9, 0, .26, tk);
  // level sensors, hanging in tank
  const rod = std(0xdfe7ea, .3, .8); [[-.3, .35], [-.22, 1.55]].forEach(([x, y]) => { cyl(.012, tH + .25 - y, rod, x, tB + y + (tH + .25 - y) / 2, .25, 8, tk); add(new T.CylinderGeometry(.045, .045, .15, 12), std(0xffb81c, .4), x, tB + y, .25, false, false, tk) });

  // ---------- pump and pipes ----------
  const pm = new T.Group(); pm.position.set(-3.7, .11, 4.55); S.add(pm); const teal = std(0x1f7f9c, .38, .35), steel = std(0x9aa7ab, .35, .8);
  box(1.35, .1, .62, conc, 0, .05, 0, true, true, pm);
  { const b = add(new T.CylinderGeometry(.21, .21, .62, 28), teal, .18, .36, 0, true, true, pm); b.rotation.z = Math.PI / 2; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; const f = box(.5, .035, .012, teal, .18, .36 + Math.sin(a) * .225, Math.cos(a) * .225, false, true, pm); f.rotation.x = -a } const e = add(new T.CylinderGeometry(.2, .22, .12, 28), black, .55, .36, 0, true, true, pm); e.rotation.z = Math.PI / 2; const v = add(new T.CylinderGeometry(.25, .25, .16, 28), steel, -.25, .36, 0, true, true, pm); v.rotation.z = Math.PI / 2; box(.24, .13, .2, black, .18, .62, 0, true, true, pm); box(.5, .08, .3, black, .18, .13, 0, true, true, pm) }
  const run = glow(0xffb81c, .9, .18, .72, .1, 0, pm), runDot = add(new T.SphereGeometry(.03, 12, 8), new T.MeshBasicMaterial({ color: 0xffd27a }), .18, .7, .06, false, false, pm);
  const pvc = std(0xb9c3c6, .4), pipe = (pts, r = .055, m = pvc) => { const g = []; for (let i = 0; i < pts.length - 1; i++) { const a = new T.Vector3(...pts[i]), b = new T.Vector3(...pts[i + 1]), l = a.distanceTo(b), c = add(new T.CylinderGeometry(r, r, l, 14), m, 0, 0, 0, r > .03); c.position.copy(a).lerp(b, .5); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.push(c); if (i) add(new T.SphereGeometry(r * 1.28, 14, 10), m, ...pts[i], r > .03) } return g };
  const P1 = [[-3.95, SB + .45, 4.95], [-3.95, .47, 4.95], [-3.95, .47, 4.6]], P2 = [[-3.95, .72, 4.55], [-3.95, .95, 4.55], [-3.95, .95, 3.0], [-3.95, .2, 3.0], [-1.36, .2, 3.0], [-1.36, .2, .3], [-1.36, 6.6, .3], [-1.36, 6.6, -.1], [.55, 6.6, -.1], [.55, 6.12, -.1]];
  pipe(P1); pipe(P2); pipe([[-45, -.75, 5.0], [SX + .4, -.75, 5.0], [SX + .4, -.95, 5.0]], .05, steel);
  pipe([[.55 + tR, H + 1.16, .1], [1.95, H + 1.16, .1], [1.95, H + .3, .1]], .04); 
  // water moving in the pipes
  const flowT = tex(16, 64, (g) => { const k = g.createLinearGradient(0, 0, 0, 64); k.addColorStop(0, "rgba(22,120,190,.75)"); k.addColorStop(.5, "rgba(120,215,255,1)"); k.addColorStop(1, "rgba(22,120,190,.75)"); g.fillStyle = k; g.fillRect(0, 0, 16, 64) }); flowT.wrapT = T.RepeatWrapping;
  const flowM = new T.MeshBasicMaterial({ map: flowT, transparent: true, opacity: 0, depthWrite: false, color: 0xffffff }), supM = flowM.clone();
  const flowPipe = (pts, m) => pipe(pts, .064, m).forEach(c => { const l = c.geometry.parameters.height, u = c.geometry.attributes.uv; for (let i = 0; i < u.count; i++)u.setY(i, (1 - u.getY(i)) * l * 1.5); c.castShadow = false; c.material = m });
  flowPipe(P1, flowM); flowPipe(P2, flowM); flowPipe([[-22, -.75, 5.0], [SX + .4, -.75, 5.0], [SX + .4, -.95, 5.0]], supM);
  const jetM = new T.MeshBasicMaterial({ color: 0x9fe0ff, transparent: true, opacity: 0, depthWrite: false }); const jet = add(new T.CylinderGeometry(.035, .05, 1, 10), jetM, .55, 0, -.1, false, false), jet2 = add(new T.CylinderGeometry(.03, .045, 1, 10), jetM.clone(), SX + .4, 0, 5.0, false, false);

  // ---------- controller, modelled from the photo ----------
  const K = new T.Group(); K.position.set(-.42, 1.72, Z1 + .02); K.scale.setScalar(.62); S.add(K);
  const rr = (w, h, r) => { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s };
  const slabG = (w, h, d, r, b = .012) => new T.ExtrudeGeometry(rr(w - 2 * b, h - 2 * b, r), { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, b);
  const shellC = new T.MeshPhysicalMaterial({ color: 0xd5dedd, roughness: .42, clearcoat: .35, clearcoatRoughness: .4 });
  add(slabG(1, 1.418, .3, .02), shellC, 0, 0, 0, true, true, K);            // base
  add(slabG(.985, 1.055, .07, .035), shellC, 0, .176, .29, true, true, K);     // raised cover
  add(slabG(.985, .335, .03, .015), shellC, 0, -.532, .29, true, true, K);    // terminal cover
  const faceT = await new T.TextureLoader().loadAsync("./face.webp"); faceT.colorSpace = T.SRGBColorSpace; faceT.anisotropy = 8;
  const fW = .962, fH = 1.035, fg = new T.ShapeGeometry(rr(fW, fH, .03), 6), uv = fg.attributes.uv; for (let i = 0; i < uv.count; i++)uv.setXY(i, uv.getX(i) / fW + .5, uv.getY(i) / fH + .5);
  const faceM = new T.MeshPhysicalMaterial({ map: faceT, roughness: .5, clearcoat: .25, clearcoatRoughness: .3, emissive: 0xffffff, emissiveMap: faceT, emissiveIntensity: .04, envMapIntensity: .5 }); add(fg, faceM, 0, .176, .3625, false, true, K);
  // photo pixels -> face coordinates
  const px = (x, y) => [((x - 14) / 1052 - .5) * fW, .176 + (.5 - (y - 14) / 1132) * fH];
  { const [x, y] = px(212, 348); add(slabG(.178, .222, .03, .006, .006), std(0x0c0f11, .45), x, y, .355, true, true, K); const r = add(slabG(.136, .184, .04, .008, .008), new T.MeshPhysicalMaterial({ color: 0x15191c, roughness: .3, clearcoat: .5 }), x, y, .365, true, true, K); r.rotation.x = -.13;
    const mk = tex(128, 192, (g) => { g.strokeStyle = "#f3f6f6"; g.lineWidth = 6; g.beginPath(); g.moveTo(64, 30); g.lineTo(64, 58); g.stroke(); g.beginPath(); g.arc(64, 96, 14, 0, 7); g.stroke(); g.beginPath(); g.moveTo(55, 134); g.lineTo(55, 162); g.moveTo(73, 134); g.lineTo(73, 162); g.stroke() }); const m = add(new T.PlaneGeometry(.12, .17), new T.MeshBasicMaterial({ map: mk, transparent: true }), 0, 0, .0415, false, false, r); m.renderOrder = 2 }
  [[-.44, -.49], [.44, -.49]].forEach(([x, y]) => { const s = add(new T.CylinderGeometry(.02, .02, .012, 18), std(0x7b8486, .3, .9), x, y, .322, false, true, K); s.rotation.x = Math.PI / 2; box(.028, .005, .003, black, x, y, .3285, false, false, K) });
  const LY = { tankHigh: 249, tankLow: 332, sumpHigh: 418, sumpLow: 502, flow: 589, motor: 674, power: 760 }, LC = { sumpLow: 0xff2a14, flow: 0xff2a14, power: 0x18e06a, motor: 0xff9a00 }, lamps = {};
  for (const k in LY) { const [x, y] = px(815, LY[k]), c = new T.Color(LC[k] || 0x1c8cff), m = new T.MeshStandardMaterial({ color: 0x222b30, roughness: .25, emissive: c, emissiveIntensity: 0 }); const d = add(new T.SphereGeometry(.0105, 18, 12), m, x, y, .364, false, false, K); lamps[k] = { m, c, g: glow(c, .1, x, y, .385, 0, K), v: 0 } }
  const cable = std(0x4a565b, .7); pipe([[-.62, 1.28, Z1 + .08], [-.62, .42, Z1 + .08], [-1.36, .42, Z1 + .08]], .022, cable); pipe([[-.3, 2.15, Z1 + .08], [-.3, 3.1, Z1 + .08]], .022, cable);

  // ---------- trees and shrubs ----------
  const frondT = tex(256, 1024, (g, w, h) => { g.clearRect(0, 0, w, h); g.lineCap = "round"; for (let i = 0; i < 74; i++) { const u = i / 73, y = h - 20 - u * (h - 60), L = Math.sin(Math.PI * Math.min(1, u * .9 + .12)) ** .55 * 122; for (const d of [-1, 1]) { const v = 105 + rnd() * 60; g.strokeStyle = `rgb(${v * .62 | 0},${v | 0},${v * .66 | 0})`; g.lineWidth = 8.5 - u * 4; g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + d * L * .6, y - 34, 128 + d * L, y - 46 - rnd() * 26); g.stroke() } } g.strokeStyle = "#8d9a68"; g.lineWidth = 9; g.beginPath(); g.moveTo(128, h); g.lineTo(128, 34); g.stroke() });
  const leafM = new T.MeshStandardMaterial({ map: frondT, alphaTest: .45, side: T.DoubleSide, roughness: .7, color: dawn ? 0xb9cf96 : 0x7fa08a }), bark = std(0x5d5047, .95);
  const leafG = (() => { const g = new T.PlaneGeometry(1, 1, 4, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getY(i) + .5, side = p.getX(i) * 2; p.setXYZ(i, side * .52, .75 * u - 1.95 * u * u - Math.abs(side) * .2, u * 2.7) } g.computeVertexNormals(); return g })();
  const palm = (x, z, h, lean, s = 1) => { const c = new T.CatmullRomCurve3([[0, 0, 0], [lean * .25, h * .35, 0], [lean * .6, h * .7, .1], [lean, h, .1]].map(p => new T.Vector3(...p))); const g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); S.add(g); add(new T.TubeGeometry(c, 20, .13, 9), bark, 0, 0, 0, true, true, g); const m = new T.InstancedMesh(leafG, leafM, 26), o = new T.Object3D(); for (let i = 0; i < 26; i++) { o.position.set(lean, h, .1); o.rotation.set(-.62 + (i % 5) * .3, i * 2.4 + x, 0, "YXZ"); o.scale.setScalar(.85 + rnd() * .3); o.updateMatrix(); m.setMatrixAt(i, o.matrix) } m.castShadow = true; m.receiveShadow = true; g.add(m); for (let i = 0; i < 5; i++) add(new T.SphereGeometry(.13, 10, 8), std(0x5d7a3e, .7), lean + Math.cos(i * 1.3) * .2, h - .18, .1 + Math.sin(i * 1.3) * .2, true, true, g); return m };
  palm(-6.1, -3.6, 6.4, .9); palm(8.0, -5.8, 7.4, -1.1, 1.05); palm(-9.8, -9, 7, -.7); palm(11.8, -3, 6.2, .8); palm(-15, -5, 7.6, .8, 1.1);
  { const bushT = tex(256, 256, (g, w) => { g.clearRect(0, 0, w, w); for (let i = 0; i < 520; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 104, v = 70 + rnd() * 95; g.fillStyle = `rgb(${v * .6 | 0},${v | 0},${v * .6 | 0})`; g.save(); g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.rotate(rnd() * 6.3); g.beginPath(); g.ellipse(0, 0, 12, 5, 0, 0, 7); g.fill(); g.restore() } });
    const bm = new T.MeshStandardMaterial({ map: bushT, alphaTest: .5, side: T.DoubleSide, roughness: .85, emissiveMap: bushT, emissive: 0x24352c, color: dawn ? 0xb2c890 : 0x7c9a83 });
    const g = new T.PlaneGeometry(1.05, 1.05), n = g.attributes.normal; for (let i = 0; i < n.count; i++)n.setXYZ(i, 0, .8, .6);
    const m = new T.InstancedMesh(g, bm, 34 * 5), o = new T.Object3D(); for (let i = 0; i < 34; i++) { const f = i < 13, x = i > 24 ? -5 + (i - 25) * .5 : f ? 3.4 + (i % 7) * .5 : -6.3 + rnd() * .5, z = i > 24 ? 1.2 + rnd() * .7 : f ? 2.6 + rnd() * .3 : -6 + rnd() * 8, sc = .62 + rnd() * .45; for (let j = 0; j < 5; j++) { o.position.set(x + (rnd() - .5) * .3, .16 + sc * .34 + rnd() * .1, z + (rnd() - .5) * .3); o.rotation.set((rnd() - .5) * .7, j * .63, rnd() * 6); o.scale.setScalar(sc); o.updateMatrix(); m.setMatrixAt(i * 5 + j, o.matrix) } } m.castShadow = m.receiveShadow = true; S.add(m) }

  // ---------- the neighbourhood ----------
  { const nT = tex(512, 512, (g, w, h) => { g.fillStyle = dawn ? "#b3a093" : "#1b262d"; g.fillRect(0, 0, w, h); for (let y = 0; y < 3; y++)for (let x = 0; x < 5; x++) { const on = rnd() > .74 && !dawn; g.fillStyle = on ? ["#e9a55a", "#c98a4b", "#b7c3c4"][rnd() * 3 | 0] : dawn ? "#75706f" : "#111a20"; g.fillRect(38 + x * 98, 62 + y * 156, 34 + (x % 2) * 14, 52) } });
    const N = 90, m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ map: nT, roughness: 1, emissiveMap: nT, emissive: 0xffffff, emissiveIntensity: dawn ? 0 : .3 }), N), o = new T.Object3D(), k = new T.InstancedMesh(new T.CylinderGeometry(.7, .7, 1.4, 12), std(0x0c1216, .8), N);
    for (let i = 0; i < N; i++) { const z = -19 - rnd() * 46, x = (rnd() - .5) * 110, h = 2.6 + rnd() * 3.4 + (rnd() > .92 ? 4 : 0); o.position.set(x, h / 2, z); o.scale.set(5 + rnd() * 5, h, 5 + rnd() * 4); o.rotation.y = (rnd() - .5) * .3; o.updateMatrix(); m.setMatrixAt(i, o.matrix); o.position.set(x + rnd() * 2 - 1, h + .7, z); o.scale.setScalar(.8 + rnd() * .3); o.updateMatrix(); k.setMatrixAt(i, o.matrix) } S.add(m, k);
    if (!dawn) for (let i = 0; i < 26; i++) glow(0xffa550, .9 + rnd() * .9, (rnd() - .5) * 74, 1.4 + rnd() * 2.5, -16 - rnd() * 32, .5) }

  // ---------- camera path ----------
  const V = (...a) => new T.Vector3(...a);
  // p: position, t: target, sx/sy: how far the subject shifts on screen (fraction)
  const WIDE = [
    { p: V(-10.5, 4.6, 22.5), t: V(.2, 1.75, 0), sx: .1, sy: -.02 },
    { p: V(-4.6, 5.9, 7.6), t: V(.55, 5.05, -.1), sx: .2, sy: 0 },
    { p: V(-6.2, .7, 13.2), t: V(-3.9, -.5, 4.8), sx: .2, sy: .02 },
    { p: V(-1.0, 1.95, 4.2), t: V(-.42, 1.74, 2.2), sx: .19, sy: 0 }];
  if (dawn) Object.assign(WIDE[0], { sx: -.24, sy: .0 });
  const TALL = [
    { p: V(-15.5, 7.4, 36), t: V(-.1, 1.7, 0), sx: 0, sy: dawn ? .02 : .035 },
    { p: V(-5.6, 6.9, 11.4), t: V(.55, 4.95, -.1), sx: 0, sy: -.2 },
    { p: V(-6.0, .5, 18.6), t: V(-3.95, -.6, 4.8), sx: 0, sy: -.2 },
    { p: V(-.98, 1.9, 5.35), t: V(-.42, 1.72, 2.2), sx: 0, sy: -.225 }];
  let W = 1, Hh = 1, path = WIDE, at = 0, cur = { p: V(), t: V(), sx: 0, sy: 0 };
  const ease = k => k * k * (3 - 2 * k);
  let from = null, goal = 0, k0 = 1;
  function fly(dt, g) { if (g !== goal) { from = { p: cur.p.clone(), t: cur.t.clone(), sx: cur.sx, sy: cur.sy, at }; goal = g; k0 = 0 } const b = path[goal]; if (k0 < 1 && from) { k0 = opt.calm ? 1 : Math.min(1, k0 + dt / 1.9); const k = k0 * k0 * k0 * (k0 * (6 * k0 - 15) + 10); cur.p.lerpVectors(from.p, b.p, k); cur.t.lerpVectors(from.t, b.t, k); cur.sx = from.sx + (b.sx - from.sx) * k; cur.sy = from.sy + (b.sy - from.sy) * k; at = from.at + (goal - from.at) * k } else { cur.p.copy(b.p); cur.t.copy(b.t); cur.sx = b.sx; cur.sy = b.sy; at = goal } }
  function place(x) { const n = path.length - 1, i = Math.min(n - 1, Math.max(0, Math.floor(x))), k = ease(Math.min(1, Math.max(0, x - i))), a = path[i], b = path[i + 1]; cur.p.lerpVectors(a.p, b.p, k); cur.t.lerpVectors(a.t, b.t, k); cur.sx = a.sx + (b.sx - a.sx) * k; cur.sy = a.sy + (b.sy - a.sy) * k; return k }
  function resize() { W = canvas.clientWidth || 1; Hh = canvas.clientHeight || 1; path = W / Hh < .85 ? TALL : WIDE; R.setPixelRatio(ratio); R.setSize(W, Hh, false); cam.aspect = W / Hh; cam.fov = path === WIDE ? 34 * Math.max(1, Math.min(1.5, 1.55 / cam.aspect)) : 36; cam.updateProjectionMatrix(); if (path === TALL) { S.fog.near = 38; S.fog.far = 92 } }
  resize();

  // ---------- frame ----------
  let intro = opt.still || opt.calm ? 1 : 0, time = 0, sway = V();
  const setWater = (m, mat, b, h, offY, k) => { const l = Math.max(.02, k * h); m.scale.y = l; m.position.y = b + l / 2; mat.uniforms.y0.value = b + offY; mat.uniforms.y1.value = b + offY + l };
  const ptr = { x: 0, y: 0 };
  if (!opt.calm && matchMedia("(hover:hover)").matches) addEventListener("pointermove", e => { ptr.x = e.clientX / innerWidth - .5; ptr.y = e.clientY / innerHeight - .5 }, { passive: true });
  const cols = {};
  function frame(dt, target) {
    time += dt; wU.t.value = time; if (intro < 1) intro = Math.min(1, intro + dt / 2.6);
    if (opt.still) { at = target; place(at) } else fly(dt, target);
    sway.x += (ptr.x - sway.x) * Math.min(1, dt * 3); sway.y += (ptr.y - sway.y) * Math.min(1, dt * 3);
    const d = cur.p.distanceTo(cur.t); cam.position.copy(cur.p); cam.position.x += sway.x * d * .05; cam.position.y -= sway.y * d * .03;
    if (intro < 1) cam.position.lerp(V(cur.p.x - 2.4, cur.p.y + .9, cur.p.z + 3.4), (1 - intro) ** 3);
    cam.lookAt(cur.t); cam.setViewOffset(W, Hh, -cur.sx * W, -cur.sy * Hh, W, Hh);
    setWater(tankW, tankW.material, tB, tH - .04, tk.position.y, state.tank / 100); setWater(sumpW, sumpW.material, sB, sH, 0, state.sump / 100);
    const on = state.motor && state.flow; flowM.opacity += ((on ? .95 : 0) - flowM.opacity) * Math.min(1, dt * 5); supM.opacity += ((state.supply && state.sump < 99 ? .6 : 0) - supM.opacity) * Math.min(1, dt * 5); flowT.offset.y = -time * 1.4;
    jetM.opacity = flowM.opacity * .7; const ty = tk.position.y + tB + state.tank / 100 * (tH - .04), jl = Math.max(.02, 6.1 - ty); jet.scale.y = jl; jet.position.y = ty + jl / 2; jet.visible = jl > .05;
    jet2.material.opacity = supM.opacity; const sy = sB + state.sump / 100 * sH, sl = Math.max(.02, -.95 - sy); jet2.scale.y = sl; jet2.position.y = sy + sl / 2;
    const m = state.motor ? 1 : 0; run.material.opacity += (m * .75 - run.material.opacity) * Math.min(1, dt * 6); runDot.visible = !!state.motor; pm.position.x = -3.7 + (state.motor && !opt.calm ? Math.sin(time * 70) * .0025 : 0);
    let i = 0; for (const k in lamps) { const l = lamps[k], w = state.lamps.has(k) && intro * 3 > 1.2 + i++ * .22 ? 1 : 0; l.v += (w - l.v) * (opt.still ? 1 : Math.min(1, dt * 9)); l.m.emissiveIntensity = l.v * 1.5; l.g.material.opacity = l.v * .5 }
    const cl = Math.min(1, goal === 3 || at > 2 ? Math.max(0, at - 2.2) / .7 : 0), li = opt.still ? 1 : ease(Math.min(1, intro * 1.6)); warm.forEach(([l, v], j) => l.intensity = j < 3 ? v * li * (1 - cl * (j === 2 ? .5 : .8)) : v); if (!dawn) { hemi.intensity = .55 - cl * .25; moon.intensity = 1.55 - cl * .75 }; lit.color.setScalar((dawn ? .45 : 1.15) * (.12 + .88 * li));
    R.render(S, cam);
  }
  R.shadowMap.needsUpdate = true;
  const pins = { tank: V(.55, 5.75, .85), motor: V(-3.55, .95, 4.6), sump: V(-4.0, -1.55, 6), box: V(-.42, 1.85, 2.3) }, v = V();
  const pin = k => { v.copy(pins[k]).project(cam); return [(v.x * .5 + .5) * W, (-v.y * .5 + .5) * Hh] };
  return { frame, resize, pin, get at() { return at }, jump(x) { at = goal = x; k0 = 1 }, lower() { if (ratio > 1) { ratio = Math.max(1, ratio - .35); resize(); return true } return false }, dispose() { R.dispose() } };
}
