import { z } from 'zod';

/** Общие поля и правила валидации форм (перенесены из прежних схем без изменений). */
export const toNumber = (v: string) => Number(v.replace(',', '.'));

export const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;

export const required = (label: string) => z.string().trim().min(1, `${label}: обязательное поле`);

export const PHONE_RE = /^\+?[0-9\s\-()]{7,20}$/;

export const passwordRules = (label: string) =>
  required(label)
    .min(8, `${label}: минимум 8 символов`)
    .max(72, `${label}: максимум 72 символа`)
    .refine((v) => /[A-Za-zА-Яа-яЁё]/.test(v), `${label}: хотя бы одна буква`)
    .refine((v) => /\d/.test(v), `${label}: хотя бы одна цифра`);
