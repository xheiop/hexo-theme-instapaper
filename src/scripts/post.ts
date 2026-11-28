const content = document.querySelector<HTMLElement>('.post-page .content');

// ---------- 图片：加载占位 ----------
// 懒加载交给浏览器原生 loading="lazy"（见 layout/post.pug）。
// 占位样式默认生效（content-image.scss），加载完成或失败后加上 .img-loaded 恢复图片本身的尺寸
const images = Array.from(
  document.querySelectorAll<HTMLImageElement>('.post-page .feature-img img, .post-page .content img'),
);

images.forEach((img) => {
  const done = () => img.classList.add('img-loaded');
  if (img.complete) {
    done();
    return;
  }
  img.addEventListener('load', done, { once: true });
  img.addEventListener('error', done, { once: true });
});

// ---------- 图片：点击放大 ----------
function openZoom (img: HTMLImageElement) {
  const overlay = document.createElement('div');
  overlay.className = 'img-zoom-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', img.alt || '查看大图');
  const large = document.createElement('img');
  large.src = img.currentSrc || img.src;
  large.alt = img.alt;
  overlay.appendChild(large);
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('is-open'));

  const close = () => {
    overlay.classList.remove('is-open');
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('scroll', close);
    setTimeout(() => overlay.remove(), 200);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close();
  };
  overlay.addEventListener('click', close);
  document.addEventListener('keydown', onKey);
  window.addEventListener('scroll', close, { once: true, passive: true });
}

content?.addEventListener('click', (e) => {
  const target = e.target as HTMLElement;
  if (target.tagName !== 'IMG' || target.closest('a')) return;
  openZoom(target as HTMLImageElement);
});

// ---------- 代码块：语言标签 + 复制按钮 ----------
function codeLang (pre: HTMLPreElement): string {
  if (pre.dataset.lang) return pre.dataset.lang;
  // highlight.js 输出：<pre><code class="hljs javascript">
  const hljsClass = pre.querySelector('code')?.className.split(/\s+/).find((c) => c && c !== 'hljs');
  return hljsClass && hljsClass !== 'plaintext' ? hljsClass : '';
}

async function copyText (text: string) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  textarea.remove();
}

content?.querySelectorAll<HTMLPreElement>('pre').forEach((pre) => {
  const code = pre.querySelector('code');
  if (!code) return;

  const wrapper = document.createElement('div');
  wrapper.className = 'code-wrapper';
  pre.before(wrapper);
  wrapper.appendChild(pre);

  const toolbar = document.createElement('div');
  toolbar.className = 'code-toolbar';
  const lang = codeLang(pre);
  if (lang) {
    const label = document.createElement('span');
    label.textContent = lang;
    toolbar.appendChild(label);
  }
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'code-copy';
  button.textContent = '复制';
  button.addEventListener('click', async () => {
    try {
      await copyText(code.innerText);
      button.textContent = '已复制';
    } catch {
      button.textContent = '复制失败';
    }
    setTimeout(() => { button.textContent = '复制'; }, 1500);
  });
  toolbar.appendChild(button);
  wrapper.appendChild(toolbar);
});

// ---------- 文章大纲：高亮当前章节 ----------
const tocLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('.toc-sidebar .toc-link'));
const tocTargets = tocLinks
  .map((link) => {
    const id = decodeURIComponent(link.hash.slice(1));
    const heading = id ? document.getElementById(id) : null;
    return heading ? { link, heading } : null;
  })
  .filter((item): item is { link: HTMLAnchorElement, heading: HTMLElement } => item !== null);

if (tocTargets.length) {
  const sidebar = document.querySelector<HTMLElement>('.toc-sidebar');
  let current: HTMLAnchorElement | null = null;
  let ticking = false;

  const update = () => {
    ticking = false;
    let active = tocTargets[0].link;
    for (const { link, heading } of tocTargets) {
      if (heading.getBoundingClientRect().top <= 120) active = link;
      else break;
    }
    if (active === current) return;
    current?.classList.remove('active');
    active.classList.add('active');
    current = active;
    // 侧栏本身可滚动时，让当前项保持在可视范围内
    if (sidebar && sidebar.scrollHeight > sidebar.clientHeight) {
      const top = active.offsetTop - sidebar.clientHeight / 2;
      sidebar.scrollTo({ top });
    }
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
}
