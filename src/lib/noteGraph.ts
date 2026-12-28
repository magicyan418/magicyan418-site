import type { NoteItem } from '../types';

export interface NoteGraphNode {
  slug: string;
  title: string;
  shortTitle: string;
  category: string;
  date: string;
  tags: string[];
  excerpt: string;
  degree: number;
  color: string;
  isDaily: boolean;
}

export interface NoteGraphEdge {
  source: string;
  target: string;
  weight: number;
  reasons: string[];
}

export interface RelatedNoteRef {
  slug: string;
  title: string;
  category: string;
  date: string;
  weight: number;
  reasons: string[];
}

export interface NoteGraphData {
  nodes: NoteGraphNode[];
  edges: NoteGraphEdge[];
  relatedBySlug: Map<string, RelatedNoteRef[]>;
  topTags: { tag: string; count: number }[];
}

export const CATEGORY_COLORS: Record<string, string> = {
  随笔: '#C96442',
  边走边探: '#3E7A82',
  折腾笔记: '#B89352',
  小玩意儿: '#5F8470',
  小严同学: '#627990',
};

const CURATED_CONCEPTS = [
  'OpenClaw',
  'Cloudflare',
  'Claude',
  'Anthropic',
  'OpenAI',
  'GPT',
  'DeepSeek',
  'Codex',
  'Cursor',
  'Nvidia',
  'NVIDIA',
  'Sora',
  'Agent',
  'Vibe Coding',
  'JavaScript',
  'RAG',
  '提示词',
  '大香蕉',
  '自媒体',
  '开源',
  '敏捷',
  '瀑布',
  '数组',
  '焦虑',
  '价值',
  '降级',
  '实习',
  '安全',
  '芯片',
  '算力',
  '量子',
  '机器人',
  'AGI',
  '微软',
  'Google',
  '小米',
  '翻唱',
  '视频',
  '海报',
  '插画',
];

function shortenTitle(title: string): string {
  const cleaned = title
    .replace(/^(AI新闻日报|大香蕉)/, (m) => (m === 'AI新闻日报' ? 'AI日报' : m))
    .replace(/[，。：、｜|].*$/, '')
    .trim();
  const base = cleaned.length >= 2 ? cleaned : title;
  return base.length > 10 ? `${base.slice(0, 10)}…` : base;
}

function extractCoreTitle(title: string): string {
  return title
    .replace(/【\d+】/g, '')
    .replace(/^\d{4}-\d{2}-\d{2}[｜|]/, '')
    .trim();
}

export function buildNoteGraph(notes: NoteItem[]): NoteGraphData {
  // Count tags
  const tagCounts = new Map<string, number>();
  for (const n of notes) {
    for (const t of n.tags) {
      const k = t.trim();
      if (!k) continue;
      tagCounts.set(k, (tagCounts.get(k) || 0) + 1);
    }
  }

  const topTags = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'))
    .slice(0, 18)
    .map(([tag, count]) => ({ tag, count }));

  // Precompute concepts and lowercase bodies
  const metaBySlug = new Map<
    string,
    {
      lowerTitle: string;
      lowerBody: string;
      tagSet: Set<string>;
      concepts: Set<string>;
      coreTitle: string;
    }
  >();

  for (const n of notes) {
    const combined = `${n.title}\n${n.tags.join(' ')}\n${n.raw.slice(0, 3000)}`;
    const lowerCombined = combined.toLowerCase();
    const concepts = new Set<string>();
    for (const c of CURATED_CONCEPTS) {
      if (lowerCombined.includes(c.toLowerCase())) {
        concepts.add(c.toLowerCase() === 'nvidia' ? 'NVIDIA' : c);
      }
    }
    metaBySlug.set(n.slug, {
      lowerTitle: n.title.toLowerCase(),
      lowerBody: n.raw.toLowerCase().slice(0, 4000),
      tagSet: new Set(n.tags.map((t) => t.toLowerCase())),
      concepts,
      coreTitle: extractCoreTitle(n.title),
    });
  }

  // Score candidate edges
  const candidatesBySlug = new Map<string, RelatedNoteRef[]>();
  const noteBySlug = new Map(notes.map((n) => [n.slug, n]));

  for (const n of notes) candidatesBySlug.set(n.slug, []);

  // Sort daily notes by date for clean sequential chain links
  const dailyNotes = notes
    .filter((n) => n.category === '小严同学' && n.date)
    .sort((a, b) => a.date.localeCompare(b.date));
  const dailyNeighborPairs = new Set<string>();
  for (let i = 0; i < dailyNotes.length - 1; i++) {
    const a = dailyNotes[i].slug;
    const b = dailyNotes[i + 1].slug;
    dailyNeighborPairs.add(a < b ? `${a}::${b}` : `${b}::${a}`);
  }

  for (let i = 0; i < notes.length; i++) {
    const a = notes[i];
    const ma = metaBySlug.get(a.slug)!;

    for (let j = i + 1; j < notes.length; j++) {
      const b = notes[j];
      const mb = metaBySlug.get(b.slug)!;

      let weight = 0;
      const reasons: string[] = [];

      // 1. Series / identical core title (e.g. 自己的价值在哪里【1】 / 【2】)
      if (ma.coreTitle.length >= 3 && ma.coreTitle === mb.coreTitle) {
        weight += 8;
        reasons.push('同系列上下篇');
      } else {
        // Explicit title mention
        const aMentionsB = mb.coreTitle.length >= 4 && mb.coreTitle !== 'AI新闻日报' && ma.lowerBody.includes(mb.coreTitle.toLowerCase());
        const bMentionsA = ma.coreTitle.length >= 4 && ma.coreTitle !== 'AI新闻日报' && mb.lowerBody.includes(ma.coreTitle.toLowerCase());
        if (aMentionsB || bMentionsA) {
          weight += 6;
          reasons.push('正文互相提及');
        }
      }

      // 2. Shared tags (downweight generic AI tag inside daily↔daily to avoid hairball)
      const sharedTags: string[] = [];
      for (const t of a.tags) {
        if (mb.tagSet.has(t.toLowerCase())) sharedTags.push(t);
      }
      const bothDaily = a.category === '小严同学' && b.category === '小严同学';
      if (sharedTags.length > 0) {
        const usableTags = bothDaily
          ? sharedTags.filter((t) => !['ai', '大模型', '行业观察'].includes(t.toLowerCase()))
          : sharedTags;
        if (usableTags.length > 0) {
          weight += Math.min(usableTags.length * 2.4, 7.2);
          reasons.push(`共同标签 ${usableTags.slice(0, 2).map((t) => `#${t}`).join(' ')}`);
        }
      }

      // 3. Shared curated concepts (especially bridging personal notes & daily AI notes!)
      const sharedConcepts: string[] = [];
      for (const c of ma.concepts) {
        if (mb.concepts.has(c)) sharedConcepts.push(c);
      }
      if (sharedConcepts.length > 0) {
        const minNeeded = bothDaily ? 3 : 2;
        if (sharedConcepts.length >= minNeeded) {
          weight += Math.min(sharedConcepts.length * 1.05, 4.2);
          reasons.push(`主题词：${sharedConcepts.slice(0, 2).join(' · ')}`);
        }
      }

      // 4. Sequential daily timeline chain
      const pairKey = a.slug < b.slug ? `${a.slug}::${b.slug}` : `${b.slug}::${a.slug}`;
      if (dailyNeighborPairs.has(pairKey)) {
        weight += 3.2;
        if (!reasons.length) reasons.push('相邻日期日报');
      }

      // 5. Same non-daily category gentle affinity
      if (!bothDaily && a.category === b.category && a.category !== '小严同学') {
        weight += 1.4;
        if (reasons.length === 0) reasons.push(`同属「${a.category}」`);
      }

      if (weight >= 2.0) {
        candidatesBySlug.get(a.slug)!.push({
          slug: b.slug,
          title: b.title,
          category: b.category,
          date: b.date,
          weight,
          reasons,
        });
        candidatesBySlug.get(b.slug)!.push({
          slug: a.slug,
          title: a.title,
          category: a.category,
          date: a.date,
          weight,
          reasons,
        });
      }
    }
  }

  // Prune to top K per node so the graph reads cleanly like a real Obsidian vault
  const edgeMap = new Map<string, NoteGraphEdge>();
  const relatedBySlug = new Map<string, RelatedNoteRef[]>();

  for (const n of notes) {
    const maxK = n.category === '小严同学' ? 3 : 5;
    const sorted = (candidatesBySlug.get(n.slug) || [])
      .sort((a, b) => b.weight - a.weight || (a.date < b.date ? 1 : -1))
      .slice(0, 6);
    relatedBySlug.set(n.slug, sorted);

    for (const ref of sorted.slice(0, maxK)) {
      const key = n.slug < ref.slug ? `${n.slug}::${ref.slug}` : `${ref.slug}::${n.slug}`;
      const existing = edgeMap.get(key);
      if (!existing || ref.weight > existing.weight) {
        edgeMap.set(key, {
          source: n.slug < ref.slug ? n.slug : ref.slug,
          target: n.slug < ref.slug ? ref.slug : n.slug,
          weight: ref.weight,
          reasons: ref.reasons,
        });
      }
    }
  }

  const edges = Array.from(edgeMap.values());
  const degreeMap = new Map<string, number>();
  for (const e of edges) {
    degreeMap.set(e.source, (degreeMap.get(e.source) || 0) + 1);
    degreeMap.set(e.target, (degreeMap.get(e.target) || 0) + 1);
  }

  const nodes: NoteGraphNode[] = notes.map((n) => ({
    slug: n.slug,
    title: n.title,
    shortTitle: n.category === '小严同学' && n.date ? `${n.date.slice(5)}` : shortenTitle(n.title),
    category: n.category,
    date: n.date,
    tags: n.tags,
    excerpt: n.excerpt,
    degree: degreeMap.get(n.slug) || 0,
    color: CATEGORY_COLORS[n.category] || '#8C7A68',
    isDaily: n.category === '小严同学',
  }));

  // Ensure every related ref uses canonical note info
  for (const [slug, refs] of relatedBySlug.entries()) {
    relatedBySlug.set(
      slug,
      refs.filter((r) => noteBySlug.has(r.slug))
    );
  }

  return { nodes, edges, relatedBySlug, topTags };
}
