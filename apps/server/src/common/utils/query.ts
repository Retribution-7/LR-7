/** Построение вложенных объектов условий Prisma (сортировка/поиск по связанным полям). */
export function nest(path: string, value: unknown): Record<string, unknown> {
  return path
    .split('.')
    .reverse()
    .reduce<unknown>((acc, key) => ({ [key]: acc }), value) as Record<string, unknown>;
}

/** Слияние условия по полю (в т.ч. вложенному) в объект where. */
export function setCond(where: Record<string, unknown>, path: string, cond: Record<string, unknown>): void {
  const keys = path.split('.');
  let cur = where as Record<string, unknown>;
  for (let i = 0; i < keys.length - 1; i++) {
    cur[keys[i]] ??= {};
    cur = cur[keys[i]] as Record<string, unknown>;
  }
  const last = keys[keys.length - 1];
  cur[last] = { ...((cur[last] as Record<string, unknown>) ?? {}), ...cond };
}
