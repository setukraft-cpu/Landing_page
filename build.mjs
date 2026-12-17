import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist');
const ASSETS_DIR = path.join(__dirname, 'assets');
const ZIPS_DIR = path.join(__dirname, 'zips');
const ZIP_PATH = path.join(ZIPS_DIR, 'setukraft-landing-build.zip');

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function minifyCssSafe(css) {
  return (
    css
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s+/gm, '')
      .replace(/\n{2,}/g, '\n')
      .trim() + '\n'
  );
}

function optimizeHtmlForShare(html) {
  return (
    html
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(
        /(href|src|srcset)="\/(assets\/|styles\/|scripts\/|site\.webmanifest|sitemap\.xml)/g,
        '$1="./$2'
      )
      .replace(/\n{3,}/g, '\n\n')
      .trim() + '\n'
  );
}

async function copyRecursive(src, dest) {
  const stat = await fs.stat(src);
  if (stat.isDirectory()) {
    await fs.mkdir(dest, { recursive: true });
    const entries = await fs.readdir(src);
    for (const entry of entries) {
      await copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.copyFile(src, dest);
  }
}

function hasBinary(cmd) {
  try {
    execFileSync('which', [cmd], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

async function needsRebuild(srcPath, targetPath) {
  try {
    const [srcSt, tgtSt] = await Promise.all([fs.stat(srcPath), fs.stat(targetPath)]);
    return srcSt.mtimeMs > tgtSt.mtimeMs;
  } catch {
    return true;
  }
}

/**
 * Automatically converts new/updated JPG/PNG images in assets/ to WebP & AVIF.
 */
async function ensureModernImages() {
  const canWebp = hasBinary('cwebp');
  const canAvif = hasBinary('avifenc');
  if (!canWebp && !canAvif) return { converted: [] };

  const entries = await fs.readdir(ASSETS_DIR);
  const converted = [];

  for (const name of entries) {
    if (!/\.(jpe?g|png)$/i.test(name)) continue;
    const srcPath = path.join(ASSETS_DIR, name);
    const stem = name.replace(/\.(jpe?g|png)$/i, '');

    if (canWebp) {
      const webpPath = path.join(ASSETS_DIR, `${stem}.webp`);
      if (await needsRebuild(srcPath, webpPath)) {
        execFileSync('cwebp', ['-quiet', '-q', '82', srcPath, '-o', webpPath]);
        converted.push(`${stem}.webp`);
      }
    }

    // Social OG image stays JPEG/WebP; convert content showcase images to AVIF
    if (canAvif && stem !== 'og-image') {
      const avifPath = path.join(ASSETS_DIR, `${stem}.avif`);
      if (await needsRebuild(srcPath, avifPath)) {
        execFileSync('avifenc', ['-q', '62', '--speed', '6', srcPath, avifPath], {
          stdio: 'ignore'
        });
        converted.push(`${stem}.avif`);
      }
    }
  }

  return { converted };
}

function renderDirectoryCards(pages, useTrailingSlash = true) {
  return pages
    .map((p) => {
      const cleanRel = p.path.replace(/^\/+/, '');
      const href = useTrailingSlash ? `./${cleanRel}/` : p.path;
      return `            <a class="seo-topic-card" href="${escapeHtml(href)}">
              <span class="seo-topic-cat">${escapeHtml(p.category)}</span>
              <strong>${escapeHtml(p.label)}</strong>
              <span>${escapeHtml(p.description.slice(0, 76))}...</span>
            </a>`;
    })
    .join('\n');
}

function generateSitemapXml(seoConfig) {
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
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${siteUrl}/</loc>
    <lastmod>${homeLastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
    <image:image>
      <image:loc>${siteUrl}/assets/og-image.jpg</image:loc>
      <image:title>Setukraft — Build. Automate. Grow.</image:title>
    </image:image>
    <image:image>
      <image:loc>${siteUrl}/assets/project-hospitality.jpg</image:loc>
      <image:title>Sahyadri Retreat &amp; Banquets — Hospitality Booking Portal</image:title>
    </image:image>
    <image:image>
      <image:loc>${siteUrl}/assets/project-events.jpg</image:loc>
      <image:title>Utsav Event Concierge — AI Chatbot &amp; QR Check-in</image:title>
    </image:image>
    <image:image>
      <image:loc>${siteUrl}/assets/project-portal.jpg</image:loc>
      <image:title>LaunchPad Client &amp; Mobile Portal</image:title>
    </image:image>
    <image:image>
      <image:loc>${siteUrl}/assets/project-analytics.jpg</image:loc>
      <image:title>PulseOps Reporting Hub — BI Analytics Dashboard</image:title>
    </image:image>
  </url>
${pageUrls}
</urlset>
`;
}

function renderSeoSubpage({ page, seoConfig, headerHtml, footerHtml, chatbotHtml }) {
  const segments = page.path.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  const relRoot = '../'.repeat(segments.length);
  const canonical = `${seoConfig.siteUrl}${page.path}`;
  const imgStem = page.image.replace(/^\/+/, '');
  const focusSlug = segments[segments.length - 1];

  const fixRelativeLinks = (snippet) =>
    snippet
      .replace(/(href|src|srcset)="\/(assets\/|styles\/|scripts\/|site\.webmanifest|sitemap\.xml)/g, `$1="${relRoot}$2`)
      .replace(/href="#top"/g, `href="${relRoot}"`)
      .replace(/href="#(services|projects|process|about|contact)"/g, `href="${relRoot}#$1"`);

  const siblingCards = seoConfig.pages
    .filter((other) => other.path !== page.path)
    .slice(0, 3)
    .map((other) => {
      const targetHref = `${relRoot}${other.path.replace(/^\/+/, '')}/`;
      return `          <a class="seo-topic-card" href="${escapeHtml(targetHref)}">
            <span class="seo-topic-cat">${escapeHtml(other.category)}</span>
            <strong>${escapeHtml(other.label)}</strong>
            <span>Explore solution →</span>
          </a>`;
    })
    .join('\n');

  const ldGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${canonical}#webpage`,
        url: canonical,
        name: page.title,
        description: page.description,
        dateModified: page.lastmod,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${seoConfig.siteUrl}/#website` }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${seoConfig.siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: page.label, item: canonical }
        ]
      },
      {
        '@type': 'Service',
        name: page.label,
        serviceType: page.serviceValue,
        description: page.description,
        provider: {
          '@type': 'Organization',
          name: 'Setukraft',
          url: `${seoConfig.siteUrl}/`,
          email: 'setukraft@gmail.com'
        },
        areaServed: ['Pune', 'Maharashtra', 'India', 'Worldwide']
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: page.faq.q,
            acceptedAnswer: { '@type': 'Answer', text: page.faq.a }
          }
        ]
      }
    ]
  };

  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(page.title)}</title>
  <meta name="description" id="meta-description" content="${escapeHtml(page.description)}">
  <meta name="keywords" id="meta-keywords" content="${escapeHtml(page.keywords)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <link rel="canonical" id="canonical-link" href="${escapeHtml(canonical)}">
  <meta name="theme-color" id="meta-theme-color" content="#030A1D">
  <link rel="icon" type="image/svg+xml" href="${relRoot}assets/favicon.svg">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Setukraft">
  <meta property="og:url" id="og-url" content="${escapeHtml(canonical)}">
  <meta property="og:title" id="og-title" content="${escapeHtml(page.title)}">
  <meta property="og:description" id="og-description" content="${escapeHtml(page.description)}">
  <meta property="og:image" content="${seoConfig.siteUrl}/${imgStem}.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" id="twitter-title" content="${escapeHtml(page.title)}">
  <meta name="twitter:description" id="twitter-description" content="${escapeHtml(page.description)}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;600&family=Plus+Jakarta+Sans:ital,wght@0,600;0,700;0,800;1,700&display=swap" rel="stylesheet">
  <script>
    (() => {
      try {
        const saved = localStorage.getItem('setukraft-theme');
        if (saved === 'light' || saved === 'dark') document.documentElement.dataset.theme = saved;
        else if (window.matchMedia('(prefers-color-scheme: light)').matches) document.documentElement.dataset.theme = 'light';
      } catch {}
    })();
  </script>
  <link rel="stylesheet" href="${relRoot}styles/main.css">
  <script type="application/ld+json">${JSON.stringify(ldGraph)}</script>
</head>
<body id="top">
  <a class="skip-link" href="#main-content">Skip to main content</a>
  ${fixRelativeLinks(headerHtml)}

  <main id="main-content">
    <section class="section seo-subpage-hero">
      <div class="container seo-subpage-grid">
        <div class="hero-copy">
          <a href="${relRoot}" class="section-kicker" style="text-decoration:none;">← SETUKRAFT · ${escapeHtml(page.category.toUpperCase())}</a>
          <h1>${escapeHtml(page.h1)}</h1>
          <p class="section-lead">${escapeHtml(page.lead)}</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="${relRoot}?focus=${encodeURIComponent(focusSlug)}#contact">Discuss this scope →</a>
            <a class="btn btn-outline" href="mailto:setukraft@gmail.com">setukraft@gmail.com</a>
          </div>
        </div>

        <figure class="seo-subpage-plate">
          <picture>
            <source srcset="${relRoot}${imgStem}.avif" type="image/avif">
            <source srcset="${relRoot}${imgStem}.webp" type="image/webp">
            <img src="${relRoot}${imgStem}.jpg" alt="${escapeHtml(page.imageAlt)}" width="1152" height="864" decoding="async">
          </picture>
        </figure>
      </div>
    </section>

    <section class="section band-alt">
      <div class="container" style="display:grid;gap:2.5rem;">
        <div>
          <span class="section-kicker">DELIVERABLES &amp; WORKFLOW</span>
          <h2 style="margin-top:0.65rem;">What we build &amp; how we ship it</h2>
        </div>

        <div class="service-rows">
          <article class="service-row">
            <h3>Key Capabilities</h3>
            <ul class="service-bullets">
${page.highlights.map((h) => `              <li>${escapeHtml(h)}</li>`).join('\n')}
            </ul>
          </article>

          <article class="service-row">
            <h3>3-Step Execution Plan</h3>
            <ul class="page-list">
${page.steps.map((s) => `              <li>${escapeHtml(s)}</li>`).join('\n')}
            </ul>
          </article>
        </div>

        <details class="faq-item" open>
          <summary>${escapeHtml(page.faq.q)}</summary>
          <div class="faq-body">
            <p>${escapeHtml(page.faq.a)}</p>
          </div>
        </details>

        <div style="display:grid;gap:1rem;">
          <span class="section-kicker">MORE SOLUTIONS</span>
          <div class="seo-directory-grid">
${siblingCards}
          </div>
        </div>
      </div>
    </section>
  </main>

  ${fixRelativeLinks(footerHtml)}
  ${fixRelativeLinks(chatbotHtml)}
  <script defer src="${relRoot}scripts/main.js"></script>
</body>
</html>
`;
}

async function build() {
  // 1. Convert any new/updated JPG/PNG images in assets/ -> WebP & AVIF
  const imgResult = await ensureModernImages();

  // 2. Clean dist/
  await fs.rm(DIST_DIR, { recursive: true, force: true });
  await fs.mkdir(path.join(DIST_DIR, 'styles'), { recursive: true });
  await fs.mkdir(path.join(DIST_DIR, 'scripts'), { recursive: true });

  // 3. Load SEO route catalog + base index.html
  const seoConfig = JSON.parse(
    await fs.readFile(path.join(__dirname, 'data', 'seo-pages.json'), 'utf8')
  );
  const rawHtml = await fs.readFile(path.join(__dirname, 'index.html'), 'utf8');

  // Sync homepage SEO directory cards from data/seo-pages.json
  const dirCardsDist = renderDirectoryCards(seoConfig.pages, true);
  const syncedHtml = rawHtml.replace(
    /<!-- SEO_DIRECTORY_START -->[\s\S]*?<!-- SEO_DIRECTORY_END -->/,
    `<!-- SEO_DIRECTORY_START -->\n${dirCardsDist}\n            <!-- SEO_DIRECTORY_END -->`
  );

  const distHtml = optimizeHtmlForShare(syncedHtml);
  await fs.writeFile(path.join(DIST_DIR, 'index.html'), distHtml, 'utf8');

  // Extract reusable header, footer & chatbot sections cleanly for generated SEO landing pages
  const headerMatch = rawHtml.match(/<header class="site-header"[\s\S]*?<\/header>/);
  const mobileDialogMatch = rawHtml.match(/<dialog id="mobile-nav-dialog"[\s\S]*?<\/dialog>/);
  const footerMatch = rawHtml.match(/<footer class="site-footer">[\s\S]*?<\/footer>/);
  const chatbotMatch = rawHtml.match(/<aside class="chatbot-dock"[\s\S]*?<\/aside>/);

  const headerHtml = `${headerMatch?.[0] || ''}\n  ${mobileDialogMatch?.[0] || ''}`;
  const footerHtml = footerMatch?.[0] || '';
  const chatbotHtml = chatbotMatch?.[0] || '';

  const generatedRoutes = [];
  for (const page of seoConfig.pages) {
    const cleanRel = page.path.replace(/^\/+|\/+$/g, '');
    const pageDir = path.join(DIST_DIR, cleanRel);
    await fs.mkdir(pageDir, { recursive: true });
    const subHtml = renderSeoSubpage({
      page,
      seoConfig,
      headerHtml,
      footerHtml,
      chatbotHtml
    });
    await fs.writeFile(path.join(pageDir, 'index.html'), subHtml, 'utf8');
    generatedRoutes.push(`dist/${cleanRel}/index.html`);
  }

  // 4. Process styles/main.css
  const rawCss = await fs.readFile(path.join(__dirname, 'styles', 'main.css'), 'utf8');
  const distCss = minifyCssSafe(rawCss);
  await fs.writeFile(path.join(DIST_DIR, 'styles', 'main.css'), distCss, 'utf8');

  // 5. Copy scripts/main.js & verify syntax
  await fs.copyFile(
    path.join(__dirname, 'scripts', 'main.js'),
    path.join(DIST_DIR, 'scripts', 'main.js')
  );
  execFileSync('node', ['--check', path.join(DIST_DIR, 'scripts', 'main.js')]);

  // 6. Generate accurate sitemap.xml (root + dist/) with real per-page lastmod dates
  const sitemapXml = generateSitemapXml(seoConfig);
  await fs.writeFile(path.join(__dirname, 'sitemap.xml'), sitemapXml, 'utf8');

  // 7. Copy static SEO & brand assets (including .avif, .webp, .jpg, .svg)
  await copyRecursive(ASSETS_DIR, path.join(DIST_DIR, 'assets'));
  for (const file of ['robots.txt', 'sitemap.xml', 'site.webmanifest']) {
    await fs.copyFile(path.join(__dirname, file), path.join(DIST_DIR, file));
  }

  // 8. Adjust manifest icon path to relative for subfolder portability
  const manifestRaw = await fs.readFile(path.join(DIST_DIR, 'site.webmanifest'), 'utf8');
  const manifest = JSON.parse(manifestRaw);
  manifest.start_url = './';
  if (Array.isArray(manifest.icons)) {
    manifest.icons = manifest.icons.map((icon) => ({
      ...icon,
      src: icon.src.startsWith('/') ? `.${icon.src}` : icon.src
    }));
  }
  await fs.writeFile(
    path.join(DIST_DIR, 'site.webmanifest'),
    JSON.stringify(manifest, null, 2) + '\n',
    'utf8'
  );

  // 9. Create shareable zip archive in zips/ when running locally
  let zipCreated = false;
  if (hasBinary('zip') && !process.env.CF_PAGES) {
    await fs.mkdir(ZIPS_DIR, { recursive: true });
    await fs.rm(ZIP_PATH, { force: true });
    execFileSync('zip', ['-r', '-q', ZIP_PATH, '.'], { cwd: DIST_DIR });
    zipCreated = true;
  }

  // 10. Print build summary
  const files = [
    'index.html',
    'styles/main.css',
    'scripts/main.js',
    'assets/favicon.svg',
    'assets/og-image.jpg',
    'robots.txt',
    'sitemap.xml',
    'site.webmanifest'
  ];

  console.log('Setukraft production build complete:\n');
  for (const rel of files) {
    const st = await fs.stat(path.join(DIST_DIR, rel));
    console.log(`  dist/${rel} (${(st.size / 1024).toFixed(1)} KB)`);
  }
  console.log(`\n  Auto-generated SEO pages (${generatedRoutes.length}):`);
  for (const r of generatedRoutes) {
    console.log(`    ${r}`);
  }
  if (imgResult.converted.length > 0) {
    console.log(`\n  Images converted: ${imgResult.converted.join(', ')}`);
  }
  if (zipCreated) {
    const zipStat = await fs.stat(ZIP_PATH);
    console.log(`\n  Shareable archive: zips/setukraft-landing-build.zip (${(zipStat.size / 1024).toFixed(1)} KB)`);
  } else {
    console.log('\n  Shareable archive skipped in CI/Cloudflare environment.');
  }
}

build().catch((err) => {
  console.error('Build failed:', err);
  process.exit(1);
});
