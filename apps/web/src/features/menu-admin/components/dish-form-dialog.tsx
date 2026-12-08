'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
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
import { FileUpload } from '@/components/ui/file-upload';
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
import {
  type AdminDish,
  dishActions,
  useInvalidateDishes,
  useSaveDish,
} from '../api/menu-admin-api';
import { type DishFormInput, type DishFormOutput, dishFormSchema } from '../schemas/dish-form';

export interface CategoryOption {
  id: string;
  nameVi: string;
  nameEn: string;
}

export interface DishFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Dish being edited; `null` = add. */
  dish: AdminDish | null;
  categories: readonly CategoryOption[];
  /** Pre-selected category when adding (current filter). */
  defaultCategoryId: string | null;
}

const toInput = (dish: AdminDish | null, categoryId: string): DishFormInput => ({
  nameVi: dish?.nameVi ?? '',
  nameEn: dish?.nameEn ?? '',
  price: dish ? String(dish.price) : '',
  categoryId: dish?.categoryId ?? categoryId,
  inStock: dish?.inStock ?? true,
  featured: dish?.featured ?? false,
  imageKey: undefined,
});

/** Add / edit dish modal (design: 500px card, uppercase labels, chip choices, pill buttons). */
export function DishFormDialog(props: DishFormDialogProps) {
  // Remount per dish so defaults reset cleanly.
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {props.open ? <DishFormBody key={props.dish?.id ?? 'new'} {...props} /> : null}
    </Dialog>
  );
}

function DishFormBody({ onOpenChange, dish, categories, defaultCategoryId }: DishFormDialogProps) {
  const t = useTranslations('admin.menu');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const invalidate = useInvalidateDishes();
  const { create, update } = useSaveDish();
  const [imageUrl, setImageUrl] = useState<string | null>(dish?.imageUrl ?? null);

  const form = useForm<DishFormInput, unknown, DishFormOutput>({
    resolver: zodResolver(dishFormSchema),
    defaultValues: toInput(dish, defaultCategoryId ?? categories[0]?.id ?? ''),
  });
  const pending = create.isPending || update.isPending;

  const onSubmit = async (values: DishFormOutput) => {
    const { imageKey, ...rest } = values;
    const body = imageKey === undefined ? rest : { ...rest, imageKey };
    try {
      const saved = dish
        ? await update.mutateAsync({ id: dish.id, data: body })
        : await create.mutateAsync({ data: body });
      invalidate();
      toast.success(t(dish ? 'updated' : 'created', { name: saved.nameVi }));
      onOpenChange(false);
    } catch (error) {
      if (
        !applyProblemFieldErrors(error, form.setError, [
          'nameVi',
          'nameEn',
          'price',
          'categoryId',
          'imageKey',
        ])
      ) {
        toast.error(errorMessage(error));
      }
    }
  };

  const yesNo = (yes: string, no: string) => [
    { value: 'yes' as const, label: yes },
    { value: 'no' as const, label: no },
  ];

  return (
    <DialogContent aria-describedby={undefined}>
      <DialogTitle>{dish ? t('editDish') : t('addDish')}</DialogTitle>
      <DialogDescription className="sr-only">
        {dish ? t('editDish') : t('addDish')}
      </DialogDescription>
      <Form {...form}>
        <form
          noValidate
          onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
          className="flex flex-col gap-4.5"
        >
          <FormField
            control={form.control}
            name="imageKey"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('image')}</FormLabel>
                <FileUpload
                  value={imageUrl}
                  alt={form.getValues('nameVi')}
                  presign={dishActions.presign}
                  onChange={(next) => {
                    setImageUrl(next?.url ?? null);
                    field.onChange(next?.key ?? null);
                  }}
                  onError={(reason, error) =>
                    toast.error(reason === 'failed' ? errorMessage(error) : tCommon('uploadHint'))
                  }
                  labels={{
                    upload: tCommon('uploadImage'),
                    change: tCommon('changeImage'),
                    remove: tCommon('removeImage'),
                    uploading: tCommon('uploading'),
                    hint: tCommon('uploadHint'),
                    placeholder: tCommon('photo'),
                  }}
                />
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="nameVi"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('nameVi')}</FormLabel>
                <FormControl>
                  <Input autoComplete="off" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="nameEn"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('nameEn')}</FormLabel>
                <FormControl>
                  <Input autoComplete="off" lang="en" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="price"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('priceVnd')}</FormLabel>
                <FormControl>
                  <Input inputMode="numeric" autoComplete="off" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="categoryId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('category')}</FormLabel>
                <ChoiceChips
                  size="md"
                  label={t('category')}
                  value={field.value}
                  onValueChange={field.onChange}
                  options={categories.map((c) => ({
                    value: c.id,
                    label: locale === 'en' ? c.nameEn : c.nameVi,
                  }))}
                />
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="inStock"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('status')}</FormLabel>
                <ChoiceChips
                  size="md"
                  label={t('status')}
                  value={field.value ? 'yes' : 'no'}
                  onValueChange={(v) => {
                    field.onChange(v === 'yes');
                  }}
                  options={yesNo(tCommon('inStock'), tCommon('soldOut'))}
                />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="featured"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('featured')}</FormLabel>
                <ChoiceChips
                  size="md"
                  label={t('featured')}
                  value={field.value ? 'yes' : 'no'}
                  onValueChange={(v) => {
                    field.onChange(v === 'yes');
                  }}
                  options={yesNo(t('featuredYes'), t('featuredNo'))}
                />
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
