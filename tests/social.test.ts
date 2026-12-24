import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

it('has a link preview whose picture exists, at the size it claims, small enough for every app', () => {
  const html = readFileSync('index.html', 'utf8')
  const tag = (name: string) => html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]+)"`))?.[1]
  for (const t of ['og:title', 'og:description', 'og:image:alt', 'twitter:card']) expect(tag(t), t).toBeTruthy()
  const url = tag('og:image')!
  expect(url).toMatch(/^https:\/\//)
  expect(url.startsWith(tag('og:url')!)).toBe(true)
  const jpg = readFileSync(`public/${url.split('/').pop()}`)
  expect(jpg.length).toBeLessThan(300_000)
  // The frame header of a JPEG holds height, then width.
  let i = 2
  while (jpg[i + 1] < 0xc0 || jpg[i + 1] > 0xc2) i += 2 + jpg.readUInt16BE(i + 2)
  expect([jpg.readUInt16BE(i + 7), jpg.readUInt16BE(i + 5)].map(String)).toEqual([tag('og:image:width'), tag('og:image:height')])
})
