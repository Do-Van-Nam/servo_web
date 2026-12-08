'use client';

import { zodResolver } from '@hookform/resolvers/zod';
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toast';
import { applyProblemFieldErrors, useErrorMessage } from '@/core/errors';
import { type StaffMember, useInvalidateStaff, useSaveStaff } from '../api/staff-admin-api';
import { SHIFTS, type StaffRole } from '../lib/roles';
import { type StaffFormInput, type StaffFormOutput, staffFormSchema } from '../schemas/staff-form';

export interface StaffFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  member: StaffMember | null;
  roles: readonly StaffRole[];
}

export function StaffFormDialog(props: StaffFormDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {props.open ? <StaffFormBody key={props.member?.id ?? 'new'} {...props} /> : null}
    </Dialog>
  );
}

function StaffFormBody({ onOpenChange, member, roles }: StaffFormDialogProps) {
  const t = useTranslations('admin.staff');
  const tCommon = useTranslations('common');
  const tEnums = useTranslations('enums');
  const errorMessage = useErrorMessage();
  const invalidate = useInvalidateStaff();
  const { create, update } = useSaveStaff();
  const pending = create.isPending || update.isPending;

  const form = useForm<StaffFormInput, unknown, StaffFormOutput>({
    resolver: zodResolver(staffFormSchema),
    defaultValues: {
      name: member?.name ?? '',
      email: member?.email ?? '',
      phone: member?.phone ?? '',
      role: member?.role ?? roles[0] ?? 'WAITER',
      shift: member?.shift ?? 'MORNING',
      pin: '',
    },
  });

  const onSubmit = async (values: StaffFormOutput) => {
    try {
      if (member) {
        const saved = await update.mutateAsync({ id: member.id, data: values });
        toast.success(t('updated', { name: saved.name }));
      } else {
        const saved = await create.mutateAsync({ data: values });
        toast.success(t('inviteSent', { email: saved.email }));
      }
      invalidate();
      onOpenChange(false);
    } catch (error) {
      if (
        !applyProblemFieldErrors(error, form.setError, [
          'name',
          'email',
          'phone',
          'role',
          'shift',
          'pin',
        ])
      ) {
        toast.error(errorMessage(error));
      }
    }
  };

  const title = member ? t('editStaff') : t('addStaff');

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
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('fullName')}</FormLabel>
                <FormControl>
                  <Input autoComplete="off" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid gap-4.5 wide:grid-cols-2">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('email')}</FormLabel>
                  <FormControl>
                    <Input type="email" autoComplete="off" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('phone')}</FormLabel>
                  <FormControl>
                    <Input type="tel" inputMode="tel" autoComplete="off" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="role"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('role')}</FormLabel>
                <ChoiceChips<StaffRole>
                  size="md"
                  label={t('role')}
                  value={field.value}
                  onValueChange={field.onChange}
                  options={roles.map((r) => ({ value: r, label: tEnums(`role.${r}`) }))}
                />
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="shift"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('shift')}</FormLabel>
                <ChoiceChips
                  size="md"
                  label={t('shift')}
                  value={field.value}
                  onValueChange={field.onChange}
                  options={SHIFTS.map((s) => ({ value: s, label: tEnums(`shift.${s}`) }))}
                />
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="pin"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('pin')}</FormLabel>
                <FormControl>
                  <Input
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={4}
                    placeholder={member?.hasPin ? '••••' : undefined}
                    {...field}
                  />
                </FormControl>
                <FormDescription>{member?.hasPin ? t('pinSet') : t('pinHint')}</FormDescription>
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
