let n = 0
/** Deterministic unique ids during the static build. */
export const nextId = (p: string) => `${p}${++n}`
