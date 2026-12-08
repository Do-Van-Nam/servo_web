'use client';

import { Download, Pencil, Plus, QrCode, RefreshCw, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useUndoableDelete } from '@/components/hooks/use-undoable-delete';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog';
import { EmptyState, Skeleton } from '@/components/ui/feedback';
import { toast } from '@/components/ui/toast';
import { useErrorMessage } from '@/core/errors';
import { cn } from '@/lib/utils';
import {
  type AdminTable,
  downloadQr,
  qrSvgUrl,
  tableActions,
  useInvalidateTables,
  useTables,
  useTablesRotateQr,
} from '../api/tables-admin-api';
import { TableFormDialog } from './table-form-dialog';

const STATUS_STYLE: Record<AdminTable['status'], { tile: string; dot: string }> = {
  FREE: { tile: 'bg-table-free/15 text-table-free', dot: 'bg-table-free' },
  SERVING: { tile: 'bg-table-serving/15 text-table-serving', dot: 'bg-table-serving' },
  BILLING: { tile: 'bg-table-billing/15 text-table-billing', dot: 'bg-table-billing' },
};

/** /admin/tables — table cards with edit / QR / undo delete. */
export function TablesAdmin() {
  const t = useTranslations('admin.tables');
  const tCommon = useTranslations('common');
  const tEnums = useTranslations('enums');
  const errorMessage = useErrorMessage();
  const tables = useTables();
  const invalidate = useInvalidateTables();
  const [editing, setEditing] = useState<AdminTable | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [qrId, setQrId] = useState<string | null>(null);

  const rows = tables.data ?? [];
  const seats = rows.reduce((sum, r) => sum + r.seats, 0);
  const qrTable = rows.find((r) => r.id === qrId) ?? null;

  const deleteTable = useUndoableDelete({
    remove: tableActions.remove,
    restore: tableActions.restore,
    onChange: invalidate,
    errorMessage,
    messages: {
      deleted: (name) => t('deleted', { name }),
      restored: (name) => t('restored', { name }),
      undo: tCommon('undo'),
    },
  });

  const openEditor = (table: AdminTable | null) => {
    setEditing(table);
    setFormOpen(true);
  };

  return (
    <div className="flex flex-col gap-4 animate-sw-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 text-body-sm text-secondary">
          {t('count', { count: rows.length, seats })}
        </p>
        <Button
          onClick={() => {
            openEditor(null);
          }}
        >
          <Plus aria-hidden className="size-4" />
          {t('addTable')}
        </Button>
      </div>

      {tables.isPending ? (
        <div className="grid gap-3 grid-fill-52">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-36 rounded-panel" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState title={t('empty')} />
      ) : (
        <ul className="m-0 grid list-none gap-3 p-0 grid-fill-52">
          {rows.map((table) => {
            const style = STATUS_STYLE[table.status];
            return (
              <li
                key={table.id}
                data-testid="admin-table-card"
                className="flex flex-col gap-3 rounded-panel bg-surface-1 p-4"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      'flex size-12 shrink-0 items-center justify-center rounded-tile text-body font-extrabold',
                      style.tile,
                    )}
                  >
                    {table.name}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-body-sm font-bold">
                      {t('meta', { zone: tEnums(`zone.${table.zone}`), seats: table.seats })}
                    </span>
                    <span className="flex items-center gap-1.5 text-caption text-secondary">
                      <span aria-hidden className={cn('size-2 rounded-pill', style.dot)} />
                      {tEnums(`tableStatus.${table.status}`)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      setQrId(table.id);
                    }}
                  >
                    <QrCode aria-hidden className="size-4" />
                    {t('qrCode')}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`${tCommon('edit')} ${table.name}`}
                    onClick={() => {
                      openEditor(table);
                    }}
                  >
                    <Pencil aria-hidden className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-danger"
                    aria-label={`${tCommon('delete')} ${table.name}`}
                    onClick={() => void deleteTable({ id: table.id, name: table.name })}
                  >
                    <Trash2 aria-hidden className="size-4" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <TableFormDialog open={formOpen} onOpenChange={setFormOpen} table={editing} />
      <QrDialog
        table={qrTable}
        onClose={() => {
          setQrId(null);
        }}
        onRotated={invalidate}
      />
    </div>
  );
}

interface QrDialogProps {
  table: AdminTable | null;
  onClose: () => void;
  onRotated: () => void;
}

function QrDialog({ table, onClose, onRotated }: QrDialogProps) {
  const t = useTranslations('admin.tables');
  const errorMessage = useErrorMessage();
  const [downloading, setDownloading] = useState(false);
  const rotate = useTablesRotateQr({
    mutation: {
      onSuccess: (updated) => {
        toast.success(t('qrRotated', { name: updated.name }));
        onRotated();
      },
      onError: (error) => toast.error(errorMessage(error)),
    },
  });

  const download = async () => {
    if (!table) return;
    setDownloading(true);
    try {
      await downloadQr(table);
      toast.success(t('qrDownloaded', { name: table.name }));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Dialog
      open={table !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {table ? (
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>
            {t('qrCode')} · {table.name}
          </DialogTitle>
          <DialogDescription className="sr-only">{t('qrCode')}</DialogDescription>
          <div className="flex justify-center rounded-card bg-white p-5">
            {/* eslint-disable-next-line @next/next/no-img-element -- authenticated API SVG, not optimisable */}
            <img
              key={table.qrToken}
              src={qrSvgUrl(table)}
              alt={`${t('qrCode')} ${table.name}`}
              width={220}
              height={220}
              className="size-55"
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="flex-1"
              loading={rotate.isPending}
              onClick={() => {
                rotate.mutate({ id: table.id });
              }}
            >
              <RefreshCw aria-hidden className="size-4" />
              {t('rotateQr')}
            </Button>
            <Button
              type="button"
              size="lg"
              className="flex-1"
              loading={downloading}
              onClick={() => void download()}
            >
              <Download aria-hidden className="size-4" />
              {t('downloadQr')}
            </Button>
          </DialogFooter>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
