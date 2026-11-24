import path from 'path';

export interface AppConfiguration {
  port: number;
  clientOrigin: string;
  uploadDir: string;
  database: { url: string };
  jwt: { secret: string; expiresIn: string; refreshTtlMs: number };
}

export const configuration = (): AppConfiguration => ({
  port: Number(process.env.PORT ?? 4000),
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  uploadDir: path.resolve(process.env.UPLOAD_DIR ?? 'uploads'),
  database: { url: process.env.DATABASE_URL ?? '' },
  jwt: {
    secret: process.env.JWT_SECRET ?? '',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '12h',
    refreshTtlMs: Number(process.env.REFRESH_TTL_DAYS ?? 7) * 24 * 60 * 60 * 1000,
  },
});
