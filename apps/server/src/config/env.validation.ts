import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL не задан (укажите его в apps/server/.env — см. .env.example)'),
  JWT_SECRET: z.string().min(1, 'JWT_SECRET не задан (укажите его в apps/server/.env — см. .env.example)'),
  PORT: z.coerce.number().int().positive().optional(),
  REFRESH_TTL_DAYS: z.coerce.number().positive().optional(),
});

/** Валидация переменных окружения при старте приложения (ConfigModule). */
export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  const parsed = envSchema.safeParse(config);
  if (!parsed.success) {
    throw new Error(`Ошибка конфигурации: ${parsed.error.issues[0].message}`);
  }
  return config;
}
