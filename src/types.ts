export type RouteKey =
  | 'home'
  | 'projects'
  | 'notes'
  | 'gallery'
  | 'feed'
  | 'friends'
  | 'about'
  | 'signal';

export interface RouteMeta {
  key: RouteKey;
  path: string;
  num: string;
  label: string;
  mode: string;
  dim: number;
  enterStyle: 'hero' | 'blueprint' | 'ledger' | 'darkroom' | 'stream' | 'constellation' | 'magazine' | 'console';
}

export interface ProjectItem {
  id: string;
  idx: string;
  title: string;
  subtitle: string;
  category: string;
  year: string;
  status: string;
  span: string;
  stack: string[];
  metrics: [string, string][];
  summary: string;
  architecture: string;
  artType: 'layers' | 'wave' | 'orbit' | 'grid';
  repoUrl?: string;
  demoUrl?: string;
  previewImage?: string;
  stars?: number;
  forks?: number;
}

export interface NoteMetric {
  value: string;
  label: string;
}

export interface NoteHeading {
  id: string;
  text: string;
}

export interface NoteItem {
  slug: string;
  idx: string;
  title: string;
  date: string;
  category: string;
  tags: string[];
  readTime: string;
  excerpt: string;
  metrics: NoteMetric[];
  html: string;
  headings: NoteHeading[];
  raw: string;
}

export interface GalleryItem {
  id: string;
  frameNo: string;
  title: string;
  series: string;
  date: string;
  location: string;
  tags?: string[];
  camera: string;
  exif: string;
  caption: string;
  aspect: 'tall' | 'wide' | 'square';
  /** 媒体类型：默认 image；live 表示手机实况照片（静态封面 + 悬停/长按播放短视频）；video 表示独立短视频 */
  mediaType?: 'image' | 'video' | 'live';
  /** 替换为真实图片 URL（或配合 Cloudflare R2 基础域名使用 r2Key） */
  imageUrl?: string;
  /** Cloudflare R2 原图对象路径，例如 gallery/2026/10/sunset.jpg */
  r2Key?: string;
  /** 可选：卡片墙专用的高清缩略图 R2 路径（避免单步大幅缩放失真；灯箱仍展示原图） */
  thumbKey?: string;
  /** 实况照片配套短视频直链（优先转码为 H.264 .mp4，兼容全平台浏览器） */
  liveVideoUrl?: string;
  /** 实况照片配套短视频 R2 对象路径，例如 gallery/2026-12/sunset.mp4 */
  liveVideoKey?: string;
  /** 独立视频直链 */
  videoUrl?: string;
  /** 独立视频 R2 对象路径 */
  videoKey?: string;
  palette?: [string, string, string];
  motif?: 'horizon' | 'window' | 'desk' | 'ripples' | 'ridges' | 'prism';
}

export interface FeedItem {
  id: string;
  date: string;
  time: string;
  tag: '碎片' | '折腾' | '读书' | '灵感';
  content: string;
  quote?: string;
  code?: string;
  mood: string;
}

export interface FriendItem {
  id: string;
  name: string;
  handle: string;
  url: string;
  desc: string;
  tag: string;
  orbit: number; // 0..1 ring radius
  angle: number; // degrees
  color: string;
  initial: string;
}
