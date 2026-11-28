'use strict';

/**
 * 主题内置的 Shiki 代码高亮。
 *
 * 启用方式：在博客目录安装 shiki（npm install shiki），并在站点 _config.yml 中设置
 *   syntax_highlighter: shiki
 *
 * 输出同时带浅色/深色两套配色（CSS 变量 --shiki-light / --shiki-dark），
 * 主题样式按当前深浅色模式取值，切换时不需要重新加载样式表。
 */

const { createRequire } = require('node:module');

// github-light 的关键字、字符串颜色在浅灰背景上对比度不到 4.5，默认用 GitHub 新版配色
const DEFAULT_THEMES = { light: 'github-light-default', dark: 'github-dark-dimmed' };
const PLAIN_LANGS = new Set(['', 'text', 'plain', 'plaintext', 'txt']);
// highlight.js 认识、Shiki 没有内置的别名
const EXTRA_ALIASES = { golang: 'go' };

let state = null;

function init () {
  const shiki = require('shiki');
  const { createJavaScriptRegexEngine } = require('shiki/engine/javascript');
  // @shikijs/langs 和 @shikijs/themes 是 shiki 的依赖，从 shiki 所在位置解析
  const shikiRequire = createRequire(require.resolve('shiki'));

  const config = (hexo.theme.config && hexo.theme.config.shiki) || {};
  const themes = {
    light: config.light || DEFAULT_THEMES.light,
    dark: config.dark || DEFAULT_THEMES.dark,
  };

  const aliases = new Map(Object.entries(EXTRA_ALIASES));
  for (const info of shiki.bundledLanguagesInfo) {
    aliases.set(info.id, info.id);
    for (const alias of info.aliases || []) aliases.set(alias, info.id);
  }

  const highlighter = shiki.createHighlighterCoreSync({
    themes: [
      shikiRequire(`@shikijs/themes/${themes.light}`).default,
      shikiRequire(`@shikijs/themes/${themes.dark}`).default,
    ],
    langs: [],
    engine: createJavaScriptRegexEngine(),
  });

  return { highlighter, themes, aliases, shikiRequire, loaded: new Set() };
}

// 去掉公共缩进（写在列表里的代码块会带上列表缩进），与 highlight.js 的 strip_indent 行为一致
function stripIndent (code) {
  const lines = code.split('\n');
  const indents = lines.filter((l) => l.trim()).map((l) => l.match(/^[ \t]*/)[0].length);
  const min = indents.length ? Math.min(...indents) : 0;
  return min ? lines.map((l) => l.slice(min)).join('\n') : code;
}

function resolveLang (lang) {
  const name = String(lang || '').toLowerCase();
  if (PLAIN_LANGS.has(name)) return 'text';
  const id = state.aliases.get(name);
  if (!id) {
    hexo.log.warn(`[instapaper] Shiki 不支持语言 "${lang}"，按纯文本输出`);
    return 'text';
  }
  if (!state.loaded.has(id)) {
    state.highlighter.loadLanguageSync(state.shikiRequire(`@shikijs/langs/${id}`).default);
    state.loaded.add(id);
  }
  return id;
}

function shikiHighlight (code, options = {}) {
  if (!state) state = init();

  const lang = resolveLang(options.lang);
  const mark = new Set(options.mark || []);
  const firstLine = Number(options.firstLineNumber) || 1;

  const highlightConfig = hexo.config.highlight || {};
  const source = highlightConfig.strip_indent === false ? code : stripIndent(code);

  const html = state.highlighter.codeToHtml(source, {
    lang,
    themes: state.themes,
    defaultColor: false,
    transformers: [
      {
        pre (node) {
          if (lang !== 'text') node.properties['data-lang'] = lang;
        },
        line (node, line) {
          // ```js mark:2,4-5 这类标记的行
          if (mark.has(line + firstLine - 1)) this.addClassToHast(node, 'highlighted');
        },
      },
    ],
  });

  if (!options.caption) return html;
  return `<figure class="code-block"><figcaption>${options.caption}</figcaption>${html}</figure>`;
}

if (hexo.config.syntax_highlighter === 'shiki') {
  try {
    require.resolve('shiki');
    hexo.extend.highlight.register('shiki', shikiHighlight);
  } catch {
    hexo.log.error('[instapaper] syntax_highlighter 设为了 shiki，但没有找到 shiki，请在博客目录执行 npm install shiki');
  }
}
