import { create } from 'zustand';
import { fetchAll } from '../api';

export interface LookupState<T extends { id: number }> {
  items: T[];
  loaded: boolean;
  load: () => Promise<void>;
  reload: () => Promise<void>;
}

export function createLookupStore<T extends { id: number }>(resource: string, sortBy: string) {
  return create<LookupState<T>>((set, get) => ({
    items: [],
    loaded: false,
    async reload() {
      try {
        // все страницы: выпадающие списки не должны молча терять записи
        const items = await fetchAll<T>(resource, { sortBy });
        set({ items, loaded: true });
      } catch {
      }
    },
    async load() {
      if (!get().loaded) await get().reload();
    },
  }));
}
