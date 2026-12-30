import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js/lib/core';
import csharp from 'highlight.js/lib/languages/csharp';

const siteDir = dirname(fileURLToPath(import.meta.url));
const repoDir = join(siteDir, '..');
// The whole of ai.isayenko.net is built into dist/; the journal lives under /llm/.
// MkDocs writes dist/ontology/ afterwards (see package.json).
const distDir = join(siteDir, 'dist');
const base = '/llm';
const outDir = join(distDir, base);
const journalDir = 'docs/journal';
const repoUrl = 'https://github.com/alexisayenko/learning-llm';
const journalFiles = ['README.md', 'n-gram-language-model.md', 'neural-network.md'];
const extraPages = [{ source: 'site/pages/chart.md', slug: 'chart', wide: true }];
const pages = [
  ...journalFiles.map((file) => ({
    source: posix.join(journalDir, file),
    slug: file === 'README.md' ? '' : file.replace(/\.md$/, ''),
    journal: true,
  })),
  ...extraPages,
].map((page) => ({ ...page, ids: new Set(), toc: [], widgets: new Set() }));
const [home] = pages;
const urlOf = (page) => (page.slug ? `${base}/${page.slug}/` : `${base}/`);

hljs.registerLanguage('csharp', csharp);

const widgetDir = join(siteDir, 'widgets');
const widgetMark = /^<!--\s*widget:\s*([a-z0-9-]+)\s*-->\s*([\s\S]*)$/;
const widgets = new Map();
for (const file of readdirSync(widgetDir).filter((name) => name.endsWith('.js'))) {
  widgets.set(file.replace(/\.js$/, ''), await import(pathToFileURL(join(widgetDir, file)).href));
}

const md = new MarkdownIt({
  html: false,
  highlight: (code, lang) =>
    hljs.getLanguage(lang) ? hljs.highlight(code, { language: lang }).value : '',
});
const escapeHtml = md.utils.escapeHtml;

let current;
let usedSlugs;
const assets = new Map();
const brokenLinks = [];
const anchorLinks = [];

function slugify(text) {
  const base = text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
  const seen = usedSlugs.get(base) ?? 0;
  usedSlugs.set(base, seen + 1);
  return seen ? `${base}-${seen}` : base;
}

function resolveRepoPath(href) {
  const [path, hash] = href.split('#');
  const repoPath = posix.normalize(posix.join(posix.dirname(current.source), path));
  const absolute = join(repoDir, repoPath);
  if (repoPath.startsWith('..') || !existsSync(absolute)) {
    brokenLinks.push(`${href} (in ${current.source})`);
    return { repoPath, absolute, hash, isDirectory: false };
  }
  return { repoPath, absolute, hash, isDirectory: statSync(absolute).isDirectory() };
}

md.core.ruler.push('journal', (state) => {
  const tokens = state.tokens;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.type === 'heading_open') {
      const inline = tokens[i + 1];
      const text = inline.children
        .filter((child) => child.type === 'text' || child.type === 'code_inline')
        .map((child) => child.content)
        .join('');
      const level = Number(token.tag.slice(1));
      const id = slugify(text);
      if (level === 1 && !current.name) {
        current.name = text;
        continue;
      }
      token.attrSet('id', id);
      current.ids.add(id);
      const toc = current.toc;
      if (level === 2) toc.push({ id, text, children: [] });
      else if (level === 3 && toc.length) toc.at(-1).children.push({ id, text });
      const open = new state.Token('link_open', 'a', 1);
      open.attrSet('class', 'anchor');
      open.attrSet('href', `#${id}`);
      inline.children.unshift(open);
      inline.children.push(new state.Token('link_close', 'a', -1));
    }
    if (token.type !== 'inline') continue;
    const mark = token.content.match(widgetMark);
    if (mark) {
      const [, name, fallback] = mark;
      if (!widgets.has(name)) throw new Error(`No site/widgets/${name}.js for the widget in ${current.source}`);
      if (!fallback.trim()) throw new Error(`Widget "${name}" in ${current.source} has no fallback line`);
      if (current.widgets.has(name)) throw new Error(`Widget "${name}" is used twice in ${current.source}`);
      const figure = new state.Token('html_block', '', 0);
      figure.content = `<figure class="widget" id="widget-${name}" data-widget="${name}">\n${widgets.get(name).html()}\n</figure>\n`;
      tokens.splice(i - 1, 3, figure);
      current.widgets.add(name);
      current.ids.add(`widget-${name}`);
      i -= 1;
      continue;
    }
    for (const child of token.children) {
      if (child.type === 'link_open') {
        const href = child.attrGet('href');
        if (child.attrGet('class') === 'anchor' || /^[a-z][a-z0-9+.-]*:/i.test(href)) continue;
        if (href.startsWith('#')) {
          anchorLinks.push({ from: current, to: current, hash: href.slice(1) });
          continue;
        }
        const target = resolveRepoPath(href);
        const page = pages.find((p) => p.source === target.repoPath);
        if (page) {
          if (target.hash) anchorLinks.push({ from: current, to: page, hash: target.hash });
          child.attrSet('href', `${urlOf(page)}${target.hash ? `#${target.hash}` : ''}`);
          continue;
        }
        const kind = target.isDirectory ? 'tree' : 'blob';
        child.attrSet('href', `${repoUrl}/${kind}/main/${target.repoPath}${target.hash ? `#${target.hash}` : ''}`);
      }
      if (child.type === 'image') {
        const src = child.attrGet('src');
        if (/^[a-z][a-z0-9+.-]*:/i.test(src)) continue;
        const target = resolveRepoPath(src);
        assets.set(target.repoPath, target.absolute);
        child.attrSet('src', `${base}/assets/${target.repoPath}`);
      }
    }
  }
});

const renderFence = md.renderer.rules.fence;
md.renderer.rules.fence = (tokens, idx, options, env, self) =>
  tokens[idx].info.trim() === 'mermaid'
    ? `<pre class="mermaid">${escapeHtml(tokens[idx].content)}</pre>\n`
    : renderFence(tokens, idx, options, env, self);
md.renderer.rules.table_open = () => '<div class="table-wrap"><table>\n';
md.renderer.rules.table_close = () => '</table></div>\n';

for (const page of pages) {
  current = page;
  usedSlugs = new Map();
  page.body = md.render(readFileSync(join(repoDir, page.source), 'utf8'));
  if (!page.name) throw new Error(`${page.source} has no level-1 heading`);
}

if (brokenLinks.length) {
  throw new Error(`Links to files missing from the repo: ${brokenLinks.join(', ')}`);
}
const deadAnchors = anchorLinks
  .filter(({ to, hash }) => !to.ids.has(decodeURIComponent(hash)))
  .map(({ from, to, hash }) => `${to.source}#${hash} (in ${from.source})`);
if (deadAnchors.length) {
  throw new Error(`Links to headings that do not exist: ${deadAnchors.join(', ')}`);
}

const tocList = (items) =>
  `<ol>${items
    .map((item) => `<li><a href="#${item.id}">${escapeHtml(item.text)}</a>${item.children?.length ? tocList(item.children) : ''}</li>`)
    .join('')}</ol>`;

const siteNav = (page) =>
  `<nav class="sitenav" aria-label="Pages"><ol>${pages
    .map((p) => `<li><a href="${urlOf(p)}"${p === page ? ' aria-current="page"' : ''}>${escapeHtml(p === home ? 'Overview' : p.name)}</a></li>`)
    .join('')}</ol></nav>`;

const movedAnchors = Object.fromEntries(
  pages.filter((page) => page.journal && page !== home).flatMap((page) => [...page.ids].filter((id) => !home.ids.has(id)).map((id) => [id, urlOf(page)])),
);
const redirectScript = `<script>
{
  const moved = ${JSON.stringify(movedAnchors)};
  const id = decodeURIComponent(location.hash.slice(1));
  if (Object.hasOwn(moved, id)) location.replace(moved[id] + location.hash);
}
</script>`;

const mermaidScript = `<script src="${base}/mermaid.min.js" defer></script>
<script>
addEventListener('DOMContentLoaded', () => {
  const dark = matchMedia('(prefers-color-scheme: dark)').matches;
  mermaid.initialize({ startOnLoad: true, theme: dark ? 'dark' : 'default', securityLevel: 'strict' });
});
</script>`;
const style = readFileSync(join(siteDir, 'style.css'), 'utf8');

function renderPage(page) {
  page.usesMermaid = page.body.includes('<pre class="mermaid">');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(page === home ? home.name : `${page.name} — ${home.name}`)}</title>
<meta name="description" content="Teaching notes on building a small language model by hand, one step at a time.">
<style>
${style}</style>
</head>
<body>
<div class="page${page.wide ? ' wide' : ''}">
<div class="side">
<p class="back"><a href="/">← ai.isayenko.net</a></p>
${siteNav(page)}
<details class="toc" id="toc">
<summary>On this page</summary>
${tocList(page.toc)}
</details>
</div>
<main>
${page.body}
<footer>Source: <a href="${repoUrl}/blob/main/${page.source}">${page.source}</a> in <a href="${repoUrl}">alexisayenko/learning-llm</a>.</footer>
</main>
</div>
<script>
if (matchMedia('(min-width: 1100px)').matches) document.getElementById('toc').open = true;
</script>
${page === home ? redirectScript : ''}
${page.usesMermaid ? mermaidScript : ''}
${[...page.widgets].map((name) => `<script type="module" src="${base}/widgets/${name}.js"></script>`).join('\n')}
</body>
</html>
`;
}

rmSync(distDir, { recursive: true, force: true });
for (const page of pages) {
  const dir = join(outDir, page.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), renderPage(page));
  console.log(`Built ${join('dist', base, page.slug, 'index.html')}: "${page.name}", ${page.toc.length} sections`);
}
if (pages.some((page) => page.usesMermaid)) {
  cpSync(join(siteDir, 'node_modules/mermaid/dist/mermaid.min.js'), join(outDir, 'mermaid.min.js'));
}
if (pages.some((page) => page.widgets.size)) {
  cpSync(widgetDir, join(outDir, 'widgets'), { recursive: true });
}
for (const [repoPath, absolute] of assets) {
  const to = join(outDir, 'assets', repoPath);
  mkdirSync(dirname(to), { recursive: true });
  cpSync(absolute, to);
}

// The rest of the site: the index page, the designer and the redirects from the ontology's old paths.
const version = Date.now().toString(36);
const copyPage = (from, to) =>
  writeFileSync(join(distDir, to), readFileSync(from, 'utf8').replaceAll('?v=BUILD', `?v=${version}`));
copyPage(join(siteDir, 'index.html'), 'index.html');
const designerDir = join(repoDir, 'designer');
mkdirSync(join(distDir, 'designer'), { recursive: true });
for (const file of ['base.css', 'nn-designer.css', 'nn-designer.js']) {
  cpSync(join(designerDir, file), join(distDir, 'designer', file));
}
copyPage(join(designerDir, 'index.html'), join('designer', 'index.html'));
const oldOntologyPages = readdirSync(join(repoDir, 'ontology/kb'))
  .filter((file) => file.endsWith('.md') && file !== 'index.md')
  .map((file) => file.replace(/\.md$/, ''));
writeFileSync(
  join(distDir, '_redirects'),
  oldOntologyPages.flatMap((page) => [`/${page}/ /ontology/${page}/ 301`, `/${page} /ontology/${page}/ 301`]).join('\n') + '\n',
);
console.log(`Built the index page, the designer and ${oldOntologyPages.length} ontology redirects`);
