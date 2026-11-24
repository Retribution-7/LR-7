/**
 * Тесты ротации refresh-токенов и tokenVersion (исправления №1, №2).
 * Требуют доступной PostgreSQL (DATABASE_URL): используют реальный PrismaService.
 */
import 'dotenv/config';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import { after, before, test } from 'node:test';
import bcrypt from 'bcryptjs';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../src/database/prisma.service';
import { AuthService } from '../src/modules/auth/auth.service';
import { JwtStrategy } from '../src/modules/auth/strategies/jwt.strategy';

const prisma = new PrismaService(process.env.DATABASE_URL ?? '');
const jwt = new JwtService({ secret: 'test-secret' });
const config = new ConfigService({ jwt: { refreshTtlMs: 60 * 60 * 1000 } });
const svc = new AuthService(prisma, jwt, config);
const strategy = new JwtStrategy(new ConfigService({ jwt: { secret: 'test-secret' } }), prisma);

const username = 'rot-test-' + Date.now();
let userId = 0;

before(async () => {
  await prisma.role.upsert({ where: { name: 'user' }, update: {}, create: { name: 'user' } });
  const user = await prisma.user.create({
    data: {
      username,
      passwordHash: await bcrypt.hash('OldPass12', 10),
      role: { connect: { name: 'user' } },
    },
  });
  userId = user.id;
});

after(async () => {
  await prisma.user.delete({ where: { id: userId } }).catch(() => undefined);
  await prisma.$disconnect();
});

test('№1: при ошибке выпуска нового токена старый refresh-токен остаётся действительным', async () => {
  const internal = svc as unknown as {
    issueRefreshToken(userId: number): Promise<string>;
    createRefreshToken(client: unknown, userId: number): Promise<string>;
  };
  const raw = await internal.issueRefreshToken(userId);
  const hashRow = await prisma.refreshToken.findFirst({ where: { userId } });
  assert.ok(hashRow, 'старый токен создан');

  // имитация сбоя БД при создании нового токена внутри транзакции ротации
  const original = internal.createRefreshToken;
  internal.createRefreshToken = () => Promise.reject(new Error('simulated issuance failure'));
  try {
    await assert.rejects(() => svc.refresh(raw), /simulated issuance failure/);
  } finally {
    internal.createRefreshToken = original;
  }

  // транзакция откатилась: удаление старого токена не применилось
  const still = await prisma.refreshToken.findUnique({ where: { id: hashRow!.id } });
  assert.ok(still, 'старый токен остался в БД после отката транзакции');
});

test('№1: успешная ротация — старый токен уничтожен, новый выдан', async () => {
  const before = await prisma.refreshToken.count({ where: { userId } });
  const raw = 'raw-' + Date.now();
  await prisma.refreshToken.create({
    data: {
      tokenHash: crypto.createHash('sha256').update(raw).digest('hex'),
      userId,
      expiresAt: new Date(Date.now() + 60_000),
    },
  });

  const pair = await svc.refresh(raw);
  assert.ok(pair.token && pair.refreshToken && pair.refreshToken !== raw);
  const after = await prisma.refreshToken.count({ where: { userId } });
  assert.equal(after, before + 1, 'старый удалён, новый создан');

  // использованный токен больше не работает
  await assert.rejects(() => svc.refresh(raw), /Сессия недействительна/);
});

test('№1: параллельная ротация одного токена — ровно один победитель', async () => {
  const internal = svc as unknown as { issueRefreshToken(userId: number): Promise<string> };
  const raw = await internal.issueRefreshToken(userId);

  const results = await Promise.allSettled([svc.refresh(raw), svc.refresh(raw), svc.refresh(raw)]);
  const winners = results.filter((r) => r.status === 'fulfilled');
  const losers = results.filter((r) => r.status === 'rejected');
  assert.equal(winners.length, 1, 'выиграл ровно один запрос');
  assert.equal(losers.length, 2);
  for (const l of losers as PromiseRejectedResult[]) {
    assert.match(String(l.reason), /Сессия недействительна/);
  }
});

test('№2: версия токена в JWT соответствует tokenVersion и растёт при смене пароля', async () => {
  const internal = svc as unknown as { issueRefreshToken(userId: number): Promise<string> };
  const raw = await internal.issueRefreshToken(userId);
  const pair = await svc.refresh(raw);

  const payload = jwt.verify(pair.token, { secret: 'test-secret' }) as { tv?: number };
  assert.equal(payload.tv, 0, 'свежий токен несёт текущую версию');

  const me = { id: userId, username, role: 'user' as const };
  await svc.changePassword(me, { oldPassword: 'OldPass12', newPassword: 'NewPass12' });

  const afterPair = await svc.refresh(pair.refreshToken).catch(() => null);
  assert.equal(afterPair, null, 'refresh-токены отозваны после смены пароля');
});

test('№2: старый access-токен отклоняется сразу после смены пароля (без тайминг-окна)', async () => {
  const internal = svc as unknown as { issueRefreshToken(userId: number): Promise<string> };
  const raw = await internal.issueRefreshToken(userId);
  const before = await svc.refresh(raw);
  const decoded = jwt.verify(before.token, { secret: 'test-secret' }) as Record<string, unknown>;

  const me = { id: userId, username, role: 'user' as const };
  const after = await svc.changePassword(me, { oldPassword: 'NewPass12', newPassword: 'FinalPass1' });

  // токен, выданный ДО смены пароля (в ту же секунду), теперь невалиден
  await assert.rejects(() => strategy.validate(decoded as never), /Недействительный/);

  // а токен из ответа смены пароля — валиден
  const fresh = jwt.verify(after.token, { secret: 'test-secret' }) as Record<string, unknown>;
  const user = await strategy.validate(fresh as never);
  assert.equal(user.id, userId);
});
