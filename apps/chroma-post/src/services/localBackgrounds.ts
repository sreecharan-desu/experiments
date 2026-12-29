import { Background } from '../types'

/**
 * Built-in background presets, generated locally as SVG data URIs.
 * No external image API or key is needed.
 */

type Kind = 'abstract' | 'nature' | 'gradient' | 'texture' | 'minimal' | 'geometric' | 'studio'

const SIZE = 800

// small deterministic PRNG so a given seed always yields the same preset
function rng(seed: number) {
  let s = seed >>> 0 || 1
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

const hsl = (h: number, s: number, l: number) => `hsl(${Math.round(h) % 360} ${Math.round(s)}% ${Math.round(l)}%)`

function svg(body: string, defs = ''): string {
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}"><defs>${defs}</defs>${body}</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`
}

function linear(id: string, a: string, b: string, angle = 135) {
  return `<linearGradient id="${id}" gradientTransform="rotate(${angle} .5 .5)"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`
}

function generate(kind: Kind, seed: number): string {
  const r = rng(seed * 7919 + kind.length * 131)
  const h = r() * 360
  const rect = (fill: string) => `<rect width="${SIZE}" height="${SIZE}" fill="${fill}"/>`
  switch (kind) {
    case 'gradient':
      return svg(rect('url(#g)'), linear('g', hsl(h, 80, 60), hsl(h + 60 + r() * 80, 80, 55), r() * 360))
    case 'minimal':
      return svg(rect(hsl(h, 25 + r() * 25, 88 + r() * 8)) + `<circle cx="${SIZE * (0.3 + r() * 0.4)}" cy="${SIZE * (0.3 + r() * 0.4)}" r="${120 + r() * 120}" fill="${hsl(h, 30, 82)}" opacity=".6"/>`)
    case 'studio':
      return svg(rect('url(#s)'), `<radialGradient id="s" cx=".5" cy=".4" r=".75"><stop offset="0" stop-color="${hsl(h, 20, 92)}"/><stop offset="1" stop-color="${hsl(h, 25, 38)}"/></radialGradient>`)
    case 'abstract': {
      let blobs = ''
      for (let i = 0; i < 6; i++) {
        blobs += `<circle cx="${r() * SIZE}" cy="${r() * SIZE}" r="${80 + r() * 220}" fill="${hsl(h + r() * 120, 75, 60)}" opacity=".55"/>`
      }
      return svg(rect('url(#g)') + `<g filter="url(#b)">${blobs}</g>`, linear('g', hsl(h, 70, 25), hsl(h + 90, 70, 35)) + `<filter id="b"><feGaussianBlur stdDeviation="28"/></filter>`)
    }
    case 'nature': {
      let hills = ''
      for (let i = 0; i < 4; i++) {
        const y = 380 + i * 90
        const amp = 40 + r() * 70
        hills += `<path d="M0 ${y} Q ${SIZE * 0.25} ${y - amp} ${SIZE * 0.5} ${y} T ${SIZE} ${y} V ${SIZE} H0 Z" fill="${hsl(110 + r() * 50, 35 + i * 6, 52 - i * 9)}"/>`
      }
      return svg(rect('url(#sky)') + `<circle cx="${SIZE * (0.2 + r() * 0.6)}" cy="190" r="60" fill="#fff6c9" opacity=".9"/>` + hills, linear('sky', hsl(200 + r() * 30, 70, 78), hsl(35 + r() * 20, 85, 85), 90))
    }
    case 'texture': {
      const bg = hsl(h, 20, 90)
      const fg = hsl(h, 30, 70)
      const step = 28 + Math.floor(r() * 20)
      const dots = r() > 0.5
      const pat = dots
        ? `<pattern id="p" width="${step}" height="${step}" patternUnits="userSpaceOnUse"><circle cx="${step / 2}" cy="${step / 2}" r="${step / 7}" fill="${fg}"/></pattern>`
        : `<pattern id="p" width="${step}" height="${step}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="${step / 4}" height="${step}" fill="${fg}"/></pattern>`
      return svg(rect(bg) + rect('url(#p)'), pat)
    }
    case 'geometric': {
      const size = 100 + Math.floor(r() * 3) * 50
      let shapes = ''
      for (let y = 0; y < SIZE; y += size) {
        for (let x = 0; x < SIZE; x += size) {
          const c = hsl(h + r() * 90, 65, 45 + r() * 25)
          shapes += r() > 0.5
            ? `<circle cx="${x + size / 2}" cy="${y + size / 2}" r="${size / 2.2}" fill="${c}"/>`
            : `<path d="M${x} ${y + size} L${x + size} ${y + size} L${x + size} ${y} Z" fill="${c}"/>`
        }
      }
      return svg(rect(hsl(h, 40, 15)) + shapes)
    }
  }
}

const KINDS: Kind[] = ['abstract', 'nature', 'gradient', 'texture', 'minimal', 'geometric', 'studio']
const ALL_MIX: Kind[] = ['gradient', 'abstract', 'texture', 'geometric']

function kindsForQuery(query: string): Kind[] {
  const q = query.toLowerCase()
  const hit = KINDS.find((k) => q.includes(k))
  return hit ? [hit] : ALL_MIX
}

let counter = 0

export function localBackgrounds(query: string, count = 12): Background[] {
  const kinds = kindsForQuery(query)
  return Array.from({ length: count }, (_, i) => {
    const seed = ++counter
    const kind = kinds[i % kinds.length]
    const url = generate(kind, seed)
    return { id: `local-${kind}-${seed}`, url, thumb: url, credit: `Built-in ${kind} preset #${seed}` }
  })
}
