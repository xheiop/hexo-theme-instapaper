'use strict';

/**
 * versioned_url('style/index.css') → /style/index.css?v=<内容 hash>
 *
 * GitHub Pages 等托管只给静态资源很短的缓存时间，而且文件名不带 hash。
 * 加上按内容计算的版本号后，主题更新时访客一定能拿到新文件。
 */

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const cache = new Map();

// hexo server 下主题文件会变，每次生成前清掉缓存
hexo.on('generateBefore', () => cache.clear());

function fileVersion (file) {
  if (!cache.has(file)) {
    let version = '';
    try {
      const content = fs.readFileSync(path.join(hexo.theme_dir, 'source', file));
      version = crypto.createHash('md5').update(content).digest('hex').slice(0, 8);
    } catch {}
    cache.set(file, version);
  }
  return cache.get(file);
}

hexo.extend.helper.register('versioned_url', function (file) {
  const url = this.url_for(file);
  const version = fileVersion(file);
  return version ? `${url}?v=${version}` : url;
});
