'use client';

import { formatMoney } from '@servo/contracts';
import { useMenuCategories } from '@servo/api-client';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useUndoableDelete } from '@/components/hooks/use-undoable-delete';
import { Button } from '@/components/ui/button';
import { ChoiceChips } from '@/components/ui/choice-chips';
import { DataTable, type DataTableColumn } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/feedback';
import { ImageSlot } from '@/components/ui/image-slot';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toast';
import { useErrorMessage } from '@/core/errors';
import { cn } from '@/lib/utils';
import {
  type AdminDish,
  dishActions,
  useAdminDishes,
  useInvalidateDishes,
  useToggleStock,
} from '../api/menu-admin-api';
import { useDebounced } from '../hooks/use-debounced';
import { DishFormDialog } from './dish-form-dialog';

const ALL = 'all';

/** /admin/menu — dish table with category chips, search, stock switch, add/edit, undo delete. */
export function MenuAdmin() {
  const t = useTranslations('admin.menu');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const [category, setCategory] = useState<string>(ALL);
  const [search, setSearch] = useState('');
  const q = useDebounced(search.trim());
  const [editing, setEditing] = useState<AdminDish | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const categories = useMenuCategories().data ?? [];
  const categoryId = category === ALL ? null : category;
  const dishes = useAdminDishes({ categoryId, q });
  const rows = dishes.data?.pages.flatMap((p) => p.items) ?? [];
  const invalidate = useInvalidateDishes();
  const stock = useToggleStock((error) => toast.error(errorMessage(error)));

  const deleteDish = useUndoableDelete({
    remove: dishActions.remove,
    restore: dishActions.restore,
    onChange: invalidate,
    errorMessage,
    messages: {
      deleted: (name) => t('deleted', { name }),
      restored: (name) => t('restored', { name }),
      undo: tCommon('undo'),
    },
  });

  const name = (d: { nameVi: string; nameEn: string }) => (locale === 'en' ? d.nameEn : d.nameVi);
  const categoryName = (id: string) => {
    const c = categories.find((x) => x.id === id);
    return c ? name(c) : '';
  };

  const openEditor = (dish: AdminDish | null) => {
    setEditing(dish);
    setDialogOpen(true);
  };

  const columns: DataTableColumn<AdminDish>[] = [
    {
      id: 'image',
      header: '',
      srHeader: t('image'),
      width: '52px',
      cell: (d) => (
        <ImageSlot
          src={d.imageUrl}
          alt=""
          placeholder={tCommon('photo')}
          aspect="1/1"
          className="size-11 shrink-0 rounded-thumb"
          sizes="44px"
        />
      ),
    },
    {
      id: 'dish',
      header: t('dish'),
      width: 'minmax(0,2fr)',
      sortValue: (d) => name(d),
      cell: (d) => (
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-body-sm font-bold">{name(d)}</span>
          <span className="truncate text-caption text-secondary">
            {locale === 'en' ? d.nameVi : d.nameEn}
          </span>
        </span>
      ),
    },
    {
      id: 'category',
      header: t('category'),
      cell: (d) => <span className="text-ui text-secondary">{categoryName(d.categoryId)}</span>,
    },
    {
      id: 'price',
      header: t('price'),
      align: 'end',
      sortValue: (d) => d.price,
      cell: (d) => (
        <span className="text-ui font-bold tabular">
          {formatMoney(d.price, locale === 'en' ? 'en' : 'vi')}
        </span>
      ),
    },
    {
      id: 'status',
      header: t('status'),
      width: '150px',
      cell: (d) => (
        <StockSwitch
          checked={d.inStock}
          label={t('toggleStock', { name: name(d) })}
          text={d.inStock ? tCommon('inStock') : tCommon('soldOut')}
          onChange={(inStock) => {
            stock.mutate({ id: d.id, data: { inStock } });
          }}
        />
      ),
    },
    {
      id: 'actions',
      header: '',
      srHeader: tCommon('edit'),
      width: '96px',
      align: 'end',
      cell: (d) => (
        <span className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`${tCommon('edit')} ${name(d)}`}
            onClick={() => {
              openEditor(d);
            }}
          >
            <Pencil aria-hidden className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`${tCommon('delete')} ${name(d)}`}
            className="text-danger"
            onClick={() => void deleteDish({ id: d.id, name: name(d) })}
          >
            <Trash2 aria-hidden className="size-4" />
          </Button>
        </span>
      ),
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
        <Button
          onClick={() => {
            openEditor(null);
          }}
        >
          <Plus aria-hidden className="size-4" />
          {t('addDish')}
        </Button>
      </div>
      <ChoiceChips
        scroll
        size="sm"
        label={t('category')}
        value={category}
        onValueChange={setCategory}
        options={[
          { value: ALL, label: tCommon('all') },
          ...categories.map((c) => ({ value: c.id, label: name(c) })),
        ]}
      />
      <DataTable
        label={t('dish')}
        columns={columns}
        rows={rows}
        rowKey={(d) => d.id}
        loading={dishes.isPending}
        hasMore={dishes.hasNextPage}
        loadingMore={dishes.isFetchingNextPage}
        onLoadMore={() => void dishes.fetchNextPage()}
        loadMoreLabel={tCommon('loadMore')}
        sortLabels={{ ascending: tCommon('sortAscending'), descending: tCommon('sortDescending') }}
        empty={
          <EmptyState variant="plain" title={q || categoryId ? t('emptyFiltered') : t('empty')} />
        }
      />
      <DishFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        dish={editing}
        categories={categories}
        defaultCategoryId={categoryId}
      />
    </div>
  );
}

interface StockSwitchProps {
  checked: boolean;
  label: string;
  text: string;
  onChange: (checked: boolean) => void;
}

function StockSwitch({ checked, label, text, onChange }: StockSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => {
        onChange(!checked);
      }}
      className="focus-ring flex items-center gap-2 rounded-pill text-label font-semibold"
    >
      <span
        aria-hidden
        className={cn(
          'relative h-6 w-10 shrink-0 rounded-pill transition-colors',
          checked ? 'bg-success-solid' : 'bg-surface-3',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 size-5 rounded-pill bg-surface-1 shadow-sm transition-transform',
            checked ? 'translate-x-4.5' : 'translate-x-0.5',
          )}
        />
      </span>
      <span className={checked ? 'text-success' : 'text-secondary'}>{text}</span>
    </button>
  );
}
