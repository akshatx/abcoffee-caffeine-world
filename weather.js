// Sky, sun, clouds, fog, rain and the monthly climate that drives the Auto weather setting.
'use strict';
/* Mumbai and Delhi: 1991-2020 station normals via Wikipedia. Bengaluru: approximate. [high C, low C, rain days] per month */
const CLIMATE = {
  mumbai: { hi: [30.2, 30.3, 31.7, 32.9, 34, 32.2, 29.9, 29.9, 30.6, 33.1, 33.8, 32.2], lo: [19.4, 20.4, 23, 25.3, 27.3, 26.6, 25.5, 25.2, 25.1, 25.1, 21.4, 18.4], rd: [0, 0, .1, 0, .7, 14, 23.3, 21.4, 14.4, 3.9, .6, .2] },
  ncr: { hi: [20.1, 24.2, 29.9, 36.5, 39.9, 39, 35.6, 34.2, 34.1, 33, 28.4, 22.8], lo: [7.5, 10.6, 15.6, 21.3, 25.8, 27.7, 27.5, 26.7, 25, 19.5, 13, 8.4], rd: [1.7, 1.5, 1.7, 1, 2.7, 4.8, 9.7, 10.2, 5.5, .8, .4, .6] },
  bangalore: { hi: [27.9, 30.3, 32.9, 34.1, 33.3, 29.6, 28.3, 27.8, 28.6, 28.2, 27.2, 26.5], lo: [15.8, 17.5, 20, 22, 21.7, 20.4, 19.9, 19.8, 19.8, 19.6, 17.9, 16.2], rd: [.1, .4, 1.1, 3.1, 6.7, 6.2, 7.2, 9.9, 8.6, 8.3, 3.8, 1.6] } };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const IST = () => new Date(Date.now() + (330 + new Date().getTimezoneOffset()) * 6e4);
const SKY = { hour: 16.2, clock: 'flow', wx: 'auto', month: IST().getMonth(), rain: 0, haze: 0, cloud: .3, night: 0, flash: 0, tRain: 0, tHaze: 0, tCloud: .3, next: 0, label: 'Clear' };
const sun = new T.DirectionalLight('#fff', 2), hemi = new T.HemisphereLight('#bcd9f0', '#8a7a62', .7), SUN = new T.Vector3(0, 1, 0);
sun.castShadow = true; sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; scene.add(sun, sun.target, hemi); scene.fog = new T.Fog('#cfe0ea', 120, 720);
const skyU = { zen: { value: new T.Color() }, hor: { value: new T.Color() }, sunC: { value: new T.Color() }, sunD: { value: SUN }, uTime: U.uTime, cloud: { value: .3 }, night: U.uNight, flash: { value: 0 }, gnd: { value: new T.Color() } };
const skyMat = new T.ShaderMaterial({ uniforms: skyU, side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 d; void main() { d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
  fragmentShader: `varying vec3 d; uniform vec3 zen, hor, sunC, sunD, gnd; uniform float uTime, cloud, night, flash;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fb(vec2 p) { return n(p) * .5 + n(p * 2.1 + 3.) * .27 + n(p * 4.3 + 7.) * .15 + n(p * 9.1) * .08; }
  void main() { vec3 v = normalize(d); float y = max(v.y, 0.); vec3 c = mix(hor, zen, pow(y, .52)); float s = max(dot(v, sunD), 0.); float cl = 1. - cloud * .8; c += sunC * (pow(s, 700.) * 9. * cl + pow(s, 24.) * .32 * cl + pow(s, 4.) * .12 * (1. - y));
    if (v.y > .015) { vec2 q = v.xz / (v.y + .12) * 1.5 + uTime * .006; float f = fb(q), g = fb(q + sunD.xz * .18); float a = smoothstep(.74 - cloud * .5, .95 - cloud * .32, f); vec3 cc = mix(hor * 1.05 + sunC * .22, hor * .55 + zen * .25, clamp((g - .3) * 1.5 + cloud * .25, 0., 1.)); c = mix(c, cc, a * .88 * smoothstep(.015, .16, v.y)); }
    if (night > .3) { vec2 q = floor(v.xz / (v.y + .3) * 130.); c += step(.9965, h(q)) * h(q + 3.) * night * step(.08, v.y) * (1. - cloud); vec3 m = normalize(vec3(-.45, .5, -.6)); float k = dot(v, m); c += vec3(.95, .93, .82) * smoothstep(.99935, .99955, k) * night * cl; c += vec3(.2, .22, .26) * pow(max(k, 0.), 90.) * night * cl; }
    c += flash * vec3(.6, .65, .8); c = mix(c, gnd, smoothstep(0., -.08, v.y)); gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
  }` });
const skyDome = new T.Mesh(new T.SphereGeometry(1, 32, 18), skyMat); skyDome.frustumCulled = false; skyDome.renderOrder = -50; scene.add(skyDome);
/* sun height -> palette */
const PAL = [[-.3, '#0a1330', '#223457', '#7f9ad0', .55, 1.5], [-.08, '#12204a', '#4a4068', '#8a84c0', .5, 1.4], [.0, '#26386a', '#e0805a', '#ff7a3c', .7, .5], [.12, '#3f6ca8', '#f5b07a', '#ffb066', 1.75, .6], [.3, '#2b74c6', '#bcd6ea', '#ffe3b8', 2.5, .72], [1, '#1f66c0', '#a9d0ec', '#fff3dc', 2.8, .8]].map(p => [p[0], new T.Color(p[1]), new T.Color(p[2]), new T.Color(p[3]), p[4], p[5]]);
const RAINN = 2600, rainG = new T.BufferGeometry(), rainMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, a: { value: 0 }, c: { value: new T.Color() }, o: { value: new T.Vector3() } }, vertexShader: 'attribute float k; varying float v; uniform float uTime; uniform vec3 o; void main() { vec3 p = position; p.xz = mod(p.xz - o.xz, 44.) - 22.; p.y = mod(p.y - uTime * 26., 26.) - 7.; p.x += p.y * .1 + k * .1; p.y += k * 1.15; v = k; gl_Position = projectionMatrix * viewMatrix * vec4(p + o, 1.); }', fragmentShader: 'uniform float a; uniform vec3 c; varying float v; void main() { gl_FragColor = vec4(c, a * (.25 + v * .75)); }' });
{ const p = [], k = [], r = rng(9); for (let i = 0; i < RAINN; i++) { const x = r() * 44, y = r() * 26, z = r() * 44; p.push(x, y, z, x, y, z); k.push(0, 1); } rainG.setAttribute('position', new T.Float32BufferAttribute(p, 3)); rainG.setAttribute('k', new T.Float32BufferAttribute(k, 1)); }
const rainMesh = new T.LineSegments(rainG, rainMat); rainMesh.frustumCulled = false; rainMesh.renderOrder = 20; rainMesh.visible = false; scene.add(rainMesh);
let pmrem = null, envRT = null, envAt = -9, envW = -9; const envScene = new T.Scene(), envSky = new T.Mesh(skyDome.geometry, skyMat); envScene.add(envSky);
function pickWeather(first) {
  const c = CLIMATE[W.id], m = SKY.month, r = Math.random(), w = SKY.wx; let k = w;
  if (w === 'auto') { const wet = c.rd[m] / 30; k = r < wet * .85 ? 'rain' : W.id === 'ncr' && (m >= 10 || m <= 1) && r < .75 ? 'fog' : W.id === 'mumbai' && (m >= 10 || m <= 1) && r < .4 ? 'haze' : r < .4 ? 'cloud' : 'clear'; }
  [SKY.tRain, SKY.tHaze, SKY.tCloud, SKY.label] = { clear: [0, 0, .24, 'Clear'], cloud: [0, .14, .62, 'Partly cloudy'], rain: [1, .5, 1, W.id === 'mumbai' ? 'Monsoon rain' : W.id === 'ncr' ? 'Thunderstorm' : 'Evening shower'], fog: [0, 1, .5, W.id === 'ncr' ? 'Winter smog' : W.id === 'mumbai' ? 'Sea haze' : 'Morning mist'], haze: [0, .6, .32, 'Hazy sun'] }[k];
  SKY.next = 150 + Math.random() * 120; if (first) { SKY.rain = SKY.tRain; SKY.haze = SKY.tHaze; SKY.cloud = SKY.tCloud; envW = -9; }
}
const tempNow = () => { const c = CLIMATE[W.id], m = SKY.month, t = (cos((SKY.hour - 15) / 24 * TAU) + 1) / 2; return round(lerp(c.lo[m], c.hi[m], t) - SKY.rain * 2.5); };
const _ca = new T.Color(), _cb = new T.Color();
function updateSky(dt, fx, fz, cam, view, R) {
  if (SKY.clock === 'flow') SKY.hour = (SKY.hour + dt / 75) % 24; else if (SKY.clock === 'live') { const d = IST(); SKY.hour = d.getHours() + d.getMinutes() / 60; } else { const t = { day: 13, sunset: 18.15, night: 21 }[SKY.clock]; let d = (t - SKY.hour + 36) % 24 - 12; SKY.hour = (SKY.hour + clamp(d, -dt * 3, dt * 3) + 24) % 24; }
  if ((SKY.next -= dt) < 0) pickWeather(); const k = 1 - Math.exp(-dt * .35); SKY.rain = lerp(SKY.rain, SKY.tRain, k); SKY.haze = lerp(SKY.haze, SKY.tHaze, k); SKY.cloud = lerp(SKY.cloud, SKY.tCloud, k);
  const a = (SKY.hour - 6.3) / 12.3 * PI, el = sin(a), day = SKY.hour > 5 && SKY.hour < 20; SUN.set(cos(a), el * .92, .42).normalize(); const e = day ? el * .92 : -.4;
  let i = 0; while (i < PAL.length - 2 && PAL[i + 1][0] < e) i++; const A = PAL[i], B = PAL[i + 1], t = clamp((e - A[0]) / (B[0] - A[0]), 0, 1), g = SKY.rain, h = SKY.haze, n = SKY.night = smooth(.1, -.06, e);
  U.uNight.value = max(n, g * .32 * (1 - n)); U.uWet.value = g; skyU.cloud.value = SKY.cloud; const gr = _ca.set('#8b98a0').multiplyScalar(lerp(.9, .1, n)); const hz = _cb.set(W.id === 'ncr' ? '#cfc3a4' : '#d3d6d0').multiplyScalar(lerp(.95, .12, n));
  skyU.zen.value.copy(A[1]).lerp(B[1], t).lerp(gr, g * .8).lerp(hz, h * .5); skyU.hor.value.copy(A[2]).lerp(B[2], t).lerp(gr, g * .75).lerp(hz, h * .6); skyU.sunC.value.copy(A[3]).lerp(B[3], t).multiplyScalar((1 - g * .9) * (1 - h * .35)); skyU.gnd.value.copy(skyU.hor.value).multiplyScalar(.9);
  if (g > .6 && Math.random() < dt * .05) { SKY.flash = 1; if (typeof SND !== 'undefined') SND.thunder(); } SKY.flash = max(0, SKY.flash - dt * 3.4); skyU.flash.value = SKY.flash * SKY.flash;
  const I = lerp(A[4], B[4], t) * (1 - g * .72) * (1 - h * .28); sun.color.copy(A[3]).lerp(B[3], t); sun.intensity = I * .84 + SKY.flash; if (SUN.y < .06 || n > .85) SUN.set(-.45, .62, -.6).normalize().lerp(SUN, 0); hemi.intensity = lerp(A[5], B[5], t) * lerp(.84, 1.5, n) + g * .1; hemi.color.copy(skyU.hor.value).lerp(skyU.zen.value, .2); { const l = hemi.color.r * .3 + hemi.color.g * .59 + hemi.color.b * .11; hemi.color.lerp(_ca.setRGB(l * 1.03, l, l * .95), .55 * (1 - n)); hemi.color.lerp(_ca.set('#7482a6'), .5 * n); } hemi.groundColor.set(W.id === 'bangalore' ? '#8a6a52' : '#8f8068').multiplyScalar(lerp(.8, .42, n));
  const s = view; sun.target.position.set(fx, 0, fz); sun.position.set(fx + SUN.x * 190, max(.18, SUN.y) * 190, fz + SUN.z * 190); const c = sun.shadow.camera; if (c.right !== s) { c.left = c.bottom = -s; c.right = c.top = s; c.near = 20; c.far = 420; c.updateProjectionMatrix(); }
  /* keep shadow texels still while driving */ const tx = s * 2 / sun.shadow.mapSize.x * 4, ox = fx - floor(fx / tx) * tx, oz = fz - floor(fz / tx) * tx; sun.position.x -= ox; sun.position.z -= oz; sun.target.position.x -= ox; sun.target.position.z -= oz;
  scene.fog.color.copy(skyU.hor.value).lerp(skyU.zen.value, .12); scene.fog.far = R * lerp(lerp(1, .62, g), .34, h * h) ; scene.fog.near = scene.fog.far * lerp(.32, .05, max(h, g * .7));
  skyDome.position.copy(cam.position); W.water.position.set(round(cam.position.x / 40) * 40, -.62, round(cam.position.z / 40) * 40); rainMesh.visible = g > .05; rainMat.uniforms.a.value = g * lerp(.6, .36, n); rainMat.uniforms.c.value.set('#c9d8e0').multiplyScalar(lerp(1, .5, n)); rainMat.uniforms.o.value.copy(cam.position);
  const ek = SKY.hour, ew = g + h * 2 + SKY.cloud; if (abs(ek - envAt) > .2 || abs(ew - envW) > .12) { envAt = ek; envW = ew; const o = envRT, z0 = skyU.zen.value.clone(), l = z0.r * .3 + z0.g * .59 + z0.b * .11; skyU.zen.value.lerp(_ca.setRGB(l * 1.04, l, l * .94), .68 * (1 - n)); envRT = pmrem.fromScene(envScene, .02, .1, 10); skyU.zen.value.copy(z0); scene.environment = envRT.texture; if (o) o.dispose(); }
  for (const m of GLOWS) m.emissiveIntensity = m.userData.glow * lerp(.12, 1, U.uNight.value); if (MAT.pool) MAT.pool.opacity = .6 * smooth(.35, .9, n);
}
