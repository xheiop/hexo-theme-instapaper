'use strict';

/**
 * 生成时给正文图片补上 width / height，图片加载前浏览器就能按真实比例留出位置，
 * 加载完成时页面不会跳动（CLS），原生懒加载也能按真实位置判断。
 *
 * 启用：主题配置 image_size.enable: true
 * - 远程图片只读取文件头（流式读取，拿到尺寸就断开），结果缓存在博客根目录的 image-sizes.json，
 *   建议提交到仓库，CI 只需要请求新增的图片
 * - 站内图片读本地文件：source 目录下的文件，或文章资源文件夹（post_asset_folder）里的文件。
 *   每次生成都重新读文件头，不写进缓存，替换同名图片后尺寸不会过期
 * - 相对路径按浏览器的规则相对于页面地址解析
 * - 已经写了 width 的图片不处理
 */

const fs = require('node:fs');
const path = require('node:path');

const CACHE_FILE = 'image-sizes.json';
const MAX_BYTES = 4 * 1024 * 1024; // 读到这么多还没解析出尺寸就放弃
const HEAD_BYTES = 128 * 1024; // 本地文件先读这么多，通常够解析出尺寸
const TIMEOUT = 15000;
const CONCURRENCY = 8;

const settings = () => (hexo.theme.config && hexo.theme.config.image_size) || {};

// ---------- 缓存 ----------
let cache = null;
let dirty = false;

function cachePath () {
  return path.join(hexo.base_dir, settings().cache_file || CACHE_FILE);
}

function loadCache () {
  if (cache) return cache;
  try {
    cache = JSON.parse(fs.readFileSync(cachePath(), 'utf8'));
  } catch {
    cache = {};
  }
  return cache;
}

function saveCache () {
  if (!dirty) return;
  const sorted = Object.fromEntries(Object.entries(cache).sort(([a], [b]) => (a < b ? -1 : 1)));
  fs.writeFileSync(cachePath(), JSON.stringify(sorted, null, 2) + '\n');
  dirty = false;
}

// ---------- 解析图片头 ----------
// 返回 { width, height }；数据不够返回 null；格式不支持返回 false

function jpegOrientation (buf, start, end) {
  // APP1: "Exif\0\0" + TIFF 头 + IFD0，找 0x0112 Orientation
  if (buf.toString('latin1', start, start + 6) !== 'Exif\0\0') return 1;
  const tiff = start + 6;
  if (tiff + 8 > end) return 1;
  const le = buf.toString('latin1', tiff, tiff + 2) === 'II';
  const u16 = (o) => (le ? buf.readUInt16LE(o) : buf.readUInt16BE(o));
  const u32 = (o) => (le ? buf.readUInt32LE(o) : buf.readUInt32BE(o));
  const ifd = tiff + u32(tiff + 4);
  if (ifd + 2 > end) return 1;
  const count = u16(ifd);
  for (let i = 0; i < count; i++) {
    const entry = ifd + 2 + i * 12;
    if (entry + 12 > end) break;
    if (u16(entry) === 0x0112) return u16(entry + 8);
  }
  return 1;
}

function parseJpeg (buf) {
  let offset = 2;
  let orientation = 1;
  while (true) {
    if (offset + 4 > buf.length) return null;
    if (buf[offset] !== 0xff) return false;
    const marker = buf[offset + 1];
    if (marker === 0xff) {
      offset += 1; // 填充字节
      continue;
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    const length = buf.readUInt16BE(offset + 2);
    const isSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isSof) {
      if (offset + 9 > buf.length) return null;
      const height = buf.readUInt16BE(offset + 5);
      const width = buf.readUInt16BE(offset + 7);
      // EXIF 方向 5～8 表示旋转 90°，浏览器按旋转后的尺寸显示
      return orientation >= 5 && orientation <= 8 ? { width: height, height: width } : { width, height };
    }
    if (marker === 0xe1) {
      if (offset + 2 + length > buf.length) return null;
      orientation = jpegOrientation(buf, offset + 4, offset + 2 + length);
    }
    offset += 2 + length;
  }
}

function parseImage (buf) {
  if (buf.length < 4) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8) return parseJpeg(buf);
  if (buf.readUInt32BE(0) === 0x89504e47) {
    if (buf.length < 24) return null;
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf.toString('latin1', 0, 4) === 'GIF8') {
    if (buf.length < 10) return null;
    return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
  }
  if (buf.toString('latin1', 0, 4) === 'RIFF') {
    if (buf.length < 30) return null;
    if (buf.toString('latin1', 8, 12) !== 'WEBP') return false;
    const chunk = buf.toString('latin1', 12, 16);
    if (chunk === 'VP8 ') {
      return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    }
    if (chunk === 'VP8L') {
      const b = buf.subarray(21, 25);
      return {
        width: 1 + (((b[1] & 0x3f) << 8) | b[0]),
        height: 1 + (((b[3] & 0x0f) << 10) | (b[2] << 2) | ((b[1] & 0xc0) >> 6)),
      };
    }
    if (chunk === 'VP8X') {
      return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
    }
    return false;
  }
  return false;
}

// ---------- 读取 ----------
let running = 0;
const queue = [];
function limit (task) {
  return new Promise((resolve, reject) => {
    const run = () => {
      running++;
      task().then(resolve, reject).finally(() => {
        running--;
        if (queue.length) queue.shift()();
      });
    };
    if (running < CONCURRENCY) run();
    else queue.push(run);
  });
}

async function readRemote (url, range) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: range ? { Range: 'bytes=0-131071' } : {},
    });
    if (!res.ok || !res.body) return { result: false };
    const reader = res.body.getReader();
    const chunks = [];
    let total = 0;
    let result = null;
    while (result === null && total < MAX_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      total += value.length;
      result = parseImage(Buffer.concat(chunks));
    }
    reader.cancel().catch(() => {});
    return { result, partial: res.status === 206 };
  } finally {
    clearTimeout(timer);
  }
}

async function readRemoteSize (url) {
  let { result, partial } = await readRemote(url, true);
  // Range 只给了前 128KB 但还没解析出来（EXIF 很大），不带 Range 再读一次
  if (result === null && partial) ({ result } = await readRemote(url, false));
  return result || null;
}

function readLocalSize (file) {
  const fd = fs.openSync(file, 'r');
  try {
    const size = Math.min(fs.fstatSync(fd).size, MAX_BYTES);
    let length = Math.min(size, HEAD_BYTES);
    while (true) {
      const buf = Buffer.alloc(length);
      const read = fs.readSync(fd, buf, 0, length, 0);
      const result = parseImage(buf.subarray(0, read));
      // 文件头里的 EXIF 很大时，再把整个文件（最多 MAX_BYTES）读进来
      if (result !== null || length >= size) return result || null;
      length = size;
    }
  } finally {
    fs.closeSync(fd);
  }
}

// ---------- 解析地址 ----------
const decodeEntities = (s) =>
  s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const encodePath = (p) => p.split('/').map(encodeURIComponent).join('/');

/**
 * 把 src 转成查尺寸用的 key：
 * - 远程图片 { remote: 完整 URL }
 * - 站内图片 { local: 去掉 root、解码后的路径 }，和 PostAsset.path 是同一种格式
 * 正文图片的 src 是浏览器实际请求的地址，相对路径相对于页面地址（base）解析
 */
function resolveSrc (src, base = '') {
  if (!src) return null;
  const value = decodeEntities(String(src).trim());
  if (value.startsWith('//')) return { remote: `https:${value}` };
  if (/^https?:\/\//i.test(value)) return { remote: value };
  if (!value || value.startsWith('#') || /^[a-z][a-z\d+.-]*:/i.test(value)) return null; // data: 等
  const root = hexo.config.root || '/';
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(value, `http://localhost${encodePath(root + base)}`).pathname);
  } catch {
    return null;
  }
  return pathname.startsWith(root) ? { local: pathname.slice(root.length) } : null;
}

// 头图等 front-matter 里的路径：模板用 url_for 输出，url_for 除了外链都会在前面拼上 root，
// 例如 root 为 /blog/ 时 /images/a.jpg → /blog/images/a.jpg
function resolveSitePath (src) {
  const value = src ? String(src).trim() : '';
  return resolveSrc(/^(#|\/\/|https?:)/i.test(value) ? value : value.replace(/^\/+/, ''));
}

// 文章资源文件夹：线上路径 → 本地文件。每次生成时重建，文章改名、改 permalink 后不会对不上
let assetFiles = null;
function postAssetFile (urlPath) {
  if (!assetFiles) {
    assetFiles = new Map();
    for (const asset of hexo.model('PostAsset').toArray()) {
      const assetPath = asset.path;
      if (assetPath) assetFiles.set(assetPath, asset.source);
    }
  }
  return assetFiles.get(urlPath) || null;
}

function localFile (urlPath) {
  const file = path.join(hexo.source_dir, urlPath);
  if (fs.existsSync(file) && fs.statSync(file).isFile()) return file;
  return postAssetFile(urlPath);
}

// ---------- 查尺寸 ----------
// 站内图片只在本次生成内记住结果，不写进缓存文件
const localSizes = new Map();
hexo.on('generateBefore', () => {
  assetFiles = null;
  localSizes.clear();
});

function localSize (urlPath) {
  if (localSizes.has(urlPath)) return localSizes.get(urlPath);
  const label = (hexo.config.root || '/') + urlPath;
  let size = null;
  try {
    const file = localFile(urlPath);
    const result = file && readLocalSize(file);
    if (result && result.width && result.height) size = { width: result.width, height: result.height };
    else hexo.log.warn(`[instapaper] 读取不到图片尺寸：${label}`);
  } catch (err) {
    hexo.log.warn(`[instapaper] 读取图片尺寸失败：${label}（${err.message}）`);
  }
  localSizes.set(urlPath, size);
  return size;
}

const pending = new Map();
function ensureRemote (url) {
  const store = loadCache();
  if (store[url]) return Promise.resolve();
  if (!pending.has(url)) {
    pending.set(
      url,
      limit(() => readRemoteSize(url))
        .then((size) => {
          if (size && size.width && size.height) {
            store[url] = { width: size.width, height: size.height };
            dirty = true;
          } else {
            hexo.log.warn(`[instapaper] 读取不到图片尺寸：${url}`);
          }
        })
        .catch((err) => hexo.log.warn(`[instapaper] 读取图片尺寸失败：${url}（${err.message}）`))
        .finally(() => pending.delete(url)),
    );
  }
  return pending.get(url);
}

function ensureSize (key) {
  if (!key) return undefined;
  if (key.remote) return ensureRemote(key.remote);
  localSize(key.local);
  return undefined;
}

function lookup (key) {
  if (!key) return null;
  return key.remote ? loadCache()[key.remote] || null : localSize(key.local);
}

// ---------- 接入 Hexo ----------
const IMG_RE = /<img\b[^>]*>/gi;
const srcOf = (tag) => {
  const match = tag.match(/\ssrc\s*=\s*(["'])(.*?)\1/i);
  return match ? match[2] : '';
};
const hasWidth = (tag) => /\swidth\s*=/i.test(tag);

hexo.extend.filter.register('after_post_render', async function (data) {
  if (!settings().enable) return data;
  // 正文里的相对路径相对于页面地址（文章是 permalink，独立页面是它的 path）
  const keyOf = (tag) => resolveSrc(srcOf(tag), data.path || '');
  const keys = [];
  for (const tag of data.content.match(IMG_RE) || []) {
    if (!hasWidth(tag)) keys.push(keyOf(tag));
  }
  if (data.featured_image) keys.push(resolveSitePath(data.featured_image));
  await Promise.all(keys.map(ensureSize));

  data.content = data.content.replace(IMG_RE, (tag) => {
    if (hasWidth(tag)) return tag;
    const size = lookup(keyOf(tag));
    return size ? tag.replace(/^<img\b/i, `<img width="${size.width}" height="${size.height}"`) : tag;
  });
  saveCache();
  return data;
});

// 模板里用：image_size(page.featured_image) → { width, height } | null
// 参数和传给 url_for 的值一样
hexo.extend.helper.register('image_size', function (src) {
  return settings().enable ? lookup(resolveSitePath(src)) : null;
});
