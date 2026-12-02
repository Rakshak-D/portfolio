/** Original parametric line drawing; shared by static HTML and input updates. */
export function ribbonPaths(focus: number): string[] {
  const value = Math.max(0, Math.min(100, focus)) / 100;
  return Array.from({ length: 58 }, (_, i) => {
    const strand = (i / 57 - .5);
    const points = Array.from({ length: 121 }, (_, j) => {
      const t = j / 120 * Math.PI * 2;
      const x = Math.sin(t) * (460 + strand * 112) * (1 + .12 * Math.cos(2 * t));
      const y = Math.sin(2 * t) * (117 + value * 95) + Math.cos(t) * strand * (225 - value * 125);
      const twist = (value - .5) * .22 - .13;
      return `${j ? 'L' : 'M'}${(800 + x * Math.cos(twist) - y * Math.sin(twist)).toFixed(1)} ${(400 + x * Math.sin(twist) + y * Math.cos(twist)).toFixed(1)}`;
    });
    return points.join('') + 'Z';
  });
}
