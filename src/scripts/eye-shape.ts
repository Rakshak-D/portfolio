/** The same resting geometry is used by static rendering and animated lids. */
export function eyeShape(index: number, openness = 1) {
  const open = Math.max(.008, Math.min(1, openness)) * (index === 1 ? .965 : 1);
  const top = `M80 212 C192 ${(213 - 93 * open).toFixed(2)} 348 ${(216 - 95 * open).toFixed(2)} 506 218`;
  const bottom = `M506 218 C380 ${(218 + 82 * open).toFixed(2)} 208 ${(214 + 72 * open).toFixed(2)} 80 212`;
  return { top, bottom, aperture: top + bottom.replace('M506 218', '') + 'Z' };
}
