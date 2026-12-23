import { defineConfig } from 'astro/config'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// The public address is the one environment value this site needs. Set SITE_URL for the production build only
// (for example SITE_URL=https://rakshak-d-portfolio.vercel.app); every other build, including previews and local runs,
// gets no canonical link, `noindex` and a robots.txt that disallows crawling.
const raw = (process.env.SITE_URL || '').trim()
let site
if (raw) {
  const url = URL.canParse(raw) ? new URL(raw) : null
  const label = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i
  if (!url || !/^https:\/\/[a-z0-9.-]+(?::[0-9]+)?\/?$/i.test(raw)
      || !url.hostname.includes('.') || !url.hostname.split('.').every((part) => label.test(part))
      || /(?:^|\.)localhost$|^[0-9.]+$/i.test(url.hostname)) {
    throw new Error('SITE_URL must be an https origin with a public hostname and no path')
  }
  site = url.origin
}

/** robots.txt and sitemap.xml follow the same switch as the canonical link. */
const crawlFiles = {
  name: 'crawl-files',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const out = fileURLToPath(dir)
      if (!site) {
        fs.writeFileSync(path.join(out, 'robots.txt'), 'User-agent: *\nDisallow: /\n')
        return
      }
      fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`)
      const day = new Date().toISOString().slice(0, 10)
      fs.writeFileSync(
        path.join(out, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${site}/</loc><lastmod>${day}</lastmod></url>\n  <url><loc>${site}/plain</loc><lastmod>${day}</lastmod></url>\n</urlset>\n`,
      )
    },
  },
}

// Nothing is inlined as data: the security policy in vercel.json only allows fonts and scripts from the site itself.
export default defineConfig({ site, devToolbar: { enabled: false }, integrations: [crawlFiles], vite: { build: { assetsInlineLimit: 0 } } })
