'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function ThreeBackground() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf5f3ff);

    const camera = new THREE.PerspectiveCamera(
      70,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.z = 14;

    const renderer = new THREE.WebGLRenderer({ alpha: false, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Subtle particle field (calm, professional)
    const particlesCount = prefersReducedMotion ? 120 : 320;
    const positions = new Float32Array(particlesCount * 3);
    for (let i = 0; i < particlesCount * 3; i++) {
      positions[i] = (Math.random() - 0.5) * 40;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x8b5cf6,
      size: 0.1,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Few soft wireframe accents
    const shapes: THREE.Mesh[] = [];
    const geos = [
      new THREE.IcosahedronGeometry(1.0, 0),
      new THREE.OctahedronGeometry(0.85, 0),
      new THREE.TorusGeometry(0.75, 0.2, 10, 20),
    ];
    const shapeCount = prefersReducedMotion ? 3 : 5;
    for (let i = 0; i < shapeCount; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x7c3aed : 0xd946ef,
        wireframe: true,
        transparent: true,
        opacity: 0.12,
      });
      const mesh = new THREE.Mesh(geos[i % geos.length], mat);
      mesh.position.set(
        (Math.random() - 0.5) * 22,
        (Math.random() - 0.5) * 13,
        (Math.random() - 0.5) * 8
      );
      scene.add(mesh);
      shapes.push(mesh);
    }

    let mouseX = 0;
    let mouseY = 0;
    const handleMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = -(e.clientY / window.innerHeight - 0.5) * 2;
    };

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    let animId = 0;
    const renderOnce = () => renderer.render(scene, camera);

    if (prefersReducedMotion) {
      renderOnce();
    } else {
      window.addEventListener('mousemove', handleMouseMove);
      const animate = () => {
        animId = requestAnimationFrame(animate);
        particles.rotation.y += 0.0006;
        particles.rotation.x += (mouseY * 0.12 - particles.rotation.x) * 0.02;
        particles.rotation.y += (mouseX * 0.12 - particles.rotation.y) * 0.02;

        camera.position.x += (mouseX * 0.9 - camera.position.x) * 0.03;
        camera.position.y += (mouseY * 0.7 - camera.position.y) * 0.03;
        camera.lookAt(scene.position);

        shapes.forEach((s, idx) => {
          s.rotation.x += 0.0035;
          s.rotation.y += idx % 2 === 0 ? 0.0045 : -0.0045;
        });
        renderer.render(scene, camera);
      };
      animate();
    }

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      try {
        if (renderer.domElement && container && container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
      } catch {
        // ignore DOM removal race
      }
      try {
        renderer.dispose();
        particleGeo.dispose();
        particleMat.dispose();
        shapes.forEach((s) => {
          s.geometry.dispose();
          if (Array.isArray(s.material)) {
            s.material.forEach((m) => m.dispose());
          } else {
            (s.material as THREE.Material).dispose();
          }
        });
      } catch {
        // ignore cleanup errors
      }
    };
  }, []);

  return (
    <>
      <div ref={mountRef} className="fixed inset-0 z-0 pointer-events-none" />
      <div className="app-scrim" aria-hidden="true" />
    </>
  );
}
