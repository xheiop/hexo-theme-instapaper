# hexo-theme-instapaper

仿 instapaper 的一款极简 Hexo 主题

## 主题预览

[Demo](https://xheiop.github.io/)

## Feature

- 支持切换 DarkMode（默认跟随系统，可用 `darkMode` 固定为浅色或深色；访客手动切换后记住选择）
- 图片原生懒加载（`loading="lazy"`），点击图片可放大查看
- 文章大纲：宽屏固定在正文右侧并高亮当前章节，窄屏折叠在正文上方
- 代码高亮可选 Shiki 或 highlight.js，代码块带语言标签和复制按钮
- 不依赖第三方字体和图标服务：Noto Serif 自托管，图标为内联 SVG
- 可选在生成时给图片写入真实宽高，加载时页面不跳动
- 适配移动端

## 性能

用 Lighthouse 13.6 测试 Demo 站点（部署在 GitHub Pages，2026-11-28）。手机为 Lighthouse 默认的模拟慢速 4G + 4 倍 CPU 降速，跑 3 次取中位数；桌面跑 2 次取较差的一次。

| 页面            | 设备 | 性能 | 无障碍 | 最佳实践 | SEO | LCP   | CLS |
| --------------- | ---- | ---- | ------ | -------- | --- | ----- | --- |
| 首页            | 手机 | 100  | 100    | 100      | 100 | 1.0 s | 0   |
| 首页            | 桌面 | 100  | 100    | 100      | 100 | 0.5 s | 0   |
| 代码文章        | 手机 | 100  | 98     | 100      | 100 | 1.0 s | 0   |
| 代码文章        | 桌面 | 100  | 98     | 100      | 100 | 0.4 s | 0   |
| 游记（22 张图） | 手机 | 90   | 94     | 100      | 92  | 3.6 s | 0   |
| 游记（22 张图） | 桌面 | 99   | 94     | 100      | 92  | 1.0 s | 0   |

游记的手机端分数主要受图片本身影响（原图 1920 px，头图 246 KB），无障碍和 SEO 扣分来自文章里没写 alt 的图片；代码文章的无障碍扣分来自正文标题从 h3 开始跳级。这几项都取决于文章内容，与主题无关。

主题做了这些事：

- 不加载任何第三方字体和图标：Noto Serif 自托管，图标为内联 SVG
- 首屏只有一个阻塞渲染的样式表，脚本全部 `defer`，静态资源带内容 hash
- 图片原生懒加载，并按真实宽高（`image_size`）或 3:2 占位，加载时页面不跳动
- 列表页头图可以按屏幕密度加载缩略图（`thumbnail`），不用为 150px 的小图下载整张原图
- 头图 `fetchpriority="high"`，代码高亮在生成时完成（Shiki），不需要额外的 JS 和样式

## TODO

- 支持多语言

## 评论

评论使用 [giscus](https://giscus.app/zh-CN)（基于 GitHub Discussions）。使用前需要：仓库公开、开启 Discussions、安装 [giscus app](https://github.com/apps/giscus)，然后在 giscus 官网填仓库名拿到 `repoId`、`categoryId`。

单篇文章关闭评论：在 front-matter 写 `comments: false`。

> 从旧版 gitalk 迁移：gitalk 的评论存在 Issues 里，giscus 读的是 Discussions，旧评论不会自动显示。需要的话可以在 GitHub 上把 issue 转成 discussion，并按 giscus 的 `mapping` 规则调整标题。

## 环境要求

- Hexo 7 及以上（在 Hexo 8 上测试通过）
- 模板使用 Pug，需要在博客目录安装渲染器：

```
npm install hexo-renderer-pug
```

- 导航里的 RSS 链接指向 `/atom.xml`，需要 [hexo-generator-feed](https://github.com/hexojs/hexo-generator-feed)

## 安装主题

进入到自己的 Hexo 博客目录，在博客目录下拉取主题代码

```
git clone https://github.com/techmovie/hexo-theme-instapaper.git themes/instapaper --depth=1
```

在 Hexo 目录的`_config.yml`中将`theme`的值改为`instapaper`

## 主题配置

推荐在博客根目录新建 `_config.instapaper.yml` 写主题配置（Hexo 5+ 支持），这样更新主题时不会和主题目录里的 `_config.yaml` 冲突。配置项如下：

```
comment:
  giscus:
    enable: true            // 是否开启 giscus 评论
    repo: owner/repo        // 以下四项在 https://giscus.app/zh-CN 生成
    repoId:
    category:
    categoryId:
    mapping: og:title       // 按文章标题匹配 discussion；URL 含中文时不要用 pathname
    strict: false
    reactionsEnabled: true
    inputPosition: bottom
    lang: zh-CN
    lightTheme: light       // 浅色/深色模式下使用的 giscus 主题，切换时自动同步
    darkTheme: dark_dimmed
socialList:
  - name: telegram
    url: https://t.me/YOURNAME
  - name: github
    url: https://github.com/YOURNAME
  - name: mail
    url: mailto:YOURNAME@xx.com
darkMode: auto // 默认深浅色：auto 跟随系统，light / dark 固定；访客手动切换后以访客的选择为准
thumbnail: // 列表页头图的缩略图地址，见下方「列表页缩略图」
  url:
image_size: // 生成时读取图片宽高写进 <img>，见下方「图片尺寸」
  enable: false
toc: // 文章大纲，单篇文章可在 front-matter 写 toc: false 关闭
  enable: true
  min_depth: 2
  max_depth: 3
shiki: // 使用 Shiki 时的配色，可选值见 https://shiki.style/themes
  light: github-light-default
  dark: github-dark-dimmed
highlight: // 使用 highlight.js 时加载的配色文件地址
  light: https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.11.1/styles/github.min.css
  dark: https://cdn.jsdelivr.net/npm/@highlightjs/cdn-assets@11.11.1/styles/github-dark.min.css
copyright: // 版权声明
  enable: true
  license: '本文采用<a rel="license" href="http://creativecommons.org/licenses/by-nc/4.0/">知识共享署名-非商业性使用 4.0 国际许可协议</a>进行许可'

```

## 代码高亮

推荐使用主题内置的 [Shiki](https://shiki.style) 高亮：语法解析与 VS Code 一致，浅色/深色两套配色在构建时就写进 HTML，不需要额外加载样式表，切换深色模式也不会闪烁。在博客目录安装 shiki：

```
npm install shiki
```

然后在博客根目录的 `_config.yml` 中设置：

```
syntax_highlighter: shiki
```

也可以继续使用 Hexo 自带的 highlight.js，配色从 `highlight.light` / `highlight.dark` 指定的地址加载：

```
syntax_highlighter: highlight.js
highlight:
  line_number: false
  wrap: false
  hljs: true
```

归档页会按 `archive_generator.per_page` 分页。想在一页里显示全部文章，在博客根目录的 `_config.yml` 中设置：

```
archive_generator:
  per_page: 0
```

## 图片尺寸

Markdown 里的图片通常不带宽高，浏览器要等图片下载完才知道该留多高，加载时页面会跳动。打开 `image_size` 后，生成时会读取每张图片的尺寸写进 `<img width height>`：

```
image_size:
  enable: true
```

- 远程图片只读取文件头（拿到尺寸就断开连接），结果缓存在博客根目录的 `image-sizes.json`，建议提交到仓库，CI 上只需要请求新增的图片
- 站内图片直接读本地文件：`source` 目录下的（`/images/xx.jpg`），或文章资源文件夹（`post_asset_folder`）里的。每次生成都重新读文件头，不写进缓存，替换同名图片后尺寸不会过期
- 相对路径和浏览器一样相对于页面地址解析，`marked.postAsset`、`{% asset_img %}`、HTML 里直接写文件名这几种写法都支持
- 文章渲染结果会被 Hexo 缓存，第一次打开后需要 `hexo clean` 再生成
- 已经写了 `width` 的图片保持不变

## 列表页缩略图

列表页的头图只显示在 150×80 的框里（手机上 80×80），直接用原图会为每张小图下载几百 KB。如果图床支持按宽度缩图，填上缩略图地址模板，主题会生成 `srcset`，浏览器按屏幕密度选 320 / 480 / 640 宽的版本：

```
thumbnail:
  url: '{url}?w={width}'
```

- `{url}` 换成原图地址（和 `url_for(featured_image)` 一样），`{width}` 换成宽度
- 阿里云 OSS 可以写 `'{url}?x-oss-process=image/resize,w_{width}/format,webp'`，Cloudflare Worker 可以用 `cf.image` 按查询参数缩图
- 留空时用原图，和以前一样

## 开发

```
yarn install
yarn dev     # 需要先在博客目录跑 hexo server（localhost:4000），browser-sync 会代理并热更新
yarn build   # 构建 src/ 到 source/
yarn lint
yarn typecheck
```
