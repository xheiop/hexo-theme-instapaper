'use strict';

/**
 * 生成时给正文图片补上 width / height，图片加载前浏览器就能按真实比例留出位置，
 * 加载完成时页面不会跳动（CLS），原生懒加载也能按真实位置判断。
 *
 * 启用：主题配置 image_size.enable: true
 * - 远程图片只读取文件头（流式读取，拿到尺寸就断开），本地图片读 source 目录下的文件
 * - 结果缓存在博客根目录的 image-sizes.json，建议提交到仓库，CI 只需要请求新增的图片
 * - 已经写了 width 的图片不处理
 */

const fs = require('node:fs');
const path = require('node:path');

const CACHE_FILE = 'image-sizes.json';
const MAX_BYTES = 4 * 1024 * 1024; // 读到这么多还没解析出尺寸就放弃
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

async function readSize (src) {
  if (/^https?:\/\//i.test(src)) {
    let { result, partial } = await readRemote(src, true);
    // Range 只给了前 128KB 但还没解析出来（EXIF 很大），不带 Range 再读一次
    if (result === null && partial) ({ result } = await readRemote(src, false));
    return result || null;
  }
  // 站内绝对路径：/images/a.jpg → source/images/a.jpg
  const root = hexo.config.root || '/';
  if (!src.startsWith(root)) return null;
  const file = path.join(hexo.source_dir, decodeURIComponent(src.slice(root.length)));
  if (!fs.existsSync(file)) return null;
  const fd = fs.openSync(file, 'r');
  try {
    const buf = Buffer.alloc(Math.min(fs.fstatSync(fd).size, MAX_BYTES));
    fs.readSync(fd, buf, 0, buf.length, 0);
    return parseImage(buf) || null;
  } finally {
    fs.closeSync(fd);
  }
}

const decodeEntities = (s) =>
  s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

function normalizeSrc (src) {
  if (!src) return '';
  const value = decodeEntities(src.trim());
  if (value.startsWith('//')) return `https:${value}`;
  if (/^(https?:)?\/\//i.test(value) || value.startsWith('/')) return value;
  return ''; // 相对路径（post_asset_folder 等）暂不处理
}

const pending = new Map();
function ensureSize (src) {
  const key = normalizeSrc(src);
  if (!key) return Promise.resolve();
  const store = loadCache();
  if (store[key]) return Promise.resolve();
  if (!pending.has(key)) {
    pending.set(
      key,
      limit(() => readSize(key))
        .then((size) => {
          if (size && size.width && size.height) {
            store[key] = { width: size.width, height: size.height };
            dirty = true;
          } else {
            hexo.log.warn(`[instapaper] 读取不到图片尺寸：${key}`);
          }
        })
        .catch((err) => hexo.log.warn(`[instapaper] 读取图片尺寸失败：${key}（${err.message}）`))
        .finally(() => pending.delete(key)),
    );
  }
  return pending.get(key);
}

function lookup (src) {
  const key = normalizeSrc(src);
  return (key && loadCache()[key]) || null;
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
  const sources = new Set();
  for (const tag of data.content.match(IMG_RE) || []) {
    if (!hasWidth(tag)) sources.add(srcOf(tag));
  }
  if (data.featured_image) sources.add(data.featured_image);
  await Promise.all([...sources].map(ensureSize));

  data.content = data.content.replace(IMG_RE, (tag) => {
    if (hasWidth(tag)) return tag;
    const size = lookup(srcOf(tag));
    return size ? tag.replace(/^<img\b/i, `<img width="${size.width}" height="${size.height}"`) : tag;
  });
  saveCache();
  return data;
});

// 模板里用：image_size(page.featured_image) → { width, height } | null
hexo.extend.helper.register('image_size', function (src) {
  return settings().enable ? lookup(src) : null;
});
