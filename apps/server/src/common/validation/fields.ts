import { z } from 'zod';

export function ageOn(birth: Date, ref: Date = new Date()): number {
  let age = ref.getUTCFullYear() - birth.getUTCFullYear();
  const m = ref.getUTCMonth() - birth.getUTCMonth();
  if (m < 0 || (m === 0 && ref.getUTCDate() < birth.getUTCDate())) age--;
  return age;
}

export const MIN_AGE = 18;
export const MAX_HOURS_PER_DAY = 24;

/** Дата ГГГГ-ММ-ДД → Date (UTC). Тексты ошибок сохранены из прежней реализации. */
export const dateField = (label: string) =>
  z.preprocess(
    (v) => (typeof v === 'string' ? v.trim().slice(0, 10) : v),
    z
      .string({
        required_error: `${label}: обязательное поле`,
        invalid_type_error: `${label}: ожидается строка ГГГГ-ММ-ДД`,
      })
      .regex(/^\d{4}-\d{2}-\d{2}$/, `${label}: формат даты ГГГГ-ММ-ДД`)
      .refine(
        (s) => new Date(`${s}T00:00:00.000Z`).toISOString().slice(0, 10) === s,
        `${label}: несуществующая дата`,
      )
      .transform((s) => new Date(`${s}T00:00:00.000Z`)),
  );

/** Целое число (id внешних ключей). */
export const intId = (label: string) =>
  z.coerce
    .number({ invalid_type_error: `${label}: ожидается число` })
    .int(`${label}: ожидается целое число`)
    .positive(`${label}: должно быть положительным`);

const PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/;

export const phoneField = (label: string) =>
  z
    .string({ required_error: `${label}: обязательное поле` })
    .trim()
    .regex(PHONE_RE, `${label}: допустимы цифры, пробелы, «+», «-», скобки (7–20 символов)`);

export const photoField = z.string().max(255).nullable().optional();

export const usernameField = z
  .string({ required_error: 'Логин: обязательное поле' })
  .trim()
  .toLowerCase()
  .min(3, 'Логин: минимум 3 символа')
  .max(30, 'Логин: максимум 30 символов')
  .regex(/^[a-z0-9_.-]+$/, 'Логин: допустимы латинские буквы, цифры, «_», «.», «-»');

export const passwordField = z
  .string({ required_error: 'Пароль: обязательное поле' })
  .min(8, 'Пароль: минимум 8 символов')
  .max(72, 'Пароль: максимум 72 символа')
  .refine((v) => /[A-Za-zА-Яа-яЁё]/.test(v), 'Пароль: хотя бы одна буква')
  .refine((v) => /\d/.test(v), 'Пароль: хотя бы одна цифра');
