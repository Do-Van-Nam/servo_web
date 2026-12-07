import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { QuantityStepper } from './quantity-stepper';

const labels = { label: 'Phở bò', decreaseLabel: 'Bớt', increaseLabel: 'Thêm' };

describe('QuantityStepper', () => {
  it('increments and decrements within bounds', async () => {
    const onChange = vi.fn();
    render(<QuantityStepper value={2} onChange={onChange} max={3} {...labels} />);
    await userEvent.click(screen.getByRole('button', { name: 'Thêm' }));
    await userEvent.click(screen.getByRole('button', { name: 'Bớt' }));
    expect(onChange.mock.calls).toEqual([[3], [1]]);
  });

  it('disables the buttons at min and max', () => {
    const { rerender } = render(<QuantityStepper value={0} onChange={vi.fn()} {...labels} />);
    expect(screen.getByRole('button', { name: 'Bớt' })).toBeDisabled();
    rerender(<QuantityStepper value={5} max={5} onChange={vi.fn()} {...labels} />);
    expect(screen.getByRole('button', { name: 'Thêm' })).toBeDisabled();
  });

  it('exposes a labelled group and the formatted value', () => {
    render(
      <QuantityStepper value={4} onChange={vi.fn()} format={(v) => `${v} khách`} {...labels} />,
    );
    expect(screen.getByRole('group', { name: 'Phở bò' })).toHaveTextContent('4 khách');
  });
});
