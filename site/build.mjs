import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js/lib/core';
import csharp from 'highlight.js/lib/languages/csharp';

const siteDir = dirname(fileURLToPath(import.meta.url));
const repoDir = join(siteDir, '..');
const outDir = join(siteDir, 'dist');
const sourcePath = 'docs/journal.md';
const repoUrl = 'https://github.com/alexisayenko/learning-llm';

hljs.registerLanguage('csharp', csharp);

const md = new MarkdownIt({
  html: false,
  highlight: (code, lang) =>
    hljs.getLanguage(lang) ? hljs.highlight(code, { language: lang }).value : '',
});
const escapeHtml = md.utils.escapeHtml;

const toc = [];
const usedSlugs = new Map();
let title = '';
const assets = new Set();
const brokenLinks = [];

function slugify(text) {
  const base = text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
  const seen = usedSlugs.get(base) ?? 0;
  usedSlugs.set(base, seen + 1);
  return seen ? `${base}-${seen}` : base;
}

function resolveRepoPath(href) {
  const [path, hash] = href.split('#');
  const repoPath = posix.normalize(posix.join(posix.dirname(sourcePath), path));
  const absolute = join(repoDir, repoPath);
  if (repoPath.startsWith('..') || !existsSync(absolute)) {
    brokenLinks.push(href);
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
      if (level === 1 && !title) {
        title = text;
        continue;
      }
      const id = slugify(text);
      token.attrSet('id', id);
      if (level === 2) toc.push({ id, text, children: [] });
      else if (level === 3 && toc.length) toc.at(-1).children.push({ id, text });
      const open = new state.Token('link_open', 'a', 1);
      open.attrSet('class', 'anchor');
      open.attrSet('href', `#${id}`);
      inline.children.unshift(open);
      inline.children.push(new state.Token('link_close', 'a', -1));
    }
    if (token.type !== 'inline') continue;
    for (const child of token.children) {
      if (child.type === 'link_open') {
        const href = child.attrGet('href');
        if (href.startsWith('#') || /^[a-z][a-z0-9+.-]*:/i.test(href)) continue;
        const target = resolveRepoPath(href);
        const kind = target.isDirectory ? 'tree' : 'blob';
        child.attrSet('href', `${repoUrl}/${kind}/main/${target.repoPath}${target.hash ? `#${target.hash}` : ''}`);
      }
      if (child.type === 'image') {
        const src = child.attrGet('src');
        if (/^[a-z][a-z0-9+.-]*:/i.test(src)) continue;
        const target = resolveRepoPath(src);
        assets.add(target);
        child.attrSet('src', `/assets/${target.repoPath}`);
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

const body = md.render(readFileSync(join(repoDir, sourcePath), 'utf8'));

if (brokenLinks.length) {
  throw new Error(`Links to files missing from the repo: ${brokenLinks.join(', ')}`);
}
const anchors = new Set(usedSlugs.keys());
const deadAnchors = [...body.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]).filter((id) => !anchors.has(id));
if (deadAnchors.length) {
  throw new Error(`Links to headings that do not exist: ${deadAnchors.join(', ')}`);
}

const tocList = (items) =>
  `<ol>${items
    .map((item) => `<li><a href="#${item.id}">${escapeHtml(item.text)}</a>${item.children?.length ? tocList(item.children) : ''}</li>`)
    .join('')}</ol>`;

const usesMermaid = body.includes('<pre class="mermaid">');
const mermaidScript = usesMermaid
  ? `<script src="/mermaid.min.js" defer></script>
<script>
addEventListener('DOMContentLoaded', () => {
  const dark = matchMedia('(prefers-color-scheme: dark)').matches;
  mermaid.initialize({ startOnLoad: true, theme: dark ? 'dark' : 'default', securityLevel: 'strict' });
});
</script>`
  : '';

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="Teaching notes on building a small language model by hand, one step at a time.">
<style>
${readFileSync(join(siteDir, 'style.css'), 'utf8')}</style>
</head>
<body>
<div class="page">
<details class="toc" id="toc">
<summary>Contents</summary>
${tocList(toc)}
</details>
<main>
${body}
<footer>Source: <a href="${repoUrl}/blob/main/${sourcePath}">${sourcePath}</a> in <a href="${repoUrl}">alexisayenko/learning-llm</a>.</footer>
</main>
</div>
<script>
if (matchMedia('(min-width: 1100px)').matches) document.getElementById('toc').open = true;
</script>
${mermaidScript}
</body>
</html>
`;

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'index.html'), html);
if (usesMermaid) {
  cpSync(join(siteDir, 'node_modules/mermaid/dist/mermaid.min.js'), join(outDir, 'mermaid.min.js'));
}
for (const asset of assets) {
  const to = join(outDir, 'assets', asset.repoPath);
  mkdirSync(dirname(to), { recursive: true });
  cpSync(asset.absolute, to);
}
console.log(`Built ${join('dist', 'index.html')}: "${title}", ${toc.length} chapters`);
