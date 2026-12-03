// One-time script. Restores the saved dark theme and updates six outdated tests.
// It checks every piece of text before changing anything and stops if one is not found.
// Run once from the project folder:  node scripts/apply-part2.mjs   then delete this file.
import { readFileSync, writeFileSync } from 'node:fs'

const edits = [
  ['app/layout.tsx', [
    ["import { Analytics } from '@vercel/analytics/next'\n", "import { Analytics } from '@vercel/analytics/next'\nimport { THEME_INIT_SCRIPT } from '@/lib/theme'\n"],
    ['<html lang="en" className="light">', '<html lang="en" className="light" suppressHydrationWarning>'],
    ['      <head>\n        <script\n          dangerouslySetInnerHTML={{\n            __html:\n              "window.addEventListener',
     '      <head>\n        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />\n        <script\n          dangerouslySetInnerHTML={{\n            __html:\n              "window.addEventListener'],
  ]],
  ['components/header.tsx', [
    ["import { cn } from '@/lib/utils'\n", "import { cn } from '@/lib/utils'\nimport { applyTheme, saveTheme, currentTheme, THEME_STORAGE_KEY, type Theme } from '@/lib/theme'\n"],
    ["    setMounted(true)\n    setIsDark(document.documentElement.classList.contains('dark'))\n",
     "    setMounted(true)\n    setIsDark(currentTheme() === 'dark')\n\n    // Follow a theme change made in another tab\n    const onStorage = (e: StorageEvent) => {\n      if (e.key !== THEME_STORAGE_KEY) return\n      const t: Theme = e.newValue === 'dark' ? 'dark' : 'light'\n      applyTheme(t)\n      setIsDark(t === 'dark')\n    }\n    window.addEventListener('storage', onStorage)\n"],
    ['    return () => subscription.unsubscribe()', "    return () => {\n      subscription.unsubscribe()\n      window.removeEventListener('storage', onStorage)\n    }"],
    ["    document.documentElement.classList.toggle('dark')\n    setIsDark(!isDark)\n",
     "    const next: Theme = isDark ? 'light' : 'dark'\n    applyTheme(next)\n    saveTheme(next)\n    setIsDark(next === 'dark')\n"],
  ]],
  ['tests/account-shell-stage17.test.mjs', [
    ["/router\\.push\\('\\/login'\\)/.test(tenant) && /router\\.push\\('\\/login'\\)/.test(landlord)",
     "/router\\.push\\('\\/login'\\)/.test(tenant) && /router\\.push\\('\\/login\\?redirect=\\/dashboard'\\)/.test(landlord)"],
  ]],
  ['tests/landlord-dashboard-part1.test.mjs', [
    ["/router\\.push\\('\\/login'\\)/.test(layout), 'signed-out visitors still go to /login'",
     "/router\\.push\\('\\/login\\?redirect=\\/dashboard'\\)/.test(layout), 'signed-out visitors go to /login and come back to the dashboard'"],
  ]],
  ['tests/tenant-dashboard-contract.test.mjs', [
    ['/\\.update\\(\\{ full_name: fullName, phone \\}\\)/', '/\\.update\\(\\{ full_name: cleanName, phone: cleanPhone \\|\\| null \\}\\)/'],
  ]],
  ['tests/handover.test.mjs', [
    ["m.adminState('waiting', 'a', null), 'Waiting for the landlord'", "m.adminState('waiting', 'a', null), 'Tenant confirmed. Window open'"],
    ["m.adminState('completed', 'a', 'b'), 'Both confirmed'", "m.adminState('completed', 'a', 'b'), 'Completed'"],
  ]],
  ['tests/tenancy-record.test.mjs', [
    ["chips.handover.value, 'Waiting for the landlord'", "chips.handover.value, 'You confirmed. 48-hour window to raise a problem'"],
    ["m.handoverChip(t.handover, 'landlord', true).value, 'Waiting for you to confirm'", "m.handoverChip(t.handover, 'landlord', true).value, 'Tenant confirmed. 48-hour window running'"],
  ]],
  ['tests/admin-text-size-stage18e.test.mjs', [
    ["'inspections', 'messages', 'offers'", "'inspections', 'contact-messages', 'offers'"],
  ]],
]

// Check everything first, write only if all of it matches.
const planned = []
for (const [file, pairs] of edits) {
  let text = readFileSync(file, 'utf8')
  const crlf = text.includes('\r\n')
  if (crlf) text = text.replace(/\r\n/g, '\n')
  for (const [from, to] of pairs) {
    const n = text.split(from).length - 1
    if (n !== 1) { console.error(`STOP: ${file}: expected 1 match, found ${n} for:\n${from.slice(0, 90)}`); process.exit(1) }
    text = text.replace(from, () => to)
  }
  planned.push([file, crlf ? text.replace(/\n/g, '\r\n') : text])
}
for (const [file, text] of planned) writeFileSync(file, text)
console.log('Done: ' + planned.length + ' files updated.')
