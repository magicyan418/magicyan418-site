import { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, RotateCcw, Tag, ZoomIn, ZoomOut } from 'lucide-react';
import { CATEGORY_COLORS, type NoteGraphData, type NoteGraphNode } from '../lib/noteGraph';

interface NoteGraphProps {
  graph: NoteGraphData;
  activeCategory: string;
  activeTag: string | null;
  focusSlug?: string | null;
  searchQuery?: string;
  compact?: boolean;
  onSelectNote: (slug: string) => void;
}

interface SimNode extends NoteGraphNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

function seededAngle(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

const CATEGORY_ANCHORS: Record<string, [number, number]> = {
  随笔: [-230, -110],
  边走边探: [-80, -20],
  折腾笔记: [120, -120],
  小玩意儿: [170, 80],
  小严同学: [20, 145],
};

export function NoteGraph({
  graph,
  activeCategory,
  activeTag,
  focusSlug = null,
  searchQuery = '',
  compact = false,
  onSelectNote,
}: NoteGraphProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hovered, setHovered] = useState<NoteGraphNode | null>(null);
  const [showLabels, setShowLabels] = useState(!compact);
  const [zoomUi, setZoomUi] = useState(1);

  const viewRef = useRef({ x: 0, y: 0, scale: compact ? 0.92 : 0.94 });
  const hoveredRef = useRef<string | null>(focusSlug);
  const dragRef = useRef<{
    mode: 'none' | 'pan' | 'node';
    node: SimNode | null;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  }>({ mode: 'none', node: null, startX: 0, startY: 0, origX: 0, origY: 0, moved: false });

  // Filter graph down to local neighborhood when `compact` + `focusSlug`
  const subGraph = useMemo(() => {
    if (!compact || !focusSlug) {
      return { nodes: graph.nodes, edges: graph.edges };
    }
    const allowed = new Set<string>([focusSlug]);
    const localEdges = graph.edges.filter((e) => {
      if (e.source === focusSlug || e.target === focusSlug) {
        allowed.add(e.source);
        allowed.add(e.target);
        return true;
      }
      return false;
    });
    const localNodes = graph.nodes.filter((n) => allowed.has(n.slug));
    // Include light edges between neighbors
    const fullLocalEdges = graph.edges.filter((e) => allowed.has(e.source) && allowed.has(e.target));
    return {
      nodes: localNodes,
      edges: fullLocalEdges.length ? fullLocalEdges : localEdges,
    };
  }, [compact, focusSlug, graph]);

  const adjacency = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const n of subGraph.nodes) map.set(n.slug, new Set());
    for (const e of subGraph.edges) {
      map.get(e.source)?.add(e.target);
      map.get(e.target)?.add(e.source);
    }
    return map;
  }, [subGraph]);

  const simNodes = useMemo<SimNode[]>(() => {
    return subGraph.nodes.map((n, i) => {
      if (compact && focusSlug) {
        if (n.slug === focusSlug) {
          return { ...n, x: 0, y: 0, vx: 0, vy: 0, r: 9.5 };
        }
        const angle = ((i) / Math.max(1, subGraph.nodes.length - 1)) * Math.PI * 2;
        return {
          ...n,
          x: Math.cos(angle) * 92,
          y: Math.sin(angle) * 68,
          vx: 0,
          vy: 0,
          r: 6.2,
        };
      }
      const anchor = CATEGORY_ANCHORS[n.category] || [0, 0];
      const ang = seededAngle(n.slug) * Math.PI * 2;
      const spread = n.isDaily ? 95 + seededAngle(n.slug + 'r') * 125 : 40 + seededAngle(n.slug + 'r') * 95;
      const r = n.isDaily
        ? 4.6 + Math.min(n.degree, 5) * 0.55
        : 6.8 + Math.min(n.degree, 7) * 0.9;
      return {
        ...n,
        x: anchor[0] + Math.cos(ang) * spread,
        y: anchor[1] + Math.sin(ang) * spread,
        vx: 0,
        vy: 0,
        r,
      };
    });
  }, [subGraph, compact, focusSlug]);

  const nodeMap = useMemo(() => new Map(simNodes.map((n) => [n.slug, n])), [simNodes]);

  useEffect(() => {
    hoveredRef.current = focusSlug;
  }, [focusSlug]);

  const matchesFilter = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (n: NoteGraphNode) => {
      const okCat = activeCategory === '全部' || n.category === activeCategory;
      const okTag = !activeTag || n.tags.some((t) => t.toLowerCase() === activeTag.toLowerCase());
      const okQ =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.excerpt.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q));
      return okCat && okTag && okQ;
    };
  }, [activeCategory, activeTag, searchQuery]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = container.clientWidth || 800;
    let height = container.clientHeight || (compact ? 250 : 560);
    let alpha = 1;

    const resize = () => {
      width = container.clientWidth || 800;
      height = container.clientHeight || (compact ? 250 : 560);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const stepPhysics = () => {
      if (alpha < 0.008) return;
      const repulsion = compact ? 1550 : 2100;
      const springLen = compact ? 92 : 76;

      // Pairwise repulsion
      for (let i = 0; i < simNodes.length; i++) {
        const a = simNodes[i];
        for (let j = i + 1; j < simNodes.length; j++) {
          const b = simNodes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const distSq = dx * dx + dy * dy + 16;
          const force = (repulsion * alpha) / distSq;
          const dist = Math.sqrt(distSq);
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          if (dragRef.current.node !== a) {
            a.vx -= fx;
            a.vy -= fy;
          }
          if (dragRef.current.node !== b) {
            b.vx += fx;
            b.vy += fy;
          }
        }
      }

      // Edge springs
      for (const e of subGraph.edges) {
        const a = nodeMap.get(e.source);
        const b = nodeMap.get(e.target);
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const targetLen = compact ? 86 : Math.max(48, springLen - Math.min(e.weight, 8) * 3.5);
        const pull = (dist - targetLen) * 0.018 * Math.min(1.8, 0.55 + e.weight * 0.14) * alpha;
        const fx = (dx / dist) * pull;
        const fy = (dy / dist) * pull;
        if (dragRef.current.node !== a) {
          a.vx += fx;
          a.vy += fy;
        }
        if (dragRef.current.node !== b) {
          b.vx -= fx;
          b.vy -= fy;
        }
      }

      // Gentle category gravity & center pull
      for (const n of simNodes) {
        if (dragRef.current.node === n) {
          n.vx = 0;
          n.vy = 0;
          continue;
        }
        if (compact && focusSlug && n.slug === focusSlug) {
          n.vx += (0 - n.x) * 0.14 * alpha;
          n.vy += (0 - n.y) * 0.14 * alpha;
        } else if (!compact) {
          const anchor = CATEGORY_ANCHORS[n.category] || [0, 0];
          n.vx += (anchor[0] - n.x) * 0.0045 * alpha;
          n.vy += (anchor[1] - n.y) * 0.0045 * alpha;
          n.vx += (0 - n.x) * 0.0018 * alpha;
          n.vy += (0 - n.y) * 0.0018 * alpha;
        } else {
          n.vx += (0 - n.x) * 0.01 * alpha;
          n.vy += (0 - n.y) * 0.01 * alpha;
        }

        n.vx *= 0.82;
        n.vy *= 0.82;
        n.x += n.vx;
        n.y += n.vy;
      }

      alpha *= 0.985;
    };

    const draw = () => {
      stepPhysics();

      ctx.clearRect(0, 0, width, height);

      // Subtle paper dot grid
      const { x: vx, y: vy, scale } = viewRef.current;
      const gridStep = 28 * scale;
      if (gridStep > 12) {
        ctx.fillStyle = 'rgba(130, 108, 86, 0.13)';
        const ox = ((width / 2 + vx) % gridStep + gridStep) % gridStep;
        const oy = ((height / 2 + vy) % gridStep + gridStep) % gridStep;
        for (let gx = ox; gx < width; gx += gridStep) {
          for (let gy = oy; gy < height; gy += gridStep) {
            ctx.fillRect(gx, gy, 1.2, 1.2);
          }
        }
      }

      ctx.save();
      ctx.translate(width / 2 + vx, height / 2 + vy);
      ctx.scale(scale, scale);

      const activeId = hoveredRef.current;
      const neighbors = activeId ? adjacency.get(activeId) || new Set<string>() : null;
      const hasExplicitFilter = activeCategory !== '全部' || !!activeTag || !!searchQuery.trim();

      // Draw edges
      for (const e of subGraph.edges) {
        const a = nodeMap.get(e.source);
        const b = nodeMap.get(e.target);
        if (!a || !b) continue;

        const isConnectedToActive = activeId ? e.source === activeId || e.target === activeId : false;
        const bothMatch = matchesFilter(a) && matchesFilter(b);

        if (activeId) {
          if (isConnectedToActive) {
            ctx.strokeStyle = 'rgba(201, 100, 66, 0.62)';
            ctx.lineWidth = compact ? 1.5 : 1.7;
          } else {
            ctx.strokeStyle = 'rgba(120, 100, 82, 0.08)';
            ctx.lineWidth = 0.8;
          }
        } else if (hasExplicitFilter) {
          ctx.strokeStyle = bothMatch
            ? 'rgba(62, 122, 130, 0.42)'
            : 'rgba(120, 100, 82, 0.06)';
          ctx.lineWidth = bothMatch ? 1.3 : 0.7;
        } else {
          ctx.strokeStyle = `rgba(126, 104, 84, ${Math.min(0.32, 0.12 + e.weight * 0.025)})`;
          ctx.lineWidth = Math.min(1.6, 0.7 + e.weight * 0.09);
        }

        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // Draw nodes
      for (const n of simNodes) {
        const matched = matchesFilter(n);
        const isSelf = activeId === n.slug;
        const isNeighbor = neighbors?.has(n.slug) ?? false;

        let alphaNode = 1;
        if (activeId) {
          alphaNode = isSelf || isNeighbor ? 1 : 0.16;
        } else if (hasExplicitFilter) {
          alphaNode = matched ? 1 : 0.15;
        }

        const drawR = isSelf ? n.r * 1.45 : isNeighbor ? n.r * 1.15 : n.r;

        ctx.save();
        ctx.globalAlpha = alphaNode;

        // Soft aura for focus / active hover
        if (isSelf || (matched && hasExplicitFilter && !n.isDaily)) {
          const glow = ctx.createRadialGradient(n.x, n.y, drawR * 0.4, n.x, n.y, drawR * 2.9);
          glow.addColorStop(0, `${n.color}44`);
          glow.addColorStop(1, `${n.color}00`);
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(n.x, n.y, drawR * 2.9, 0, Math.PI * 2);
          ctx.fill();
        }

        // Outer ring
        ctx.fillStyle = '#fbf8f3';
        ctx.beginPath();
        ctx.arc(n.x, n.y, drawR + 1.6, 0, Math.PI * 2);
        ctx.fill();

        // Core dot
        ctx.fillStyle = n.color;
        ctx.beginPath();
        ctx.arc(n.x, n.y, drawR, 0, Math.PI * 2);
        ctx.fill();

        // Crisp stroke for self
        if (isSelf) {
          ctx.strokeStyle = '#1f1b18';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(n.x, n.y, drawR + 2.4, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Label rendering
        const shouldDrawLabel =
          compact ||
          isSelf ||
          isNeighbor ||
          (showLabels &&
            matched &&
            (scale >= 1.15 || !n.isDaily || hasExplicitFilter || n.degree >= 4));

        if (shouldDrawLabel) {
          const fontSize = isSelf ? 12 : compact ? 10 : n.isDaily ? 9.5 : 10.5;
          ctx.font = `${isSelf ? '600' : '500'} ${fontSize / Math.max(0.75, Math.min(1.25, scale))}px "Noto Sans SC", system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          const text = compact && !isSelf ? n.shortTitle : isSelf ? n.title.slice(0, 16) : n.shortTitle;
          const ly = n.y + drawR + 5;
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(251, 248, 243, 0.9)';
          ctx.strokeText(text, n.x, ly);
          ctx.fillStyle = isSelf ? '#1f1b18' : 'rgba(56, 48, 41, 0.86)';
          ctx.fillText(text, n.x, ly);
        }

        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    const hitTest = (clientX: number, clientY: number): SimNode | null => {
      const rect = canvas.getBoundingClientRect();
      const { x: vx, y: vy, scale } = viewRef.current;
      const wx = (clientX - rect.left - width / 2 - vx) / scale;
      const wy = (clientY - rect.top - height / 2 - vy) / scale;

      let best: SimNode | null = null;
      let bestDist = Infinity;
      for (const n of simNodes) {
        const dx = n.x - wx;
        const dy = n.y - wy;
        const d = Math.sqrt(dx * dx + dy * dy);
        const hitR = n.r + 7 / Math.max(0.6, scale);
        if (d <= hitR && d < bestDist) {
          best = n;
          bestDist = d;
        }
      }
      return best;
    };

    const onPointerDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      const hit = hitTest(e.clientX, e.clientY);
      if (hit) {
        dragRef.current = {
          mode: 'node',
          node: hit,
          startX: e.clientX,
          startY: e.clientY,
          origX: hit.x,
          origY: hit.y,
          moved: false,
        };
        alpha = Math.max(alpha, 0.35);
      } else {
        dragRef.current = {
          mode: 'pan',
          node: null,
          startX: e.clientX,
          startY: e.clientY,
          origX: viewRef.current.x,
          origY: viewRef.current.y,
          moved: false,
        };
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (d.mode === 'node' && d.node) {
        const dx = e.clientX - d.startX;
        const dy = e.clientY - d.startY;
        if (Math.hypot(dx, dy) > 4) d.moved = true;
        d.node.x = d.origX + dx / viewRef.current.scale;
        d.node.y = d.origY + dy / viewRef.current.scale;
        alpha = Math.max(alpha, 0.25);
        return;
      }
      if (d.mode === 'pan') {
        const dx = e.clientX - d.startX;
        const dy = e.clientY - d.startY;
        if (Math.hypot(dx, dy) > 4) d.moved = true;
        viewRef.current.x = d.origX + dx;
        viewRef.current.y = d.origY + dy;
        return;
      }

      const hit = hitTest(e.clientX, e.clientY);
      canvas.style.cursor = hit ? 'pointer' : 'grab';
      const nextSlug = hit ? hit.slug : focusSlug;
      if (hoveredRef.current !== nextSlug) {
        hoveredRef.current = nextSlug;
        setHovered(hit);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const d = dragRef.current;
      if (d.mode === 'node' && d.node && !d.moved) {
        onSelectNote(d.node.slug);
      }
      dragRef.current = { mode: 'none', node: null, startX: 0, startY: 0, origX: 0, origY: 0, moved: false };
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    };

    const onPointerLeave = () => {
      if (dragRef.current.mode === 'none') {
        hoveredRef.current = focusSlug;
        setHovered(null);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (compact) return;
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 0.91;
      const next = Math.max(0.52, Math.min(2.4, viewRef.current.scale * factor));
      viewRef.current.scale = next;
      setZoomUi(Number(next.toFixed(2)));
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('wheel', onWheel);
    };
  }, [simNodes, subGraph, nodeMap, adjacency, activeCategory, activeTag, searchQuery, showLabels, compact, focusSlug, matchesFilter, onSelectNote]);

  const adjustZoom = (factor: number) => {
    const next = Math.max(0.52, Math.min(2.4, viewRef.current.scale * factor));
    viewRef.current.scale = next;
    setZoomUi(Number(next.toFixed(2)));
  };

  const resetView = () => {
    viewRef.current = { x: 0, y: 0, scale: compact ? 0.92 : 0.94 };
    setZoomUi(0.94);
  };

  return (
    <div
      ref={containerRef}
      className={`relative rounded-3xl border border-[var(--line)] bg-[#fbf8f3] overflow-hidden shadow-xs select-none ${
        compact ? 'h-[240px]' : 'h-[540px] sm:h-[600px]'
      }`}
    >
      <canvas ref={canvasRef} className="block w-full h-full touch-none" />

      {/* Category legend */}
      {!compact && (
        <div className="absolute top-4 left-4 flex flex-wrap gap-2 pointer-events-none max-w-[70%]">
          {Object.entries(CATEGORY_COLORS).map(([cat, color]) => {
            const dim = activeCategory !== '全部' && activeCategory !== cat;
            return (
              <span
                key={cat}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border border-[var(--line)] bg-[#fbf8f3]/90 backdrop-blur-xs transition ${
                  dim ? 'opacity-35' : 'opacity-100'
                }`}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                {cat}
              </span>
            );
          })}
        </div>
      )}

      {/* Controls */}
      {!compact && (
        <div className="absolute top-4 right-4 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            title="切换标题显示"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border text-[11px] font-mono-tech transition cursor-pointer backdrop-blur-xs ${
              showLabels
                ? 'bg-[var(--surface)] border-[var(--coral)] text-[var(--coral)]'
                : 'bg-[#fbf8f3]/90 border-[var(--line)] text-[var(--ink-muted)]'
            }`}
          >
            <Maximize2 className="w-3 h-3" /> 标签
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(1.18)}
            title="放大"
            className="p-1.5 rounded-full border border-[var(--line)] bg-[#fbf8f3]/90 hover:border-[var(--coral)] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(0.84)}
            title="缩小"
            className="p-1.5 rounded-full border border-[var(--line)] bg-[#fbf8f3]/90 hover:border-[var(--coral)] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={resetView}
            title="重置视角"
            className="p-1.5 rounded-full border border-[var(--line)] bg-[#fbf8f3]/90 hover:border-[var(--coral)] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Hover detail card */}
      {!compact && hovered && (
        <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:w-80 rounded-2xl border border-[var(--line-strong)] bg-[var(--surface)]/95 backdrop-blur-md p-4 shadow-lg pointer-events-none">
          <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tech mb-1.5">
            <span className="inline-flex items-center gap-1.5" style={{ color: hovered.color }}>
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: hovered.color }} />
              {hovered.category}
            </span>
            <span className="text-[var(--ink-muted)]">{hovered.date || '未标注'} · {hovered.degree} 条关联</span>
          </div>
          <div className="font-serif-ed text-lg text-[var(--ink)] leading-snug">{hovered.title}</div>
          <p className="text-xs text-[var(--ink-muted)] mt-1.5 line-clamp-2">{hovered.excerpt}</p>
          {hovered.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {hovered.tags.slice(0, 4).map((t) => (
                <span key={t} className="inline-flex items-center gap-0.5 text-[10px] font-mono-tech px-1.5 py-0.5 rounded bg-[var(--bg-soft)] text-[var(--ink-muted)]">
                  <Tag className="w-2.5 h-2.5" />{t}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bottom right hint */}
      {!compact && (
        <div className="hidden sm:flex items-center gap-2 absolute bottom-4 right-4 px-3 py-1 rounded-full bg-[#fbf8f3]/88 border border-[var(--line)] text-[11px] font-mono-tech text-[var(--ink-muted)] pointer-events-none">
          <span>滚轮缩放 ({Math.round(zoomUi * 100)}%)</span>
          <span>·</span>
          <span>拖拽节点或画布</span>
          <span>·</span>
          <span>点击阅读</span>
        </div>
      )}
    </div>
  );
}
