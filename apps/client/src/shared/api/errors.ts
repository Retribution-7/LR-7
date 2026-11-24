import axios from 'axios';

export interface FieldIssue {
  path: string;
  message: string;
}

export interface ApiError {
  message: string;
  status?: number;
  details?: FieldIssue[];
}

export function toApiError(e: unknown): ApiError {
  if (axios.isAxiosError(e)) {
    if (!e.response) return { message: 'Нет связи с сервером. Проверьте, что API запущен.' };
    const d = e.response.data as { message?: string; details?: unknown } | undefined;
    return {
      status: e.response.status,
      message: d?.message ?? `Ошибка запроса (${e.response.status})`,
      details: Array.isArray(d?.details) ? (d!.details as FieldIssue[]) : undefined,
    };
  }
  return { message: e instanceof Error ? e.message : 'Неизвестная ошибка' };
}
