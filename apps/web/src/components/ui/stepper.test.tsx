import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Stepper } from './stepper';

describe('Stepper', () => {
  it('marks the current step and ticks completed ones', () => {
    render(
      <Stepper
        label="Tiến độ"
        steps={[
          { label: 'Đã nhận', sub: '12:00', state: 'done' },
          { label: 'Đang nấu', sub: '12:05', state: 'current' },
          { label: 'Sẵn sàng', sub: '—', state: 'todo' },
        ]}
      />,
    );
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent('✓');
    expect(items[1]).toHaveAttribute('aria-current', 'step');
    expect(items[2]).toHaveTextContent('3');
  });
});
