import { Plus } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDelete } from '@/shared/ui';
import { FilterItem, ListToolbar } from '@/widgets/data-table';
import { PageHeader } from '@/shared/ui';
import { Pagination } from '@/widgets/data-table';
import { RowActions } from '@/widgets/data-table';
import { SortHead } from '@/widgets/data-table';
import { ListState } from '@/shared/ui';
import { Button } from '@/shared/ui';
import { Input } from '@/shared/ui';
import { Table, TBody, TD, THead, TR, TH } from '@/shared/ui';
import { CategoryFormDialog } from '@/features/category';
import type { Category } from '@/entities/category';
import { deleteCategory, listCategories } from '@/entities/category';
import type { ApiError } from '@/shared/api';
import { formatNumber, notifyError, notifySuccess } from '@/shared/lib';
import { usePagedList } from '@/shared/model';

export default function CategoriesPage() {
  const s = usePagedList(listCategories, { sortBy: 'id' });
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);

  const handleDelete = async (id: number) => {
    try {
      await deleteCategory(id);
      notifySuccess('Категория удалена');
      await s.load();
    } catch (e) {
      const err = e as ApiError;
      notifyError(err.status === 409 ? 'Удаление невозможно' : 'Не удалось удалить', err.message);
      throw e;
    }
  };

  const sortProps = { sortBy: s.params.sortBy, order: s.params.order, onSort: (sortBy: string, order: 'asc' | 'desc') => s.setParams({ sortBy, order }) };

  return (
    <>
      <PageHeader
        title="Категории"
        description="Категория сотрудника определяет ставку за час работы."
        action={
          <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus className="h-4 w-4" /> Добавить категорию
          </Button>
        }
      />

      <ListToolbar
        search={s.params.search}
        onSearch={(v) => s.setParams({ search: v })}
        searchPlaceholder="Поиск по названию"
        sortOptions={[
          { value: 'id', label: 'Порядок добавления' },
          { value: 'name', label: 'Название' },
          { value: 'hourlyRate', label: 'Ставка' },
        ]}
        {...sortProps}
        onReset={s.resetParams}
      >
        <FilterItem label="Ставка от">
          <Input type="number" min={0} value={s.params.filters.rateMin ?? ''} onChange={(e) => s.setFilter('rateMin', e.target.value)} />
        </FilterItem>
        <FilterItem label="Ставка до">
          <Input type="number" min={0} value={s.params.filters.rateMax ?? ''} onChange={(e) => s.setFilter('rateMax', e.target.value)} />
        </FilterItem>
      </ListToolbar>

      <div className={`rounded-lg border bg-card ${s.loading ? 'opacity-70' : ''}`}>
        <Table>
          <THead>
            <TR>
              <SortHead label="Название" field="name" {...sortProps} />
              <SortHead label="Ставка, тыс. руб./ч" field="hourlyRate" {...sortProps} />
              <TH className="hidden sm:table-cell">Сотрудников</TH>
              <TH className="w-28" />
            </TR>
          </THead>
          <TBody>
            {s.items.map((c) => (
              <TR key={c.id}>
                <TD className="font-medium">{c.name}</TD>
                <TD>{formatNumber(c.hourlyRate)}</TD>
                <TD className="hidden sm:table-cell">{c._count?.employees ?? 0}</TD>
                <TD>
                  <RowActions name={c.name} onEdit={() => { setEditing(c); setFormOpen(true); }} onDelete={() => setDeleting(c)} />
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
        <ListState loading={s.loading} error={s.error} empty={s.items.length === 0} onRetry={s.load} />
        <Pagination page={s.params.page} pages={s.pages} total={s.total} limit={s.params.limit} onPage={(page) => s.setParams({ page })} onLimit={(limit) => s.setParams({ limit })} />
      </div>

      <CategoryFormDialog open={formOpen} onOpenChange={setFormOpen} item={editing} onSaved={() => void s.load()} />
      <ConfirmDelete
        open={!!deleting}
        title="Удалить категорию?"
        description={`Категория «${deleting?.name}» будет удалена безвозвратно. Если к ней привязаны сотрудники, удалить её не получится.`}
        onConfirm={() => handleDelete(deleting!.id)}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
