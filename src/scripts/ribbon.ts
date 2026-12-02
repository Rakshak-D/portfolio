/** Original closed ribbon drawing. Focus changes its twist; 58 strands stay stable. */
export function ribbonPaths(focus: number): string[] {
  const value = Math.max(0, Math.min(100, focus)) / 100;
  const turn = (value - .34) * 1.15;
  const rotation = (value - .34) * .22;
  const paths: string[] = [];
  for (let strand = 0; strand < 58; strand++) {
    const offset = (strand / 57 - .5) * 172;
    const points: string[] = [];
    for (let step = 0; step <= 120; step++) {
      const t = step / 120 * Math.PI * 2;
      const dx = 420 * Math.cos(t);
      const dy = 308 * Math.cos(2 * t);
      const length = Math.hypot(dx, dy);
      const twist = t + turn + .18 * Math.sin(2 * t);
      const width = offset * Math.cos(twist);
      const x = 420 * Math.sin(t) - dy / length * width;
      const y = (154 + (value - .34) * 42) * Math.sin(2 * t)
        + dx / length * width + (value - .34) * 56 * Math.cos(3 * t);
      const z = 140 * Math.cos(t) + offset * Math.sin(twist);
      const perspective = 1000 / (1000 + z);
      const px = 800 + (x * Math.cos(rotation) - y * Math.sin(rotation)) * perspective;
      const py = 400 + (x * Math.sin(rotation) + y * Math.cos(rotation)) * perspective;
      points.push((step === 0 ? 'M' : 'L') + px.toFixed(1) + ' ' + py.toFixed(1));
    }
    paths.push(points.join('') + 'Z');
  }
  return paths;
}
