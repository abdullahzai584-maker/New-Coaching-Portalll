'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface Lamp3DProps {
  isOn: boolean;
}

/** Radial gradient texture (soft glow) generated on a canvas. */
function makeGlowTexture(inner: string, outer: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, inner);
  g.addColorStop(0.4, outer);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Vertical gradient used as alphaMap for the light cone (bright top → fade bottom). */
function makeConeAlpha() {
  const c = document.createElement('canvas');
  c.width = 8;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255,255,255,0)'); // bottom of cone (v=0)
  g.addColorStop(0.55, 'rgba(255,255,255,0.25)');
  g.addColorStop(1, 'rgba(255,255,255,0.9)'); // top near bulb (v=1)
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 8, 256);
  return new THREE.CanvasTexture(c);
}

/** Realistic floor lamp: brushed-metal stand, cream fabric frustum shade,
 *  warm glowing bulb, soft shadows, volumetric cone and a warm floor pool. */
export default function Lamp3D({ isOn }: Lamp3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const onRef = useRef(isOn);
  useEffect(() => {
    onRef.current = isOn;
  }, [isOn]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
    camera.position.set(0, 1.5, 4.4);
    camera.lookAt(0, 1.15, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Transparent shadow-catcher floor (no solid background disc — lamp floats on the page)
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 12),
      new THREE.ShadowMaterial({ opacity: 0.18 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Materials
    const metal = new THREE.MeshStandardMaterial({ color: 0xb9b9d6, roughness: 0.28, metalness: 0.95 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x4a4668, roughness: 0.4, metalness: 0.85 });
    const fabric = new THREE.MeshStandardMaterial({
      color: 0xf3e9d2, roughness: 0.85, metalness: 0.0,
      emissive: 0xffb45e, emissiveIntensity: 0, side: THREE.DoubleSide,
    });
    const fabricInner = new THREE.MeshStandardMaterial({
      color: 0xfff1cf, roughness: 0.6, emissive: 0xffc06a, emissiveIntensity: 0, side: THREE.BackSide,
    });
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff6de, emissive: 0xffca7a, emissiveIntensity: 0, roughness: 0.25 });

    const lamp = new THREE.Group();
    scene.add(lamp);

    // Base + pole
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 0.06, 48), darkMetal);
    base.position.y = 0.03; base.castShadow = true; lamp.add(base);
    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.02, 12, 48), metal);
    baseRing.rotation.x = Math.PI / 2; baseRing.position.y = 0.06; lamp.add(baseRing);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 1.62, 32), metal);
    pole.position.y = 0.87; pole.castShadow = true; lamp.add(pole);

    // Frustum fabric shade (narrow top, wide bottom) — realistic lampshade
    const shadeGeo = new THREE.CylinderGeometry(0.3, 0.6, 0.5, 64, 1, true);
    const shade = new THREE.Mesh(shadeGeo, fabric);
    shade.position.y = 1.82; shade.castShadow = true; lamp.add(shade);
    const shadeInner = new THREE.Mesh(shadeGeo, fabricInner);
    shadeInner.position.y = 1.82; shadeInner.scale.setScalar(0.99); lamp.add(shadeInner);
    // top + bottom rims
    const rimTop = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 10, 48), metal);
    rimTop.rotation.x = Math.PI / 2; rimTop.position.y = 2.07; lamp.add(rimTop);
    const rimBot = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.014, 10, 64), metal);
    rimBot.rotation.x = Math.PI / 2; rimBot.position.y = 1.57; lamp.add(rimBot);

    // Bulb
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 24), bulbMat);
    bulb.position.y = 1.72; lamp.add(bulb);

    // Pull cord + knob
    const cordGroup = new THREE.Group();
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 8), darkMetal);
    cord.position.y = -0.15; cordGroup.add(cord);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 16), metal);
    knob.position.y = -0.32; cordGroup.add(knob);
    cordGroup.position.set(0.34, 1.6, 0);
    lamp.add(cordGroup);

    // Lights
    const ambient = new THREE.AmbientLight(0x9a8fd0, 0.5);
    scene.add(ambient);
    const moon = new THREE.DirectionalLight(0x8b9fd6, 0.55);
    moon.position.set(-3, 4, 2); moon.castShadow = true;
    moon.shadow.mapSize.set(1024, 1024);
    moon.shadow.camera.near = 1; moon.shadow.camera.far = 12;
    moon.shadow.camera.left = -3; moon.shadow.camera.right = 3;
    moon.shadow.camera.top = 4; moon.shadow.camera.bottom = -1;
    scene.add(moon);
    const rim = new THREE.DirectionalLight(0xc084fc, 0.4);
    rim.position.set(3, 2, -3); scene.add(rim);

    const spot = new THREE.SpotLight(0xffc06a, 0, 10, 0.7, 0.6, 1.4);
    spot.position.set(0, 1.72, 0);
    spot.target.position.set(0, 0, 0);
    spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0004;
    scene.add(spot); scene.add(spot.target);
    const bulbLight = new THREE.PointLight(0xffd9a0, 0, 7, 2);
    bulbLight.position.set(0, 1.72, 0); scene.add(bulbLight);

    // Soft glow sprites + floor pool + volumetric cone
    const glowTex = makeGlowTexture('rgba(255,225,170,0.95)', 'rgba(255,180,90,0.35)');
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.setScalar(1.1); halo.position.set(0, 1.72, 0); scene.add(halo);

    const poolTex = makeGlowTexture('rgba(255,210,140,0.8)', 'rgba(255,170,80,0.25)');
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.y = 0.02; scene.add(pool);

    const coneAlpha = makeConeAlpha();
    const coneMat = new THREE.MeshBasicMaterial({ color: 0xffcf8a, transparent: true, opacity: 0, alphaMap: coneAlpha, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.5, 1.6, 48, 1, true), coneMat);
    cone.position.y = 0.9; scene.add(cone);

    // Resize
    const resize = () => {
      const w = container.clientWidth || 1, h = container.clientHeight || 1;
      renderer.setSize(w, h);
      renderer.domElement.style.display = 'block';
      camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(container);

    // Mouse parallax
    let mx = 0, my = 0;
    const onMove = (e: MouseEvent) => {
      const r = container.getBoundingClientRect();
      mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      my = ((e.clientY - r.top) / r.height - 0.5) * 2;
    };
    if (!reduced) window.addEventListener('mousemove', onMove);

    let level = onRef.current ? 1 : 0;
    let pull = 0, prevOn = onRef.current, raf = 0;
    const clock = new THREE.Clock();

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(clock.getDelta(), 0.05);
      const target = onRef.current ? 1 : 0;
      if (onRef.current !== prevOn) { pull = 1; prevOn = onRef.current; }
      pull = Math.max(0, pull - dt * 2.4);
      level += (target - level) * Math.min(1, dt * 6);

      spot.intensity = level * 60;
      bulbLight.intensity = level * 8;
      bulbMat.emissiveIntensity = level * 3;
      fabric.emissiveIntensity = level * 0.9;
      fabricInner.emissiveIntensity = level * 1.8;
      (halo.material as THREE.SpriteMaterial).opacity = level * 0.9;
      (pool.material as THREE.MeshBasicMaterial).opacity = level * 0.55;
      coneMat.opacity = level * 0.13;
      ambient.intensity = 0.5 + level * 0.2;
      cordGroup.position.y = 1.6 - pull * 0.14;

      if (!reduced) {
        camera.position.x += (mx * 0.45 - camera.position.x) * 0.04;
        camera.position.y += (1.5 - my * 0.2 - camera.position.y) * 0.04;
        camera.lookAt(0, 1.15, 0);
      }
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('mousemove', onMove);
      if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
      renderer.dispose();
      glowTex.dispose(); poolTex.dispose(); coneAlpha.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
    };
  }, []);

  return <div ref={mountRef} className="h-full w-full" aria-hidden="true" />;
}
