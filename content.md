<!--
文档存储：所有内容都在这个文件里。
每个内容块由一条注释开头，注释里写字段，下面空一行后是 Markdown 正文。
文章字段：title、date、slug、category、description、draft。
关于页使用 type: about。
-->
<!--
title: 你好，这里是郑航的博客
date: 2026-12-20
slug: welcome
category: 技术/项目开发
description: 一个记录技术、剪辑、自媒体与音乐的个人空间。
draft: false
-->

## 欢迎

这里是郑航的个人博客。我会在这里记录技术实践、剪辑练习、自媒体运营和音乐方面的内容。

## 这个博客

- 所有文章都在一个 `content.md` 文件里，用 Markdown 编写；
- 没有后台、没有数据库，也不需要构建；
- 分类写在文章的 `category` 字段里，例如 `技术/前端`；
- 页面由浏览器读取 Markdown 后直接渲染；
- 样式是写在 `index.html` 里的纯 CSS。

## 接下来

我会慢慢把学习笔记、做过的项目和日常想法写在这里。

<!--
title: 这个博客是怎么搭的
date: 2026-12-19
slug: why-simple
category: 技术/前端
description: 把博客收回到最朴素的方式：三个文件、Markdown 和纯 CSS。
draft: false
-->

## 设计原则

这个站点尽量不引入多余的东西：

- 不依赖后端、数据库或前端框架；
- 所有文章用一个 Markdown 文件管理；
- 样式只写原生 CSS，不引入 UI 组件库；
- 不需要构建步骤，浏览器直接读取内容并渲染。

## 三个文件

整个博客只有三个文件：

```text
index.html  页面、样式和渲染脚本
content.md  所有文章和关于页
config.json 站点名称、简介和头像
```

## 内容格式

`content.md` 里的每个内容块都以一条注释开头：

```text
<!--
title: 文章标题
date: 2026-12-20
slug: article-slug
category: 技术/前端
description: 文章摘要
draft: false
-->
```

正文写在注释下面，使用 Markdown。`category` 用 `/` 表示层级，例如 `技术/前端`。

## 渲染与部署

浏览器加载 `index.html`，读取 `config.json` 和 `content.md`，再把 Markdown 渲染成页面。推送到 GitHub 后由 GitHub Pages 直接发布，不需要额外的构建流程。

<!--
type: about
title: 关于
description: 关于郑航和他的个人博客。
-->

你好，我是郑航（[rezhoukang](https://github.com/rezhoukang)）。

这里是我的个人博客，用来记录我在**技术、剪辑、自媒体和音乐**方面的学习、实践与想法。

## 关于本站

- 纯 Markdown 写作；
- 只有三个文件，不依赖后端和前端框架；
- 样式使用纯 CSS；
- 通过 GitHub Pages 发布。

如果内容对你有帮助，欢迎在 GitHub 上交流。
