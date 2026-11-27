// 图片懒加载交给浏览器原生 loading="lazy"（见 layout/post.pug），
// 这里只负责在图片加载完成前显示占位背景。
const images = document.querySelectorAll<HTMLImageElement>('.post-page .content img');

images.forEach((img) => {
  if (img.complete) return;
  img.classList.add('img-loading');
  const done = () => img.classList.remove('img-loading');
  img.addEventListener('load', done, { once: true });
  img.addEventListener('error', done, { once: true });
});
