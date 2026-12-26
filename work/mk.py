# Build film-scene.js from the site's scene.js: same models, but every frame is a pure function of the state passed in.
s=open('assets/scene.js').read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,a[:70]
    s=s.replace(a,b) if n==0 else s.replace(a,b,n)
r('import * as T from "./three.js";','import * as T from "./three.js";\nimport { extras } from "./extras.js";')
r('const small = matchMedia("(max-width:760px)").matches;','const small = false;')
r('Math.min(devicePixelRatio || 1, small ? 1.6 : 2)','1')
r('preserveDrawingBuffer: !!opt.still','preserveDrawingBuffer: true, alpha: true')
r('"./face.webp"','"./assets/face.webp"')
r('const m = add(new T.PlaneGeometry(.12, .17)','rocker = r; const m = add(new T.PlaneGeometry(.12, .17)')
r('lamps[k] = { m, c, g: glow(c, .1, x, y, .385, 0, K), v: 0 }','const gg = glow(c, .1, x, y, .372, 0, K); gg.material.blending = T.NormalBlending; lamps[k] = { m, c, d, g: gg, v: 0 }')
r('const K = new T.Group();','let rocker; const K = new T.Group();')
i=s.index('  // ---------- camera path ----------')
s=s[:i]+'''
  // ---------- film frame: everything below depends only on q ----------
  const V = (...a) => new T.Vector3(...a), W = opt.w, Hh = opt.h;
  R.setSize(W, Hh, false); cam.aspect = W / Hh; S.fog.near = dawn ? 24 : 38; S.fog.far = dawn ? 80 : 92;
  const setWater = (m, mat, b, h, offY, k) => { const l = Math.max(.02, k * h); m.scale.y = l; m.position.y = b + l / 2; mat.uniforms.y0.value = b + offY; mat.uniforms.y1.value = b + offY + l };
  const X = extras(T, S, { tankY: tk.position.y + tB, tR, tH, glow });
  const K0 = { p: K.position.clone(), s: K.scale.x };
  const red = new T.PointLight(0xff3018, 0, 7, 2); S.add(red);
  const key = new T.PointLight(0xffffff, 0, 6, 2); S.add(key);
  R.shadowMap.needsUpdate = true;
  function frame(q) {
    cam.position.set(...q.p); cam.up.set(Math.sin(q.roll || 0), Math.cos(q.roll || 0), 0); cam.lookAt(V(...q.t)); cam.fov = q.fov || 36; cam.updateProjectionMatrix();
    cam.setViewOffset(W, Hh, -(q.sx || 0) * W, -(q.sy || 0) * Hh, W, Hh);
    wU.t.value = q.time; wU.amp.value = q.amp ?? 1;
    setWater(tankW, tankW.material, tB, tH - .04, tk.position.y, q.tank / 100); setWater(sumpW, sumpW.material, sB, sH, 0, q.sump / 100);
    flowM.opacity = .95 * q.flow; supM.opacity = 0; flowT.offset.y = -q.time * 1.4;
    const ty = tk.position.y + tB + q.tank / 100 * (tH - .04), jl = Math.max(.02, 6.1 - ty); jet.scale.y = jl; jet.position.y = ty + jl / 2; jetM.opacity = .7 * q.flow; jet.visible = jl > .05; jet2.visible = false;
    run.material.opacity = .85 * q.motor; run.scale.setScalar(1.1); run.material.depthTest = false; runDot.visible = q.motor > .5; pm.position.x = -3.7 + q.motor * Math.sin(q.time * 95) * .006; pm.position.y = .11 + q.motor * Math.sin(q.time * 77) * .003;
    for (const k in lamps) { const v = q.lamps[k] || 0, l = lamps[k]; l.m.emissiveIntensity = v * 1.1; l.d.scale.setScalar(1 + v * .55); l.g.material.opacity = v * .95; l.g.scale.setScalar(.06 + v * .09) }
    rocker.rotation.x = q.rocker ?? -.13;
    const cl = q.close || 0; warm.forEach(([l, v], j) => l.intensity = j < 3 ? v * (1 - cl * (j === 2 ? .35 : .8)) : v); if (!dawn) { hemi.intensity = .55 + (q.lift || 0); moon.intensity = 1.55 + (q.lift || 0) * 1.6 - cl * .5 }
    red.intensity = q.red || 0; red.position.set(...(q.redAt || [0, 0, 0]));
    if (q.hero) { K.position.set(...q.hero.p); K.rotation.set(...q.hero.r); K.scale.setScalar(q.hero.s); key.intensity = q.hero.key || 0; faceM.color.setScalar(.43); faceM.emissiveIntensity = .02; shellC.color.set(0x8f9897); key.position.set(q.hero.p[0] - 1.2, q.hero.p[1] + 1, q.hero.p[2] + 1.8) } else { K.position.copy(K0.p); K.rotation.set(0, 0, 0); K.scale.setScalar(K0.s); key.intensity = 0 }
    X.frame(q.over || 0, q.wt || 0, q.fall || 0);
    // pass 1: world without the hero, copied out so it can sit behind out of focus; pass 2: hero alone
    if (q.hero) { K.visible = false; R.render(S, cam); q.copy(canvas); K.visible = true; const hid = S.children.filter(o => o !== K && !o.isLight && o.visible); hid.forEach(o => o.visible = false); R.setClearColor(0, 0); R.render(S, cam); hid.forEach(o => o.visible = true) } else R.render(S, cam);
  }
  return { frame };
}
'''
open('film-scene.js','w').write(s.replace('"./three.js"','"./assets/three.js"'))
