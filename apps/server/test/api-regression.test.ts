/**
 * HTTP-регрессия исправлений №2, №4, №5, №6, №7.
 * Требует запущенного API (BASE_URL или http://localhost:4000/api) и наполненной БД (seed).
 */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

const BASE = process.env.BASE_URL ?? 'http://localhost:4000/api';
const ts = Date.now();

interface Reply {
  status: number;
  body: Record<string, unknown>;
}

async function call(
  method: string,
  path: string,
  opts: { token?: string; json?: unknown; body?: BodyInit; headers?: Record<string, string> } = {},
): Promise<Reply> {
  const headers: Record<string, string> = { ...(opts.headers ?? {}) };
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  if (opts.json !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: opts.json !== undefined ? JSON.stringify(opts.json) : opts.body,
  });
  let body: Record<string, unknown> = {};
  try {
    body = (await res.json()) as Record<string, unknown>;
  } catch {
    /* пустое тело */
  }
  return { status: res.status, body };
}

let adminToken = '';
let cleanup: (() => Promise<void>)[] = [];

before(async () => {
  const login = await call('POST', '/auth/login', { json: { username: 'admin', password: 'Admin123' } });
  assert.equal(login.status, 200, 'вход администратора (запущен ли сервер? наполнена ли БД?)');
  adminToken = String(login.body.token);
});

after(async () => {
  for (const fn of cleanup.reverse()) await fn().catch(() => undefined);
});

test('№2: access-токен аннулируется сразу после смены пароля (в ту же секунду)', async () => {
  const uname = `tv${ts}`;
  const reg = await call('POST', '/auth/register', { json: { username: uname, password: 'OldPass12' } });
  assert.equal(reg.status, 201);
  const oldToken = String(reg.body.token);
  let refresh = String(reg.body.refreshToken);

  const change = await call('POST', '/auth/change-password', {
    token: oldToken,
    json: { oldPassword: 'OldPass12', newPassword: 'NewPass12' },
  });
  assert.equal(change.status, 200);

  // немедленная проверка старого токена (та же секунда) — раньше давал окно ~1 с
  const old = await call('GET', '/auth/me', { token: oldToken });
  assert.equal(old.status, 401, 'старый access-токен должен быть отклонён сразу');

  const fresh = await call('GET', '/auth/me', { token: String(change.body.token) });
  assert.equal(fresh.status, 200, 'новая пара токенов действительна');

  // прежний refresh тоже отозван
  const rotated = await call('POST', '/auth/refresh', { json: { refreshToken: refresh } });
  assert.equal(rotated.status, 401);
  refresh = '';
});

test('№4: параллельные работы не превышают дневной лимит 24 ч', async () => {
  const cat = await call('POST', '/categories', {
    token: adminToken,
    json: { name: `Лимит ${ts}`, hourlyRate: 30 },
  });
  assert.equal(cat.status, 201);
  const categoryId = Number(cat.body.id);
  cleanup.push(async () => {
    await call('DELETE', `/categories/${categoryId}`, { token: adminToken });
  });

  const emp = await call('POST', '/employees', {
    token: adminToken,
    json: {
      fullName: 'Лимитов Тест Тестович',
      passportNumber: `LM${String(ts).slice(-7)}`,
      birthDate: '1990-01-02',
      workPhone: '+375 29 000-00-00',
      categoryId,
    },
  });
  assert.equal(emp.status, 201);
  const employeeId = Number(emp.body.id);
  cleanup.push(async () => {
    await call('DELETE', `/employees/${employeeId}`, { token: adminToken });
  });

  const comp = await call('POST', '/companies', {
    token: adminToken,
    json: { name: `Лимит-ООО ${ts}`, address: 'г. Минск, ул. Тестовая, 1', phone: '+375 17 000-00-00' },
  });
  assert.equal(comp.status, 201);
  const companyId = Number(comp.body.id);
  cleanup.push(async () => {
    await call('DELETE', `/companies/${companyId}`, { token: adminToken });
  });

  const workBody = { employeeId, companyId, workDate: '2026-01-10', hoursWorked: 10 };
  const results = await Promise.all([
    call('POST', '/works', { token: adminToken, json: workBody }),
    call('POST', '/works', { token: adminToken, json: workBody }),
    call('POST', '/works', { token: adminToken, json: workBody }),
    call('POST', '/works', { token: adminToken, json: workBody }),
    call('POST', '/works', { token: adminToken, json: workBody }),
  ]);
  const created = results.filter((r) => r.status === 201);
  const rejected = results.filter((r) => r.status === 400);

  assert.equal(created.length, 2, `создано ровно 2 работы по 10 ч (создано: ${created.length})`);
  assert.equal(rejected.length, 3, 'остальные отклонены проверкой дневного лимита');
  for (const r of rejected) {
    assert.match(String((r.body.details as { message: string }[])[0]?.message), /за день/);
  }

  const list = await call('GET', `/works?employeeId=${employeeId}&dateFrom=2026-01-10&dateTo=2026-01-10`, {
    token: adminToken,
  });
  const totalHours = (list.body.data as { hoursWorked: number }[]).reduce((a, w) => a + w.hoursWorked, 0);
  assert.ok(totalHours <= 24, `суммарно за день ${totalHours} ч ≤ 24`);
});

test('№7: слишком большое JSON-тело — HTTP 413', async () => {
  const r = await call('POST', '/categories', {
    token: adminToken,
    json: { name: 'x'.repeat(200 * 1024), hourlyRate: 10 },
  });
  assert.equal(r.status, 413);
  assert.equal(r.body.error, 'PayloadTooLarge');
});

test('№5: не-изображение при загрузке — прежнее сообщение; multer-ошибки — UploadError', async () => {
  const fdBadType = new FormData();
  fdBadType.append('fullName', 'Файлов Тест Тестович');
  fdBadType.append('passportNumber', `FT${String(ts).slice(-7)}`);
  fdBadType.append('birthDate', '1990-01-02');
  fdBadType.append('workPhone', '+375 29 111-11-11');
  fdBadType.append('categoryId', '1');
  fdBadType.append('photo', new Blob([Buffer.from('MZ')], { type: 'application/octet-stream' }), 'evil.exe');
  const r1 = await call('POST', '/employees', { token: adminToken, body: fdBadType });
  assert.equal(r1.status, 400);
  assert.equal(r1.body.error, 'HttpError');
  assert.match(String(r1.body.message), /Допустимы только изображения/);

  // два файла в поле photo → ошибка multer (LIMIT_UNEXPECTED_FILE) → UploadError
  const fdTwo = new FormData();
  fdTwo.append('fullName', 'Файлов Тест Тестович');
  fdTwo.append('passportNumber', `FT${String(ts).slice(-6)}`);
  fdTwo.append('birthDate', '1990-01-02');
  fdTwo.append('workPhone', '+375 29 111-11-11');
  fdTwo.append('categoryId', '1');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  fdTwo.append('photo', new Blob([png], { type: 'image/png' }), 'a.png');
  fdTwo.append('photo', new Blob([png], { type: 'image/png' }), 'b.png');
  const r2 = await call('POST', '/employees', { token: adminToken, body: fdTwo });
  assert.equal(r2.status, 400);
  assert.equal(r2.body.error, 'UploadError');
  assert.match(String(r2.body.message), /^Ошибка загрузки файла: /);
});

test('№6: маршрутная 404 и бизнесная 404 различаются', async () => {
  const route = await call('GET', '/unknown', { token: adminToken });
  assert.equal(route.status, 404);
  assert.equal(route.body.error, 'NotFound');
  assert.equal(route.body.message, 'Маршрут GET /api/unknown не найден');

  const business = await call('GET', '/categories/999999', { token: adminToken });
  assert.equal(business.status, 404);
  assert.equal(business.body.error, 'HttpError');
  assert.match(String(business.body.message), /не найден\(а\)/);
});
