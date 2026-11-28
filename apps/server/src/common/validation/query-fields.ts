import { z } from 'zod';

const normalize = (value: unknown): string | undefined => {
  let v = value;
  if (Array.isArray(v)) v = v[0];
  if (typeof v !== 'string') return undefined;
  v = v.trim();
  return v === '' ? undefined : (v as string);
};

export const qInt = (key: string, min = 1, max = Number.MAX_SAFE_INTEGER) =>
  z.preprocess(
    normalize,
    z
      .string()
      .regex(/^-?\d+$/, `Параметр ${key}: ожидается целое число`)
      .transform(Number)
      .refine((n) => n >= min && n <= max, `Параметр ${key}: допустимый диапазон ${min}–${max}`)
      .optional(),
  );

export const qNumber = (key: string) =>
  z.preprocess(
    normalize,
    z
      .string()
      .transform((s) => Number(s.replace(',', '.')))
      .refine((n) => !Number.isNaN(n), `Параметр ${key}: ожидается число`)
      .optional(),
  );

export const qDate = (key: string) =>
  z.preprocess(
    normalize,
    z
      .string()
      .refine(
        (s) => {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
          const d = new Date(`${s}T00:00:00.000Z`);
          return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
        },
        `Параметр ${key}: ожидается дата ГГГГ-ММ-ДД`,
      )
      .transform((s) => new Date(`${s}T00:00:00.000Z`))
      .optional(),
  );

export const qString = () => z.preprocess(normalize, z.string().optional());

export const qSortBy = (fields: string[], fallback: string) =>
  z
    .preprocess(
      normalize,
      z
        .string()
        .refine((s) => fields.includes(s), {
          error: (iss) => ({
            message: `Сортировка по полю «${String(iss.input)}» недоступна. Допустимо: ${fields.join(', ')}`,
          }),
        })
        .optional(),
    )
    .transform((v) => v ?? fallback);

export const qOrder = (fallback: 'asc' | 'desc') =>
  z
    .preprocess(
      (value) => {
        const v = normalize(value);
        return typeof v === 'string' ? v.toLowerCase() : v;
      },
      z
        .string()
        .refine((s) => s === 'asc' || s === 'desc', 'Параметр order: asc или desc')
        .optional(),
    )
    .transform((v): 'asc' | 'desc' => (v === 'desc' ? 'desc' : v === 'asc' ? 'asc' : fallback));
