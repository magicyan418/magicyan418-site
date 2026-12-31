import http from 'http';
import https from 'https';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import os from 'os';
import { execFile } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE_ROOT = path.resolve(__dirname, '..', '..');
const SITE_TS_PATH = path.join(SITE_ROOT, 'src', 'data', 'site.ts');
const HTML_PATH = path.join(__dirname, 'index.html');
const PORT = Number(process.env.R2_UPLOADER_PORT || 4188);
const TEMP_DIR = path.join(os.tmpdir(), 'magicyan418-r2-uploader');

fs.mkdirSync(TEMP_DIR, { recursive: true });

// In-memory store of staged parsed uploads awaiting user metadata & upload confirmation
const staged = new Map();

function loadR2Config() {
  // 1. Optional local env overrides
  if (process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY && process.env.R2_ENDPOINT && process.env.R2_BUCKET) {
    return {
      accessKeyID: process.env.R2_ACCESS_KEY_ID,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
      endpoint: process.env.R2_ENDPOINT.replace(/\/+$/, ''),
      bucketName: process.env.R2_BUCKET,
      region: process.env.R2_REGION || 'auto',
      publicBaseUrl: (process.env.R2_PUBLIC_URL || 'https://cdn.magicyan418.com').replace(/\/+$/, ''),
      source: 'env',
    };
  }

  // 2. Read directly from PicGo's local data.json (in memory only, never logged)
  const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  const picgoPath = path.join(appData, 'picgo', 'data.json');
  if (fs.existsSync(picgoPath)) {
    const raw = JSON.parse(fs.readFileSync(picgoPath, 'utf8'));
    const s3 = raw?.picBed?.['aws-s3'];
    if (s3?.accessKeyID && s3?.secretAccessKey && s3?.endpoint && s3?.bucketName) {
      let publicBase = 'https://cdn.magicyan418.com';
      if (s3.outputURLPattern && /^https?:\/\//.test(s3.outputURLPattern)) {
        publicBase = s3.outputURLPattern.split('{')[0].replace(/\/+$/, '');
      }
      return {
        accessKeyID: s3.accessKeyID,
        secretAccessKey: s3.secretAccessKey,
        endpoint: s3.endpoint.replace(/\/+$/, ''),
        bucketName: s3.bucketName,
        region: s3.region || 'auto',
        publicBaseUrl: publicBase,
        source: 'picgo',
      };
    }
  }

  return null;
}

const sha256 = (data) => crypto.createHash('sha256').update(data).digest('hex');
const hmac = (key, data) => crypto.createHmac('sha256', key).update(data).digest();

function s3Request(cfg, method, keyPath, { query = '', body = null, contentType = '', cacheControl = '' } = {}) {
  return new Promise((resolve, reject) => {
    const ep = new URL(cfg.endpoint);
    const host = ep.host;
    const region = cfg.region || 'auto';
    const service = 's3';
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);

    const encodedKey = keyPath
      ? '/' + keyPath.split('/').map(encodeURIComponent).join('/')
      : '';
    const canonicalUri = '/' + encodeURIComponent(cfg.bucketName) + encodedKey;
    const payloadBuf = body ? (Buffer.isBuffer(body) ? body : Buffer.from(body)) : Buffer.alloc(0);
    const payloadHash = sha256(payloadBuf);

    const hdrs = {
      host,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
    };
    if (contentType) hdrs['content-type'] = contentType;

    const sortedKeys = Object.keys(hdrs).sort();
    const canonicalHeaders = sortedKeys.map((k) => `${k}:${hdrs[k]}\n`).join('');
    const signedHeaders = sortedKeys.join(';');
    const canonicalRequest = [method, canonicalUri, query, canonicalHeaders, signedHeaders, payloadHash].join('\n');
    const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
    const stringToSign = ['AWS4-HMAC-SHA256', amzDate, credentialScope, sha256(canonicalRequest)].join('\n');
    const kSigning = hmac(hmac(hmac(hmac('AWS4' + cfg.secretAccessKey, dateStamp), region), service), 'aws4_request');
    const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

    const reqHeaders = {
      Host: host,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
      Authorization: `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyID}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    };
    if (contentType) reqHeaders['Content-Type'] = contentType;
    if (cacheControl) reqHeaders['Cache-Control'] = cacheControl;
    if (payloadBuf.length > 0) reqHeaders['Content-Length'] = payloadBuf.length;

    const req = https.request(
      {
        hostname: host,
        path: canonicalUri + (query ? '?' + query : ''),
        method,
        headers: reqHeaders,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve({ status: res.statusCode || 0, body: Buffer.concat(chunks), headers: res.headers }));
      }
    );
    req.on('error', reject);
    if (payloadBuf.length > 0) req.write(payloadBuf);
    req.end();
  });
}

function checkFfmpeg() {
  return new Promise((resolve) => {
    execFile('ffmpeg', ['-version'], { timeout: 3000 }, (err) => {
      resolve(!err);
    });
  });
}

function transcodeToH264(inputPath, outputPath) {
  return new Promise((resolve, reject) => {
    execFile(
      'ffmpeg',
      [
        '-y',
        '-i',
        inputPath,
        '-c:v',
        'libx264',
        '-preset',
        'medium',
        '-crf',
        '24',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        '-c:a',
        'aac',
        '-b:a',
        '96k',
        outputPath,
      ],
      { timeout: 120000 },
      (err) => {
        if (err) reject(err);
        else resolve();
      }
    );
  });
}

function getImageDimensions(buf) {
  if (!buf || buf.length < 24) return null;
  // PNG
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  // GIF
  if (buf.subarray(0, 3).toString('ascii') === 'GIF') {
    return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
  }
  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    let orientation = 1;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) break;
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker === 0xe1 && buf.subarray(i + 4, i + 10).toString('ascii') === 'Exif\0\0') {
        const tiff = i + 10;
        if (tiff + 8 < buf.length) {
          const le = buf.subarray(tiff, tiff + 2).toString('ascii') === 'II';
          const read16 = (o) => (le ? buf.readUInt16LE(o) : buf.readUInt16BE(o));
          const read32 = (o) => (le ? buf.readUInt32LE(o) : buf.readUInt32BE(o));
          const ifd = tiff + read32(tiff + 4);
          if (ifd + 2 < buf.length) {
            const count = read16(ifd);
            for (let e = 0; e < count && ifd + 2 + (e + 1) * 12 <= buf.length; e++) {
              const entry = ifd + 2 + e * 12;
              if (read16(entry) === 0x0112) {
                orientation = read16(entry + 8);
              }
            }
          }
        }
      }
      if (marker >= 0xc0 && marker <= 0xc3) {
        let h = buf.readUInt16BE(i + 5);
        let w = buf.readUInt16BE(i + 7);
        if (orientation >= 5 && orientation <= 8) [w, h] = [h, w];
        return { width: w, height: h };
      }
      i += 2 + len;
    }
  }
  return null;
}

function aspectFromDims(dims) {
  if (!dims || !dims.width || !dims.height) return 'wide';
  const ratio = dims.width / dims.height;
  if (ratio < 0.88) return 'tall';
  if (ratio > 1.18) return 'wide';
  return 'square';
}

function parseBasicExif(buf, filename) {
  const head = buf.subarray(0, Math.min(buf.length, 131072)).toString('latin1');
  const dateMatch = head.match(/(20\d{2}):(\d{2}):(\d{2})\s+\d{2}:\d{2}:\d{2}/);
  const nameDate = filename.match(/(20\d{2})(\d{2})(\d{2})/);
  const date = dateMatch
    ? `${dateMatch[1]}.${dateMatch[2]}.${dateMatch[3]}`
    : nameDate
    ? `${nameDate[1]}.${nameDate[2]}.${nameDate[3]}`
    : new Date().toISOString().slice(0, 10).replace(/-/g, '.');

  let camera = '';
  const xiaomi = head.match(/Xiaomi\s+[A-Za-z0-9 ]{1,16}/);
  const iphone = head.match(/iPhone\s+[A-Za-z0-9 ]{1,16}/);
  const sony = head.match(/ILCE-[A-Za-z0-9]+/);
  const fuji = head.match(/X-T\d+|X100[A-Z0-9]+/);
  const ricoh = head.match(/GR\s+III[x]?/);
  if (xiaomi) camera = xiaomi[0].trim();
  else if (iphone) camera = iphone[0].trim();
  else if (sony) camera = sony[0].trim();
  else if (fuji) camera = `Fujifilm ${fuji[0].trim()}`;
  else if (ricoh) camera = `Ricoh ${ricoh[0].trim()}`;

  return { date, camera };
}

function extractMotionPhoto(buf) {
  const head = buf.subarray(0, Math.min(buf.length, 131072)).toString('latin1');
  const isMotion = /MotionPhoto="?1"?|MicroVideo="?1"?/.test(head);
  if (!isMotion) return null;

  const xmpOffset = head.match(/MicroVideoOffset="?(\d+)"?/);
  const itemLengths = [...head.matchAll(/Item:Length="?(\d+)"?/g)].map((m) => Number(m[1]));

  let mp4Start = -1;
  if (xmpOffset) {
    const candidate = buf.length - Number(xmpOffset[1]);
    if (candidate > 0 && candidate + 8 < buf.length && buf.subarray(candidate + 4, candidate + 8).toString('ascii') === 'ftyp') {
      mp4Start = candidate;
    }
  }
  if (mp4Start === -1 && itemLengths.length >= 1) {
    const candidate = buf.length - itemLengths[itemLengths.length - 1];
    if (candidate > 0 && candidate + 8 < buf.length && buf.subarray(candidate + 4, candidate + 8).toString('ascii') === 'ftyp') {
      mp4Start = candidate;
    }
  }
  if (mp4Start === -1) {
    let idx = buf.indexOf(Buffer.from('ftyp'));
    while (idx !== -1) {
      if (idx >= 4) {
        const boxSize = buf.readUInt32BE(idx - 4);
        if (boxSize >= 12 && boxSize < 64) mp4Start = idx - 4;
      }
      idx = buf.indexOf(Buffer.from('ftyp'), idx + 4);
    }
  }
  if (mp4Start <= 0) return null;

  const coverBuf = buf.subarray(0, mp4Start);
  const videoBuf = buf.subarray(mp4Start);
  const vAscii = videoBuf.subarray(0, Math.min(videoBuf.length, 200000)).toString('latin1');
  const codec = vAscii.includes('avc1') ? 'H.264' : vAscii.includes('hvc1') || vAscii.includes('hev1') ? 'HEVC' : 'MP4';
  return { coverBuf, videoBuf, codec };
}

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function jsonRes(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function updateSiteTsGallery(newItem) {
  if (!fs.existsSync(SITE_TS_PATH)) return false;
  let content = fs.readFileSync(SITE_TS_PATH, 'utf8');
  const marker = 'export const GALLERY_ITEMS: GalleryItem[] = [';
  const idx = content.indexOf(marker);
  if (idx === -1) return false;

  const insertPos = idx + marker.length;
  const lines = [
    '',
    '  {',
    `    id: ${JSON.stringify(newItem.id)},`,
    `    frameNo: ${JSON.stringify(newItem.frameNo)},`,
    `    title: ${JSON.stringify(newItem.title)},`,
    newItem.mediaType && newItem.mediaType !== 'image' ? `    mediaType: ${JSON.stringify(newItem.mediaType)},` : null,
    `    series: ${JSON.stringify(newItem.series)},`,
    `    date: ${JSON.stringify(newItem.date)},`,
    `    location: ${JSON.stringify(newItem.location)},`,
    `    tags: ${JSON.stringify(newItem.tags)},`,
    `    camera: ${JSON.stringify(newItem.camera)},`,
    `    exif: ${JSON.stringify(newItem.exif)},`,
    `    caption: ${JSON.stringify(newItem.caption)},`,
    `    aspect: ${JSON.stringify(newItem.aspect)},`,
    newItem.r2Key ? `    r2Key: ${JSON.stringify(newItem.r2Key)},` : null,
    newItem.liveVideoKey ? `    liveVideoKey: ${JSON.stringify(newItem.liveVideoKey)},` : null,
    newItem.videoKey ? `    videoKey: ${JSON.stringify(newItem.videoKey)},` : null,
    '  },',
  ]
    .filter((l) => l !== null)
    .join('\n');

  content = content.slice(0, insertPos) + lines + content.slice(insertPos);
  fs.writeFileSync(SITE_TS_PATH, content, 'utf8');
  return true;
}

const MIME_BY_EXT = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);

  try {
    if (req.method === 'GET' && url.pathname === '/') {
      const html = fs.readFileSync(HTML_PATH, 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/status') {
      const cfg = loadR2Config();
      const hasFfmpeg = await checkFfmpeg();
      jsonRes(res, 200, {
        configured: !!cfg,
        source: cfg?.source || null,
        bucket: cfg?.bucketName || null,
        publicBaseUrl: cfg?.publicBaseUrl || null,
        hasFfmpeg,
        siteTsExists: fs.existsSync(SITE_TS_PATH),
      });
      return;
    }

    if (req.method === 'GET' && url.pathname.startsWith('/api/preview/')) {
      const parts = url.pathname.split('/');
      const id = parts[3];
      const kind = parts[4]; // cover | video
      const item = staged.get(id);
      if (!item) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const filePath = kind === 'video' ? item.videoPath : item.coverPath;
      const mime = kind === 'video' ? item.videoMime || 'video/mp4' : item.coverMime || 'image/jpeg';
      if (!filePath || !fs.existsSync(filePath)) {
        res.writeHead(404);
        res.end('Missing file');
        return;
      }
      const data = fs.readFileSync(filePath);
      res.writeHead(200, { 'Content-Type': mime, 'Content-Length': data.length });
      res.end(data);
      return;
    }

    // Stage one raw file dropped in UI (detects Android Motion Photo automatically!)
    if (req.method === 'POST' && url.pathname === '/api/stage') {
      const filename = decodeURIComponent(String(req.headers['x-file-name'] || 'upload.jpg'));
      const pairId = String(req.headers['x-pair-id'] || '').trim();
      const ext = path.extname(filename).toLowerCase();
      const buf = await readRawBody(req);
      if (!buf.length) {
        jsonRes(res, 400, { error: '空文件' });
        return;
      }

      // Attaching companion video to an existing staged Live Photo
      if (pairId && staged.has(pairId) && /\.(mp4|mov|webm)$/i.test(ext)) {
        const target = staged.get(pairId);
        const videoPath = path.join(TEMP_DIR, `${pairId}${ext}`);
        fs.writeFileSync(videoPath, buf);
        target.videoPath = videoPath;
        target.videoMime = MIME_BY_EXT[ext] || 'video/mp4';
        target.videoSize = buf.length;
        target.mediaType = 'live';
        target.codec = ext === '.mov' ? 'MOV' : 'MP4';
        jsonRes(res, 200, {
          id: pairId,
          mediaType: target.mediaType,
          hasVideo: true,
          videoSize: buf.length,
          videoPreviewUrl: `/api/preview/${pairId}/video?t=${Date.now()}`,
        });
        return;
      }

      const id = crypto.randomBytes(6).toString('hex');
      const isVideo = /\.(mp4|mov|webm)$/i.test(ext);
      const exif = parseBasicExif(buf, filename);
      const baseTitle = path.basename(filename, ext).replace(/^MVIMG_\d{8}_\d{6}/, '实况照片').replace(/[_-]+/g, ' ').trim() || '未命名作品';

      if (isVideo) {
        const videoPath = path.join(TEMP_DIR, `${id}${ext}`);
        fs.writeFileSync(videoPath, buf);
        const record = {
          id,
          origName: filename,
          mediaType: 'video',
          coverPath: null,
          coverMime: null,
          coverSize: 0,
          videoPath,
          videoMime: MIME_BY_EXT[ext] || 'video/mp4',
          videoSize: buf.length,
          videoExt: ext,
          codec: ext.slice(1).toUpperCase(),
          aspect: 'wide',
          date: exif.date,
          camera: exif.camera || 'Cloudflare R2',
          suggestedTitle: baseTitle,
        };
        staged.set(id, record);
        jsonRes(res, 200, {
          id,
          origName: filename,
          mediaType: 'video',
          isMotionPhoto: false,
          hasCover: false,
          hasVideo: true,
          videoSize: buf.length,
          videoPreviewUrl: `/api/preview/${id}/video`,
          codec: record.codec,
          aspect: 'wide',
          date: record.date,
          camera: record.camera,
          suggestedTitle: record.suggestedTitle,
        });
        return;
      }

      // Check Android Motion Photo (Xiaomi / Google / etc.)
      const motion = (ext === '.jpg' || ext === '.jpeg') ? extractMotionPhoto(buf) : null;
      if (motion) {
        const coverPath = path.join(TEMP_DIR, `${id}.jpg`);
        const videoPath = path.join(TEMP_DIR, `${id}.mp4`);
        fs.writeFileSync(coverPath, motion.coverBuf);
        fs.writeFileSync(videoPath, motion.videoBuf);
        const dims = getImageDimensions(motion.coverBuf);
        const aspect = aspectFromDims(dims);
        const record = {
          id,
          origName: filename,
          mediaType: 'live',
          coverPath,
          coverMime: 'image/jpeg',
          coverSize: motion.coverBuf.length,
          coverExt: '.jpg',
          videoPath,
          videoMime: 'video/mp4',
          videoSize: motion.videoBuf.length,
          videoExt: '.mp4',
          codec: motion.codec,
          aspect,
          dims,
          date: exif.date,
          camera: exif.camera || 'Android Live Photo',
          suggestedTitle: baseTitle,
        };
        staged.set(id, record);
        jsonRes(res, 200, {
          id,
          origName: filename,
          mediaType: 'live',
          isMotionPhoto: true,
          hasCover: true,
          hasVideo: true,
          coverSize: motion.coverBuf.length,
          videoSize: motion.videoBuf.length,
          coverPreviewUrl: `/api/preview/${id}/cover`,
          videoPreviewUrl: `/api/preview/${id}/video`,
          codec: motion.codec,
          aspect,
          dims,
          date: record.date,
          camera: record.camera,
          suggestedTitle: record.suggestedTitle,
        });
        return;
      }

      // Normal image / GIF / WebP
      const coverPath = path.join(TEMP_DIR, `${id}${ext || '.jpg'}`);
      fs.writeFileSync(coverPath, buf);
      const dims = getImageDimensions(buf);
      const aspect = aspectFromDims(dims);
      const record = {
        id,
        origName: filename,
        mediaType: 'image',
        coverPath,
        coverMime: MIME_BY_EXT[ext] || 'image/jpeg',
        coverSize: buf.length,
        coverExt: ext || '.jpg',
        videoPath: null,
        videoMime: null,
        videoSize: 0,
        codec: null,
        aspect,
        dims,
        date: exif.date,
        camera: exif.camera || 'Cloudflare R2',
        suggestedTitle: baseTitle,
      };
      staged.set(id, record);
      jsonRes(res, 200, {
        id,
        origName: filename,
        mediaType: 'image',
        isMotionPhoto: false,
        hasCover: true,
        hasVideo: false,
        coverSize: buf.length,
        coverPreviewUrl: `/api/preview/${id}/cover`,
        aspect,
        dims,
        date: record.date,
        camera: record.camera,
        suggestedTitle: record.suggestedTitle,
      });
      return;
    }

    // Upload staged item to R2 + optionally append to site.ts & R2 gallery.json
    if (req.method === 'POST' && url.pathname === '/api/upload') {
      const cfg = loadR2Config();
      if (!cfg) {
        jsonRes(res, 400, { error: '未检测到 R2 凭据，请先在 PicGo 中配置 Amazon S3 (R2)。' });
        return;
      }
      const payload = JSON.parse((await readRawBody(req)).toString('utf8'));
      const item = staged.get(payload.id);
      if (!item) {
        jsonRes(res, 404, { error: '缓存文件不存在，请重新拖入。' });
        return;
      }

      const now = new Date();
      const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const slug = crypto.randomBytes(4).toString('hex');
      const folder = item.mediaType === 'live' ? `gallery/live/${ym}` : item.mediaType === 'video' ? `gallery/videos/${ym}` : `gallery/${ym}`;

      let r2Key = '';
      let liveVideoKey = '';
      let videoKey = '';
      let transcoded = false;

      if (item.coverPath && fs.existsSync(item.coverPath)) {
        const coverBuf = fs.readFileSync(item.coverPath);
        r2Key = `${folder}/${slug}${item.coverExt || '.jpg'}`;
        const r = await s3Request(cfg, 'PUT', r2Key, {
          body: coverBuf,
          contentType: item.coverMime || 'image/jpeg',
          cacheControl: 'public, max-age=31536000, immutable',
        });
        if (r.status !== 200) {
          throw new Error(`封面上传失败 HTTP ${r.status}`);
        }
      }

      if (item.videoPath && fs.existsSync(item.videoPath)) {
        let finalVideoPath = item.videoPath;
        let finalVideoExt = item.videoExt || '.mp4';
        let finalVideoMime = item.videoMime || 'video/mp4';

        if (payload.transcode && (await checkFfmpeg())) {
          const outMp4 = path.join(TEMP_DIR, `${item.id}-h264.mp4`);
          await transcodeToH264(item.videoPath, outMp4);
          finalVideoPath = outMp4;
          finalVideoExt = '.mp4';
          finalVideoMime = 'video/mp4';
          transcoded = true;
        }

        const vBuf = fs.readFileSync(finalVideoPath);
        const key = `${folder}/${slug}${finalVideoExt}`;
        const r = await s3Request(cfg, 'PUT', key, {
          body: vBuf,
          contentType: finalVideoMime,
          cacheControl: 'public, max-age=31536000, immutable',
        });
        if (r.status !== 200) {
          throw new Error(`视频上传失败 HTTP ${r.status}`);
        }
        if (item.mediaType === 'live') liveVideoKey = key;
        else videoKey = key;
      }

      const tags = String(payload.tags || '')
        .split(/[,，\s]+/)
        .map((t) => t.replace(/^#/, '').trim())
        .filter(Boolean);

      const galleryEntry = {
        id: `r2-${slug}`,
        frameNo: payload.frameNo || String(now.getDate()).padStart(2, '0') + 'A',
        title: (payload.title || item.suggestedTitle || '未命名').trim(),
        mediaType: item.mediaType,
        series: (payload.series || '日常').trim(),
        date: (payload.date || item.date).trim(),
        location: (payload.location || '').trim(),
        tags,
        camera: (payload.camera || item.camera || 'Cloudflare R2').trim(),
        exif:
          item.mediaType === 'live'
            ? `Live Photo · ${transcoded ? 'H.264 MP4' : item.codec || 'MP4'}`
            : item.mediaType === 'video'
            ? `${transcoded ? 'H.264 MP4' : item.codec || 'VIDEO'}`
            : `${(item.coverExt || '.JPG').slice(1).toUpperCase()} · ${Math.round(item.coverSize / 1024)} KB`,
        caption: (payload.caption || '').trim(),
        aspect: payload.aspect || item.aspect || 'wide',
        ...(r2Key ? { r2Key } : {}),
        ...(liveVideoKey ? { liveVideoKey } : {}),
        ...(videoKey ? { videoKey } : {}),
      };

      let updatedSiteTs = false;
      if (payload.writeSiteTs) {
        updatedSiteTs = updateSiteTsGallery(galleryEntry);
      }

      // Clean temp files
      if (item.coverPath) try { fs.unlinkSync(item.coverPath); } catch {}
      if (item.videoPath) try { fs.unlinkSync(item.videoPath); } catch {}
      staged.delete(item.id);

      jsonRes(res, 200, {
        ok: true,
        entry: galleryEntry,
        coverUrl: r2Key ? `${cfg.publicBaseUrl}/${r2Key}` : null,
        videoUrl: liveVideoKey ? `${cfg.publicBaseUrl}/${liveVideoKey}` : videoKey ? `${cfg.publicBaseUrl}/${videoKey}` : null,
        transcoded,
        updatedSiteTs,
      });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/list') {
      const cfg = loadR2Config();
      if (!cfg) {
        jsonRes(res, 400, { error: '未检测到 R2 凭据' });
        return;
      }
      const r = await s3Request(cfg, 'GET', '', { query: 'list-type=2' });
      if (r.status !== 200) {
        jsonRes(res, r.status, { error: `R2 返回 HTTP ${r.status}` });
        return;
      }
      const xml = r.body.toString('utf8');
      const objects = [];
      for (const m of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
        const key = (m[1].match(/<Key>([^<]+)<\/Key>/) || [])[1];
        const size = Number((m[1].match(/<Size>([^<]+)<\/Size>/) || [])[1] || 0);
        const lastModified = (m[1].match(/<LastModified>([^<]+)<\/LastModified>/) || [])[1] || '';
        if (key && !key.endsWith('/')) {
          objects.push({
            key,
            size,
            lastModified,
            url: `${cfg.publicBaseUrl}/${key}`,
            isVideo: /\.(mp4|mov|webm)$/i.test(key),
          });
        }
      }
      objects.sort((a, b) => (a.lastModified < b.lastModified ? 1 : -1));
      jsonRes(res, 200, { objects });
      return;
    }

    if (req.method === 'DELETE' && url.pathname === '/api/object') {
      const cfg = loadR2Config();
      if (!cfg) {
        jsonRes(res, 400, { error: '未检测到 R2 凭据' });
        return;
      }
      const key = url.searchParams.get('key');
      if (!key) {
        jsonRes(res, 400, { error: '缺少 key' });
        return;
      }
      const r = await s3Request(cfg, 'DELETE', key);
      jsonRes(res, r.status === 204 || r.status === 200 ? 200 : r.status, { ok: r.status === 204 || r.status === 200 });
      return;
    }

    jsonRes(res, 404, { error: 'Not found' });
  } catch (err) {
    jsonRes(res, 500, { error: err instanceof Error ? err.message : String(err) });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`R2_UPLOADER_READY http://127.0.0.1:${PORT}`);
});
