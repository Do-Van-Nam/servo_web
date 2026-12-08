'use client';

import type { Role } from '@servo/contracts';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useUndoableDelete } from '@/components/hooks/use-undoable-delete';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable, type DataTableColumn } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/feedback';
import { Input } from '@/components/ui/input';
import { useErrorMessage } from '@/core/errors';
import {
  type StaffMember,
  staffActions,
  useInvalidateStaff,
  useStaff,
} from '../api/staff-admin-api';
import { assignableRoles, canManage } from '../lib/roles';
import { StaffFormDialog } from './staff-form-dialog';

const ROLE_TONE: Record<string, 'accent' | 'warning' | 'success' | 'pink' | 'neutral'> = {
  ADMIN: 'pink',
  MANAGER: 'accent',
  CHEF: 'warning',
  WAITER: 'success',
};

export interface StaffAdminProps {
  /** Signed-in manager / admin (role gating). */
  viewer: { id: string; role: Role };
}

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** /admin/staff — staff table, add/edit dialog, undo delete; MANAGER can't manage MANAGER/ADMIN. */
export function StaffAdmin({ viewer }: StaffAdminProps) {
  const t = useTranslations('admin.staff');
  const tCommon = useTranslations('common');
  const tEnums = useTranslations('enums');
  const errorMessage = useErrorMessage();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [open, setOpen] = useState(false);
  const roles = assignableRoles(viewer.role);

  const staff = useStaff();
  const invalidate = useInvalidateStaff();
  const all = staff.data?.items ?? [];
  const needle = normalize(search.trim());
  const rows = needle
    ? all.filter((m) => normalize(`${m.name} ${m.email} ${m.phone ?? ''}`).includes(needle))
    : all;

  const deleteMember = useUndoableDelete({
    remove: staffActions.remove,
    restore: staffActions.restore,
    onChange: invalidate,
    errorMessage,
    messages: {
      deleted: (name) => t('deleted', { name }),
      restored: (name) => t('restored', { name }),
      undo: tCommon('undo'),
    },
  });

  const openEditor = (member: StaffMember | null) => {
    setEditing(member);
    setOpen(true);
  };

  const columns: DataTableColumn<StaffMember>[] = [
    {
      id: 'name',
      header: t('fullName'),
      width: 'minmax(0,2fr)',
      sortValue: (m) => m.name,
      cell: (m) => (
        <span className="flex min-w-0 items-center gap-3">
          <Avatar name={m.name} size="md" tone={ROLE_TONE[m.role] ?? 'neutral'} />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-body-sm font-bold">{m.name}</span>
            <span className="truncate text-caption text-secondary">{m.email}</span>
          </span>
        </span>
      ),
    },
    {
      id: 'phone',
      header: t('phone'),
      cell: (m) => <span className="text-ui text-secondary tabular">{m.phone ?? '—'}</span>,
    },
    {
      id: 'role',
      header: t('role'),
      sortValue: (m) => m.role,
      cell: (m) => (
        <Badge tone={ROLE_TONE[m.role] ?? 'neutral'} size="sm">
          {tEnums(`role.${m.role}`)}
        </Badge>
      ),
    },
    {
      id: 'shift',
      header: t('shift'),
      cell: (m) => (
        <span className="text-ui text-secondary">{m.shift ? tEnums(`shift.${m.shift}`) : '—'}</span>
      ),
    },
    {
      id: 'actions',
      header: '',
      srHeader: tCommon('edit'),
      width: '96px',
      align: 'end',
      cell: (m) =>
        canManage(viewer, m) ? (
          <span className="flex justify-end gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`${tCommon('edit')} ${m.name}`}
              onClick={() => {
                openEditor(m);
              }}
            >
              <Pencil aria-hidden className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`${tCommon('delete')} ${m.name}`}
              className="text-danger"
              onClick={() => void deleteMember({ id: m.id, name: m.name })}
            >
              <Trash2 aria-hidden className="size-4" />
            </Button>
          </span>
        ) : null,
    },
  ];

  return (
    <div className="flex flex-col gap-4 animate-sw-in">
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-56 flex-1">
          <span className="sr-only">{tCommon('search')}</span>
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-secondary"
          />
          <Input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
            }}
            placeholder={tCommon('searchPlaceholder')}
            className="pl-10"
          />
        </label>
        <span className="text-ui text-secondary">{t('count', { count: all.length })}</span>
        <Button
          onClick={() => {
            openEditor(null);
          }}
          disabled={roles.length === 0}
        >
          <Plus aria-hidden className="size-4" />
          {t('addStaff')}
        </Button>
      </div>
      <DataTable
        label={t('count', { count: all.length })}
        columns={columns}
        rows={rows}
        rowKey={(m) => m.id}
        loading={staff.isPending}
        sortLabels={{ ascending: tCommon('sortAscending'), descending: tCommon('sortDescending') }}
        empty={<EmptyState variant="plain" title={t('empty')} />}
      />
      <StaffFormDialog open={open} onOpenChange={setOpen} member={editing} roles={roles} />
    </div>
  );
}
