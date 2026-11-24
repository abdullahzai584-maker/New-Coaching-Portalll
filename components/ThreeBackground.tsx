'use client';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function ThreeBackground() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 12;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // 3D Particle Galaxy + Floating Wireframe Polyhedrons
    const particlesCount = 450;
    const positions = new Float32Array(particlesCount * 3);
    for (let i = 0; i < particlesCount * 3; i++) {
      positions[i] = (Math.random() - 0.5) * 32;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({ color: 0x6366f1, size: 0.09, transparent: true, opacity: 0.75 });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const shapes: THREE.Mesh[] = [];
    const geos = [new THREE.IcosahedronGeometry(1.1, 0), new THREE.OctahedronGeometry(0.9, 0), new THREE.TorusGeometry(0.8, 0.25, 12, 24)];
    for (let i = 0; i < 9; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? 0x4f46e5 : 0xa855f7,
        wireframe: true,
        transparent: true,
        opacity: 0.45,
      });
      const mesh = new THREE.Mesh(geos[i % geos.length], mat);
      mesh.position.set((Math.random() - 0.5) * 20, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 6);
      scene.add(mesh);
      shapes.push(mesh);
    }

    const light = new THREE.PointLight(0xffffff, 2);
    light.position.set(5, 5, 10);
    scene.add(light, new THREE.AmbientLight(0xffffff, 0.8));

    // Smooth Mouse Tracking State
    let mouseX = 0;
    let mouseY = 0;
    const handleMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('mousemove', handleMouseMove);

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    let animId: number;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      particles.rotation.y += 0.0012;
      particles.rotation.x += (mouseY * 0.2 - particles.rotation.x) * 0.03;
      particles.rotation.y += (mouseX * 0.2 - particles.rotation.y) * 0.03;

      camera.position.x += (mouseX * 1.4 - camera.position.x) * 0.04;
      camera.position.y += (mouseY * 1.1 - camera.position.y) * 0.04;
      camera.lookAt(scene.position);

      shapes.forEach((s, idx) => {
        s.rotation.x += 0.006;
        s.rotation.y += idx % 2 === 0 ? 0.008 : -0.008;
      });
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} className="fixed inset-0 -z-10 pointer-events-none" />;
}