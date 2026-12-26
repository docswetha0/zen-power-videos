// The overflow: water running off the tank, over the roof edge and down the front of the house.
// Every drop's place is computed from wt alone, so the water can also run backwards.
export function extras(T, S, { tankY, tR, tH, glow }) {
  let sd = 99; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const U = { wt: { value: 0 }, a: { value: 0 }, f: { value: 0 } };
  const noise = `float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;
  const sheet = (geo, len, sx, edge) => { const m = new T.Mesh(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: U,
    vertexShader: "varying vec2 u;varying vec3 w;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
    fragmentShader: `varying vec2 u;varying vec3 w;uniform float wt,a,f;${noise}
    void main(){float y=(1.-u.y)*${len.toFixed(2)};float x=u.x*${sx.toFixed(2)};float v=sqrt(y+.15)*2.2;
    float s=n2(vec2(x*5.,v*1.6-wt*5.))*.55+n2(vec2(x*17.,v*2.6-wt*8.))*.45;float s2=n2(vec2(x*42.,v*4.-wt*11.));
    float al=smoothstep(.3,.72,s)*.8+.22;al*=mix(1.,.62,u.y<.5?1.-u.y*2.:0.);
    float ed=${edge ? "smoothstep(0.,.16,u.x+n2(vec2(y*2.-wt*3.,1.))*.09-.05)*smoothstep(0.,.16,1.-u.x+n2(vec2(y*2.-wt*3.,7.))*.09-.05)" : "1."};
    float reach=${edge ? "smoothstep(f*1.25-.02,f*1.25-.22,1.-u.y)" : "1."};
    vec3 c=mix(vec3(.05,.33,.6),vec3(.62,.88,1.),smoothstep(.35,.85,s));c+=vec3(.9)*pow(s2,5.)*1.3;
    gl_FragColor=vec4(c,al*ed*reach*a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); m.renderOrder = 5; S.add(m); return m };
  const g = new T.Group(); S.add(g);
  const shell = sheet(new T.CylinderGeometry(tR + .06, tR + .1, tH, 64, 1, true), tH, 6, false); shell.position.set(.55, tankY + tH / 2, -.1);
  // the fall over the parapet, bowed slightly outwards
  const fg = new T.PlaneGeometry(4.3, 4.1, 30, 30), p = fg.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 - (p.getY(i) / 4.1 + .5); p.setZ(i, .1 + Math.sqrt(k) * .62 + Math.sin(p.getX(i) * 3) * .05); if (k === 0) p.setZ(i, -.1) } fg.computeVertexNormals();
  const fall = sheet(fg, 4.1, 5, true); fall.position.set(.75, 2.0, 2.08);
  // drops
  const N = 2600, M = new T.InstancedMesh(new T.SphereGeometry(1, 6, 5), new T.MeshStandardMaterial({ color: 0xa9ddf8, roughness: .08, metalness: .1, emissive: 0x2b86c0, emissiveIntensity: .75, transparent: true, opacity: .9 }), N); M.frustumCulled = false; S.add(M);
  const d = []; for (let i = 0; i < N; i++) { const b = i < 1100 ? 0 : i < 1900 ? 1 : 2; const an = rnd() * 6.283, sp = .5 + rnd() * 2.1;
    if (b === 0) d.push({ o: [.55 + Math.cos(an) * tR, tankY + tH + .05, -.1 + Math.sin(an) * tR], v: [Math.cos(an) * sp, .4 + rnd() * 1.7, Math.sin(an) * sp], L: .95, r: .008 + rnd() * .02, ph: rnd() });
    else if (b === 1) d.push({ o: [-1.3 + rnd() * 4.1, 4.02, 2.15], v: [(rnd() - .5) * .5, rnd() * .5, .3 + rnd() * 1.1], L: .92, r: .007 + rnd() * .017, ph: rnd() });
    else d.push({ o: [-1.4 + rnd() * 4.3, .15, 2.75 + rnd() * .4], v: [(rnd() - .5) * 2.2, 1 + rnd() * 2.6, (rnd() - .2) * 2], L: .55, r: .006 + rnd() * .014, ph: rnd() }) }
  const o = new T.Object3D(), up = new T.Vector3(0, 1, 0), v3 = new T.Vector3();
  const mist = [0, 1, 2, 3].map(i => glow(0x6cc4f2, 2.6, -.8 + i * 1.05, .35, 3.0, 0));
  return { frame(over, wt, fl) {
    U.wt.value = wt; U.a.value = over; U.f.value = fl; shell.visible = M.visible = over > .01; fall.visible = fl > .01;
    mist.forEach(m => m.material.opacity = .28 * over * Math.min(1, Math.max(0, fl * 3 - 2)));
    if (over <= .01) return;
    for (let i = 0; i < N; i++) { const q = d[i]; let t = ((wt / q.L + q.ph) % 1 + 1) % 1 * q.L; const vy = q.v[1] - 9.8 * t;
      const gate = i < 1100 ? over : fl > (i < 1900 ? .25 : .8) ? 1 : 0;
      o.position.set(q.o[0] + q.v[0] * t, q.o[1] + q.v[1] * t - 4.9 * t * t, q.o[2] + q.v[2] * t); v3.set(q.v[0], vy, q.v[2]); const sp = v3.length(); o.quaternion.setFromUnitVectors(up, v3.normalize());
      const r = q.r * gate * Math.min(1, t * 14); o.scale.set(r, r * (1 + sp * .55), r); o.updateMatrix(); M.setMatrixAt(i, o.matrix) }
    M.instanceMatrix.needsUpdate = true } };
}
