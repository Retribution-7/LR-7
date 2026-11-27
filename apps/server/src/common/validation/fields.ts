import { z } from 'zod';

export function ageOn(birth: Date, ref: Date = new Date()): number {
  let age = ref.getUTCFullYear() - birth.getUTCFullYear();
  const m = ref.getUTCMonth() - birth.getUTCMonth();
  if (m < 0 || (m === 0 && ref.getUTCDate() < birth.getUTCDate())) age--;
  return age;
}

export const MIN_AGE = 18;
export const MAX_HOURS_PER_DAY = 24;

export const dateField = (label: string) =>
  z.preprocess(
    (v) => (typeof v === 'string' ? v.trim().slice(0, 10) : v),
    z
      .string({
        error: (iss) => (iss.input === undefined ? `${label}: обязательное поле` : `${label}: ожидается строка ГГГГ-ММ-ДД`),
      })
      .regex(/^\d{4}-\d{2}-\d{2}$/, `${label}: формат даты ГГГГ-ММ-ДД`)
      .refine(
        (s) => {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return true;
          const d = new Date(`${s}T00:00:00.000Z`);
          return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
        },
        `${label}: несуществующая дата`,
      )
      .transform((s) => new Date(`${s}T00:00:00.000Z`)),
  );

export const intId = (label: string) =>
  z.coerce
    .number({ error: `${label}: ожидается число` })
    .int(`${label}: ожидается целое число`)
    .positive(`${label}: должно быть положительным`);

const PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/;

export const phoneField = (label: string) =>
  z
    .string({ error: (iss) => (iss.input === undefined ? `${label}: обязательное поле` : undefined) })
    .trim()
    .regex(PHONE_RE, `${label}: допустимы цифры, пробелы, «+», «-», скобки (7–20 символов)`);

export const photoField = z.string().max(255).nullable().optional();

export const usernameField = z
  .string({ error: (iss) => (iss.input === undefined ? 'Логин: обязательное поле' : undefined) })
  .trim()
  .toLowerCase()
  .min(3, 'Логин: минимум 3 символа')
  .max(30, 'Логин: максимум 30 символов')
  .regex(/^[a-z0-9_.-]+$/, 'Логин: допустимы латинские буквы, цифры, «_», «.», «-»');

export const passwordField = z
  .string({ error: (iss) => (iss.input === undefined ? 'Пароль: обязательное поле' : undefined) })
  .min(8, 'Пароль: минимум 8 символов')
  .max(72, 'Пароль: максимум 72 символа')
  .refine((v) => /[A-Za-zА-Яа-яЁё]/.test(v), 'Пароль: хотя бы одна буква')
  .refine((v) => /\d/.test(v), 'Пароль: хотя бы одна цифра');
