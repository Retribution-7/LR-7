import { z } from 'zod';

/**
 * Фабрики полей query-параметров.
 * Пустая строка = параметр отсутствует; при повторе параметра берётся первое значение;
 * тексты ошибок сохранены из прежней реализации API дословно.
 */
const normalize = (value: unknown): string | undefined => {
  let v = value;
  if (Array.isArray(v)) v = v[0];
  if (typeof v !== 'string') return undefined;
  v = v.trim();
  return v === '' ? undefined : (v as string);
};

/** Целое число с проверкой диапазона. */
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

/** Число (запятая как десятичный разделитель допустима). */
export const qNumber = (key: string) =>
  z.preprocess(
    normalize,
    z
      .string()
      .transform((s) => Number(s.replace(',', '.')))
      .refine((n) => !Number.isNaN(n), `Параметр ${key}: ожидается число`)
      .optional(),
  );

/** Дата ГГГГ-ММ-ДД → Date (UTC). */
export const qDate = (key: string) =>
  z.preprocess(
    normalize,
    z
      .string()
      .refine(
        (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00.000Z`).toISOString().slice(0, 10) === s,
        `Параметр ${key}: ожидается дата ГГГГ-ММ-ДД`,
      )
      .transform((s) => new Date(`${s}T00:00:00.000Z`))
      .optional(),
  );

/** Строка (поиск, фильтры «содержит»). */
export const qString = () => z.preprocess(normalize, z.string().optional());

/** Поле сортировки — только из разрешённого списка. */
export const qSortBy = (fields: string[], fallback: string) =>
  z
    .preprocess(
      normalize,
      z
        .string()
        .refine((s) => fields.includes(s), (s) => ({
          message: `Сортировка по полю «${s}» недоступна. Допустимо: ${fields.join(', ')}`,
        }))
        .optional(),
    )
    .transform((v) => v ?? fallback);

/** Направление сортировки: asc или desc (регистр не важен). */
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
