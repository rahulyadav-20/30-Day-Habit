// One scene for each kind of daily practice. A scene loops every 6 seconds in three 2 second steps.
import * as THREE from 'three';
import { ball, box, glass, heart, mat, mesh, person, ring, rod, tick } from './parts';

/** t = seconds into the loop, step = 0, 1 or 2, on(n) = how far step n has arrived (0 to 1) */
export type Beat = { t: number; step: number; on: (n: number) => number; all: number };
type Scene = (world: THREE.Group, variant?: string) => (b: Beat) => void;

const pop = (o: THREE.Object3D, k: number, size = 1) => { o.visible = k > 0.01; o.scale.setScalar(Math.max(0.001, size * (k + Math.sin(k * Math.PI) * 0.25))); };
const lerp = THREE.MathUtils.lerp;
const pink = () => mat('#ff5c7a', { roughness: 0.3, emissive: '#ff2d55', emissiveIntensity: 0.25 });
const gold = () => mat('#ffc53d', { roughness: 0.3, metalness: 0.4 });
const green = () => mat('#2fbf71');
const white = () => mat('#fffdf9', { roughness: 0.8 });
const blue = () => mat('#4f8cff', { emissive: '#2a5bd7', emissiveIntensity: 0.3 });

/** Sound rings that leave the mouth */
function voice(world: THREE.Group, x = 0) {
  const rings = [0, 1, 2].map(() => ring(0.16, 0.012, glass('#4f8cff', 0.8), x, 2.02, 0.36, world));
  return (t: number, strength: number) => rings.forEach((r, i) => {
    const k = (t * 0.9 + i / 3) % 1;
    r.visible = strength > 0.02;
    r.position.z = 0.36 + k * 0.7;
    r.scale.setScalar(0.4 + k * (1 + strength));
    (r.material as THREE.MeshStandardMaterial).opacity = (1 - k) * 0.85;
  });
}

export const SCENES_3D: Record<string, Scene> = {
  heart(w) {
    const p = person(), h = heart(0.2, pink(), w), say = voice(w);
    w.add(p.root);
    return ({ t, on }) => {
      p.arm(1, 'down', 'heart', on(1));
      h.position.set(0, 1.42 + Math.sin(t * 2) * 0.02, 0.52);
      pop(h, on(1), 0.2 * (1 + Math.max(0, Math.sin(t * 6)) * 0.14));
      p.face(on(2) > 0.5 ? 'talk' : 'smile', t);
      say(t, on(2));
    };
  },
  breathe(w) {
    const p = person('#19a7a0'), air = ball(1, glass('#7fd4ff', 0.2), 0, 1.45, 0, w), halo = ring(1, 0.012, glass('#4f8cff', 0.7), 0, 1.45, 0, w);
    w.add(p.root);
    return ({ t }) => {
      const full = t < 2 ? THREE.MathUtils.smootherstep(t, 0, 2) : t < 4 ? 1 : 1 - THREE.MathUtils.smootherstep(t, 4, 6);
      air.scale.setScalar(0.62 + full * 0.62); halo.scale.copy(air.scale);
      p.chest.scale.set(1 + full * 0.09, 1 + full * 0.02, 1 + full * 0.14);
      p.head.position.y = 2.12 + full * 0.05;
      p.arm(0, 'down', 'open', full * 0.3); p.arm(1, 'down', 'open', full * 0.3);
      p.face('smile', t, true);
    };
  },
  voice(w) {
    const p = person('#e4673f'), say = voice(w);
    w.add(p.root);
    return ({ t, on }) => {
      p.face('talk', t);
      say(t, 0.2 + on(1) * 0.8 + on(2) * 0.4);
      p.arm(1, 'down', 'reach', on(1)); p.arm(0, 'down', 'reach', on(2));
      p.chest.scale.z = 1 + on(1) * 0.08;
    };
  },
  smile(w) {
    const p = person('#d6409f'), hearts = [-0.42, 0, 0.42].map((x) => ({ x, m: heart(0.11, pink(), w) })), glow = ball(0.14, glass('#ffc53d', 0.7), 0, 1.45, 0.36, w);
    w.add(p.root);
    return ({ t, on }) => {
      p.face('smile', t);
      pop(glow, on(1), 1 + Math.sin(t * 5) * 0.15);
      p.arm(1, 'down', 'heart', on(1));
      hearts.forEach(({ x, m }, i) => {
        const k = (t * 0.45 + i / 3) % 1;
        m.position.set(x + Math.sin(t * 2 + i) * 0.06, 1.7 + k * 1.1, 0.4);
        pop(m, on(2) * Math.sin(k * Math.PI), 0.12);
      });
    };
  },
  list(w) {
    const p = person('#2f9e6b');
    p.root.position.x = -0.55;
    w.add(p.root);
    const cards = [0, 1, 2].map((i) => {
      const g = new THREE.Group();
      g.position.set(0.72, 2.05 - i * 0.55, 0);
      box(1.05, 0.42, 0.1, white(), 0, 0, 0, g);
      rod(0.13, 0.06, mat('#d9d5e8'), -0.32, 0, 0.07, g).rotation.x = Math.PI / 2;
      box(0.45, 0.06, 0.03, mat('#c9c4dc'), 0.14, 0, 0.07, g);
      const done = new THREE.Group();
      done.position.set(-0.32, 0, 0.11);
      rod(0.14, 0.04, green(), 0, 0, 0, done).rotation.x = Math.PI / 2;
      tick(white(), done).position.z = 0.04;
      g.add(done); w.add(g);
      return { g, done };
    });
    return ({ t, on }) => {
      p.face('smile', t);
      p.arm(1, 'down', 'reach', on(0));
      cards.forEach(({ g, done }, i) => { g.position.z = Math.sin(t * 1.6 + i) * 0.05 + on(i) * 0.12; g.rotation.y = -0.22 + (1 - on(i)) * 0.3; pop(done, on(i)); });
    };
  },
  clock(w) {
    const c = new THREE.Group();
    c.position.set(-0.3, 1.45, 0);
    rod(0.92, 0.18, mat('#4f43d6'), 0, 0, 0, c).rotation.x = Math.PI / 2;
    rod(0.8, 0.02, white(), 0, 0, 0.1, c).rotation.x = Math.PI / 2;
    for (let i = 0; i < 12; i++) ball(i % 3 ? 0.022 : 0.04, mat('#2c2750'), Math.sin((i / 12) * Math.PI * 2) * 0.66, Math.cos((i / 12) * Math.PI * 2) * 0.66, 0.12, c);
    const hand = (len: number, thick: number, m: THREE.Material) => { const g = new THREE.Group(); box(thick, len, 0.03, m, 0, len / 2 - 0.05, 0, g); g.position.z = 0.15; c.add(g); return g; };
    const hour = hand(0.4, 0.07, mat('#2c2750')), minute = hand(0.62, 0.045, pink());
    ball(0.06, gold(), 0, 0, 0.18, c);
    w.add(c);
    const pin = new THREE.Group();
    ball(0.24, pink(), 0, 0.3, 0, pin); mesh(new THREE.ConeGeometry(0.19, 0.42, 32), pink(), 0, 0.02, 0, pin).rotation.x = Math.PI; ball(0.09, white(), 0, 0.3, 0.2, pin);
    w.add(pin);
    const done = new THREE.Group();
    ball(0.24, green(), 0, 0, 0, done); tick(white(), done).position.z = 0.25;
    w.add(done);
    return ({ t, on }) => {
      minute.rotation.z = -t * 2.1; hour.rotation.z = -t * 0.18 - 1;
      pin.position.set(0.98, 0.45 + (1 - on(1)) * 1.2, 0.3); pop(pin, on(1));
      done.position.set(0.55, 2.3, 0.3); pop(done, on(2));
    };
  },
  review(w) {
    const bars = [0.55, 1.05, 1.65].map((h, i) => ({ h, m: box(0.45, 1, 0.45, mat(['#8fb2ff', '#6b8cff', '#4f43d6'][i]), -0.75 + i * 0.75, 0, 0, w) }));
    const top = heart(0.2, pink(), w), stars = bars.map((_, i) => ball(0.09, gold(), -0.75 + i * 0.75, 0, 0.26, w));
    return ({ t, on }) => {
      bars.forEach(({ h, m }, i) => { const y = Math.max(0.04, h * on(i)); m.scale.y = y; m.position.y = y / 2; stars[i].position.y = y + 0.15; pop(stars[i], on(i)); });
      top.position.set(0.75, 2.2 + Math.sin(t * 3) * 0.05, 0.1); top.rotation.y = Math.sin(t) * 0.4; pop(top, on(2), 0.2);
    };
  },
  receive(w) {
    const p = person('#8b6cf0'), lights = Array.from({ length: 14 }, (_, i) => ball(0.045, gold(), 0, 0, 0, w)), h = heart(0.18, pink(), w);
    w.add(p.root);
    return ({ t, on }) => {
      p.arm(0, 'down', 'open', on(1)); p.arm(1, 'down', 'open', on(1));
      p.face('smile', t, on(1) > 0.5);
      lights.forEach((l, i) => {
        const k = (t * 0.55 + i / 14) % 1, side = i % 2 ? 1 : -1;
        l.position.set(side * (0.98 + Math.sin(i * 7) * 0.22 * (1 - k)), 2.9 - k * 1.4, 0.34 + Math.cos(i * 5) * 0.15);
        pop(l, on(1) * Math.sin(k * Math.PI));
      });
      h.position.set(0, 1.45, 0.5); pop(h, on(2), 0.18 * (1 + Math.max(0, Math.sin(t * 6)) * 0.12));
    };
  },
  think(w, variant) {
    const dream = variant === 'dream', p = person('#3d7be0');
    p.root.position.x = -0.55;
    w.add(p.root);
    const puffs = [[0, 0, 0.34], [0.34, 0.08, 0.3], [-0.32, -0.02, 0.26], [0.1, 0.22, 0.27], [0.55, -0.08, 0.2]];
    const cloudMat = mat(dream ? '#fffdf9' : '#8f8aa8', { roughness: 0.9 }), cloud = new THREE.Group();
    puffs.forEach(([x, y, r]) => ball(r, cloudMat, x, y, 0, cloud));
    cloud.position.set(0.65, 2.55, -0.1);
    w.add(cloud);
    const trail = [ball(0.06, cloudMat, -0.2, 2.34, 0.05, w), ball(0.1, cloudMat, 0.04, 2.45, 0, w)];
    const sun = new THREE.Group();
    ball(0.26, mat('#ffc53d', { emissive: '#ff9d00', emissiveIntensity: 0.6 }), 0, 0, 0, sun);
    for (let i = 0; i < 8; i++) { const r = box(0.04, 0.14, 0.04, gold(), Math.sin((i / 8) * Math.PI * 2) * 0.42, Math.cos((i / 8) * Math.PI * 2) * 0.42, 0, sun); r.rotation.z = -(i / 8) * Math.PI * 2; }
    sun.position.set(0.72, 2.55, 0.42);
    w.add(sun);
    return ({ t, on }) => {
      p.face(on(2) > 0.5 ? 'smile' : 'rest', t, dream);
      cloud.position.y = 2.55 + Math.sin(t * 1.5) * 0.05;
      cloudMat.color.set(dream ? '#fffdf9' : '#8f8aa8').lerp(new THREE.Color('#fffdf9'), on(1));
      trail.forEach((b, i) => b.scale.setScalar(1 + Math.sin(t * 3 + i) * 0.12));
      sun.rotation.z = t * 0.6; pop(sun, on(1));
      p.arm(1, 'down', dream ? 'heart' : 'reach', on(2));
    };
  },
  mirror(w) {
    const you = person('#c0499a'), reflection = person('#c0499a');
    you.root.position.set(-0.65, 0, 0.1); you.root.rotation.y = 0.75; you.root.scale.setScalar(0.92);
    reflection.root.position.set(0.82, 0, -0.1); reflection.root.rotation.y = -0.75; reflection.root.scale.set(-0.82, 0.82, 0.82);
    w.add(you.root, reflection.root);
    const frame = new THREE.Group();
    frame.position.set(0.95, 1.3, -0.45); frame.rotation.y = -0.55;
    box(1.35, 2.35, 0.08, mat('#c89b5a', { metalness: 0.5, roughness: 0.35 }), 0, 0, 0, frame);
    box(1.18, 2.18, 0.02, mat('#bfe0ff', { metalness: 0.7, roughness: 0.08 }), 0, 0, 0.055, frame);
    const shine = box(0.09, 1.3, 0.01, glass('#ffffff', 0.55), -0.3, 0.2, 0.08, frame);
    shine.rotation.z = -0.5;
    w.add(frame);
    return ({ t, step, on }) => {
      shine.position.x = -0.5 + ((t / 6) % 1);
      const mouth = step === 1 ? 'talk' : on(2) > 0.5 ? 'smile' : 'rest';
      you.face(mouth, t); reflection.face(mouth, t);
    };
  },
  step(w) {
    const p = person('#e4673f');
    w.add(p.root);
    const circle = ring(0.72, 0.025, glass('#8f8aa8', 0.9), -0.8, 0.04, 0, w);
    circle.rotation.x = Math.PI / 2;
    const flag = new THREE.Group();
    rod(0.035, 1.5, gold(), 0, 0.75, 0, flag);
    const cloth = box(0.55, 0.34, 0.03, pink(), 0.3, 1.3, 0, flag);
    flag.position.set(1.35, 0, 0);
    w.add(flag);
    return ({ t, on }) => {
      const walk = THREE.MathUtils.smootherstep(t, 1, 4.6), moving = t > 1 && t < 4.6;
      p.root.position.x = lerp(-0.8, 0.65, walk);
      p.root.rotation.y = moving ? 0.9 : 0;
      p.legs(0, moving ? t * 6 : 0);
      p.face('smile', t);
      p.arm(0, 'down', 'high', on(2)); p.arm(1, 'down', 'high', on(2));
      cloth.rotation.y = Math.sin(t * 4) * 0.25;
    };
  },
  phone(w) {
    const p = person('#3d7be0');
    w.add(p.root);
    const phone = new THREE.Group();
    box(0.34, 0.62, 0.06, mat('#1f1b3a', { metalness: 0.6, roughness: 0.25 }), 0, 0, 0, phone);
    const screen = box(0.29, 0.54, 0.01, mat('#9fd4f5', { emissive: '#4f8cff', emissiveIntensity: 0.6 }), 0, 0, 0.036, phone);
    const alert = ball(0.07, pink(), 0.17, 0.31, 0.05, phone);
    w.add(phone);
    const slash = box(0.06, 0.85, 0.06, pink(), 0, 0, 0, w);
    const h = heart(0.22, pink(), w);
    return ({ t, on }) => {
      const away = on(2);
      phone.position.set(lerp(0.12, 1.25, away), lerp(1.45, 0.34, away), lerp(0.68, 0.2, away));
      phone.rotation.set(lerp(-0.2, -Math.PI / 2, away), 0, t < 2 ? Math.sin(t * 40) * 0.07 : away * 0.4);
      alert.visible = t < 2 && Math.sin(t * 12) > -0.3;
      (screen.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.6 * (1 - on(1));
      p.arm(1, 'hold', 'down', away); p.arm(0, 'down', 'heart', away);
      p.face(away > 0.5 ? 'smile' : 'rest', t);
      slash.position.set(0.12, 1.45, 0.78); slash.rotation.z = -0.7; pop(slash, on(1) * (1 - away));
      h.position.set(0, 2.75, 0.2); pop(h, away, 0.22);
    };
  },
  give(w) {
    const a = person('#2f9e6b'), b = person('#e4673f');
    a.root.position.x = -0.95; a.root.rotation.y = 0.55; b.root.position.x = 0.95; b.root.rotation.y = -0.55;
    [a, b].forEach((p) => { p.root.scale.setScalar(0.9); w.add(p.root); });
    const h = heart(0.2, pink(), w);
    return ({ t, on }) => {
      const k = THREE.MathUtils.smootherstep(t, 1.2, 4.2);
      a.face('smile', t); b.face(k > 0.9 ? 'smile' : 'rest', t);
      a.arm(1, 'down', 'reach', on(0)); b.arm(0, 'down', 'reach', on(1));
      h.position.set(lerp(-0.45, 0.45, k), 1.3 + Math.sin(k * Math.PI) * 0.85, 0.5);
      h.rotation.y = k * Math.PI * 2;
      pop(h, on(0), 0.2);
    };
  },
  power(w) {
    const p = person('#e0a020'), rings = [0, 1, 2].map(() => ring(0.8, 0.018, glass('#ffc53d', 0.8), 0, 0, 0, w));
    w.add(p.root);
    rings.forEach((r) => { r.rotation.x = Math.PI / 2; });
    return ({ t, on }) => {
      p.legs(on(0));
      p.arm(0, 'down', 'high', on(1)); p.arm(1, 'down', 'high', on(1));
      p.chest.scale.set(1 + on(1) * 0.08, 1, 1 + on(1) * 0.1);
      p.face('smile', t);
      rings.forEach((r, i) => {
        const k = (t * 0.6 + i / 3) % 1;
        r.visible = on(2) > 0.02; r.position.y = 0.1 + k * 2.4;
        (r.material as THREE.MeshStandardMaterial).opacity = Math.sin(k * Math.PI) * on(2);
      });
    };
  },
  bar(w) {
    const p = person('#4f43d6');
    p.root.position.x = -0.65;
    w.add(p.root);
    [0.35, 1.45].forEach((x) => rod(0.045, 2.3, mat('#d9d5e8', { metalness: 0.5 }), x, 1.15, 0, w));
    const bar = rod(0.06, 1.2, pink(), 0.9, 0.7, 0, w);
    bar.rotation.z = Math.PI / 2;
    const star = ball(0.17, mat('#ffc53d', { emissive: '#ff9d00', emissiveIntensity: 0.6 }), 0.9, 2.55, 0, w);
    return ({ t, on }) => {
      bar.position.y = lerp(0.7, 1.95, on(1));
      p.face('smile', t);
      p.arm(1, 'down', 'reach', on(0));
      p.arm(0, 'down', 'high', on(2)); if (on(2) > 0) p.arm(1, 'reach', 'high', on(2));
      pop(star, on(2), 1 + Math.sin(t * 5) * 0.12);
    };
  },
  write(w) {
    const pad = new THREE.Group();
    pad.position.set(-0.1, 1.35, 0); pad.rotation.set(-0.3, 0.18, 0);
    box(1.45, 1.9, 0.1, mat('#4f43d6'), 0, 0, -0.06, pad);
    box(1.32, 1.76, 0.06, white(), 0, 0, 0.01, pad);
    for (let i = 0; i < 6; i++) ring(0.06, 0.016, gold(), -0.5 + i * 0.2, 0.92, 0, pad).rotation.y = Math.PI / 2;
    const lines = [0.42, 0, -0.42].map((y) => box(1, 0.06, 0.02, mat('#2c2750'), 0, y, 0.05, pad));
    const pen = new THREE.Group();
    rod(0.055, 0.8, gold(), 0, 0.48, 0, pen); mesh(new THREE.ConeGeometry(0.055, 0.15, 24), mat('#2c2750'), 0, 0.02, 0, pen).rotation.x = Math.PI; ball(0.058, pink(), 0, 0.9, 0, pen);
    pen.rotation.set(0.5, 0, -0.55);
    pad.add(pen);
    w.add(pad);
    const h = heart(0.16, pink(), w);
    return ({ t, step }) => {
      lines.forEach((l, i) => { const k = THREE.MathUtils.clamp((t - i * 2) / 1.6, 0, 1); l.visible = k > 0; l.scale.x = Math.max(0.001, k); l.position.x = -0.5 + k / 2; });
      const k = THREE.MathUtils.clamp((t - step * 2) / 1.6, 0, 1);
      pen.position.set(-0.5 + k, [0.42, 0, -0.42][step] + Math.sin(t * 22) * 0.015, 0.1);
      h.position.set(0.8, 0.55, 0.5); pop(h, THREE.MathUtils.smoothstep(t, 5, 5.6), 0.16);
    };
  },
};
