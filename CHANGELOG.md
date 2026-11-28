# [1.0.0](https://github.com/techmovie/hexo-theme-instapaper/compare/0.0.7...1.0.0) (2026-11-28)

- feat!: 升级工具链并修复模板问题，评论改用 giscus ([a9ed7d0](https://github.com/techmovie/hexo-theme-instapaper/commit/a9ed7d047b343a346b751672626a782523ef3e7f))

### Bug Fixes

- giscus 默认按 og:title 匹配评论 ([083bcb0](https://github.com/techmovie/hexo-theme-instapaper/commit/083bcb08a01845fa1ac10814b19d3870da9c26ba))
- 修复 Firefox 等浏览器刷新时闪现无样式页面 ([b0da306](https://github.com/techmovie/hexo-theme-instapaper/commit/b0da3067ca18d1c760b6f6a600dd0a4deceb2457))
- 样式表生效前 SVG 图标被撑得很大 ([5d49d3a](https://github.com/techmovie/hexo-theme-instapaper/commit/5d49d3a31f2642669843cd6c504eb0027e433bd5))
- 长短页面切换时滚动条导致内容左右移动 ([e9dd3eb](https://github.com/techmovie/hexo-theme-instapaper/commit/e9dd3eb7f9340b3384a0649c31491336f00d29ea))

### Features

- 内置 Shiki 高亮，支持文章大纲、图片放大和代码复制 ([071d6e5](https://github.com/techmovie/hexo-theme-instapaper/commit/071d6e583757dcc0f9f44b86a7a479cae7136d3d))
- 新增 darkMode 配置，可固定默认深浅色 ([1916f02](https://github.com/techmovie/hexo-theme-instapaper/commit/1916f020e04ce26c216bc03d90388a944adad1c1))

### Performance Improvements

- 去掉第三方字体和图标依赖，优化首屏和图片加载 ([cf019fc](https://github.com/techmovie/hexo-theme-instapaper/commit/cf019fce5fd3bcefdd9135defee542ca509a228f))

### BREAKING CHANGES

- 移除 gitalk，主题配置改为 comment.giscus；归档页按
  archive_generator.per_page 分页，需一页显示全部时设为 0。

## [0.0.7](https://github.com/techmovie/hexo-theme-instapaper/compare/0.0.6...0.0.7) (2024-01-09)

### Bug Fixes

- load img ([cd885b6](https://github.com/techmovie/hexo-theme-instapaper/commit/cd885b68a5189a2cc2948cf5cddaf6b99ab7350e))
- load img ([008f411](https://github.com/techmovie/hexo-theme-instapaper/commit/008f4118f6d03e7ee9a578b14b6833733bf340ee))
- 修复code样式 ([9e3577d](https://github.com/techmovie/hexo-theme-instapaper/commit/9e3577df33188293dbee775e6bc60063bb0ee56d))

### Features

- update demo url ([b573c5c](https://github.com/techmovie/hexo-theme-instapaper/commit/b573c5c15a59a5769b6c526e06f4f3632838aec2))

## [0.0.6](https://github.com/techmovie/hexo-theme-instapaper/compare/0.0.3...0.0.6) (2023-10-30)

### Bug Fixes

- **#6:** missing tags error ([d144744](https://github.com/techmovie/hexo-theme-instapaper/commit/d1447449969338a9575dfc431a3f4e18a019a2e3)), closes [#6](https://github.com/techmovie/hexo-theme-instapaper/issues/6)
- change font ([fd9f2dd](https://github.com/techmovie/hexo-theme-instapaper/commit/fd9f2dddefaf2eab7adad625fbf53e58a5b9d70d)), closes [#13](https://github.com/techmovie/hexo-theme-instapaper/issues/13)
- page keywords ([5a7c4f2](https://github.com/techmovie/hexo-theme-instapaper/commit/5a7c4f21ebde19bf7856922b1a9c1073a993989d))

## [0.0.3](https://github.com/techmovie/hexo-theme-instapaper/compare/0.0.2...0.0.3) (2022-09-20)

### Bug Fixes

- fix layout error ([2b3ea6b](https://github.com/techmovie/hexo-theme-instapaper/commit/2b3ea6b9148090880ce20935946fe3562272244e))
- head meta and robots.txt ([525d05f](https://github.com/techmovie/hexo-theme-instapaper/commit/525d05f1539178cbebd5c61255a771da6c9d3c1d))
- page display horizontal scrollbar ([#3](https://github.com/techmovie/hexo-theme-instapaper/issues/3)) ([e760609](https://github.com/techmovie/hexo-theme-instapaper/commit/e7606096a66073e375079dbc05f8a40cc37879b3))
- unit test ([9332d7a](https://github.com/techmovie/hexo-theme-instapaper/commit/9332d7aff294b412ef45ccccaf73a20e543785df))
- update style ([4a45dbc](https://github.com/techmovie/hexo-theme-instapaper/commit/4a45dbcfff9d1fb256e458115bb5eb348c7a8b1a))
- 修改footer ([1a3ec7b](https://github.com/techmovie/hexo-theme-instapaper/commit/1a3ec7bcbaebdbf29be8d991f2791fc917d3a632))
- 修改footer ([4bf550f](https://github.com/techmovie/hexo-theme-instapaper/commit/4bf550fd1e396729b5eba28dc48ddacce9ea1244))
- 增加缺失样式 ([56430f5](https://github.com/techmovie/hexo-theme-instapaper/commit/56430f58916fdec874e68e1a26f71e34faf5f93b))

### Features

- favicon robots.txt ([d128232](https://github.com/techmovie/hexo-theme-instapaper/commit/d1282329fc5fef580af38f69413a1da91d68b631))
- 修改code标签样式 ([8f6e4ea](https://github.com/techmovie/hexo-theme-instapaper/commit/8f6e4ead3027a305203fd5e0ef8847d19d163174))
- 更新主题 ([1fef0e4](https://github.com/techmovie/hexo-theme-instapaper/commit/1fef0e4268ba8f76e2d2df61e894a9269a391eac))
- 移动端适配 ([63cf931](https://github.com/techmovie/hexo-theme-instapaper/commit/63cf931aff1c96950144589811271eb8d800d12a))

## [0.0.2](https://github.com/techmovie/hexo-theme-instapaper/compare/0dd30fd7ed00aca3b44e9dcb4b7a4a6577d1b353...0.0.2) (2022-03-15)

### Features

- first version ([0dd30fd](https://github.com/techmovie/hexo-theme-instapaper/commit/0dd30fd7ed00aca3b44e9dcb4b7a4a6577d1b353))
