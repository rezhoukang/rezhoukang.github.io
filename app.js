import { marked } from "https://cdn.jsdelivr.net/npm/marked@18.4.2/lib/marked.esm.js";

const app = document.querySelector("#app");
let site = {
  title: "郑航的博客",
  description: "技术、剪辑、自媒体与音乐。",
  author: "郑航",
  avatar: "",
};
let posts = [];
let about = null;
let categories = [];

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);

const encodeSegments = (segments) =>
  segments.map((segment) => encodeURIComponent(segment)).join("/");

const encodePath = (path) =>
  path.split("/").map((segment) => encodeURIComponent(segment)).join("/");

const categoryUrl = (segments) => `#/categories/${encodeSegments(segments)}`;
const postUrl = (post) => `#/posts/${encodeSegments([...post.segments, post.slug])}`;

const sameSegments = (left, right) =>
  Array.isArray(left) &&
  Array.isArray(right) &&
  left.length === right.length &&
  left.every((value, index) => value === right[index]);

const sortPosts = (left, right) =>
  (right.date || "").localeCompare(left.date || "") ||
  left.title.localeCompare(right.title, "zh-CN");

function makeExcerpt(body, maxLength = 96) {
  const text = body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_~\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text;
}

function parseMeta(comment) {
  const meta = {};
  for (const line of comment.split(/\r?\n/)) {
    const found = line.match(/^\s*([A-Za-z][\w-]*)\s*:\s*(.*?)\s*$/);
    if (!found) continue;
    let value = found[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    meta[found[1].toLowerCase()] = value;
  }
  return meta;
}

function parseMarkdownFile(source, relativePath) {
  const normalized = source.replace(/^\uFEFF/, "");
  const head = normalized.match(/^\s*<!--([\s\S]*?)-->/);
  const meta = head ? parseMeta(head[1]) : {};
  const body = head ? normalized.slice(head[0].length).trim() : normalized.trim();
  const pathParts = relativePath.split("/").filter(Boolean);
  const fileName = pathParts.pop() || "untitled";
  const slug = fileName.replace(/\.md$/i, "");
  return {
    meta,
    body,
    segments: pathParts,
    slug,
  };
}

async function listMarkdownFiles(config) {
  const repo = String(config.repo || "rezhoukang/rezhoukang.github.io").trim();
  const branch = String(config.branch || "main").trim();
  const contentDir = String(config.contentDir || "content")
    .replace(/^\/+|\/+$/g, "")
    .trim();
  const apiUrl = `https://api.github.com/repos/${repo}/git/trees/${encodeURIComponent(
    branch,
  )}?recursive=1`;

  const response = await fetch(apiUrl, {
    cache: "no-store",
    headers: { Accept: "application/vnd.github+json" },
  });
  if (!response.ok) {
    throw new Error(`读取文章列表失败（${response.status}）`);
  }
  const data = await response.json();
  if (data.truncated) {
    throw new Error("文章目录过大，GitHub 无法一次返回完整列表");
  }

  const prefix = contentDir ? `${contentDir}/` : "";
  return data.tree
    .filter(
      (item) =>
        item.type === "blob" &&
        item.path.startsWith(prefix) &&
        item.path.toLowerCase().endsWith(".md"),
    )
    .map((item) => item.path.slice(prefix.length))
    .filter(Boolean);
}

async function loadMarkdown(relativePath, contentDir) {
  const url = `${contentDir ? `${encodePath(contentDir)}/` : ""}${encodePath(relativePath)}`;
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`读取 ${relativePath} 失败（${response.status}）`);
  }
  return parseMarkdownFile(await response.text(), relativePath);
}

function buildCategories() {
  const roots = [];

  for (const post of posts) {
    if (post.segments.length === 0) continue;
    let nodes = roots;
    let current = null;

    for (let index = 0; index < post.segments.length; index += 1) {
      const name = post.segments[index];
      let node = nodes.find((item) => item.name === name);
      if (!node) {
        node = {
          name,
          segments: post.segments.slice(0, index + 1),
          children: [],
          directPosts: [],
        };
        nodes.push(node);
      }
      current = node;
      nodes = node.children;
    }
    current.directPosts.push(post);
  }

  const finalize = (nodes) => {
    nodes.sort((left, right) => left.name.localeCompare(right.name, "zh-CN"));
    for (const node of nodes) {
      finalize(node.children);
      node.posts = [
        ...node.directPosts,
        ...node.children.flatMap((child) => child.posts),
      ].sort(sortPosts);
    }
  };
  finalize(roots);
  return roots;
}

function flattenCategories(nodes) {
  const result = [];
  const visit = (items) => {
    for (const node of items) {
      result.push(node);
      visit(node.children);
    }
  };
  visit(nodes);
  return result;
}

function renderCategoryTree(nodes, activeSegments) {
  return `<ul class="category-tree">${nodes
    .map((node) => {
      const active = sameSegments(node.segments, activeSegments);
      const children = node.children.length
        ? renderCategoryTree(node.children, activeSegments)
        : "";
      return `<li><a class="category-link${active ? " active" : ""}" href="${categoryUrl(
        node.segments,
      )}"><span>${escapeHtml(node.name)}</span><span class="count">${
        node.posts.length
      }</span></a>${children}</li>`;
    })
    .join("")}</ul>`;
}

function renderSidebar(activeCategory) {
  const avatar = site.avatar
    ? `<img class="avatar" src="${escapeHtml(site.avatar)}" alt="${escapeHtml(
        site.author || site.title,
      )}" width="84" height="84">`
    : "";
  const categoryNav =
    categories.length > 0
      ? `<nav class="categories" aria-label="文章分类">
      <h2>分类</h2>
      ${renderCategoryTree(categories, activeCategory)}
    </nav>`
      : "";

  return `<aside class="sidebar">
    <div class="profile">
      ${avatar}
      <div>
        <p class="profile-name">${escapeHtml(site.author || site.title)}</p>
        <p class="profile-desc">${escapeHtml(site.description || "")}</p>
      </div>
    </div>
    ${categoryNav}
  </aside>`;
}

function renderLayout({ title, description = "", content, currentHash, activeCategory = null }) {
  const fullTitle = title && title !== site.title ? `${title} - ${site.title}` : site.title;
  const metaDescription = description || site.description || "";
  document.title = fullTitle;
  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.setAttribute("content", metaDescription);

  const navItems = [
    { label: "首页", href: "#/", active: currentHash === "#/" },
    { label: "归档", href: "#/archive", active: currentHash.startsWith("#/archive") },
    ...(about
      ? [{ label: "关于", href: "#/about", active: currentHash.startsWith("#/about") }]
      : []),
  ];
  const nav = navItems
    .map(
      (item) =>
        `<a${item.active ? ' class="active"' : ""} href="${item.href}">${item.label}</a>`,
    )
    .join("\n      ");

  return `<header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="#/">
        ${
          site.avatar
            ? `<img src="${escapeHtml(site.avatar)}" alt="" width="28" height="28">`
            : ""
        }
        <span>${escapeHtml(site.title)}</span>
      </a>
      <nav class="site-nav" aria-label="主导航">
      ${nav}
      </nav>
    </div>
  </header>

  <main class="container layout">
    ${renderSidebar(activeCategory)}
    <div class="content">
${content}
    </div>
  </main>

  <footer class="site-footer">
    <div class="container">
      <p>© ${new Date().getFullYear()} ${escapeHtml(
        site.author || site.title,
      )} · 用 Markdown 写成</p>
    </div>
  </footer>`;
}

function renderPostSummary(post) {
  const category = post.segments.length
    ? ` <span class="dot">·</span> <a href="${categoryUrl(
        post.segments,
      )}">${escapeHtml(post.segments.join(" / "))}</a>`
    : "";
  const description = post.description || makeExcerpt(post.body);
  return `<article class="post-item">
    <p class="post-meta"><time datetime="${escapeHtml(post.date)}">${escapeHtml(
      post.date,
    )}</time>${category}</p>
    <h2><a href="${post.url}">${escapeHtml(post.title)}</a></h2>
    ${description ? `<p class="post-excerpt">${escapeHtml(description)}</p>` : ""}
  </article>`;
}

function renderHome() {
  const content = `<section class="page-heading">
    <h1>文章</h1>
    <p>${escapeHtml(site.description || "")}</p>
  </section>
  ${
    posts.length
      ? `<div class="post-list">${posts.map(renderPostSummary).join("\n")}</div>`
      : '<p class="empty">还没有文章。</p>'
  }`;
  return renderLayout({
    title: site.title,
    description: site.description,
    content,
    currentHash: "#/",
  });
}

function renderCategoryPage(node) {
  const content = `<header class="page-heading">
    <p class="eyebrow">分类</p>
    <h1>${escapeHtml(node.segments.join(" / "))}</h1>
    <p>共 ${node.posts.length} 篇文章</p>
  </header>
  ${
    node.posts.length
      ? `<div class="post-list">${node.posts.map(renderPostSummary).join("\n")}</div>`
      : '<p class="empty">这个分类下还没有文章。</p>'
  }`;
  return renderLayout({
    title: node.segments.join(" / "),
    description: `分类 ${node.segments.join(" / ")} 下的文章`,
    content,
    currentHash: `#/categories/${encodeSegments(node.segments)}`,
    activeCategory: node.segments,
  });
}

function renderPost(post) {
  const category = post.segments.length
    ? post.segments
        .map(
          (segment, index) =>
            `<a href="${categoryUrl(
              post.segments.slice(0, index + 1),
            )}">${escapeHtml(segment)}</a>`,
        )
        .join(" / ")
    : "";
  const description = post.description || makeExcerpt(post.body);
  const html = marked.parse(post.body);
  const content = `<article class="post">
    <header class="post-header">
      <p class="post-meta"><time datetime="${escapeHtml(post.date)}">${escapeHtml(
        post.date,
      )}</time>${category ? ` <span class="dot">·</span> ${category}` : ""}</p>
      <h1>${escapeHtml(post.title)}</h1>
      ${description ? `<p class="post-description">${escapeHtml(description)}</p>` : ""}
    </header>
    <div class="prose">
${html}
    </div>
    <footer class="post-footer">
      <a href="#/">← 返回首页</a>
    </footer>
  </article>`;
  return renderLayout({
    title: post.title,
    description,
    content,
    currentHash: post.url,
    activeCategory: post.segments.length ? post.segments : null,
  });
}

function renderArchive() {
  const groups = new Map();
  for (const post of posts) {
    const year = (post.date || "未注明").slice(0, 4) || "未注明";
    if (!groups.has(year)) groups.set(year, []);
    groups.get(year).push(post);
  }

  const years = [...groups.keys()].sort((left, right) => right.localeCompare(left));
  const body = years
    .map((year) => {
      const items = groups
        .get(year)
        .map(
          (post) =>
            `<li><time datetime="${escapeHtml(post.date)}">${escapeHtml(
              post.date,
            )}</time><a href="${post.url}">${escapeHtml(post.title)}</a></li>`,
        )
        .join("");
      return `<section>
    <h2 class="archive-year">${escapeHtml(year)}</h2>
    <ul class="archive-list">${items}</ul>
  </section>`;
    })
    .join("\n");

  const content = `<section class="page-heading">
    <h1>归档</h1>
    <p>全部文章，共 ${posts.length} 篇</p>
  </section>
  ${body || '<p class="empty">还没有文章。</p>'}`;

  return renderLayout({
    title: "归档",
    description: "全部文章归档",
    content,
    currentHash: "#/archive",
  });
}

function renderAbout() {
  const html = marked.parse(about.body);
  const content = `<article class="post">
    <header class="post-header">
      <h1>${escapeHtml(about.title)}</h1>
    </header>
    <div class="prose">
${html}
    </div>
  </article>`;
  return renderLayout({
    title: about.title,
    description: about.description,
    content,
    currentHash: "#/about",
  });
}

function renderNotFound() {
  const content = `<section class="page-heading">
    <p class="eyebrow">404</p>
    <h1>页面不存在</h1>
    <p>这个地址没有对应的页面，可能是链接写错了。</p>
  </section>
  <p><a href="#/">← 返回首页</a></p>`;
  return renderLayout({
    title: "页面不存在",
    content,
    currentHash: "#/not-found",
  });
}

function getRoute() {
  const raw = location.hash.replace(/^#/, "").replace(/^\/+|\/+$/g, "");
  if (!raw) return { type: "home" };

  const parts = raw.split("/").map((part) => {
    try {
      return decodeURIComponent(part);
    } catch {
      return part;
    }
  });

  if (parts.length === 1 && parts[0] === "archive") return { type: "archive" };
  if (parts.length === 1 && parts[0] === "about") return { type: "about" };
  if (parts[0] === "categories" && parts.length >= 2) {
    return { type: "category", segments: parts.slice(1) };
  }
  if (parts[0] === "posts" && parts.length >= 2) {
    return {
      type: "post",
      slug: parts[parts.length - 1],
      segments: parts.slice(1, -1),
    };
  }
  return { type: "notFound" };
}

function render() {
  const route = getRoute();
  let html;

  if (route.type === "home") {
    html = renderHome();
  } else if (route.type === "archive") {
    html = renderArchive();
  } else if (route.type === "about") {
    html = about ? renderAbout() : renderNotFound();
  } else if (route.type === "category") {
    const node = flattenCategories(categories).find((item) =>
      sameSegments(item.segments, route.segments),
    );
    html = node ? renderCategoryPage(node) : renderNotFound();
  } else if (route.type === "post") {
    const post = posts.find(
      (item) => item.slug === route.slug && sameSegments(item.segments, route.segments),
    );
    html = post ? renderPost(post) : renderNotFound();
  } else {
    html = renderNotFound();
  }

  app.innerHTML = html;
  window.scrollTo(0, 0);
}

async function init() {
  try {
    const configResponse = await fetch("config.json", { cache: "no-store" });
    if (!configResponse.ok) {
      throw new Error(`读取 config.json 失败（${configResponse.status}）`);
    }

    const config = await configResponse.json();
    site = {
      title: "郑航的博客",
      description: "技术、剪辑、自媒体与音乐。",
      author: "郑航",
      avatar: "",
      ...config,
    };

    const contentDir = String(config.contentDir || "content")
      .replace(/^\/+|\/+$/g, "")
      .trim();
    const files = await listMarkdownFiles(config);
    const aboutFile = files.find(
      (file) => file.toLowerCase() === "about.md",
    );
    const postFiles = files.filter(
      (file) => file.toLowerCase() !== "about.md",
    );

    const results = await Promise.allSettled([
      ...postFiles.map(async (file) => ({
        kind: "post",
        file,
        parsed: await loadMarkdown(file, contentDir),
      })),
      ...(aboutFile
        ? [
            (async () => ({
              kind: "about",
              file: aboutFile,
              parsed: await loadMarkdown(aboutFile, contentDir),
            }))(),
          ]
        : []),
    ]);

    for (const result of results) {
      if (result.status === "rejected") {
        console.error(result.reason);
        continue;
      }
      const { kind, parsed } = result.value;
      if (kind === "about") {
        about = {
          title: parsed.meta.title || "关于",
          description: parsed.meta.description || "",
          body: parsed.body,
        };
        continue;
      }
      if (String(parsed.meta.draft || "").toLowerCase() === "true") continue;
      const post = {
        title: parsed.meta.title || parsed.slug,
        date: parsed.meta.date || "",
        description: parsed.meta.description || "",
        body: parsed.body,
        segments: parsed.segments,
        slug: parsed.meta.slug || parsed.slug,
      };
      post.url = postUrl(post);
      posts.push(post);
    }

    posts.sort(sortPosts);
    categories = buildCategories();

    if (site.avatar) {
      const favicon = document.querySelector("#favicon");
      if (favicon) favicon.setAttribute("href", site.avatar);
    }

    render();
    window.addEventListener("hashchange", render);
  } catch (error) {
    console.error(error);
    const message = error instanceof Error ? error.message : String(error);
    app.innerHTML = `<main class="container"><section class="page-heading"><p class="eyebrow">出错了</p><h1>页面加载失败</h1><p>${escapeHtml(
      message,
    )}</p><p>请检查 config.json 中的 repo、branch、contentDir 配置，并确认站点可通过静态服务器访问。</p></section></main>`;
  }
}

init();
