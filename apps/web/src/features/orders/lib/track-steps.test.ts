import { describe, expect, it } from 'vitest';
import { type TrackableOrder, trackEta, trackSteps } from './track-steps';

const base: TrackableOrder = {
  status: 'PENDING',
  fulfilment: 'DELIVERY',
  createdAt: '2026-12-07T05:00:00.000Z',
  acceptedAt: null,
  readyAt: null,
  servedAt: null,
};

describe('trackSteps', () => {
  it('marks the first step current for a pending delivery order', () => {
    const steps = trackSteps(base);
    expect(steps.map((s) => s.key)).toEqual(['received', 'cooking', 'outForDelivery', 'delivered']);
    expect(steps.map((s) => s.state)).toEqual(['current', 'todo', 'todo', 'todo']);
    expect(steps[0]?.at).toBe(base.createdAt);
  });

  it('uses pickup labels and timestamps as the order advances', () => {
    const steps = trackSteps({
      ...base,
      fulfilment: 'PICKUP',
      status: 'READY',
      acceptedAt: '2026-12-07T05:02:00.000Z',
      readyAt: '2026-12-07T05:15:00.000Z',
    });
    expect(steps.map((s) => s.key)).toEqual(['received', 'cooking', 'readyForPickup', 'pickedUp']);
    expect(steps.map((s) => s.state)).toEqual(['done', 'done', 'current', 'todo']);
    expect(steps.map((s) => s.at)).toEqual([
      base.createdAt,
      '2026-12-07T05:02:00.000Z',
      '2026-12-07T05:15:00.000Z',
      null,
    ]);
  });

  it('marks every step done once served and none for a cancelled order', () => {
    expect(trackSteps({ ...base, status: 'SERVED' }).every((s) => s.state === 'done')).toBe(true);
    expect(trackSteps({ ...base, status: 'CANCELLED' }).map((s) => s.state)).toEqual([
      'todo',
      'todo',
      'todo',
      'todo',
    ]);
  });
});

describe('trackEta', () => {
  it('counts down from the lead time with a 5 minute floor', () => {
    const at = (min: number) => new Date(new Date(base.createdAt).getTime() + min * 60_000);
    expect(trackEta(base, at(0))).toEqual({ kind: 'minutes', minutes: 35 });
    expect(trackEta(base, at(10))).toEqual({ kind: 'minutes', minutes: 25 });
    expect(trackEta(base, at(60))).toEqual({ kind: 'minutes', minutes: 5 });
    expect(trackEta({ ...base, fulfilment: 'PICKUP' }, at(0))).toEqual({
      kind: 'minutes',
      minutes: 20,
    });
  });

  it('reports completed / cancelled orders', () => {
    expect(trackEta({ ...base, status: 'SERVED' }, new Date())).toEqual({ kind: 'completed' });
    expect(trackEta({ ...base, status: 'CANCELLED' }, new Date())).toEqual({ kind: 'cancelled' });
  });
});
