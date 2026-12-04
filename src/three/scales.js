// Brass scales of justice, rendered with three.js. Loaded only when the section is near.
import {
  ACESFilmicToneMapping, AmbientLight, Color, CylinderGeometry, DirectionalLight, Group, InstancedMesh, LatheGeometry, Mesh, MeshPhysicalMaterial,
  MeshStandardMaterial, Object3D, PerspectiveCamera, PMREMGenerator, PointLight, Scene, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry,
  CatmullRomCurve3, Vector2, Vector3, WebGLRenderer, BackSide, BoxGeometry, MeshBasicMaterial,
} from 'three';

const ARM = 2.35;

/** A few soft boxes in a dark room: what the brass reflects. */
function studio(renderer) {
  const scene = new Scene();
  scene.background = new Color(0x050807);
  const room = new Mesh(new BoxGeometry(20, 14, 20), new MeshBasicMaterial({ color: 0x0b1411, side: BackSide }));
  scene.add(room);
  const box = (x, y, z, w, h, d, color, k) => {
    const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(k) }));
    m.position.set(x, y, z);
    scene.add(m);
  };
  box(-8, 3, 2, 0.4, 8, 5, 0xffe9bd, 5);
  box(8.5, 2, 4, 0.4, 7, 2.2, 0xffd89a, 3.4);
  box(0, 6.6, 0, 7, 0.3, 4, 0xfff4da, 3.2);
  box(3, 0, 9.5, 2, 6, 0.3, 0xcfe0d4, 1.1);
  box(-3, -6.5, 3, 9, 0.3, 6, 0x6a4a22, 0.8);
  const gen = new PMREMGenerator(renderer);
  const rt = gen.fromScene(scene, 0.035);
  gen.dispose();
  return rt.texture;
}

const lathe = (pts, mat, seg = 72) => new Mesh(new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), seg), mat);

export function createScales(canvas, { mobile = false } = {}) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.6 : 1.8));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  scene.environment = studio(renderer);
  const camera = new PerspectiveCamera(30, 1, 0.1, 60);

  const brass = new MeshPhysicalMaterial({ color: 0xc79a4e, metalness: 1, roughness: 0.24, clearcoat: 0.35, clearcoatRoughness: 0.3 });
  const pale = new MeshPhysicalMaterial({ color: 0xe9cf95, metalness: 1, roughness: 0.16, clearcoat: 0.4 });
  const iron = new MeshStandardMaterial({ color: 0x2c2f2e, metalness: 0.9, roughness: 0.42 });

  const root = new Group();
  scene.add(root);

  // Base and column
  root.add(lathe([[0, 0], [1.28, 0], [1.3, 0.05], [1.3, 0.13], [1.2, 0.18], [1.2, 0.22], [1.06, 0.26], [0.96, 0.36], [0.62, 0.46], [0.44, 0.52], [0.4, 0.6], [0.46, 0.64], [0.46, 0.68], [0.36, 0.72], [0.25, 0.86]], brass));
  root.add(lathe([[0.25, 0.86], [0.2, 1.0], [0.17, 1.5], [0.15, 2.2], [0.13, 3.0], [0.13, 3.25], [0.2, 3.31], [0.2, 3.36], [0.13, 3.41], [0.12, 3.8], [0.19, 3.87], [0.22, 3.95], [0.19, 4.02], [0.11, 4.08], [0.1, 4.3], [0.16, 4.36], [0.17, 4.44], [0.12, 4.52], [0.05, 4.58], [0.03, 4.72], [0, 4.8]], brass));
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    const flute = new Mesh(new CylinderGeometry(0.012, 0.018, 1.9, 6), pale);
    flute.position.set(Math.cos(a) * 0.158, 2.05, Math.sin(a) * 0.158);
    flute.rotation.set(Math.sin(a) * -0.018, 0, Math.cos(a) * 0.018);
    root.add(flute);
  }

  // Beam
  const beam = new Group();
  beam.position.y = 4.0;
  root.add(beam);
  const arch = (sgn) => {
    const curve = new CatmullRomCurve3([new Vector3(0, 0.02, 0), new Vector3(sgn * 0.55, 0.2, 0), new Vector3(sgn * 1.3, 0.2, 0), new Vector3(sgn * 1.95, 0.02, 0), new Vector3(sgn * ARM, 0.06, 0)]);
    return new Mesh(new TubeGeometry(curve, 48, 0.062, 14, false), brass);
  };
  beam.add(arch(1), arch(-1));
  const under = (sgn) => {
    const curve = new CatmullRomCurve3([new Vector3(sgn * 0.16, -0.12, 0), new Vector3(sgn * 0.7, 0.0, 0), new Vector3(sgn * 1.25, 0.08, 0), new Vector3(sgn * 1.6, 0.11, 0)]);
    return new Mesh(new TubeGeometry(curve, 32, 0.026, 10, false), pale);
  };
  beam.add(under(1), under(-1));
  const hub = new Mesh(new CylinderGeometry(0.27, 0.27, 0.17, 48), brass);
  hub.rotation.x = Math.PI / 2;
  beam.add(hub);
  const boss = new Mesh(new SphereGeometry(0.12, 32, 20), pale);
  boss.position.z = 0.1;
  boss.scale.z = 0.6;
  beam.add(boss);
  const ringGeo = new TorusGeometry(0.2, 0.016, 12, 60);
  const ringA = new Mesh(ringGeo, pale);
  ringA.position.z = 0.09;
  beam.add(ringA);
  const needle = new Mesh(new CylinderGeometry(0.004, 0.026, 1.0, 10), pale);
  needle.position.set(0, -0.62, 0.17);
  needle.rotation.z = Math.PI;
  beam.add(needle);
  for (const s of [-1, 1]) {
    const tip = new Mesh(new SphereGeometry(0.085, 24, 18), pale);
    tip.position.set(s * ARM, 0.06, 0);
    const hook = new Mesh(new TorusGeometry(0.07, 0.016, 10, 32), brass);
    hook.position.set(s * ARM, -0.06, 0);
    beam.add(tip, hook);
  }

  // Pans on chains
  const LINKS = 15;
  const linkGeo = new TorusGeometry(0.036, 0.0105, 8, 18);
  const pans = [-1, 1].map((sgn) => {
    const g = new Group();
    root.add(g);
    const R = 0.86;
    const DROP = 1.95;
    const pan = lathe([[0, -0.16], [0.3, -0.15], [0.58, -0.1], [0.78, -0.02], [R, 0.08], [R + 0.025, 0.095], [R + 0.02, 0.115], [R - 0.02, 0.1], [0.74, 0.0], [0.5, -0.085], [0, -0.13]], brass);
    pan.position.y = -DROP;
    g.add(pan);
    const rim = new Mesh(new TorusGeometry(R + 0.012, 0.02, 10, 80), pale);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -DROP + 0.1;
    g.add(rim);
    const links = new InstancedMesh(linkGeo, pale, LINKS * 3);
    const o = new Object3D();
    let k = 0;
    for (let c = 0; c < 3; c += 1) {
      const a = (c / 3) * Math.PI * 2 + (sgn > 0 ? 0.5 : 0.1);
      const top = new Vector3(0, -0.1, 0);
      const end = new Vector3(Math.cos(a) * R, -DROP + 0.12, Math.sin(a) * R);
      const dir = end.clone().sub(top).normalize();
      for (let i = 0; i < LINKS; i += 1) {
        o.position.lerpVectors(top, end, (i + 0.5) / LINKS);
        o.lookAt(o.position.clone().add(new Vector3(dir.z, 0, -dir.x)));
        o.rotateZ(Math.PI / 2);
        if (i % 2) o.rotateX(Math.PI / 2);
        o.scale.set(1.75, 1, 1);
        o.updateMatrix();
        links.setMatrixAt(k, o.matrix);
        k += 1;
      }
    }
    g.add(links);
    return { g, sgn, drop: DROP, swing: 0, v: 0 };
  });

  // What is weighed: the presumption of innocence (right) against the evidence (left)
  const orb = new Mesh(new SphereGeometry(0.3, 48, 32), new MeshPhysicalMaterial({ color: 0xfff2d4, metalness: 0.15, roughness: 0.18, clearcoat: 1, emissive: 0xffd98a, emissiveIntensity: 0.55 }));
  orb.position.y = -pans[1].drop + 0.18;
  pans[1].g.add(orb);
  const glow = new PointLight(0xffdb94, 2.4, 3.2, 2);
  glow.position.copy(orb.position).add(new Vector3(0, 0.3, 0.2));
  pans[1].g.add(glow);

  const weights = [[-0.34, 0.2, 0.24, 0.34], [0.3, 0.22, 0.2, 0.28], [0.02, -0.26, 0.27, 0.4]].map(([x, z, r, h]) => {
    const g = new Group();
    const body = lathe([[0, 0], [r, 0], [r + 0.02, 0.03], [r + 0.02, h - 0.05], [r - 0.02, h], [r * 0.42, h + 0.015], [r * 0.3, h + 0.07], [r * 0.42, h + 0.13], [r * 0.3, h + 0.19], [0, h + 0.21]], iron, 40);
    g.add(body);
    g.position.set(x, -pans[0].drop - 0.06, z);
    pans[0].g.add(g);
    return { g, y: g.position.y, t: 0 };
  });

  scene.add(new AmbientLight(0xfff1d6, 0.15));
  const key = new DirectionalLight(0xffe6b8, 1.5);
  key.position.set(-4, 7, 6);
  scene.add(key);
  const rimLight = new DirectionalLight(0xbfe0d0, 0.8);
  rimLight.position.set(5, 3, -5);
  scene.add(rimLight);

  const st = { p: 0, angle: -0.24, v: 0, px: 0, py: 0, tx: 0, ty: 0 };
  const smooth = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the full span of the beam and the whole stand in frame
    const needW = 6.9;
    const needH = 5.7;
    const t = Math.tan((camera.fov * Math.PI) / 360);
    const dist = Math.max(needH / 2 / t, needW / 2 / (t * camera.aspect));
    camera.position.set(0, 2.75, dist);
    camera.updateProjectionMatrix();
  }
  resize();

  let last = performance.now();
  function step(now) {
    const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
    last = now;
    const p = st.p;
    weights.forEach((w, i) => {
      w.t = smooth(0.26 + i * 0.16, 0.4 + i * 0.16, p);
      w.g.position.y = w.y + (1 - w.t) * 2.4;
      w.g.visible = w.t > 0.001;
      w.g.scale.setScalar(0.6 + 0.4 * w.t);
    });
    const load = weights.reduce((s, w) => s + smooth(0.85, 1, w.t), 0);
    const target = -0.235 + load * 0.0745; // innocence weighs down the right pan until the evidence arrives
    st.v += ((target - st.angle) * 22 - st.v * 3.1) * dt;
    st.angle += st.v * dt;
    beam.rotation.z = st.angle;
    for (const pan of pans) {
      const x = pan.sgn * ARM * Math.cos(st.angle) - 0.06 * Math.sin(st.angle);
      const y = 4.0 + pan.sgn * ARM * Math.sin(st.angle) + 0.0;
      pan.v += ((-st.v * 0.16 * pan.sgn - pan.swing) * 26 - pan.v * 2.4) * dt;
      pan.swing += pan.v * dt;
      pan.g.position.set(x, y, 0);
      pan.g.rotation.z = pan.swing * 0.5;
      pan.g.rotation.x = Math.sin(now * 0.0006 + pan.sgn) * 0.012;
    }
    orb.material.emissiveIntensity = 0.5 + Math.sin(now * 0.0014) * 0.12;
    st.px += (st.tx - st.px) * 0.05;
    st.py += (st.ty - st.py) * 0.05;
    root.rotation.y = -0.34 + p * 0.5 + st.px * 0.22;
    camera.lookAt(st.px * 0.1, 2.36 - st.py * 0.12, 0);
    renderer.render(scene, camera);
  }

  return {
    step,
    resize,
    setProgress(p) {
      st.p = p;
    },
    setPointer(x, y) {
      st.tx = x;
      st.ty = y;
    },
    dispose() {
      scene.traverse((o) => {
        o.geometry?.dispose?.();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
      });
      scene.environment?.dispose?.();
      renderer.dispose();
    },
  };
}
