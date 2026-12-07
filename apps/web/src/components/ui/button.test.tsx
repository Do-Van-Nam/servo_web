import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Button } from './button';

describe('Button', () => {
  it('marks itself busy and disabled while loading', () => {
    render(<Button loading>Lưu</Button>);
    const button = screen.getByRole('button', { name: /Lưu/ });
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toBeDisabled();
  });

  it('renders its child element with asChild', () => {
    render(
      <Button asChild>
        <a href="#menu">Thực đơn</a>
      </Button>,
    );
    expect(screen.getByRole('link', { name: 'Thực đơn' })).toHaveAttribute('href', '#menu');
  });
});
