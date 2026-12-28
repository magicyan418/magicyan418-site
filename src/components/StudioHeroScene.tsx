import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Moon, RotateCw, Sun } from 'lucide-react';
import gsap from 'gsap';
import type { RouteKey } from '../types';
import { soundEngine } from '../lib/audio';

interface StudioHeroSceneProps {
  motionPaused: boolean;
  warmDusk: boolean;
  entered: boolean;
  onToggleWarmDusk: () => void;
  onNavigate: (route: RouteKey) => void;
  onNotify: (msg: string) => void;
}

interface HotspotInfo {
  label: string;
  action: string;
  route?: RouteKey;
  kind?: 'gem' | 'star';
}

const HOTSPOTS: Record<string, HotspotInfo> = {
  Hotspot_Projects: { label: '水晶棱镜簇', action: '进入项目画册', route: 'projects' },
  Hotspot_Notes:    { label: '羽笔与金锋', action: '打开 Markdown 笔记', route: 'notes' },
  Hotspot_Gallery:  { label: '复古旁轴相机', action: '浏览拍立得相册', route: 'gallery' },
  Hotspot_Feed:     { label: '春日浆果叶', action: '查看日常动态', route: 'feed' },
  Hotspot_Friends:  { label: '四环星仪', action: '拜访友链星图', route: 'friends' },
  Hotspot_About:    { label: '胡桃木印章 (yan)', action: '认识 magicyan418', route: 'about' },
  Hotspot_Signal:   { label: '蜡封信笺', action: '联系与留言', route: 'signal' },
  Hotspot_Gem:      { label: '珊瑚宝石搭扣', action: '切换晨光 / 烛光夜读', kind: 'gem' },
  Hotspot_StarCore: { label: '04·18 星芒核心', action: '点击绽放星轨光波 ✨', kind: 'star' },
};

/** Generate high-res arcane astrolabe texture tuned for either light or dark backdrop */
function createMagicCircleTexture(
  primary: string,
  secondary: string,
  starFill: string,
  bloomColorA: string,
  bloomColorB: string,
  glowBlurScale: number
): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(cx, cy, size * 0.14, cx, cy, size * 0.49);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.56, bloomColorA);
  grad.addColorStop(0.76, bloomColorB);
  grad.addColorStop(0.93, bloomColorA.replace(/[\d.]+\)$/, '0.04)'));
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const ring = (r: number, lw: number, color: string, alpha = 1, dash: number[] = []) => {
    ctx.save();
    ctx.beginPath();
    ctx.setLineDash(dash);
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = lw;
    ctx.shadowColor = color;
    ctx.shadowBlur = lw * glowBlurScale;
    ctx.stroke();
    ctx.restore();
  };

  ring(455, 3.8, primary, 0.94);
  ring(438, 1.8, secondary, 0.65);
  ring(402, 2.8, secondary, 0.88, [18, 10]);
  ring(384, 1.8, primary, 0.78);
  ring(332, 3.0, secondary, 0.84);
  ring(290, 1.8, primary, 0.66, [7, 8]);
  ring(240, 2.4, secondary, 0.76);

  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 72; i++) {
    const ang = (i / 72) * Math.PI * 2;
    const major = i % 6 === 0;
    const r0 = major ? 410 : 424;
    const r1 = 436;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
    ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
    ctx.strokeStyle = major ? primary : secondary;
    ctx.globalAlpha = major ? 0.95 : 0.56;
    ctx.lineWidth = major ? 2.8 : 1.5;
    ctx.shadowColor = major ? primary : secondary;
    ctx.shadowBlur = major ? 8 : 3;
    ctx.stroke();
  }

  // 8-point sacred star geometry
  ctx.strokeStyle = secondary;
  ctx.lineWidth = 2.0;
  ctx.globalAlpha = 0.62;
  ctx.shadowColor = secondary;
  ctx.shadowBlur = 6;
  for (let k = 0; k < 2; k++) {
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const a = (i / 4) * Math.PI * 2 + (k * Math.PI) / 4;
      const x = Math.cos(a) * 332;
      const y = Math.sin(a) * 332;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // 4 cardinal diamond stars
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const x = Math.cos(a) * 455;
    const y = Math.sin(a) * 455;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.fillStyle = starFill;
    ctx.globalAlpha = 0.96;
    ctx.shadowColor = secondary;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(5.5, -4.5);
    ctx.lineTo(16, 0);
    ctx.lineTo(5.5, 4.5);
    ctx.lineTo(0, 16);
    ctx.lineTo(-5.5, 4.5);
    ctx.lineTo(-16, 0);
    ctx.lineTo(-5.5, -4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const phrase = '  MAGIC · YAN · 04·18 · INFINITE POSSIBILITIES ·  ';
  ctx.font = '600 21px "IBM Plex Mono", monospace';
  ctx.fillStyle = primary;
  ctx.globalAlpha = 0.86;
  ctx.shadowBlur = glowBlurScale * 2;
  ctx.textAlign = 'center';
  const full = phrase.repeat(2);
  for (let i = 0; i < full.length; i++) {
    const ang = (i / full.length) * Math.PI * 2;
    ctx.save();
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillText(full[i], 0, -350);
    ctx.restore();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Tapering comet ribbon orbiting a ring */
function createComet(radius: number, y: number, color: string, headColor: string, arcLen = 1.1) {
  const group = new THREE.Group();
  const segs = 36;
  const positions = new Float32Array((segs + 1) * 2 * 3);
  const alphas = new Float32Array((segs + 1) * 2);
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const a = (t - 1) * arcLen;
    const width = 0.018 + t * 0.068;
    const rx = Math.cos(a);
    const rz = Math.sin(a);
    const i2 = i * 2;
    positions[i2 * 3]     = rx * (radius - width);
    positions[i2 * 3 + 1] = y;
    positions[i2 * 3 + 2] = rz * (radius - width);
    positions[(i2 + 1) * 3]     = rx * (radius + width);
    positions[(i2 + 1) * 3 + 1] = y;
    positions[(i2 + 1) * 3 + 2] = rz * (radius + width);
    alphas[i2] = Math.pow(t, 2.0);
    alphas[i2 + 1] = Math.pow(t, 2.0);
    if (i < segs) indices.push(i2, i2 + 1, i2 + 2, i2 + 1, i2 + 3, i2 + 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
  geo.setIndex(indices);

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: 0.85 },
      uBoost: { value: 1.0 },
    },
    vertexShader: `
      attribute float aAlpha;
      varying float vAlpha;
      void main() {
        vAlpha = aAlpha;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uBoost;
      varying float vAlpha;
      void main() {
        gl_FragColor = vec4(uColor * (1.0 + vAlpha * (uBoost - 1.0)), vAlpha * uOpacity);
      }
    `,
  });

  group.add(new THREE.Mesh(geo, mat));

  const headMat = new THREE.MeshBasicMaterial({
    color: headColor,
    transparent: true,
    opacity: 0.96,
    blending: THREE.NormalBlending,
    depthWrite: false,
  });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 14), headMat);
  head.position.set(radius, y, 0);
  group.add(head);

  return { group, mat, headMat };
}

const CAM_POS = new THREE.Vector3(2.3, 4.3, 9.0);
const CAM_TARGET = new THREE.Vector3(0.18, 0.92, 0.05);

export function StudioHeroScene({
  motionPaused,
  warmDusk,
  entered,
  onToggleWarmDusk,
  onNavigate,
  onNotify,
}: StudioHeroSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(motionPaused);
  const onNavRef = useRef(onNavigate);
  const onNotifyRef = useRef(onNotify);
  const onToggleDuskRef = useRef(onToggleWarmDusk);
  const enteredRef = useRef(entered);
  const playEntranceRef = useRef<(() => void) | null>(null);

  const [loaded, setLoaded] = useState(false);
  const [hovered, setHovered] = useState<{ key: string; x: number; y: number } | null>(null);
  const [wishCount, setWishCount] = useState(0);

  const duskRef = useRef(warmDusk);
  const wishCountRef = useRef(wishCount);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  useEffect(() => { pausedRef.current = motionPaused; }, [motionPaused]);
  useEffect(() => { onNavRef.current = onNavigate; }, [onNavigate]);
  useEffect(() => { onNotifyRef.current = onNotify; }, [onNotify]);
  useEffect(() => { onToggleDuskRef.current = onToggleWarmDusk; }, [onToggleWarmDusk]);
  useEffect(() => { duskRef.current = warmDusk; }, [warmDusk]);
  useEffect(() => { wishCountRef.current = wishCount; }, [wishCount]);
  useEffect(() => {
    const becameEntered = entered && !enteredRef.current;
    const becameHidden = !entered && enteredRef.current;
    enteredRef.current = entered;
    if (becameHidden) {
      // Immediately tuck Grimoire out of sight while boot replays so zero double-flash!
      tuckGrimoireRef.current?.();
    } else if (becameEntered) {
      playEntranceRef.current?.();
    }
  }, [entered]);

  const tuckGrimoireRef = useRef<(() => void) | null>(null);

  const resetCamera = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.copy(CAM_POS);
      controlsRef.current.target.copy(CAM_TARGET);
      controlsRef.current.update();
    }
  };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, mount.clientWidth / Math.max(1, mount.clientHeight), 0.1, 100);
    camera.position.copy(CAM_POS);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 4.6;
    controls.maxDistance = 14.5;
    controls.maxPolarAngle = Math.PI * 0.72;
    controls.minPolarAngle = 0.22;
    controls.target.copy(CAM_TARGET);
    controls.update();
    controlsRef.current = controls;

    // Lights
    const hemi = new THREE.HemisphereLight('#fffaf2', '#b0d0d4', 1.44);
    scene.add(hemi);

    const keySun = new THREE.DirectionalLight('#fff2dd', 1.85);
    keySun.position.set(5.5, 8.2, 6.0);
    keySun.castShadow = true;
    keySun.shadow.mapSize.set(2048, 2048);
    keySun.shadow.camera.near = 1;
    keySun.shadow.camera.far = 24;
    const s = 5.2;
    keySun.shadow.camera.left = -s;
    keySun.shadow.camera.right = s;
    keySun.shadow.camera.top = s;
    keySun.shadow.camera.bottom = -s;
    keySun.shadow.bias = -0.0005;
    scene.add(keySun);

    const fillLight = new THREE.DirectionalLight('#c4e5eb', 0.92);
    fillLight.position.set(-5.8, 3.8, -2.5);
    scene.add(fillLight);

    const magicLight = new THREE.PointLight('#ffd285', 1.0, 9.0, 1.4);
    magicLight.position.set(0.15, 1.85, 0.2);
    scene.add(magicLight);

    const haloLight = new THREE.PointLight('#52bcc8', 1.4, 8.5, 1.4);
    haloLight.position.set(0, -0.55, 0);
    scene.add(haloLight);

    const starLight = new THREE.PointLight('#ffe2a3', 0.85, 5.5, 1.4);
    starLight.position.set(2.42, 1.48, 0.06);
    scene.add(starLight);

    // ============================================================
    // DUAL-MODE MAGIC CIRCLE TEXTURES (Crisp Normal in Morning / Luminous Additive in Night!)
    // ============================================================
    const texDayMain = createMagicCircleTexture('#ad7a24', '#188898', '#157785', 'rgba(30,145,162,0.12)', 'rgba(182,128,36,0.14)', 2.4);
    const texDaySub  = createMagicCircleTexture('#188898', '#b8832c', '#b8832c', 'rgba(24,136,152,0.10)', 'rgba(200,144,48,0.08)', 2.0);
    const texNgtMain = createMagicCircleTexture('#f2c874', '#6bd9dc', '#fff5dc', 'rgba(242,200,116,0.16)', 'rgba(107,217,220,0.22)', 5.2);
    const texNgtSub  = createMagicCircleTexture('#6bd9dc', '#f0cf88', '#fff5dc', 'rgba(107,217,220,0.18)', 'rgba(242,200,116,0.12)', 4.5);

    const magicCircleGroup = new THREE.Group();
    magicCircleGroup.position.y = -0.74;
    scene.add(magicCircleGroup);

    const circleMatMain = new THREE.MeshBasicMaterial({
      map: texDayMain,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending,
    });
    const circleMain = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 6.6), circleMatMain);
    circleMain.rotation.x = -Math.PI / 2;
    magicCircleGroup.add(circleMain);

    const circleMatSub = new THREE.MeshBasicMaterial({
      map: texDaySub,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending,
    });
    const circleSub = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 4.5), circleMatSub);
    circleSub.rotation.x = -Math.PI / 2;
    circleSub.position.y = 0.08;
    magicCircleGroup.add(circleSub);

    // Rising vertical magic aura cone
    const auraGeo = new THREE.CylinderGeometry(1.78, 2.58, 2.45, 48, 1, true);
    const auraMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.16 },
        uColorA: { value: new THREE.Color('#2094a3') },
        uColorB: { value: new THREE.Color('#cfa040') },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uIntensity;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec2 vUv;
        void main() {
          float fade = pow(1.0 - vUv.y, 1.75) * smoothstep(0.0, 0.14, vUv.y);
          float shimmer = 0.65 + 0.35 * sin(vUv.x * 37.699 + uTime * 1.4);
          vec3 col = mix(uColorA, uColorB, vUv.y);
          gl_FragColor = vec4(col, fade * shimmer * uIntensity);
        }
      `,
    });
    const auraMesh = new THREE.Mesh(auraGeo, auraMat);
    auraMesh.position.y = 1.22;
    magicCircleGroup.add(auraMesh);

    // 3 orbit comets with dual-mode colors
    const comet1 = createComet(2.48, 0.03, '#c48a20', '#ffe3a3', 1.3);
    const comet2 = createComet(2.18, 0.06, '#1893a3', '#6ae0e4', 1.15);
    const comet3 = createComet(1.84, 0.09, '#cc5a38', '#f5a587', 1.0);
    comet2.group.rotation.y = Math.PI * 0.7;
    comet3.group.rotation.y = Math.PI * 1.45;
    magicCircleGroup.add(comet1.group, comet2.group, comet3.group);

    // Shockwave ring on clicking 04·18 star core
    const shockMat = new THREE.MeshBasicMaterial({
      color: '#1b94a4',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending,
      depthWrite: false,
    });
    const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.08, 64), shockMat);
    shockRing.rotation.x = -Math.PI / 2;
    shockRing.position.y = 0.05;
    magicCircleGroup.add(shockRing);

    // Two-tone floating magical sparkles (Gold + Cerulean Blue!)
    const makeSparkLayer = (count: number, hex: string, size: number) => {
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 0.9 + Math.random() * 2.65;
        pos[i * 3] = Math.cos(ang) * rad;
        pos[i * 3 + 1] = -0.5 + Math.random() * 3.7;
        pos[i * 3 + 2] = Math.sin(ang) * rad * 0.85;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({
        color: hex,
        size,
        transparent: true,
        opacity: 0.78,
        blending: THREE.NormalBlending,
        depthWrite: false,
      });
      return { pts: new THREE.Points(geo, mat), mat };
    };
    const sparksGold = makeSparkLayer(48, '#c9932e', 0.072);
    const sparksBlue = makeSparkLayer(44, '#1b92a4', 0.078);
    scene.add(sparksGold.pts, sparksBlue.pts);

    // Load Blender grimoire.glb
    const loader = new GLTFLoader();
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const hotspotRoots = new Map<
      string,
      { obj: THREE.Object3D; baseX: number; baseY: number; baseZ: number; baseScale: THREE.Vector3; phase: number }
    >();
    const hitProxies: THREE.Mesh[] = [];
    const proxyMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    });
    let haloUnder: THREE.Object3D | null = null;
    let midPage: THREE.Object3D | null = null;
    let starCore: THREE.Object3D | null = null;
    let prismCharm: THREE.Object3D | null = null;
    let armillaryCharm: THREE.Object3D | null = null;
    let starBurst = 0;
    let shockProgress = 1;
    let lastMode: boolean | null = null;

    const applyModePalette = (dusk: boolean) => {
      const blend = dusk ? THREE.AdditiveBlending : THREE.NormalBlending;

      circleMatMain.map = dusk ? texNgtMain : texDayMain;
      circleMatMain.blending = blend;
      circleMatMain.needsUpdate = true;

      circleMatSub.map = dusk ? texNgtSub : texDaySub;
      circleMatSub.blending = blend;
      circleMatSub.needsUpdate = true;

      auraMat.blending = blend;
      auraMat.uniforms.uColorA.value.set(dusk ? '#f2cb78' : '#1b8f9f');
      auraMat.uniforms.uColorB.value.set(dusk ? '#6bd8da' : '#c99636');
      auraMat.needsUpdate = true;

      [
        { c: comet1, n: '#ffd27a', d: '#b87f1c', nh: '#fff6de', dh: '#df9c24' },
        { c: comet2, n: '#6de2e6', d: '#168999', nh: '#e6ffff', dh: '#1ea3b5' },
        { c: comet3, n: '#f08d69', d: '#c95634', nh: '#ffe6dc', dh: '#d96945' },
      ].forEach(({ c, n, d, nh, dh }) => {
        c.mat.blending = blend;
        c.mat.uniforms.uColor.value.set(dusk ? n : d);
        c.mat.uniforms.uBoost.value = dusk ? 1.65 : 1.0;
        c.mat.needsUpdate = true;
        c.headMat.blending = blend;
        c.headMat.color.set(dusk ? nh : dh);
        c.headMat.needsUpdate = true;
      });

      shockMat.blending = blend;
      shockMat.color.set(dusk ? '#ffd985' : '#168999');
      shockMat.needsUpdate = true;

      sparksGold.mat.blending = blend;
      sparksGold.mat.color.set(dusk ? '#f7d88c' : '#b87f1c');
      sparksGold.mat.needsUpdate = true;

      sparksBlue.mat.blending = blend;
      sparksBlue.mat.color.set(dusk ? '#76e2e6' : '#168999');
      sparksBlue.mat.needsUpdate = true;
    };

    applyModePalette(duskRef.current);
    lastMode = duskRef.current;

    let introOffsetY = 0;
    let introActive = false;
    let entrancePlayed = false;

    const tuckForEntrance = () => {
      entrancePlayed = false;
      introActive = false;
      gsap.killTweensOf(camera.position);
      gsap.killTweensOf(magicCircleGroup.scale);
      rootGroup.visible = false;
      magicCircleGroup.visible = false;
      magicCircleGroup.scale.setScalar(0.01);
      introOffsetY = -1.45;
      camera.position.set(3.8, 7.2, 13.4);
      hotspotRoots.forEach(({ obj }, key) => {
        if (key === 'Hotspot_Gem') return;
        gsap.killTweensOf(obj.position);
        gsap.killTweensOf(obj.scale);
        obj.position.set(0, 0.72, 0.12);
        obj.scale.setScalar(0.01);
      });
    };
    tuckGrimoireRef.current = tuckForEntrance;

    const playEntrance = () => {
      if (entrancePlayed || !rootGroup.children.length) return;
      entrancePlayed = true;

      if (pausedRef.current) {
        rootGroup.visible = true;
        magicCircleGroup.visible = true;
        magicCircleGroup.scale.setScalar(1);
        introOffsetY = 0;
        camera.position.copy(CAM_POS);
        hotspotRoots.forEach(({ obj, baseX, baseY, baseZ, baseScale }, key) => {
          if (key === 'Hotspot_Gem') return;
          obj.position.set(baseX, baseY, baseZ);
          obj.scale.copy(baseScale);
        });
        return;
      }

      introActive = true;
      rootGroup.visible = true;
      magicCircleGroup.visible = true;
      soundEngine.playGrimoireBloom();

      // 1. Camera glides smoothly from elevated establishing shot into hero framing (ONLY ONCE!)
      gsap.killTweensOf(camera.position);
      camera.position.set(3.8, 7.2, 13.4);
      gsap.to(camera.position, {
        x: CAM_POS.x,
        y: CAM_POS.y,
        z: CAM_POS.z,
        duration: 1.25,
        ease: 'power3.out',
      });

      // 2. Book rises smoothly up into levitation
      const holder = { y: -1.45 };
      introOffsetY = holder.y;
      gsap.to(holder, {
        y: 0,
        duration: 1.05,
        ease: 'power3.out',
        onUpdate: () => { introOffsetY = holder.y; },
        onComplete: () => { introOffsetY = 0; introActive = false; },
      });

      // 3. Bottom star-orbit magic circle blooms outward smoothly
      magicCircleGroup.scale.setScalar(0.01);
      gsap.to(magicCircleGroup.scale, {
        x: 1, y: 1, z: 1,
        duration: 1.08,
        ease: 'power3.out',
      });

      // 4. All 7 floating charms emerge sequentially from inside the open book pages!
      let cIdx = 0;
      hotspotRoots.forEach(({ obj, baseX, baseY, baseZ, baseScale }, key) => {
        if (key === 'Hotspot_Gem') return;
        obj.position.set(0, 0.72, 0.12);
        obj.scale.setScalar(0.01);
        const delay = 0.16 + cIdx * 0.06;
        cIdx += 1;
        gsap.to(obj.position, {
          x: baseX,
          y: baseY,
          z: baseZ,
          duration: 0.88,
          delay,
          ease: 'power3.out',
        });
        gsap.to(obj.scale, {
          x: baseScale.x,
          y: baseScale.y,
          z: baseScale.z,
          duration: 0.74,
          delay,
          ease: 'power3.out',
        });
      });
    };
    playEntranceRef.current = playEntrance;

    // Hide scene initially while boot is playing so it NEVER flashes before entrance!
    if (!enteredRef.current) {
      rootGroup.visible = false;
      magicCircleGroup.visible = false;
    }

    loader.load(
      `/models/grimoire.glb?v=${Date.now()}`,
      (gltf) => {
        const model = gltf.scene;
        let idx = 0;
        model.traverse((node) => {
          if ((node as THREE.Mesh).isMesh) {
            node.castShadow = true;
            node.receiveShadow = true;
          }
          if (HOTSPOTS[node.name]) {
            hotspotRoots.set(node.name, {
              obj: node,
              baseX: node.position.x,
              baseY: node.position.y,
              baseZ: node.position.z,
              baseScale: node.scale.clone(),
              phase: idx * 0.9,
            });
            idx += 1;
          }
          if (node.name === 'Magic_Halo_Under') haloUnder = node;
          if (node.name === 'Mid_Turn_Page') midPage = node;
          if (node.name === 'Hotspot_StarCore') starCore = node;
          if (node.name === 'Hotspot_Projects') prismCharm = node;
          if (node.name === 'Hotspot_Friends') armillaryCharm = node;
        });
        rootGroup.add(model);

        rootGroup.updateMatrixWorld(true);
        const rootInv = new THREE.Matrix4().copy(rootGroup.matrixWorld).invert();
        const box = new THREE.Box3();
        const sphere = new THREE.Sphere();

        hotspotRoots.forEach(({ obj }, key) => {
          box.setFromObject(obj);
          if (box.isEmpty()) return;
          box.getBoundingSphere(sphere);
          const localCenter = sphere.center.clone().applyMatrix4(rootInv);
          const paddedRadius = Math.max(0.42, Math.min(0.76, sphere.radius * 1.24));
          const proxy = new THREE.Mesh(
            new THREE.SphereGeometry(paddedRadius, 14, 10),
            proxyMat
          );
          proxy.position.copy(localCenter);
          proxy.userData.hotspotKey = key;
          proxy.renderOrder = -1;
          rootGroup.add(proxy);
          hitProxies.push(proxy);
        });

        setLoaded(true);
        if (enteredRef.current) {
          playEntrance();
        } else {
          tuckForEntrance();
        }
      },
      undefined,
      () => {
        setLoaded(true);
      }
    );

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-10, -10);
    let currentHoverKey: string | null = null;
    let pendingLeaveTimer: number | null = null;
    let downX = 0;
    let downY = 0;

    const updateHover = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      // Raycast strictly against stationary invisible proxy colliders!
      const hits = hitProxies.length > 0 ? raycaster.intersectObjects(hitProxies, false) : [];
      const hitKey = hits.length > 0 ? (hits[0].object.userData.hotspotKey as string | undefined) : undefined;
      const foundKey = hitKey && HOTSPOTS[hitKey] ? hitKey : null;

      if (foundKey) {
        if (pendingLeaveTimer !== null) {
          window.clearTimeout(pendingLeaveTimer);
          pendingLeaveTimer = null;
        }
        if (currentHoverKey !== foundKey) {
          soundEngine.playHoverTick();
        }
        currentHoverKey = foundKey;
        renderer.domElement.style.cursor = 'pointer';
        setHovered({ key: foundKey, x: e.clientX - rect.left, y: e.clientY - rect.top });
      } else if (currentHoverKey !== null) {
        // Gentle hysteresis grace period avoids jitter on collider borders
        if (pendingLeaveTimer === null) {
          pendingLeaveTimer = window.setTimeout(() => {
            currentHoverKey = null;
            renderer.domElement.style.cursor = 'grab';
            setHovered(null);
            pendingLeaveTimer = null;
          }, 70);
        }
      } else {
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved > 6 || !currentHoverKey) return;
      const info = HOTSPOTS[currentHoverKey];
      if (!info) return;

      if (info.kind === 'gem') {
        onToggleDuskRef.current();
      } else if (info.kind === 'star') {
        const nextCount = wishCountRef.current + 1;
        setWishCount(nextCount);
        starBurst = 1.0;
        shockProgress = 0;
        soundEngine.playStarSparkle();
        onNotifyRef.current(`04·18 星芒 · 第 ${nextCount} 次绽放星轨光波 ✨`);
      } else if (info.route) {
        onNavRef.current(info.route);
      }
    };

    const onLeave = () => {
      if (pendingLeaveTimer !== null) {
        window.clearTimeout(pendingLeaveTimer);
        pendingLeaveTimer = null;
      }
      currentHoverKey = null;
      setHovered(null);
    };

    const onResize = () => {
      if (!mount) return;
      const w = mount.clientWidth;
      const h = Math.max(1, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    renderer.domElement.addEventListener('pointermove', updateHover);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onLeave);
    window.addEventListener('resize', onResize);

    let raf = 0;
    let t = 0;
    const animate = () => {
      if (!pausedRef.current) t += 0.014;
      controls.update();

      const dusk = duskRef.current;
      if (lastMode !== dusk) {
        applyModePalette(dusk);
        lastMode = dusk;
      }

      rootGroup.position.y = introOffsetY + Math.sin(t * 0.72) * 0.08;
      auraMat.uniforms.uTime.value = t;

      if (!pausedRef.current) {
        circleMain.rotation.z += 0.0024 + starBurst * 0.016;
        circleSub.rotation.z -= 0.0038 + starBurst * 0.022;
        comet1.group.rotation.y += 0.013 + starBurst * 0.06;
        comet2.group.rotation.y -= 0.017 + starBurst * 0.07;
        comet3.group.rotation.y += 0.022 + starBurst * 0.08;
        if (haloUnder) haloUnder.rotation.y += 0.0024;
        if (midPage) midPage.rotation.z = Math.sin(t * 0.85) * 0.045;
        if (prismCharm) prismCharm.rotation.y += 0.009;
        if (armillaryCharm) armillaryCharm.rotation.y -= 0.008;
        if (starCore) starCore.rotation.y += 0.01 + starBurst * 0.16;
      }

      if (shockProgress < 1) {
        shockProgress = Math.min(1, shockProgress + 0.018);
        shockRing.scale.setScalar(0.8 + shockProgress * 3.8);
        shockMat.opacity = (1 - shockProgress) * (dusk ? 0.85 : 0.72);
      } else {
        shockMat.opacity = 0;
      }

      if (!introActive) {
        hotspotRoots.forEach(({ obj, baseY, baseScale, phase }, key) => {
          const isHov = key === currentHoverKey;
          if (key !== 'Hotspot_Gem') {
            const bob = pausedRef.current ? 0 : Math.sin(t * 1.1 + phase) * 0.048;
            obj.position.y += (baseY + bob + (isHov ? 0.12 : 0) - obj.position.y) * 0.14;
          }
          const sMul = isHov ? 1.12 : 1.0;
          obj.scale.x += (baseScale.x * sMul - obj.scale.x) * 0.16;
          obj.scale.y += (baseScale.y * sMul - obj.scale.y) * 0.16;
          obj.scale.z += (baseScale.z * sMul - obj.scale.z) * 0.16;
        });
      }

      if (starBurst > 0.005) starBurst *= 0.96;
      sparksGold.pts.rotation.y = t * 0.07 + starBurst * 0.5;
      sparksGold.pts.position.y = Math.sin(t * 0.9) * 0.14;
      sparksBlue.pts.rotation.y = -t * 0.06 - starBurst * 0.4;
      sparksBlue.pts.position.y = Math.cos(t * 0.85) * 0.14;

      keySun.intensity += ((dusk ? 0.36 : 1.85) - keySun.intensity) * 0.05;
      fillLight.intensity += ((dusk ? 0.30 : 0.92) - fillLight.intensity) * 0.05;
      hemi.intensity += ((dusk ? 0.52 : 1.44) - hemi.intensity) * 0.05;
      magicLight.intensity += ((dusk ? 6.8 : 1.0) + starBurst * 5.0 - magicLight.intensity) * 0.08;
      haloLight.intensity += ((dusk ? 4.4 : 1.3) + starBurst * 3.5 - haloLight.intensity) * 0.08;
      starLight.intensity += ((dusk ? 4.8 : 0.85) + starBurst * 5.5 - starLight.intensity) * 0.08;

      circleMatMain.opacity += ((dusk ? 0.92 : 0.88) - circleMatMain.opacity) * 0.08;
      circleMatSub.opacity += ((dusk ? 0.68 : 0.72) - circleMatSub.opacity) * 0.08;
      auraMat.uniforms.uIntensity.value += ((dusk ? 0.34 : 0.18) + starBurst * 0.25 - auraMat.uniforms.uIntensity.value) * 0.06;
      sparksGold.mat.opacity = dusk ? 0.94 : 0.76;
      sparksBlue.mat.opacity = dusk ? 0.94 : 0.82;
      comet1.mat.uniforms.uOpacity.value = dusk ? 0.95 : 0.88;
      comet2.mat.uniforms.uOpacity.value = dusk ? 0.92 : 0.90;
      comet3.mat.uniforms.uOpacity.value = dusk ? 0.88 : 0.82;

      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      if (pendingLeaveTimer !== null) window.clearTimeout(pendingLeaveTimer);
      controls.dispose();
      proxyMat.dispose();
      hitProxies.forEach((p) => p.geometry.dispose());
      texDayMain.dispose();
      texDaySub.dispose();
      texNgtMain.dispose();
      texNgtSub.dispose();
      renderer.domElement.removeEventListener('pointermove', updateHover);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
  }, []);

  const hoveredInfo = hovered ? HOTSPOTS[hovered.key] : null;

  return (
    <div
      className={`fixed inset-0 w-screen h-dvh overflow-hidden transition-colors duration-700 ${
        warmDusk
          ? 'bg-[radial-gradient(ellipse_at_50%_42%,#3e332d_0%,#221b18_70%,#15110f_100%)]'
          : 'bg-[radial-gradient(ellipse_at_45%_32%,#fbf7ef_0%,#efe6d8_66%,#e1d5c2_100%)]'
      }`}
    >
      <div ref={mountRef} className="w-full h-full" />

      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="px-4 py-2 rounded-full bg-[var(--surface)]/90 border border-[var(--line)] text-xs font-mono-tech text-[var(--ink-muted)] shadow-sm">
            正在展开魔导书与星轨光阵…
          </div>
        </div>
      )}

      {hovered && hoveredInfo && (
        <div
          className="pointer-events-none absolute z-20 px-3.5 py-2 rounded-xl bg-[var(--surface)]/95 border border-[var(--line-strong)] shadow-lg backdrop-blur-sm"
          style={{
            left: Math.max(16, Math.min(hovered.x + 16, window.innerWidth - 208)),
            top: Math.max(82, hovered.y - 54),
          }}
        >
          <div className="text-xs font-medium text-[var(--ink)]">{hoveredInfo.label}</div>
          <div className="text-[11px] text-[var(--coral)]">{hoveredInfo.action} →</div>
        </div>
      )}

      <div
        className={`pointer-events-none absolute bottom-5 left-5 sm:left-8 px-3 py-1.5 rounded-full text-[11px] font-mono-tech border backdrop-blur-sm transition-colors duration-500 ${
          warmDusk
            ? 'bg-[#2a2320]/65 border-[#6c5c52] text-[#e8dfd2]'
            : 'bg-[#fffdf9]/75 border-[var(--line)] text-[var(--ink-muted)]'
        }`}
      >
        拖动旋转 · 滚轮缩放 · 点击浮空信物直达各模块
      </div>

      <div className="absolute bottom-5 right-5 sm:right-8 flex items-center gap-2 z-20">
        <button
          onClick={onToggleWarmDusk}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium border backdrop-blur-sm transition cursor-pointer shadow-xs ${
            warmDusk
              ? 'bg-[#c96442] border-[#c96442] text-white'
              : 'bg-[#fffdf9]/88 border-[var(--line)] text-[var(--ink)] hover:border-[var(--coral)]'
          }`}
        >
          {warmDusk ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          {warmDusk ? '晨光' : '烛光'}
        </button>
        <button
          onClick={resetCamera}
          title="重置视角"
          className={`inline-flex items-center gap-1 p-2 rounded-full text-xs border backdrop-blur-sm transition cursor-pointer shadow-xs ${
            warmDusk
              ? 'bg-[#2a2320]/75 border-[#6c5c52] text-[#f4ede2] hover:border-[#c96442]'
              : 'bg-[#fffdf9]/88 border-[var(--line)] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--sage)]'
          }`}
        >
          <RotateCw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
