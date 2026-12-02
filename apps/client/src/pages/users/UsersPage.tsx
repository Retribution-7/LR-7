import { useState } from 'react';
import { ConfirmDelete } from '@/shared/ui';
import { PageHeader } from '@/shared/ui';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui';
import { Table, TBody, TD, TH, THead, TR } from '@/shared/ui';
import { Button } from '@/shared/ui';
import { ListState } from '@/shared/ui';
import { toApiError } from '@/shared/api';
import type { Role, User } from '@/entities/user';
import { useAuthStore } from '@/entities/user';
import { deleteUser, listUsers, setUserRole } from '@/entities/user';
import { deleteWithFeedback, notifyError } from '@/shared/lib';
import { useList } from '@/shared/model';

export default function UsersPage() {
  const users = useList(listUsers);
  const me = useAuthStore((u) => u.user);
  const [deleting, setDeleting] = useState<User | null>(null);

  const handleRole = async (id: number, role: Role) => {
    try {
      await setUserRole(id, role);
      await users.reload();
    } catch (e) {
      notifyError('Не удалось изменить роль', toApiError(e).message);
    }
  };

  const handleDelete = async (id: number) => {
    await deleteWithFeedback(() => deleteUser(id), 'Пользователь удалён');
    await users.reload();
  };

  return (
    <>
      <PageHeader title="Пользователи" description="Управление учётными записями и ролями пользователей системы." />

      <div className={`rounded-lg border bg-card ${users.loading ? 'opacity-70' : ''}`}>
        {users.items.length === 0 ? (
          <ListState loading={users.loading} error={users.error} empty={users.items.length === 0} onRetry={() => void users.reload()} emptyText="Пользователей пока нет." />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>ID</TH>
                <TH>Логин</TH>
                <TH>Роль</TH>
                <TH className="text-right">Действия</TH>
              </TR>
            </THead>
            <TBody>
              {users.items.map((u) => {
                const isSelf = u.id === me?.id;
                return (
                  <TR key={u.id}>
                    <TD className="tnum">{u.id}</TD>
                    <TD className="font-medium">{u.username}</TD>
                    <TD>
                      {isSelf ? (
                        <span className="text-sm text-muted-foreground">
                          {u.role === 'admin' ? 'Администратор' : 'Пользователь'}
                        </span>
                      ) : (
                        <Select
                          value={u.role}
                          onValueChange={(v) => void handleRole(u.id, v as Role)}
                        >
                          <SelectTrigger className="h-8 w-40" aria-label={`Роль: ${u.username}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">Администратор</SelectItem>
                            <SelectItem value="user">Пользователь</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </TD>
                    <TD className="text-right">
                      {!isSelf && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleting(u)}
                        >
                          Удалить
                        </Button>
                      )}
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
      </div>

      <ConfirmDelete
        open={!!deleting}
        title="Удалить пользователя?"
        description={deleting ? `Учётная запись «${deleting.username}» будет удалена без возможности восстановления.` : ''}
        onConfirm={() => handleDelete(deleting!.id)}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
