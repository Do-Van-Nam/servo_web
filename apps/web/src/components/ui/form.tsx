'use client';

import { useTranslations } from 'next-intl';
import { Slot } from 'radix-ui';
import { type ComponentProps, createContext, type ReactNode, use, useId } from 'react';
import {
  Controller,
  type ControllerProps,
  type FieldError,
  type FieldPath,
  type FieldValues,
  FormProvider,
  useFormContext,
  useFormState,
} from 'react-hook-form';
import { cn } from '@/lib/utils';
import { Label } from './label';

/** Form context root — wrap `<form>` with `<Form {...methods}>`. */
export const Form = FormProvider;

interface FieldContextValue {
  name: string;
}
const FieldContext = createContext<FieldContextValue | null>(null);
const ItemContext = createContext<{ id: string } | null>(null);

export function FormField<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
  TTransformedValues = TFieldValues,
>(props: ControllerProps<TFieldValues, TName, TTransformedValues>) {
  return (
    <FieldContext value={{ name: props.name }}>
      <Controller {...props} />
    </FieldContext>
  );
}

export function useFormField() {
  const field = use(FieldContext);
  const item = use(ItemContext);
  const { getFieldState } = useFormContext();
  const formState = useFormState({ name: field?.name ?? '' });
  if (!field || !item) throw new Error('useFormField must be used inside <FormField><FormItem>');
  const state = getFieldState(field.name, formState);
  return {
    id: item.id,
    name: field.name,
    controlId: `${item.id}-control`,
    descriptionId: `${item.id}-description`,
    messageId: `${item.id}-message`,
    ...state,
  };
}

export function FormItem({ className, ...props }: ComponentProps<'div'>) {
  const id = useId();
  return (
    <ItemContext value={{ id }}>
      <div data-slot="form-item" className={cn('flex flex-col gap-2', className)} {...props} />
    </ItemContext>
  );
}

export function FormLabel({ className, ...props }: ComponentProps<typeof Label>) {
  const { controlId } = useFormField();
  return <Label htmlFor={controlId} className={className} {...props} />;
}

/** Wires id / aria-invalid / aria-describedby onto the single child control. */
export function FormControl(props: ComponentProps<typeof Slot.Root>) {
  const { controlId, descriptionId, messageId, error } = useFormField();
  return (
    <Slot.Root
      id={controlId}
      aria-invalid={Boolean(error) || undefined}
      aria-describedby={error ? `${descriptionId} ${messageId}` : descriptionId}
      {...props}
    />
  );
}

export function FormDescription({ className, ...props }: ComponentProps<'p'>) {
  const { descriptionId } = useFormField();
  return (
    <p id={descriptionId} className={cn('text-caption text-secondary', className)} {...props} />
  );
}

/** zod messages emitted by @servo/contracts (and the forms) that have a translation. */
export const VALIDATION_KEYS = [
  'required',
  'invalid_email',
  'invalid_phone',
  'invalid_pin',
  'password_too_short',
  'password_needs_letter',
  'password_needs_digit',
  'delivery_address_required',
  'password_mismatch',
  'too_small',
  'too_big',
  'invalid',
] as const;
export type ValidationKey = (typeof VALIDATION_KEYS)[number];

/**
 * Maps a react-hook-form error to a `validation.*` key: explicit contract messages first
 * (`invalid_phone`…), then the zod issue code (`too_small`, `too_big`), else `invalid`.
 */
export function validationKey(error: Pick<FieldError, 'message' | 'type'>): ValidationKey {
  const known = (key: string | undefined): key is ValidationKey =>
    key !== undefined && (VALIDATION_KEYS as readonly string[]).includes(key);
  if (known(error.message)) return error.message;
  if (known(error.type)) return error.type;
  return 'invalid';
}

/** Translated error of the field (or custom children). Announced with `role="alert"`. */
export function FormMessage({ className, children }: { className?: string; children?: ReactNode }) {
  const { error, messageId } = useFormField();
  const t = useTranslations('validation');
  const key = error ? validationKey(error) : null;
  // Messages set with `type: 'server'` are already localized (e.g. via useErrorMessage).
  const body = error
    ? key === 'invalid' && error.type === 'server' && error.message
      ? error.message
      : t(key ?? 'invalid')
    : children;
  if (!body) return null;
  return (
    <p
      id={messageId}
      role={error ? 'alert' : undefined}
      className={cn('text-label font-semibold text-danger', className)}
    >
      {body}
    </p>
  );
}
