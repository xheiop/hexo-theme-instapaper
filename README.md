# hexo-theme-instapaper

仿 instapaper 的一款极简 Hexo 主题

## 主题预览

[Demo](https://duyu.page)

## Feature

- 支持切换 DarkMode（默认跟随系统，可用 `darkMode` 固定为浅色或深色；访客手动切换后记住选择）
- 图片原生懒加载（`loading="lazy"`），点击图片可放大查看
- 文章大纲：宽屏固定在正文右侧并高亮当前章节，窄屏折叠在正文上方
- 代码高亮可选 Shiki 或 highlight.js，代码块带语言标签和复制按钮
- 适配移动端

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
toc: // 文章大纲，单篇文章可在 front-matter 写 toc: false 关闭
  enable: true
  min_depth: 2
  max_depth: 3
shiki: // 使用 Shiki 时的配色，可选值见 https://shiki.style/themes
  light: github-light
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

## 开发

```
yarn install
yarn dev     # 需要先在博客目录跑 hexo server（localhost:4000），browser-sync 会代理并热更新
yarn build   # 构建 src/ 到 source/
yarn lint
yarn typecheck
```
