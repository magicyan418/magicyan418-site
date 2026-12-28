import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import gsap from 'gsap';
import { soundEngine } from '../lib/audio';

interface BootSequenceProps {
  active: boolean;
  motionPaused: boolean;
  onComplete: () => void;
}

const BEATS = ['散落', '磁吸', '掠光', '启册'];

export function BootSequence({ active, motionPaused, onComplete }: BootSequenceProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [beat, setBeat] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'open' | 'name' | 'exit'>('idle');
  const doneRef = useRef(false);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  const finish = (immediate = false) => {
    if (doneRef.current) return;
    doneRef.current = true;
    tlRef.current?.kill();
    setPhase('exit');
    if (immediate) {
      onComplete();
    } else {
      window.setTimeout(() => onComplete(), 220);
    }
  };

  useEffect(() => {
    if (!active) return;
    doneRef.current = false;
    setBeat(0);
    setPhase('idle');

    if (motionPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish(true);
      return;
    }

    const mount = mountRef.current;
    if (!mount) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      finish(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 100);
    const baseZ = window.innerWidth < 640 ? 16.0 : window.innerWidth < 1024 ? 12.2 : 10.2;
    camera.position.set(0, 0.0, baseZ);

    // Architectural studio lighting for milled dark bronze metal
    scene.add(new THREE.HemisphereLight('#fffbf3', '#cfc4b2', 1.52));
    const key = new THREE.DirectionalLight('#fff5e4', 2.45);
    key.position.set(4.5, 6.2, 7.5);
    scene.add(key);

    const rimWarm = new THREE.DirectionalLight('#e8c882', 1.35);
    rimWarm.position.set(-5.0, 2.0, -3.5);
    scene.add(rimWarm);

    const fillCool = new THREE.DirectionalLight('#d8e6e8', 0.85);
    fillCool.position.set(5.5, -2.5, 2.0);
    scene.add(fillCool);

    // Specular champagne-gold blade light sweeping across bevels after magnetic lock
    const sweepLight = new THREE.PointLight('#ffe294', 0.0, 9.0, 1.4);
    sweepLight.position.set(-6.0, 0.35, 2.2);
    scene.add(sweepLight);

    // Magnetic pulse rings (first subtle cyan pull pulse, then crisp gold lock pulse)
    const pulseMat = new THREE.MeshBasicMaterial({
      color: '#1f8f9e',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const pulseRing = new THREE.Mesh(new THREE.RingGeometry(0.96, 1.0, 72), pulseMat);
    pulseRing.position.z = -0.35;
    scene.add(pulseRing);

    const shockMat = new THREE.MeshBasicMaterial({
      color: '#b89248',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.96, 1.01, 72), shockMat);
    shockRing.position.z = -0.35;
    scene.add(shockRing);

    // Subtle floating dust specks (no floor plane — zero-gravity magnetic space!)
    const mPos = new Float32Array(42 * 3);
    for (let i = 0; i < 42; i++) {
      mPos[i * 3] = (Math.random() - 0.5) * 11;
      mPos[i * 3 + 1] = (Math.random() - 0.5) * 4.8;
      mPos[i * 3 + 2] = (Math.random() - 0.5) * 3.8 - 0.5;
    }
    const mGeo = new THREE.BufferGeometry();
    mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    const motes = new THREE.Points(
      mGeo,
      new THREE.PointsMaterial({ color: '#b89248', size: 0.048, transparent: true, opacity: 0.44, depthWrite: false })
    );
    scene.add(motes);

    const root = new THREE.Group();
    scene.add(root);

    let recoil = 0;
    const punchCamera = (strength = 0.045) => {
      recoil = Math.max(recoil, strength);
    };

    const runAssembly = (model: THREE.Group) => {
      root.add(model);

      const letters: THREE.Object3D[] = [];
      for (let i = 0; i < 12; i++) {
        const obj = model.getObjectByName(`Letter_${i}`);
        if (obj) letters.push(obj);
      }
      const underline = model.getObjectByName('Part_Underline');

      const rests = letters.map((l) => ({
        p: l.position.clone(),
        r: l.rotation.clone(),
      }));

      // Scattered wide across ALL FOUR DIRECTIONS (top, bottom, left, right, near, far!)
      const scattered: [number, number, number, number, number, number][] = [
        [-4.95,  2.15,  0.40,  0.35, -0.55,  0.42], // m (top-left)
        [-4.25, -1.95,  1.25, -0.45,  0.42, -0.32], // a (bottom-left)
        [-2.35,  2.45, -1.65,  0.55,  0.38,  0.28], // g (top-mid-left)
        [-2.45, -1.10,  2.15, -0.38, -0.48, -0.52], // i (front-left)
        [-0.75,  2.30,  1.10,  0.42,  0.28,  0.60], // c (top-center)
        [ 0.15, -2.35, -1.45, -0.52, -0.32, -0.26], // y (bottom-center)
        [ 1.35,  2.55, -0.85,  0.38,  0.46,  0.30], // a (top-mid-right)
        [ 2.15, -2.05,  1.65, -0.44, -0.36, -0.46], // n (bottom-right)
        [ 4.25,  2.25, -1.25,  0.52,  0.40,  0.38], // 4 (top-right)
        [ 4.85,  0.35,  1.40, -0.32, -0.52, -0.22], // 1 (far-right)
        [ 3.95, -2.15, -0.95,  0.40,  0.34,  0.48], // 8 (bottom-far-right)
        [ 5.10,  1.55,  1.85,  0.00,  0.00,  0.00], // . (top-far-right gold orb)
      ];

      // Start slightly wider out along each direction, then drift gently into visible scattered spots
      letters.forEach((l, i) => {
        const [sx, sy, sz, srx, sry, srz] = scattered[i] ?? [0, 0, 0, 0, 0, 0];
        l.position.set(sx * 1.18, sy * 1.18, sz + (sz >= 0 ? 1.1 : -1.1));
        l.rotation.set(srx + 0.35, sry - 0.35, srz + 0.25);
      });

      const restBarScaleX = underline ? underline.scale.x : 1;
      if (underline) underline.scale.x = 0.001;

      const tl = gsap.timeline();
      tlRef.current = tl;

      // Beat 0: Curtains open → pieces float softly into scattered positions all around the screen!
      tl.call(() => {
        setBeat(0);
        setPhase('open');
      }, [], 0.02);

      letters.forEach((l, i) => {
        const [sx, sy, sz, srx, sry, srz] = scattered[i] ?? [0, 0, 0, 0, 0, 0];
        tl.to(l.position, { x: sx, y: sy, z: sz, duration: 0.72, ease: 'power2.out' }, 0.04 + (i % 4) * 0.03);
        tl.to(l.rotation, { x: srx, y: sry, z: srz, duration: 0.72, ease: 'power2.out' }, 0.04 + (i % 4) * 0.03);
      });

      // Beat 1: Cyan magnetic pulse radiates out from center → brief quiver → POWERFUL SLAM from all directions!
      const magnetPulseAt = 0.86;
      tl.call(() => {
        setBeat(1);
        pulseRing.scale.setScalar(0.35);
        pulseMat.opacity = 0.58;
        gsap.to(pulseRing.scale, { x: 6.2, y: 6.2, z: 1, duration: 0.68, ease: 'power2.out' });
        gsap.to(pulseMat, { opacity: 0, duration: 0.64, ease: 'power2.out' });
      }, [], magnetPulseAt);

      // Subtle magnetic pull-back anticipation straight away from center before violent inward slam
      letters.forEach((l, i) => {
        const [sx, sy] = scattered[i] ?? [0, 0];
        tl.to(
          l.position,
          { x: sx * 1.05, y: sy * 1.05, duration: 0.14, ease: 'power1.out' },
          magnetPulseAt + 0.04
        );
      });

      // Forceful magnetic slam waves: Wave 1 (magic) → Wave 2 (yan) → Wave 3 (418.)
      const slamTimings = [
        1.08, 1.14, 1.20, 1.26, 1.32,   // m a g i c
        1.50, 1.56, 1.62,               // y a n
        1.80, 1.87, 1.94, 2.06,         // 4 1 8 .
      ];
      letters.forEach((l, i) => {
        const t0 = slamTimings[i] ?? 1.15 + i * 0.07;
        const r = rests[i];
        const dur = i === 11 ? 0.28 : 0.34;
        tl.to(l.position, { x: r.p.x, y: r.p.y, z: r.p.z, duration: dur, ease: 'power4.in' }, t0);
        tl.to(l.rotation, { x: r.r.x, y: r.r.y, z: r.r.z, duration: dur, ease: 'power3.in' }, t0);
        tl.call(() => {
          soundEngine.playLetterSnap(i);
          punchCamera(i >= 8 ? 0.065 : 0.035);
        }, [], t0 + dur);
      });

      // Gold hairline rail snaps open underneath
      const lockAt = 2.38;
      if (underline) {
        tl.to(underline.scale, { x: restBarScaleX, duration: 0.34, ease: 'power4.out' }, 2.08);
      }

      // Beat 2: Hard lock shockwave + warm brass resonance + specular light sweep
      tl.call(() => {
        setBeat(2);
        setPhase('name');
        soundEngine.playWordmarkLock();
        punchCamera(0.095);
        shockRing.scale.setScalar(0.55);
        shockMat.opacity = 0.72;
        gsap.to(shockRing.scale, { x: 6.4, y: 6.4, z: 1, duration: 0.76, ease: 'power3.out' });
        gsap.to(shockMat, { opacity: 0, duration: 0.72, ease: 'power2.out' });
      }, [], lockAt);

      tl.fromTo(sweepLight, { intensity: 0 }, { intensity: 11.5, duration: 0.16, ease: 'power2.out' }, lockAt);
      tl.to(sweepLight.position, { x: 6.0, duration: 0.9, ease: 'power2.inOut' }, lockAt);
      tl.to(sweepLight, { intensity: 0.6, duration: 0.4, ease: 'power2.out' }, lockAt + 0.62);

      // Beat 3: Clean crisp exit straight into the pre-tucked Grimoire
      tl.call(() => {
        setBeat(3);
        setPhase('exit');
      }, [], 3.48);
      tl.to(camera.position, { z: baseZ * 0.62, y: 0.35, duration: 0.45, ease: 'power3.in' }, 3.45);
      tl.call(() => finish(true), [], 3.90);
    };

    const loader = new GLTFLoader();
    loader.load(
      `/models/boot-wordmark.glb?v=${Date.now()}`,
      (gltf) => runAssembly(gltf.scene),
      undefined,
      () => finish(true)
    );

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        soundEngine.unlock();
        finish(true);
      }
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKey);

    let raf = 0;
    let t = 0;
    const animate = () => {
      t += 0.015;
      if (recoil > 0.001) {
        camera.position.x = (Math.random() - 0.5) * recoil * 2;
        camera.position.y = (Math.random() - 0.5) * recoil * 2;
        recoil *= 0.72;
      } else {
        camera.position.x += (0 - camera.position.x) * 0.2;
        camera.position.y += (0 - camera.position.y) * 0.2;
      }
      root.rotation.y = Math.sin(t * 0.45) * 0.035;
      motes.rotation.y = t * 0.05;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      tlRef.current?.kill();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey);
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, motionPaused]);

  if (!active) return null;

  const wrapperClass =
    phase === 'exit'
      ? 'boot-aperture-open boot-show-name boot-launch-exit opacity-0'
      : phase === 'name'
        ? 'boot-aperture-open boot-show-name opacity-100'
        : phase === 'open'
          ? 'boot-aperture-open opacity-100'
          : 'opacity-100';

  return (
    <div
      role="dialog"
      aria-label="magicyan418 磁吸散落拼接开场"
      onClick={(e) => {
        soundEngine.unlock();
        if ((e.target as HTMLElement).closest('button')) return;
        finish(true);
      }}
      className={`fixed inset-0 z-[100] overflow-hidden transition-opacity duration-300 ${wrapperClass}`}
      style={{
        background: 'radial-gradient(ellipse at 50% 48%, #fbf7ef 0%, #eee5d6 68%, #dfd3bf 100%)',
      }}
    >
      <div ref={mountRef} className="absolute inset-0 w-full h-full z-[2]" />

      {/* Warm parchment curtains */}
      <div className="boot-shutter boot-shutter-top" />
      <div className="boot-shutter boot-shutter-bottom" />

      {/* Minimal caption */}
      <div className="boot-wordmark absolute inset-x-0 bottom-[22vh] z-[7] flex flex-col items-center justify-center pointer-events-none px-6 text-center">
        <div className="font-mono-tech text-xs tracking-[0.28em] text-[#7b7065] uppercase">
          MAGIC · YAN · 04·18
        </div>
        <div className="boot-sub-clip mt-2">
          <p className="text-sm tracking-[0.22em] text-[#4b433c]">魔法、代码与无限可能的书</p>
        </div>
      </div>

      {/* Bottom beat indicator & skip */}
      <div className="absolute bottom-6 left-6 right-6 z-10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 font-mono-tech text-xs">
          {BEATS.map((label, i) => (
            <span
              key={label}
              className="transition-colors duration-300"
              style={{ color: i === beat ? '#2a2420' : i < beat ? '#a8823c' : '#a89d90' }}
            >
              {label}
              {i < BEATS.length - 1 && <span className="ml-2.5 opacity-35">·</span>}
            </span>
          ))}
        </div>
        <button
          onClick={() => {
            soundEngine.unlock();
            finish(true);
          }}
          className="px-4 py-1.5 rounded-full border border-[#cfc2af] hover:border-[#2a2420] bg-[#fffdf9]/90 font-mono-tech text-xs text-[#4b433c] hover:text-[#1f1b18] transition cursor-pointer shadow-xs"
        >
          跳过 →
        </button>
      </div>
    </div>
  );
}
