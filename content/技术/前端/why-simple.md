<!--
title: 这个博客是怎么搭的
date: 2026-12-19
description: 把博客收回到最朴素的方式：目录、Markdown、纯 CSS 和少量脚本。
-->

## 设计原则

这个站点尽量不引入多余的东西：

- 不依赖后端、数据库或前端框架；
- 文章是 `content` 文件夹里的普通 Markdown 文件；
- 样式只写原生 CSS，不引入 UI 组件库；
- 不需要构建步骤，浏览器直接读取内容并渲染。

## 文件结构

```text
index.html      页面和纯 CSS
app.js          读取内容、处理路由和渲染
config.json     站点名称、简介、头像和仓库配置
content/        所有 Markdown 内容
├─ about.md
└─ 技术/
   ├─ 前端/
   │  └─ why-simple.md
   └─ 项目开发/
      └─ welcome.md
```

## 内容格式

每个 Markdown 文件开头用一条注释写元信息：

```text
<!--
title: 文章标题
date: 2026-12-20
description: 文章摘要
-->
```

正文写在注释下面，使用 Markdown。分类直接由文件在 `content/` 下的目录决定，例如 `技术/前端`；文件名就是文章地址里的 slug。

## 渲染与部署

`app.js` 通过 GitHub API 获取 `content` 目录下的 Markdown 列表，再读取文件内容，使用 marked 在浏览器中渲染。页面只需要静态托管，推送到 GitHub 后由 GitHub Pages 直接发布。
