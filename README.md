# magicyan418. — 个人观测站

基于 **Vite + React + TypeScript + GSAP + Three.js** 构建的个人网站，包含 5 幕光棱开场动画、跨路由 3D 形态切换，以及 8 个展示方式各不相同的模块。

## 模块一览

- **`00` 首页 (`/`)**：星轨仪表盘 Hero、可拖动 Three.js 棱镜星环、引语切换与模块速览
- **`01` 项目 (`/projects`)**：非对称 Bento 视觉画册 + 蓝图清单切换 + 架构详情抽屉
- **`02` 笔记 (`/notes`)**：零卡片档案目录 + 本地 Markdown (`content/notes/*.md`) 自动加载 + 双栏阅读器与目录
- **`03` 相册 (`/gallery`)**：暗房胶片墙瀑布流 + EXIF 信息 + 全屏键盘翻页灯箱
- **`04` 动态 (`/feed`)**：单列时间流微日志 + 情绪标签 + 本地持久化“递杯茶”互动
- **`05` 友链 (`/friends`)**：互动星座连线轨道图 + 友链票据 + 一键复制交换坐标
- **`06` 关于 (`/about`)**：双栏杂志人物页 + `418` 印章 + 折线时间轴 + 关注维度星盘
- **`07` 信号 (`/signal`)**：实时频谱波形控制台 + 一键复制渠道 + HTTP 418 彩蛋 + 留言板

## 本地开发

```bash
npm install
npm run dev
```

访问 `http://localhost:5173/?boot` 可强制重播首次开场动画（也可随时点击右上角「开场」按钮）。

## 替换你的内容

1. **替换 Markdown 笔记**：直接编辑、新增或删除 `content/notes/*.md` 文件，顶部支持 YAML 头信息：
   ```markdown
   ---
   title: 文章标题
   date: 2026-12-23
   category: 工程
   readTime: 6 MIN
   excerpt: 一句话摘要
   metrics: 12ms|指标一, 100%|指标二
   ---

   ## 第一章
   正文内容……
   ```
2. **替换项目 / 相册 / 动态 / 友链 / 个人简介**：编辑 [src/data/site.ts](src/data/site.ts)。
   - 相册中给对应项加上 `imageUrl: '/gallery/photo.jpg'`（图片放到 `public/gallery/`）即可自动显示真实照片。

## 部署到 Vercel

项目已内置 [vercel.json](vercel.json) SPA 路由重写规则（直接访问 `/notes`、`/projects`、`/gallery` 等子路径刷新不会 404）：

1. 将本目录推送到 GitHub 仓库。
2. 在 Vercel 导入仓库，保持默认预设（Framework: **Vite**，Build: `npm run build`，Output: `dist`）。
3. 点击 Deploy 即可上线。
