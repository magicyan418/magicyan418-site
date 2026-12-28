import { marked } from 'marked';
import DOMPurify from 'dompurify';
import type { NoteHeading, NoteItem, NoteMetric } from '../types';

const rawModules = import.meta.glob('../../content/notes/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const CATEGORY_ORDER = ['随笔', '边走边探', '折腾笔记', '小玩意儿', '小严同学'];

const CATEGORY_SLUG_PREFIX: Record<string, string> = {
  随笔: 'essay',
  边走边探: 'explore',
  折腾笔记: 'tinker',
  小玩意儿: 'toy',
  小严同学: 'daily',
};

export const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  全部: '收录自 Quartz 本地知识库的随笔、技术探索、折腾记录与每日 AI 观察。',
  随笔: '「我的世界，偶尔需要安静地停留片刻。」—— 纯手敲，不做 AI 润色。',
  边走边探: '「探索是一段没有明确终点的旅程。」—— 技术思考与长文记录。',
  折腾笔记: '「做技术并不是为了完美，而是为了找到更好的答案。」',
  小玩意儿: '「工具，除了帮助工作，也能带来一些生活的小乐趣。」',
  小严同学: '由 AI 助理「小严同学」主理的每日科技与 AI 观察专栏。',
};

interface ParsedFrontmatter {
  meta: Record<string, string>;
  tags: string[];
  body: string;
}

function unquote(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function parseFrontmatter(raw: string): ParsedFrontmatter {
  const normalized = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { meta: {}, tags: [], body: normalized.trim() };
  }
  const end = normalized.indexOf('\n---\n', 4);
  if (end === -1) {
    return { meta: {}, tags: [], body: normalized.trim() };
  }

  const headerBlock = normalized.slice(4, end);
  const body = normalized.slice(end + 5).trim();
  const meta: Record<string, string> = {};
  const tags: string[] = [];

  const lines = headerBlock.split('\n');
  let activeListKey: string | null = null;

  for (const rawLine of lines) {
    if (!rawLine.trim()) continue;

    // Multi-line YAML list item
    const listMatch = rawLine.match(/^\s+-\s+(.*)$/);
    if (listMatch && activeListKey === 'tags') {
      const tag = unquote(listMatch[1]);
      if (tag) tags.push(tag);
      continue;
    }

    activeListKey = null;
    const colonIdx = rawLine.indexOf(':');
    if (colonIdx === -1) continue;

    const key = rawLine.slice(0, colonIdx).trim();
    const rest = rawLine.slice(colonIdx + 1).trim();
    if (!key) continue;

    if (key === 'tags') {
      if (!rest) {
        activeListKey = 'tags';
      } else if (rest.startsWith('[') && rest.endsWith(']')) {
        rest
          .slice(1, -1)
          .split(',')
          .map((item) => unquote(item))
          .filter(Boolean)
          .forEach((tag) => tags.push(tag));
      } else {
        const single = unquote(rest);
        if (single) tags.push(single);
      }
      continue;
    }

    meta[key] = unquote(rest);
  }

  return { meta, tags: Array.from(new Set(tags)), body };
}

function parseMetrics(raw?: string): NoteMetric[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((pair) => {
      const [value, label] = pair.split('|').map((s) => s.trim());
      return { value: value || '-', label: label || '' };
    })
    .filter((item) => item.label || item.value !== '-')
    .slice(0, 4);
}

function normalizeDate(raw?: string, fallbackFilename?: string): string {
  const tryParse = (str?: string): string => {
    if (!str) return '';
    const m = str.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (!m) return '';
    const [, y, mo, d] = m;
    return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
  };

  return tryParse(raw) || tryParse(fallbackFilename);
}

function parsePathInfo(filePath: string): { category: string; filename: string; relPath: string } {
  const normalized = filePath.replace(/\\/g, '/');
  const marker = 'content/notes/';
  const idx = normalized.indexOf(marker);
  const relPath = idx >= 0 ? normalized.slice(idx + marker.length) : normalized;
  const parts = relPath.split('/');
  const filename = parts.pop() ?? relPath;
  const category = parts.length > 0 ? parts[0] : '随笔';
  return { category, filename, relPath };
}

function titleFromFilename(filename: string): string {
  return filename
    .replace(/\.md$/i, '')
    .replace(/^\d{4}-\d{2}-\d{2}[｜|_-]\s*/, '')
    .trim();
}

function hashString(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0').slice(0, 6);
}

function slugForNote(category: string, date: string, relPath: string): string {
  const prefix = CATEGORY_SLUG_PREFIX[category] || 'note';
  if (category === '小严同学' && date) {
    return `${prefix}-${date}`;
  }
  return `${prefix}-${hashString(relPath)}`;
}

function estimateReadTime(text: string): string {
  const cnChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
  const enWords = text
    .replace(/[\u4e00-\u9fa5]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  const minutes = Math.max(1, Math.round(cnChars / 320 + enWords / 200));
  return `${minutes} MIN`;
}

function buildExcerpt(markdown: string): string {
  const stripped = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#{1,6}\s+.*$/gm, ' ')
    .replace(/^\s*>\s*\[![A-Za-z]+\].*$/gm, ' ')
    .replace(/==([^=\n]+)==/g, '$1')
    .replace(/[*_`>#|~-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!stripped) return '点击阅读完整内容。';
  return stripped.length > 88 ? `${stripped.slice(0, 88)}…` : stripped;
}

function rewriteImageSrc(src: string): string {
  const cleaned = src.trim();
  if (/^(https?:|data:|\/)/i.test(cleaned)) return cleaned;
  if (cleaned.startsWith('../images/')) {
    return `/notes-images/${cleaned.slice('../images/'.length)}`;
  }
  if (cleaned.startsWith('./images/')) {
    return `/notes-images/${cleaned.slice('./images/'.length)}`;
  }
  if (cleaned.startsWith('images/')) {
    return `/notes-images/${cleaned.slice('images/'.length)}`;
  }
  // Bare image filename like `瀑布模型vs敏捷开发.webp`
  if (!cleaned.includes('/') && /\.(png|jpe?g|webp|gif|svg)$/i.test(cleaned)) {
    return `/notes-images/${cleaned}`;
  }
  return cleaned;
}

function preprocessMarkdown(markdown: string, title: string): string {
  const normalized = markdown.replace(/\r\n/g, '\n');

  // Remove duplicate leading H1 when it matches the rendered article title
  const lines = normalized.split('\n');
  let startIdx = 0;
  while (startIdx < lines.length && !lines[startIdx].trim()) startIdx++;
  if (startIdx < lines.length) {
    const h1Match = lines[startIdx].match(/^#\s+(.+)$/);
    if (h1Match && h1Match[1].trim() === title.trim()) {
      lines.splice(startIdx, 1);
    }
  }

  // Transform non-code segments only
  const out: string[] = [];
  let inFence = false;
  let fenceChar = '';

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    const fenceMatch = line.match(/^\s*(```+|~~~+)/);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      if (!inFence) {
        inFence = true;
        fenceChar = marker;
      } else if (marker === fenceChar) {
        inFence = false;
        fenceChar = '';
      }
      out.push(line);
      continue;
    }

    if (inFence) {
      out.push(line);
      continue;
    }

    // Transform Obsidian callout lines like `> [!note] Optional title`
    const calloutMatch = line.match(/^>\s*\[!([A-Za-z]+)\]\s*(.*)$/);
    if (calloutMatch) {
      const kind = calloutMatch[1].toUpperCase();
      const customTitle = calloutMatch[2].trim();
      const bodyLines: string[] = [];
      while (i + 1 < lines.length && /^>\s?/.test(lines[i + 1])) {
        i++;
        bodyLines.push(lines[i].replace(/^>\s?/, ''));
      }
      const label = customTitle ? `${kind} · ${customTitle}` : kind;
      out.push(`<div class="md-callout"><div class="md-callout-label">${label}</div>`);
      out.push('');
      out.push(...bodyLines);
      out.push('');
      out.push('</div>');
      continue;
    }

    // Rewrite HTML <img src="..."> paths
    line = line.replace(/(<img\b[^>]*?\bsrc=["'])([^"']+)(["'])/gi, (_m, pre, src, post) => {
      return `${pre}${rewriteImageSrc(src)}${post}`;
    });

    // Rewrite Markdown image paths ![alt](src)
    line = line.replace(/(!\[[^\]]*\]\()([^)\s]+)((?:\s+"[^"]*")?\))/g, (_m, pre, src, post) => {
      return `${pre}${rewriteImageSrc(src)}${post}`;
    });

    // Convert Obsidian ==highlight== and CJK-safe **bold** outside inline backticks
    // (CommonMark treats `**词（x）**和**y**` as broken flanking delimiters in Chinese prose.)
    const segments = line.split(/(`[^`]*`)/g);
    line = segments
      .map((seg, idx) =>
        idx % 2 === 1
          ? seg
          : seg
              .replace(/==([^=\n]+)==/g, '<mark>$1</mark>')
              .replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>')
      )
      .join('');

    out.push(line);
  }

  return out.join('\n').trim();
}

function renderAndExtractHeadings(markdown: string, title: string): { html: string; headings: NoteHeading[] } {
  const prepared = preprocessMarkdown(markdown, title);
  const rawHtml = marked.parse(prepared, { async: false, gfm: true, breaks: false }) as string;
  const cleanHtml = DOMPurify.sanitize(rawHtml, {
    ADD_TAGS: ['mark'],
    ADD_ATTR: ['target', 'rel', 'loading', 'decoding', 'width', 'height', 'class', 'id'],
  });

  if (typeof DOMParser === 'undefined') {
    return { html: cleanHtml, headings: [] };
  }

  const doc = new DOMParser().parseFromString(cleanHtml, 'text/html');
  const headings: NoteHeading[] = [];

  let targets = doc.querySelectorAll('h2');
  if (targets.length === 0) {
    targets = doc.querySelectorAll('h3');
  }
  targets.forEach((el, idx) => {
    const id = `sec-${idx + 1}`;
    el.setAttribute('id', id);
    headings.push({ id, text: el.textContent?.trim() || `第 ${idx + 1} 节` });
  });

  doc.querySelectorAll('img').forEach((img) => {
    img.setAttribute('loading', 'lazy');
    img.setAttribute('decoding', 'async');
  });

  doc.querySelectorAll('a').forEach((a) => {
    const href = a.getAttribute('href') || '';
    if (/^https?:\/\//i.test(href)) {
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
    }
  });

  return { html: doc.body.innerHTML, headings };
}

let cachedNotes: NoteItem[] | null = null;

export function getAllNotes(): NoteItem[] {
  if (cachedNotes) return cachedNotes;

  const list = Object.entries(rawModules)
    .map(([filePath, raw]) => {
      const { category: folderCategory, filename, relPath } = parsePathInfo(filePath);
      if (filename.toLowerCase() === 'index.md') return null;

      const { meta, tags, body } = parseFrontmatter(raw);
      if (meta.draft === 'true' || meta.publish === 'false') return null;

      const category = meta.category || folderCategory;
      const date = normalizeDate(meta.date, filename);
      const title = meta.title || titleFromFilename(filename);
      const slug = slugForNote(category, date, relPath);
      const { html, headings } = renderAndExtractHeadings(body, title);

      return {
        slug,
        idx: '00',
        title,
        date,
        category,
        tags,
        readTime: meta.readTime || estimateReadTime(body),
        excerpt: meta.excerpt || meta.description || buildExcerpt(body),
        metrics: parseMetrics(meta.metrics),
        html,
        headings,
        raw: body,
      } satisfies NoteItem;
    })
    .filter((item): item is NoteItem => item !== null)
    .sort((a, b) => {
      if (a.date && b.date && a.date !== b.date) return a.date < b.date ? 1 : -1;
      if (a.date && !b.date) return -1;
      if (!a.date && b.date) return 1;
      return a.title.localeCompare(b.title, 'zh-CN');
    })
    .map((item, i) => ({ ...item, idx: String(i + 1).padStart(2, '0') }));

  cachedNotes = list;
  return list;
}

export function getNoteCategories(notes: NoteItem[]): string[] {
  const present = new Set(notes.map((n) => n.category));
  const ordered = CATEGORY_ORDER.filter((c) => present.has(c));
  const extras = Array.from(present).filter((c) => !CATEGORY_ORDER.includes(c));
  return ['全部', ...ordered, ...extras];
}
