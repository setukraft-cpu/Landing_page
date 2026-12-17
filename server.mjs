import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const USE_DIST = process.argv.includes('--dist');
const ROOT_DIR = USE_DIST ? path.join(__dirname, 'dist') : __dirname;
const PORT = Number(process.env.PORT) || 4173;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon'
};

const FOCUS_TO_ROUTE = {
  web: '/services/web-applications',
  'web-applications': '/services/web-applications',
  chatbots: '/services/ai-chatbots',
  'ai-chatbots': '/services/ai-chatbots',
  automation: '/services/ai-chatbots',
  analytics: '/services/data-analytics',
  'data-analytics': '/services/data-analytics',
  data: '/services/data-analytics',
  hospitality: '/solutions/hospitality',
  events: '/solutions/events',
  startups: '/solutions/startups'
};

async function loadSeoConfig() {
  const raw = await fs.readFile(path.join(__dirname, 'data', 'seo-pages.json'), 'utf8');
  return JSON.parse(raw);
}

function escapeAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function injectDynamicSeo(html, siteUrl, routePath, page) {
  const canonicalUrl = `${siteUrl}${routePath}`;
  let out = html
    .replace(
      /(href|src|srcset)="\.\/(assets\/|styles\/|scripts\/|site\.webmanifest|sitemap\.xml)/g,
      '$1="/$2'
    )
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeAttr(page.title)}</title>`)
    .replace(
      /<meta name="description"[^>]*>/,
      `<meta name="description" id="meta-description" content="${escapeAttr(page.description)}">`
    )
    .replace(
      /<meta name="keywords"[^>]*>/,
      `<meta name="keywords" id="meta-keywords" content="${escapeAttr(page.keywords)}">`
    )
    .replace(
      /<link rel="canonical"[^>]*>/,
      `<link rel="canonical" id="canonical-link" href="${escapeAttr(canonicalUrl)}">`
    )
    .replace(
      /<meta property="og:url"[^>]*>/,
      `<meta property="og:url" id="og-url" content="${escapeAttr(canonicalUrl)}">`
    )
    .replace(
      /<meta property="og:title"[^>]*>/,
      `<meta property="og:title" id="og-title" content="${escapeAttr(page.title)}">`
    )
    .replace(
      /<meta property="og:description"[^>]*>/,
      `<meta property="og:description" id="og-description" content="${escapeAttr(page.description)}">`
    )
    .replace(
      /<meta name="twitter:url"[^>]*>/,
      `<meta name="twitter:url" id="twitter-url" content="${escapeAttr(canonicalUrl)}">`
    )
    .replace(
      /<meta name="twitter:title"[^>]*>/,
      `<meta name="twitter:title" id="twitter-title" content="${escapeAttr(page.title)}">`
    )
    .replace(
      /<meta name="twitter:description"[^>]*>/,
      `<meta name="twitter:description" id="twitter-description" content="${escapeAttr(page.description)}">`
    );

  const dynamicLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    url: canonicalUrl,
    name: page.title,
    description: page.description,
    dateModified: page.lastmod,
    isPartOf: { '@id': `${siteUrl}/#website` }
  });

  return out.replace(
    '</head>',
    `  <script type="application/ld+json" id="dynamic-seo-ld">${dynamicLd}</script>\n</head>`
  );
}

function buildDynamicSitemap(seoConfig) {
  const { siteUrl, homeLastmod, pages } = seoConfig;
  const pageUrls = pages
    .map(
      (p) => `  <url>
    <loc>${siteUrl}${p.path}</loc>
    <lastmod>${p.lastmod}</lastmod>
    <changefreq>${p.changefreq || 'monthly'}</changefreq>
    <priority>${p.priority || '0.85'}</priority>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${siteUrl}/</loc>
    <lastmod>${homeLastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
${pageUrls}
</urlset>
`;
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
  const reqPath = parsedUrl.pathname.replace(/\/+$/, '') || '/';
  const seoConfig = await loadSeoConfig();

  if (reqPath === '/sitemap.xml') {
    const xml = buildDynamicSitemap(seoConfig);
    res.writeHead(200, {
      'Content-Type': 'application/xml; charset=utf-8',
      'X-Robots-Tag': 'index, follow',
      'Cache-Control': 'public, max-age=3600'
    });
    res.end(xml);
    return;
  }

  const pageMap = new Map(seoConfig.pages.map((p) => [p.path, p]));
  const focusParam = (parsedUrl.searchParams.get('focus') || '').toLowerCase();
  const focusRoute = FOCUS_TO_ROUTE[focusParam];
  const matchedPage =
    pageMap.get(reqPath) || (reqPath === '/' && focusRoute ? pageMap.get(focusRoute) : null);

  if (matchedPage) {
    try {
      const preRenderedPath = path.join(ROOT_DIR, matchedPage.path.replace(/^\/+/, ''), 'index.html');
      let body = null;
      if (USE_DIST && pageMap.has(reqPath)) {
        body = await fs.readFile(preRenderedPath, 'utf8');
      } else {
        const indexHtml = await fs.readFile(path.join(ROOT_DIR, 'index.html'), 'utf8');
        body = injectDynamicSeo(indexHtml, seoConfig.siteUrl, matchedPage.path, matchedPage);
      }
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Robots-Tag': 'index, follow, max-image-preview:large',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Cache-Control': 'public, max-age=300'
      });
      res.end(body);
      return;
    } catch {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Internal Server Error');
      return;
    }
  }

  const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(ROOT_DIR, safePath === '/' ? 'index.html' : safePath);

  try {
    const stat = await fs.stat(filePath);
    if (stat.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    const content = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const isHtml = ext === '.html';
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Robots-Tag': isHtml ? 'index, follow, max-image-preview:large' : 'all',
      'Cache-Control': isHtml ? 'public, max-age=300' : 'public, max-age=86400'
    });
    res.end(content);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found');
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(
    `Setukraft (${USE_DIST ? 'dist' : 'src'}) running with Dynamic SEO at http://127.0.0.1:${PORT}`
  );
});
