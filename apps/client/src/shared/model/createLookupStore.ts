import { create } from 'zustand';
import { api } from '../api';
import type { Paged } from '../types';

export interface LookupState<T extends { id: number }> {
  items: T[];
  loaded: boolean;
  load: () => Promise<void>;
  reload: () => Promise<void>;
}

/**
 * Фабрика справочников (опции для селектов и фильтров):
 * подгружает до 100 записей сущности, отсортированных по полю.
 */
export function createLookupStore<T extends { id: number }>(resource: string, sortBy: string) {
  return create<LookupState<T>>((set, get) => ({
    items: [],
    loaded: false,
    async reload() {
      try {
        const { data } = await api.get<Paged<T>>(`/${resource}`, { params: { limit: 100, sortBy } });
        set({ items: data.data, loaded: true });
      } catch {
        // справочник не критичен: остаёмся с прежними значениями
      }
    },
    async load() {
      if (!get().loaded) await get().reload();
    },
  }));
}
