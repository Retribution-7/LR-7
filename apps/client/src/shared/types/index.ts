/** Страница списка, возвращаемая API. */
export interface Paged<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}
