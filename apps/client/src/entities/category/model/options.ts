import { createLookupStore } from '../../../shared/model';
import type { Category } from './types';

export const useCategoryOptions = createLookupStore<Category>('categories', 'name');
