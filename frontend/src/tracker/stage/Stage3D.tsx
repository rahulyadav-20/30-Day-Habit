// Draws a practice scene in 3D: soft light, real shadows, and a camera you can feel moving.
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { SCENES_3D } from './scenes';

type Props = { scene: string; variant?: string; paused: boolean; onStep: (step: number) => void; onFail: () => void };

export default function Stage3D({ scene, variant, paused, onStep, onFail }: Props) {
  const host = useRef<HTMLDivElement>(null), stopped = useRef(paused);
  stopped.current = paused;

  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return onFail(); }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(renderer.domElement);

    const world = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1.6, 0.1, 50), stage = new THREE.Group();
    world.add(new THREE.HemisphereLight('#fff6e8', '#6a5a9a', 1.5));
    const sun = new THREE.DirectionalLight('#ffe2bd', 2.4);
    sun.position.set(3, 5, 4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.radius = 5;
    sun.shadow.bias = -0.0005;
    Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 4, bottom: -2 });
    const rim = new THREE.DirectionalLight('#9fb8ff', 1.2);
    rim.position.set(-4, 3, -3);
    world.add(sun, rim, stage);
    // a round platform that catches the shadows
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.2, 0.16, 64), new THREE.MeshStandardMaterial({ color: '#efe4f7', roughness: 0.9 }));
    floor.position.y = -0.08;
    floor.receiveShadow = true;
    stage.add(floor);
    const update = SCENES_3D[scene](stage, variant);

    const size = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const resize = new ResizeObserver(size);
    resize.observe(el);
    size();
    let visible = true;
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    seen.observe(el);

    // the customer can turn the scene with a finger or the mouse
    let turn = 0, drag: number | null = null;
    const down = (e: PointerEvent) => { drag = e.clientX; el.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => { if (drag === null) return; turn = THREE.MathUtils.clamp(turn + (e.clientX - drag) * 0.008, -1.1, 1.1); drag = e.clientX; };
    const up = () => { drag = null; };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let clock = still ? 5 : 0, before = performance.now(), last = -1, frame = 0;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const passed = Math.min(0.1, (now - before) / 1000);
      before = now;
      if (!visible) return;
      if (!stopped.current && !still) clock += passed;
      const t = clock % 6, step = Math.floor(t / 2);
      // each step eases in, stays, and everything lets go just before the loop starts again
      const leave = still ? 0 : THREE.MathUtils.smoothstep(t, 5.6, 6);
      update({ t, step, all: 1 - leave, on: (n) => THREE.MathUtils.smoothstep(t, n * 2, n * 2 + 0.7) * (1 - leave) });
      if (step !== last) { last = step; onStep(step); }
      const angle = turn + Math.sin(clock * 0.35) * 0.22;
      camera.position.set(Math.sin(angle) * 6.8, 2.3, Math.cos(angle) * 6.8);
      camera.lookAt(0, 1.12, 0); // a little low, so the step label sits under the feet
      renderer.render(world, camera);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect(); seen.disconnect();
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      world.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [scene, variant]);

  return <div className="how-3d" ref={host} />;
}
