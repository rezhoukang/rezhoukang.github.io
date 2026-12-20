---

title: 为什么用 Astro + Fuwari 搭这个博客
published: 2026-12-20
description: 纯 Markdown 写作、静态生成、零后端，部署在 GitHub Pages。
tags: ["Astro", "Fuwari", "GitHub Pages"]
category: 技术/前端
draft: false
---

## 为什么是静态博客

这个博客的核心需求很简单：本地用 Markdown 写文章，内容保存在自己的仓库里，生成静态页面后托管到 GitHub Pages。没有数据库、没有服务器，也不需要评论或统计系统。

这样做的优点是：

- 写作不受网络限制，文件永远在自己手里；
- 构建结果就是普通 HTML、CSS、JS，部署成本几乎为零；
- 内容用 Git 管理，可以随时回滚和迁移。

## 为什么选 Astro

[Astro](https://astro.build/) 是静态站点生成器，默认输出零 JavaScript 的 HTML，只在需要交互的组件上加载少量脚本。对于博客来说，首屏快、结构清晰，而且 Markdown 支持完善。

页面路由和内容集合都由 Astro 统一管理，构建时就能发现 frontmatter 或类型错误，比手工拼 HTML 省心很多。

## 为什么选 Fuwari

[Fuwari](https://github.com/saicaca/fuwari) 是一个视觉现代的 Astro 主题：圆角卡片、柔和动画、亮暗模式、主题色切换，并且内置了搜索、标签和归档。

我把它改成了中文站点，并把分类从单层改成了 `技术/前端` 这样的路径形式，方便以后组织更细的内容。

## 写作与部署流程

在本地新建 Markdown 文件，写好 frontmatter 和正文后推送到 GitHub。仓库里的 Actions 会自动安装依赖、执行 `pnpm build`，再把 `dist` 目录发布到 GitHub Pages。

后续的文章和分类都可以直接在这个仓库里继续维护。
