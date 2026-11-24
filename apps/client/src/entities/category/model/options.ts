import { createLookupStore } from '../../../shared/model';
import type { Category } from './types';

/** Справочник категорий для селектов и фильтров. */
export const useCategoryOptions = createLookupStore<Category>('categories', 'name');
