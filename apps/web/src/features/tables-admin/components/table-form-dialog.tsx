'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Zone } from '@servo/contracts';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { ChoiceChips } from '@/components/ui/choice-chips';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toast';
import { applyProblemFieldErrors, useErrorMessage } from '@/core/errors';
import { type AdminTable, useInvalidateTables, useSaveTable } from '../api/tables-admin-api';
import { type TableFormInput, type TableFormOutput, tableFormSchema } from '../schemas/table-form';

const ZONES = Object.values(Zone);

export interface TableFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  table: AdminTable | null;
}

export function TableFormDialog(props: TableFormDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {props.open ? <TableFormBody key={props.table?.id ?? 'new'} {...props} /> : null}
    </Dialog>
  );
}

function TableFormBody({ onOpenChange, table }: TableFormDialogProps) {
  const t = useTranslations('admin.tables');
  const tCommon = useTranslations('common');
  const tEnums = useTranslations('enums');
  const errorMessage = useErrorMessage();
  const invalidate = useInvalidateTables();
  const { create, update } = useSaveTable();
  const pending = create.isPending || update.isPending;

  const form = useForm<TableFormInput, unknown, TableFormOutput>({
    resolver: zodResolver(tableFormSchema),
    defaultValues: {
      name: table?.name ?? '',
      seats: table ? String(table.seats) : '4',
      zone: table?.zone ?? 'INDOOR',
    },
  });

  const onSubmit = async (values: TableFormOutput) => {
    try {
      const saved = table
        ? await update.mutateAsync({ id: table.id, data: values })
        : await create.mutateAsync({ data: values });
      toast.success(t(table ? 'updated' : 'created', { name: saved.name }));
      invalidate();
      onOpenChange(false);
    } catch (error) {
      if (!applyProblemFieldErrors(error, form.setError, ['name', 'seats', 'zone'])) {
        toast.error(errorMessage(error));
      }
    }
  };

  const title = table ? t('editTable') : t('addTable');

  return (
    <DialogContent aria-describedby={undefined}>
      <DialogTitle>{title}</DialogTitle>
      <DialogDescription className="sr-only">{title}</DialogDescription>
      <Form {...form}>
        <form
          noValidate
          onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
          className="flex flex-col gap-4.5"
        >
          <div className="grid grid-cols-2 gap-4.5">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('name')}</FormLabel>
                  <FormControl>
                    <Input autoComplete="off" maxLength={12} className="uppercase" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="seats"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('seats')}</FormLabel>
                  <FormControl>
                    <Input type="number" inputMode="numeric" min={1} max={40} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="zone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('zone')}</FormLabel>
                <ChoiceChips
                  size="md"
                  label={t('zone')}
                  value={field.value}
                  onValueChange={field.onChange}
                  options={ZONES.map((z) => ({ value: z, label: tEnums(`zone.${z}`) }))}
                />
                <FormMessage />
              </FormItem>
            )}
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="flex-1"
              onClick={() => {
                onOpenChange(false);
              }}
            >
              {tCommon('cancel')}
            </Button>
            <Button type="submit" size="lg" className="flex-2" loading={pending} disabled={pending}>
              {tCommon('save')}
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
}
