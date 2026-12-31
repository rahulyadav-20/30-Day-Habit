// Building blocks for the 3D practice scenes: materials, simple shapes and the person.
import * as THREE from 'three';

export const mat = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...extra });
export const glass = (color: string, opacity = 0.3) => new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.15, emissive: color, emissiveIntensity: 0.25, depthWrite: false });

export function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0, parent?: THREE.Object3D) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = !material.transparent;
  m.receiveShadow = true;
  parent?.add(m);
  return m;
}
export const ball = (r: number, material: THREE.Material, x = 0, y = 0, z = 0, parent?: THREE.Object3D) => mesh(new THREE.SphereGeometry(r, 32, 24), material, x, y, z, parent);
export const box = (w: number, h: number, d: number, material: THREE.Material, x = 0, y = 0, z = 0, parent?: THREE.Object3D) => mesh(new THREE.BoxGeometry(w, h, d), material, x, y, z, parent);
export const rod = (r: number, h: number, material: THREE.Material, x = 0, y = 0, z = 0, parent?: THREE.Object3D) => mesh(new THREE.CylinderGeometry(r, r, h, 32), material, x, y, z, parent);
export const ring = (r: number, tube: number, material: THREE.Material, x = 0, y = 0, z = 0, parent?: THREE.Object3D) => mesh(new THREE.TorusGeometry(r, tube, 16, 64), material, x, y, z, parent);

export function heart(size: number, material: THREE.Material, parent: THREE.Object3D) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.9);
  s.bezierCurveTo(-1.4, 0.1, -1, 1.1, 0, 0.45);
  s.bezierCurveTo(1, 1.1, 1.4, 0.1, 0, -0.9);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.18, bevelSize: 0.14, bevelSegments: 5, curveSegments: 24 });
  g.center();
  const m = mesh(g, material, 0, 0, 0, parent);
  m.scale.setScalar(size);
  return m;
}

export function tick(material: THREE.Material, parent: THREE.Object3D) {
  const g = new THREE.Group();
  box(0.05, 0.13, 0.04, material, -0.06, -0.02, 0, g).rotation.z = 0.75;
  box(0.05, 0.24, 0.04, material, 0.05, 0.02, 0, g).rotation.z = -0.65;
  parent.add(g);
  return g;
}

type V = [number, number, number];
const up = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3();
/** Stretches a rod of height 1 from one point to another. */
function span(m: THREE.Mesh, from: V, to: V) {
  a.set(...from); b.set(...to);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  b.sub(a);
  m.scale.y = b.length();
  m.quaternion.setFromUnitVectors(up, b.normalize());
}
const mix = (p: V, q: V, k: number): V => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];

// elbow and hand for the right arm; the left arm mirrors them
export const ARMS = {
  down: [[0.5, 1.22, 0.02], [0.55, 0.86, 0.06]],
  heart: [[0.55, 1.2, 0.2], [0.07, 1.42, 0.34]],
  open: [[0.66, 1.25, 0.14], [0.98, 1.44, 0.34]],
  high: [[0.68, 1.82, 0], [0.92, 2.3, 0.04]],
  hold: [[0.46, 1.18, 0.22], [0.2, 1.26, 0.55]],
  reach: [[0.55, 1.3, 0.16], [0.86, 1.34, 0.38]],
} satisfies Record<string, [V, V]>;
export type Arm = keyof typeof ARMS;

export function person(shirt = '#6d5cf0') {
  const root = new THREE.Group(), skin = mat('#f0b592', { roughness: 0.7 }), top = mat(shirt), dark = mat('#2c2750'), hair = mat('#3a2418', { roughness: 0.85 });
  const limb = (r: number, m: THREE.Material) => mesh(new THREE.CylinderGeometry(r * 0.85, r, 1, 20), m, 0, 0, 0, root);
  const legs = [-1, 1].map(() => ({ leg: limb(0.13, dark), foot: ball(0.14, mat('#fffdf9'), 0, 0, 0, root), hip: ball(0.13, dark, 0, 0, 0, root) }));
  const chest = new THREE.Group();
  root.add(chest);
  mesh(new THREE.CapsuleGeometry(0.31, 0.36, 10, 32), top, 0, 1.33, 0, chest).scale.set(1.04, 1, 0.78);
  rod(0.09, 0.16, skin, 0, 1.82, 0, root);
  const head = new THREE.Group();
  head.position.set(0, 2.12, 0);
  root.add(head);
  ball(0.3, skin, 0, 0, 0, head);
  mesh(new THREE.SphereGeometry(0.318, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.46), hair, 0, 0.012, -0.012, head).rotation.x = -0.28;
  const eyes = [-0.1, 0.1].map((x) => ball(0.034, dark, x, 0.01, 0.283, head));
  [-0.17, 0.17].forEach((x) => ball(0.045, mat('#f29486', { roughness: 0.9 }), x, -0.07, 0.235, head).scale.set(1, 0.6, 0.4));
  const lip = mat('#8e3b46');
  const smile = mesh(new THREE.TorusGeometry(0.085, 0.017, 10, 24, Math.PI), lip, 0, -0.085, 0.275, head);
  smile.rotation.z = Math.PI;
  const open = ball(0.055, lip, 0, -0.12, 0.262, head);
  const arms = [-1, 1].map(() => ({ upper: limb(0.095, top), lower: limb(0.075, skin), shoulder: ball(0.115, top, 0, 0, 0, root), elbow: ball(0.08, skin, 0, 0, 0, root), hand: ball(0.098, skin, 0, 0, 0, root) }));

  const self = {
    root, chest, head,
    /** Moves one arm (0 = left of the screen, 1 = right) part of the way from one pose to another. */
    arm(i: 0 | 1, from: Arm, to: Arm = from, k = 0) {
      const s = i ? 1 : -1, flip = (p: V): V => [p[0] * s, p[1], p[2]];
      const shoulder: V = [0.34 * s, 1.58, 0], elbow = flip(mix(ARMS[from][0], ARMS[to][0], k)), hand = flip(mix(ARMS[from][1], ARMS[to][1], k)), p = arms[i];
      span(p.upper, shoulder, elbow); span(p.lower, elbow, hand);
      p.shoulder.position.set(...shoulder); p.elbow.position.set(...elbow); p.hand.position.set(...hand);
    },
    /** spread widens the stance; swing walks */
    legs(spread = 0, swing = 0) {
      legs.forEach((l, i) => {
        const s = i ? 1 : -1, z = Math.sin(swing) * 0.32 * s, lift = Math.max(0, Math.cos(swing) * s) * 0.12 * (swing ? 1 : 0);
        const hip: V = [0.16 * s, 0.94, 0], foot: V = [(0.18 + spread * 0.3) * s, 0.12 + lift, z];
        span(l.leg, hip, foot); l.hip.position.set(...hip); l.foot.position.set(foot[0], foot[1] - 0.02, foot[2] + 0.06); l.foot.scale.set(0.95, 0.65, 1.35);
      });
    },
    face(mouth: 'smile' | 'talk' | 'rest', t = 0, closed = false) {
      smile.visible = mouth !== 'talk';
      open.visible = mouth === 'talk';
      smile.scale.setScalar(mouth === 'rest' ? 0.7 : 1);
      open.scale.set(1, 0.45 + Math.abs(Math.sin(t * 9)) * 0.75, 0.5);
      eyes.forEach((e) => e.scale.set(1, closed ? 0.18 : 1, 1));
    },
  };
  self.arm(0, 'down'); self.arm(1, 'down'); self.legs(); self.face('rest');
  return self;
}
