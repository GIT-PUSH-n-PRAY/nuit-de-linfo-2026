// Runs Lighthouse (mobile + desktop) and fails if a score drops below the budget.
// Usage: node scripts/lighthouse.mjs [url]   (default: the live /casino page)
import { execFileSync } from 'node:child_process'
import { readFileSync, mkdirSync } from 'node:fs'

const url = process.argv[2] ?? 'https://nuit-info-2026-mnemo.vercel.app/casino'
const budget = { performance: 90, accessibility: 100, 'best-practices': 95, seo: 95 }
mkdirSync('lighthouse', { recursive: true })
let failed = false

for (const form of ['mobile', 'desktop']) {
  const out = `lighthouse/${form}.json`
  const args = [url, '--quiet', '--chrome-flags=--headless=new', '--output=json', `--output-path=${out}`,
    '--only-categories=performance,accessibility,best-practices,seo']
  if (form === 'desktop') args.push('--preset=desktop')
  execFileSync(process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm', ['exec', 'lighthouse', ...args], { stdio: 'inherit', shell: process.platform === 'win32' })
  const r = JSON.parse(readFileSync(out, 'utf8'))
  const line = Object.entries(budget).map(([k, min]) => {
    const s = Math.round(r.categories[k].score * 100)
    if (s < min) failed = true
    return `${r.categories[k].title} ${s}${s < min ? ` (< ${min}!)` : ''}`
  })
  const a = r.audits
  console.log(`${form.padEnd(8)} ${line.join(' | ')}`)
  console.log(`         LCP ${a['largest-contentful-paint'].displayValue} | TBT ${a['total-blocking-time'].displayValue} | CLS ${a['cumulative-layout-shift'].displayValue}`)
}
process.exit(failed ? 1 : 0)
