'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { isApiError } from '@servo/api-client/errors';
import { type Dish, ErrorCode, formatMoney } from '@servo/contracts';
import { useLocale, useTranslations } from 'next-intl';
import { useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, Divider } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { FieldHeading } from '@/components/ui/label';
import { Segmented } from '@/components/ui/segmented';
import { toast } from '@/components/ui/toast';
import { useCart } from '@/core/cart';
import { applyProblemFieldErrors, useErrorMessage } from '@/core/errors';
import { Link, useRouter } from '@/i18n/navigation';
import { useDishCatalog, usePlaceWebOrder } from '../api/checkout-queries';
import { resolveCart } from '../lib/resolve-cart';
import {
  CheckoutFormSchema,
  type CheckoutFormInput,
  type CheckoutFormValues,
} from '../schemas/checkout-form';
import { CartLineRow } from './cart-line-row';
import { PayMethodPicker } from './pay-method-picker';

export interface CheckoutViewProps {
  /** Server-rendered menu; `null` when it could not be loaded (the client fetches it). */
  initialDishes: readonly Dish[] | null;
  vatRate: number;
  deliveryFee: number;
  /** Minutes until a pickup order is ready (shown in the pickup note). */
  pickupMinutes: number;
}

const FIELDS = ['customerName', 'customerPhone', 'customerEmail', 'deliveryAddress'] as const;

/** `/cart`: cart lines, fulfilment, contact, payment, summary → POST /public/orders. */
export function CheckoutView({
  initialDishes,
  vatRate,
  deliveryFee,
  pickupMinutes,
}: CheckoutViewProps) {
  const locale = useLocale();
  const t = useTranslations('cart');
  const tf = useTranslations('enums.fulfilment');
  const router = useRouter();
  const errorMessage = useErrorMessage();
  const cart = useCart('web');
  const catalog = useDishCatalog(initialDishes);
  const place = usePlaceWebOrder();
  const submitting = useRef(false);

  const form = useForm<CheckoutFormInput, unknown, CheckoutFormValues>({
    resolver: zodResolver(CheckoutFormSchema),
    defaultValues: {
      fulfilment: 'DELIVERY',
      customerName: '',
      customerPhone: '',
      customerEmail: '',
      deliveryAddress: '',
    },
    mode: 'onTouched',
  });
  const watched = useWatch({ control: form.control });
  const delivery = watched.fulfilment !== 'PICKUP';

  const resolved = resolveCart(cart.lines, catalog.byId, {
    vatRate,
    deliveryFee,
    delivery,
    catalogReady: catalog.isSuccess,
  });
  const money = (v: number) => formatMoney(v, locale);
  const ready =
    resolved.count > 0 &&
    resolved.blocked.length === 0 &&
    watched.paymentMethod !== undefined &&
    (watched.customerName?.trim().length ?? 0) > 0 &&
    (watched.customerPhone?.trim().length ?? 0) > 0 &&
    (!delivery || (watched.deliveryAddress?.trim().length ?? 0) > 0);

  const onSubmit = form.handleSubmit(async (values) => {
    if (submitting.current) return;
    if (resolved.blocked.length > 0 || resolved.count === 0) {
      toast.error(t('priceChanged'));
      return;
    }
    submitting.current = true;
    try {
      const placed = await place.mutateAsync({
        data: {
          fulfilment: values.fulfilment,
          customerName: values.customerName,
          customerPhone: values.customerPhone,
          ...(values.customerEmail ? { customerEmail: values.customerEmail } : {}),
          ...(values.fulfilment === 'DELIVERY' && values.deliveryAddress
            ? { deliveryAddress: values.deliveryAddress }
            : {}),
          paymentMethod: values.paymentMethod ?? 'CASH',
          lines: resolved.lines
            .filter((l) => l.orderable)
            .map((l) => ({ dishId: l.dishId, qty: l.qty, notes: l.notes })),
        },
      });
      cart.clear();
      toast.success(t('placed', { code: placed.order.code }));
      router.push(
        `/orders/${encodeURIComponent(placed.order.code)}?token=${encodeURIComponent(placed.trackingToken)}`,
      );
    } catch (error) {
      submitting.current = false;
      if (isApiError(error) && error.code === ErrorCode.DISH_UNAVAILABLE) {
        toast.error(t('priceChanged'));
        void catalog.refetch();
        return;
      }
      if (!applyProblemFieldErrors(error, form.setError, FIELDS)) toast.error(errorMessage(error));
    }
  });

  if (cart.count === 0) {
    return (
      <EmptyState
        title={t('empty')}
        action={
          <Link href="/menu" className={buttonVariants({ variant: 'primary', size: 'md' })}>
            {t('seeMenu')}
          </Link>
        }
      />
    );
  }

  return (
    <Form {...form}>
      <form
        onSubmit={(e) => void onSubmit(e)}
        noValidate
        className="grid items-start gap-4 grid-fit-80"
      >
        <div className="flex min-w-0 flex-col gap-4 wide:col-span-2">
          <Card radius="sheet" padding="md" className="flex flex-col gap-2.5">
            <FieldHeading className="px-1">{t('yourItems')}</FieldHeading>
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
              {resolved.lines.map((line) => (
                <CartLineRow
                  key={line.dishId}
                  line={line}
                  loading={catalog.isPending}
                  onQty={(qty) => {
                    cart.setQty(line.dishId, qty);
                  }}
                />
              ))}
            </ul>
          </Card>

          <Card radius="sheet" className="flex flex-col gap-4.5 px-6 pt-5 pb-6">
            <FormField
              control={form.control}
              name="fulfilment"
              render={({ field }) => (
                <Segmented
                  label={t('fulfilment')}
                  size="md"
                  surface={2}
                  fill
                  value={field.value}
                  onValueChange={field.onChange}
                  options={[
                    { value: 'DELIVERY', label: tf('DELIVERY') },
                    { value: 'PICKUP', label: tf('PICKUP') },
                  ]}
                />
              )}
            />
            <div className="grid gap-3 grid-fit-50">
              <FormField
                control={form.control}
                name="customerName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('fullName')}</FormLabel>
                    <FormControl>
                      <Input autoComplete="name" placeholder={t('namePlaceholder')} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="customerPhone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('phone')}</FormLabel>
                    <FormControl>
                      <Input
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder={t('phonePlaceholder')}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            {delivery ? (
              <FormField
                control={form.control}
                name="deliveryAddress"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('address')}</FormLabel>
                    <FormControl>
                      <Input
                        autoComplete="street-address"
                        placeholder={t('addressPlaceholder')}
                        {...field}
                        value={field.value ?? ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : (
              <p className="m-0 rounded-field bg-surface-2 px-4 py-3.5 text-ui text-secondary">
                {t('pickupNote', { minutes: pickupMinutes })}
              </p>
            )}
            <FormField
              control={form.control}
              name="customerEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('email')}</FormLabel>
                  <FormControl>
                    <Input type="email" autoComplete="email" {...field} value={field.value ?? ''} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="paymentMethod"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FieldHeading id="pay-methods">{t('payMethods')}</FieldHeading>
                  <PayMethodPicker
                    labelId="pay-methods"
                    pickup={!delivery}
                    value={field.value}
                    onChange={field.onChange}
                    invalid={fieldState.invalid}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
          </Card>
        </div>

        <Card radius="sheet" padding="lg" className="sticky top-24 flex flex-col gap-3">
          <h2 className="m-0 text-section font-extrabold">{t('summary')}</h2>
          <dl className="m-0 flex flex-col gap-3">
            <SummaryRow label={t('subtotal')} value={money(resolved.totals.subtotal)} />
            {delivery ? (
              <SummaryRow label={t('deliveryFee')} value={money(resolved.totals.deliveryFee)} />
            ) : null}
            <SummaryRow
              label={t('vat', { rate: Math.round(vatRate * 100) })}
              value={money(resolved.totals.vat)}
            />
          </dl>
          <Divider />
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-body-sm font-semibold">{t('total')}</span>
            <span className="text-h3 tabular">{money(resolved.totals.total)}</span>
          </div>
          <Button
            type="submit"
            size="block"
            className="mt-1"
            loading={place.isPending}
            aria-disabled={!ready || undefined}
          >
            {place.isPending ? t('placing') : t('placeOrder')}
          </Button>
          <p className="m-0 text-center text-caption text-secondary" aria-live="polite">
            {ready ? t('hintReady') : t('hintMissing')}
          </p>
        </Card>
      </form>
    </Form>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 text-body-sm">
      <dt className="text-secondary">{label}</dt>
      <dd className="m-0 font-bold tabular">{value}</dd>
    </div>
  );
}
