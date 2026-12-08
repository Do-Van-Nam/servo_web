import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/intl';
import { SlotPicker } from './slot-picker';

const slots = [
  { time: '18:00', available: true },
  { time: '18:30', available: false },
  { time: '19:00', available: true },
];

describe('SlotPicker', () => {
  it('selects a free slot and refuses a full one', async () => {
    const onChange = vi.fn();
    const onFull = vi.fn();
    renderWithIntl(
      <SlotPicker slots={slots} value="18:00" onChange={onChange} onFull={onFull} label="Giờ" />,
    );

    expect(screen.getByRole('button', { name: '18:00' })).toHaveAttribute('aria-pressed', 'true');
    const full = screen.getByRole('button', { name: /18:30/ });
    expect(full).toHaveAttribute('aria-disabled', 'true');
    expect(full.className).toContain('line-through');

    await userEvent.click(full);
    await userEvent.click(screen.getByRole('button', { name: '19:00' }));
    expect(onFull).toHaveBeenCalledWith('18:30');
    expect(onChange.mock.calls).toEqual([['19:00']]);
  });

  it('shows a skeleton while loading and a message when there are no slots', () => {
    const { rerender } = renderWithIntl(
      <SlotPicker
        slots={[]}
        value={null}
        onChange={vi.fn()}
        onFull={vi.fn()}
        loading
        label="Giờ"
      />,
    );
    expect(screen.getByLabelText('Đang kiểm tra bàn trống…')).toHaveAttribute('aria-busy', 'true');
    rerender(
      <SlotPicker slots={[]} value={null} onChange={vi.fn()} onFull={vi.fn()} label="Giờ" />,
    );
    expect(screen.getByText('Ngày này không còn khung giờ trống')).toBeInTheDocument();
  });
});
