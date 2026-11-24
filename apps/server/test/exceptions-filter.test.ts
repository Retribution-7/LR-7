import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BadRequestException, HttpException, NotFoundException, PayloadTooLargeException } from '@nestjs/common';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { HttpError } from '../src/common/exceptions/http-error';
import { ValidationError } from '../src/common/exceptions/validation-error';

interface RunResult {
  statusCode: number;
  body: Record<string, unknown>;
}

function run(
  exception: unknown,
  opts: { method?: string; url?: string; contentType?: string } = {},
): RunResult {
  const res = {
    statusCode: 0,
    body: {} as Record<string, unknown>,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(body: Record<string, unknown>) {
      this.body = body;
      return this;
    },
  };
  const req = {
    method: opts.method ?? 'GET',
    originalUrl: opts.url ?? '/api/test',
    headers: { 'content-type': opts.contentType },
  };
  const host = {
    switchToHttp: () => ({ getResponse: () => res, getRequest: () => req }),
  };
  new AllExceptionsFilter().catch(exception, host as never);
  return res;
}

test('№5: BadRequestException в multipart-запросе — UploadError «Ошибка загрузки файла»', () => {
  const r = run(new BadRequestException('Unexpected field'), {
    method: 'POST',
    url: '/api/employees',
    contentType: 'multipart/form-data; boundary=x',
  });
  assert.equal(r.statusCode, 400);
  assert.equal(r.body.error, 'UploadError');
  assert.match(String(r.body.message), /^Ошибка загрузки файла: /);
});

test('№5: BadRequestException НЕ в multipart-запросе — не UploadError', () => {
  const r = run(new BadRequestException('Просто ошибка'), {
    method: 'POST',
    url: '/api/works',
    contentType: 'application/json',
  });
  assert.equal(r.statusCode, 400);
  assert.notEqual(r.body.error, 'UploadError');
  assert.equal(r.body.error, 'HttpError');
  assert.equal(r.body.message, 'Просто ошибка');
});

test('№5: ошибка размера файла multer — UploadError с прежним сообщением', () => {
  const r = run(new PayloadTooLargeException('File too large'), {
    method: 'POST',
    url: '/api/employees',
    contentType: 'multipart/form-data; boundary=x',
  });
  assert.equal(r.statusCode, 400);
  assert.equal(r.body.error, 'UploadError');
  assert.equal(r.body.message, 'Файл слишком большой (максимум 5 МБ)');
});

test('№6: NotFoundException (маршрут) — формат «Маршрут … не найден»', () => {
  const r = run(new NotFoundException('Cannot GET /api/unknown'), {
    method: 'GET',
    url: '/api/unknown',
  });
  assert.equal(r.statusCode, 404);
  assert.equal(r.body.error, 'NotFound');
  assert.equal(r.body.message, 'Маршрут GET /api/unknown не найден');
});

test('№6: HttpException(404) бизнес-уровня — НЕ маршрутный формат', () => {
  const r = run(new HttpException('Такой записи нет', 404), {
    method: 'GET',
    url: '/api/categories/1',
  });
  assert.equal(r.statusCode, 404);
  assert.equal(r.body.error, 'HttpError');
  assert.equal(r.body.message, 'Такой записи нет');
});

test('№6: HttpError(404) бизнес-сущности — своё сообщение сохраняется', () => {
  const r = run(new HttpError(404, 'Сотрудник с id=9 не найден(а)'));
  assert.equal(r.statusCode, 404);
  assert.equal(r.body.error, 'HttpError');
  assert.equal(r.body.message, 'Сотрудник с id=9 не найден(а)');
});

test('№7: entity.too.large — HTTP 413 PayloadTooLarge', () => {
  const r = run({ type: 'entity.too.large' }, {
    method: 'POST',
    url: '/api/categories',
    contentType: 'application/json',
  });
  assert.equal(r.statusCode, 413);
  assert.equal(r.body.error, 'PayloadTooLarge');
});

test('регрессия: entity.parse.failed — 400 BadRequest', () => {
  const r = run({ type: 'entity.parse.failed' }, { contentType: 'application/json' });
  assert.equal(r.statusCode, 400);
  assert.equal(r.body.error, 'BadRequest');
  assert.equal(r.body.message, 'Некорректный JSON в теле запроса');
});

test('регрессия: ValidationError — 400 с details', () => {
  const r = run(new ValidationError([{ path: 'name', message: 'Название: обязательное поле' }]));
  assert.equal(r.statusCode, 400);
  assert.equal(r.body.error, 'ValidationError');
  assert.equal(r.body.message, 'Ошибка валидации данных');
  assert.deepEqual(r.body.details, [{ path: 'name', message: 'Название: обязательное поле' }]);
});
