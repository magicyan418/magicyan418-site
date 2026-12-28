import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import type { RouteKey } from '../types';
import { ROUTE_MAP } from '../data/site';

interface AmbientSceneProps {
  route: RouteKey;
  motionPaused: boolean;
}

const CYAN = 0x7fc8c8;
const CYAN_BRIGHT = 0xb8ecea;
const GOLD = 0xcfb27c;
const PAPER = 0xeae6dc;

function makeRing(radius: number, color: number, opacity: number, rotX = 0, rotY = 0) {
  const geo = new THREE.TorusGeometry(radius, 0.008, 12, 96);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.set(rotX, rotY, 0);
  return mesh;
}

function makeLineGroup(geometry: THREE.BufferGeometry, color: number, opacity: number) {
  const edges = new THREE.EdgesGeometry(geometry);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  return new THREE.LineSegments(edges, mat);
}

function buildSculptures(): Record<RouteKey, THREE.Group> {
  // 00: Prism Armillary
  const home = new THREE.Group();
  home.add(makeRing(1.8, CYAN, 0.52, 0.45, 0.2));
  home.add(makeRing(1.48, GOLD, 0.42, -0.75, 0.5));
  home.add(makeRing(2.15, PAPER, 0.2, 1.05, -0.35));
  home.add(makeLineGroup(new THREE.OctahedronGeometry(0.95, 0), CYAN_BRIGHT, 0.72));
  const node = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 16, 16),
    new THREE.MeshBasicMaterial({ color: GOLD })
  );
  node.position.set(1.8, 0, 0);
  home.add(node);

  // 01: Isometric Blueprint Lattice
  const projects = new THREE.Group();
  projects.add(makeLineGroup(new THREE.BoxGeometry(2.1, 2.1, 2.1), CYAN, 0.46));
  projects.add(makeLineGroup(new THREE.BoxGeometry(1.25, 1.25, 1.25), GOLD, 0.36));
  const wireGrid = new THREE.GridHelper(3.4, 8, GOLD, CYAN);
  (wireGrid.material as THREE.Material).transparent = true;
  (wireGrid.material as THREE.Material).opacity = 0.18;
  wireGrid.position.y = -1.25;
  projects.add(wireGrid);

  // 02: Floating Archival Ledger Planes
  const notes = new THREE.Group();
  for (let i = -2; i <= 2; i++) {
    const plane = makeLineGroup(new THREE.PlaneGeometry(2.6, 1.65), i === 0 ? GOLD : CYAN, i === 0 ? 0.58 : 0.26);
    plane.rotation.x = -Math.PI / 2 + 0.28;
    plane.position.y = i * 0.42;
    notes.add(plane);
  }

  // 03: Darkroom Aperture Rings
  const gallery = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const blade = makeLineGroup(new THREE.RingGeometry(0.7 + i * 0.38, 0.92 + i * 0.38, 6), i % 2 === 0 ? CYAN : GOLD, 0.38 - i * 0.05);
    blade.rotation.z = i * 0.28;
    gallery.add(blade);
  }
  gallery.add(makeRing(1.05, PAPER, 0.26));

  // 04: Pulse Meridian
  const feed = new THREE.Group();
  for (let i = -3; i <= 3; i++) {
    const r = makeRing(0.55 + Math.abs(i) * 0.28, i % 2 === 0 ? CYAN : GOLD, 0.35 - Math.abs(i) * 0.04, Math.PI / 2, 0);
    r.position.y = i * 0.36;
    feed.add(r);
  }

  // 05: Constellation Network
  const friends = new THREE.Group();
  const starGeo = new THREE.BufferGeometry();
  const coords: number[] = [];
  const lineCoords: number[] = [];
  const count = 9;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const rad = 1.2 + (i % 3) * 0.45;
    const v = new THREE.Vector3(Math.cos(a) * rad, Math.sin(a * 1.4) * 0.7, Math.sin(a) * rad * 0.75);
    pts.push(v);
    coords.push(v.x, v.y, v.z);
  }
  pts.forEach((p, idx) => {
    lineCoords.push(0, 0, 0, p.x, p.y, p.z);
    const next = pts[(idx + 1) % pts.length];
    lineCoords.push(p.x, p.y, p.z, next.x, next.y, next.z);
  });
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
  friends.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: GOLD, size: 0.1 })));
  const netGeo = new THREE.BufferGeometry();
  netGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineCoords, 3));
  friends.add(new THREE.LineSegments(netGeo, new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.34 })));

  // 06: Compass Rose
  const about = new THREE.Group();
  about.add(makeRing(1.65, CYAN, 0.36, 0, 0));
  about.add(makeRing(1.18, GOLD, 0.32, 0, 0));
  about.add(makeLineGroup(new THREE.ConeGeometry(0.18, 2.2, 4), GOLD, 0.56));
  const needle2 = makeLineGroup(new THREE.ConeGeometry(0.14, 1.8, 4), CYAN_BRIGHT, 0.42);
  needle2.rotation.z = Math.PI / 2;
  about.add(needle2);

  // 07: Harmonic Signal Field
  const signal = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const wave = makeRing(0.55 + i * 0.38, i % 2 === 0 ? CYAN : GOLD, 0.46 - i * 0.06);
    signal.add(wave);
  }

  return { home, projects, notes, gallery, feed, friends, about, signal };
}

export function AmbientScene({ route, motionPaused }: AmbientSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const routeRef = useRef<RouteKey>(route);
  const pausedRef = useRef(motionPaused);
  const sculpturesRef = useRef<Record<RouteKey, THREE.Group> | null>(null);
  const rootGroupRef = useRef<THREE.Group | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    pausedRef.current = motionPaused;
  }, [motionPaused]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      setFallback(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, 6.8);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);
    rootGroupRef.current = rootGroup;

    // Subtle floating star particles
    const starCount = 180;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 16;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 10;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starPts = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: PAPER, size: 0.03, transparent: true, opacity: 0.32 })
    );
    scene.add(starPts);

    const sculptures = buildSculptures();
    sculpturesRef.current = sculptures;

    (Object.keys(sculptures) as RouteKey[]).forEach((k) => {
      const g = sculptures[k];
      g.visible = k === routeRef.current;
      g.scale.setScalar(k === routeRef.current ? 1 : 0.6);
      rootGroup.add(g);
    });

    // Pointer parallax & drag
    let px = 0;
    let py = 0;
    let tx = 0;
    let ty = 0;
    let dragAngle = 0;
    let dragging = false;
    let lastX = 0;

    const onMove = (e: PointerEvent) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 2;
      ty = (e.clientY / window.innerHeight - 0.5) * 2;
      if (dragging) {
        dragAngle += (e.clientX - lastX) * 0.0065;
        lastX = e.clientX;
      }
    };
    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('button, a, input, textarea, aside, article')) return;
      if (routeRef.current === 'home') {
        dragging = true;
        lastX = e.clientX;
      }
    };
    const onUp = () => { dragging = false; };
    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('resize', onResize);

    let raf = 0;
    let t = 0;
    const animate = () => {
      if (!pausedRef.current) t += 0.006;
      px += (tx - px) * 0.05;
      py += (ty - py) * 0.05;

      const targetX = routeRef.current === 'home' && window.innerWidth > 960 ? 1.85 : 0.2;
      rootGroup.position.x += (targetX - rootGroup.position.x) * 0.04;
      rootGroup.rotation.y = t * 0.6 + px * 0.22 + dragAngle;
      rootGroup.rotation.x = 0.22 + py * 0.14 + Math.sin(t * 0.5) * 0.06;

      // Subtle internal motion for signal ripples
      if (routeRef.current === 'signal') {
        sculptures.signal.children.forEach((child, i) => {
          const s = 0.8 + ((t * 0.6 + i * 0.2) % 1) * 0.85;
          child.scale.setScalar(s);
        });
      }

      starPts.rotation.y = t * 0.08;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
  }, []);

  // Morph sculpture on route change using GSAP
  useEffect(() => {
    const prev = routeRef.current;
    routeRef.current = route;
    const sculptures = sculpturesRef.current;
    if (!sculptures || prev === route) return;

    const oldGroup = sculptures[prev];
    const newGroup = sculptures[route];

    gsap.killTweensOf(oldGroup.scale);
    gsap.killTweensOf(newGroup.scale);

    gsap.to(oldGroup.scale, {
      x: 0.45,
      y: 0.45,
      z: 0.45,
      duration: 0.3,
      ease: 'power2.in',
      onComplete: () => {
        oldGroup.visible = false;
      },
    });

    newGroup.visible = true;
    newGroup.scale.setScalar(0.62);
    gsap.to(newGroup.scale, {
      x: 1,
      y: 1,
      z: 1,
      duration: 0.72,
      delay: 0.16,
      ease: 'power3.out',
    });

    if (rootGroupRef.current) {
      gsap.fromTo(
        rootGroupRef.current.rotation,
        { z: -0.18 },
        { z: 0, duration: 0.8, ease: 'power3.out' }
      );
    }
  }, [route]);

  const opacity = ROUTE_MAP[route].dim;

  if (fallback) {
    return (
      <div
        className="fixed inset-0 pointer-events-none z-[1] overflow-hidden transition-opacity duration-500"
        style={{ opacity }}
        aria-hidden="true"
      >
        <div
          className="absolute left-1/2 top-1/2 w-[360px] h-[360px] rounded-full border border-[#7fc8c8]/30"
          style={{ animation: 'orbitFallback 24s linear infinite' }}
        />
        <div
          className="absolute left-1/2 top-1/2 w-[260px] h-[260px] rounded-full border border-dashed border-[#cfb27c]/30"
          style={{ animation: 'orbitFallback 16s linear infinite reverse' }}
        />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 pointer-events-none z-[1] transition-opacity duration-700"
      style={{ opacity }}
      aria-hidden="true"
    />
  );
}
