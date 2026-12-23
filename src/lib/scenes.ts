// Ten posters. Six inks each: ground, type, the three strokes, the ring, and the colour where two shapes overlap.
import type { Scene } from './poses.ts'
export interface Inks { ground: string; ink: string; a: string; b: string; c: string; o: string; x: string; x2: string }
export const INKS: Record<Scene, Inks> = {
  cover:   { ground: '#f594b8', ink: '#2b0716', a: '#d8232a', b: '#d8232a', c: '#d8232a', o: '#2433b0', x: '#a8101f', x2: '#4b0f3f' },
  rag:     { ground: '#2347c5', ink: '#f7f9ff', a: '#ffffff', b: '#dfe7ff', c: '#ffb800', o: '#ffb800', x: '#dfe7ff', x2: '#ffc93d' },
  north:   { ground: '#0c5b3e', ink: '#f2fbf3', a: '#f78fb6', b: '#ffbd1f', c: '#8fd4f0', o: '#e5342b', x: '#e88a10', x2: '#a3151b' },
  cortex:  { ground: '#ffb21a', ink: '#2a1500', a: '#28307f', b: '#28307f', c: '#28307f', o: '#e5342b', x: '#1a2060', x2: '#6d1435' },
  seo:     { ground: '#d9c9f7', ink: '#220d4d', a: '#5a2bc4', b: '#5a2bc4', c: '#5a2bc4', o: '#220d4d', x: '#3d1a94', x2: '#220d4d' },
  punctum: { ground: '#f2764a', ink: '#2e0f14', a: '#ffe3d3', b: '#ffe3d3', c: '#ffe3d3', o: '#2e0f14', x: '#ffc9ad', x2: '#ffe3d3' },     // Palash, one of the app’s own twelve papers
  aura:    { ground: '#a9dfc4', ink: '#06302a', a: '#0b4f49', b: '#ec4a8b', c: '#0b4f49', o: '#e8443a', x: '#7f1f4e', x2: '#5c1a28' },
  slate:   { ground: '#2d3442', ink: '#f3f6fa', a: '#cfd9e6', b: '#cfd9e6', c: '#cfd9e6', o: '#f78fb6', x: '#aebccd', x2: '#dc6f99' },
  ask:     { ground: '#6a1740', ink: '#fff1f5', a: '#f594b8', b: '#fff6ec', c: '#ff8a5c', o: '#ffe01f', x: '#fff6ec', x2: '#ffd21f' },
  on:      { ground: '#ffe01f', ink: '#241b00', a: '#d8232a', b: '#d8232a', c: '#d8232a', o: '#2433b0', x: '#a8101f', x2: '#4b0f3f' },
}
export const ORDER: Scene[] = ['cover', 'rag', 'north', 'cortex', 'seo', 'punctum', 'aura', 'slate', 'ask', 'on']
