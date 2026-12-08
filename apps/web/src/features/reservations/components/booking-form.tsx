'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type Reservation, type Zone, Zone as Zones } from '@servo/contracts';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Card, Divider } from '@/components/ui/card';
import { ChoiceChips } from '@/components/ui/choice-chips';
import { ErrorState } from '@/components/ui/feedback';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input, Textarea } from '@/components/ui/input';
import { FieldHeading } from '@/components/ui/label';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { toast } from '@/components/ui/toast';
import { applyProblemFieldErrors, useErrorMessage } from '@/core/errors';
import { useAvailability, useCreateReservation } from '../api/reservation-queries';
import { type BookingDay, upcomingDays } from '../lib/upcoming-days';
import { BookingContactSchema, type BookingContactInput } from '../schemas/booking-form';
import { BookingSuccess } from './booking-success';
import { DayPicker } from './day-picker';
import { SlotPicker } from './slot-picker';

const ZONES = [Zones.INDOOR, Zones.OUTDOOR, Zones.VIP] as const;

export interface BookingFormProps {
  /** Minutes the restaurant holds the table (settings `reservationHoldMinutes` is the slot hold; the design shows 15). */
  holdMinutes: number;
}

/** `/book`: date · time · party size · zone · contact → POST /reservations → success card. */
export function BookingForm({ holdMinutes }: BookingFormProps) {
  const t = useTranslations('book');
  const tc = useTranslations('common');
  const tz = useTranslations('enums.zone');
  const locale = useLocale();
  const errorMessage = useErrorMessage();

  const days = useMemo<BookingDay[]>(() => upcomingDays(new Date()), []);
  const [date, setDate] = useState(days[0]?.iso ?? '');
  const [time, setTime] = useState<string | null>(null);
  const [partySize, setPartySize] = useState(2);
  const [zone, setZone] = useState<Zone>(Zones.INDOOR);
  const [booked, setBooked] = useState<Reservation | null>(null);

  const availability = useAvailability(date, partySize, zone);
  const create = useCreateReservation();
  const form = useForm<BookingContactInput>({
    resolver: zodResolver(BookingContactSchema),
    defaultValues: { name: '', phone: '', email: '', note: '' },
    mode: 'onTouched',
  });

  const slots = availability.data?.slots ?? [];
  // A slot picked earlier may have become full after changing date / party / zone.
  const selectedStillFree = time !== null && slots.some((s) => s.time === time && s.available);
  const values = form.watch();
  const canSubmit =
    selectedStillFree && values.name.trim().length > 0 && values.phone.trim().length > 0;

  const day = days.find((d) => d.iso === date);
  const dayLabel = day
    ? `${days[0]?.iso === day.iso ? t('today') : t('weekday', { day: String(day.weekday) })} ${
        locale === 'vi' ? `${day.day}/${day.month}` : `${day.month}/${day.day}`
      }`
    : date;
  const summary = [
    { k: t('date'), v: dayLabel },
    { k: t('time'), v: selectedStillFree ? time : '—' },
    { k: t('guests'), v: t('guestCount', { count: partySize }) },
    { k: t('zone'), v: tz(zone) },
  ];

  const onSubmit = form.handleSubmit(async (contact) => {
    if (!time || !selectedStillFree) {
      toast.error(t('missingFields'));
      return;
    }
    try {
      const reservation = await create.mutateAsync({
        data: {
          date,
          time,
          partySize,
          zone,
          name: contact.name,
          phone: contact.phone,
          ...(contact.email ? { email: contact.email } : {}),
          ...(contact.note ? { note: contact.note } : {}),
        },
      });
      setBooked(reservation);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      if (!applyProblemFieldErrors(error, form.setError, ['name', 'phone', 'email', 'note'])) {
        toast.error(errorMessage(error));
      }
      void availability.refetch();
    }
  });

  if (booked) {
    return (
      <BookingSuccess
        code={booked.code}
        summary={summary.map((r) => r.v).join(' · ')}
        onAgain={() => {
          setBooked(null);
          setTime(null);
          form.reset();
        }}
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
        <Card radius="sheet" padding="lg" className="flex min-w-0 flex-col gap-5.5 wide:col-span-2">
          <div className="flex flex-col gap-2.5">
            <FieldHeading id="book-date">{t('date')}</FieldHeading>
            <DayPicker
              days={days}
              value={date}
              onChange={(iso) => {
                setDate(iso);
              }}
              label={t('date')}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldHeading>{t('time')}</FieldHeading>
            {availability.isError && !availability.data ? (
              <ErrorState
                title={errorMessage(availability.error)}
                retryLabel={tc('retry')}
                onRetry={() => void availability.refetch()}
              />
            ) : (
              <SlotPicker
                label={t('time')}
                slots={slots}
                value={selectedStillFree ? time : null}
                // Previous availability stays visible while the new one loads; it must not be pickable.
                loading={availability.isPending || availability.isPlaceholderData}
                onChange={setTime}
                onFull={() => {
                  toast.info(t('slotFull'));
                }}
              />
            )}
          </div>
          <div className="flex flex-wrap gap-5.5">
            <div className="flex flex-col gap-2.5">
              <FieldHeading>{t('guests')}</FieldHeading>
              <QuantityStepper
                variant="large"
                value={partySize}
                onChange={setPartySize}
                min={1}
                max={20}
                label={t('guests')}
                decreaseLabel={tc('decrease')}
                increaseLabel={tc('increase')}
                format={(n) => t('guestCount', { count: n })}
              />
            </div>
            <div className="flex flex-col gap-2.5">
              <FieldHeading>{t('zone')}</FieldHeading>
              <ChoiceChips
                label={t('zone')}
                size="xl"
                value={zone}
                onValueChange={setZone}
                options={ZONES.map((z) => ({ value: z, label: tz(z) }))}
              />
            </div>
          </div>
          <div className="grid gap-3 grid-fit-50">
            <FormField
              control={form.control}
              name="name"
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
              name="phone"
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
          <FormField
            control={form.control}
            name="email"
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
            name="note"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('note')}</FormLabel>
                <FormControl>
                  <Textarea
                    rows={2}
                    placeholder={t('notePlaceholder')}
                    {...field}
                    value={field.value ?? ''}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </Card>
        <Card radius="sheet" padding="lg" className="sticky top-24 flex flex-col gap-3.5">
          <h2 className="m-0 text-section font-extrabold">{t('summary')}</h2>
          <dl className="m-0 flex flex-col gap-3.5">
            {summary.map((row) => (
              <div key={row.k} className="flex justify-between gap-3 text-body-sm">
                <dt className="text-secondary">{row.k}</dt>
                <dd className="m-0 text-right font-bold">{row.v}</dd>
              </div>
            ))}
          </dl>
          <Divider />
          <p className="m-0 text-label text-secondary">{t('holdNote', { minutes: holdMinutes })}</p>
          <Button
            type="submit"
            size="block"
            loading={create.isPending}
            aria-disabled={!canSubmit || undefined}
            title={canSubmit ? undefined : t('missingFields')}
          >
            {t('confirm')}
          </Button>
        </Card>
      </form>
    </Form>
  );
}
