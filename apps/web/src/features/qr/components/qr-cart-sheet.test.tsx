import { type Dish } from '@servo/contracts';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '@/test/intl';
import { QrCartSheet, type QrCartSheetProps } from './qr-cart-sheet';

const dish = (id: string, nameVi: string, price: number, inStock = true): Dish => ({
  id,
  categoryId: 'c1',
  nameVi,
  nameEn: nameVi,
  price,
  inStock,
  featured: false,
  imageUrl: null,
  updatedAt: '2026-12-07T00:00:00.000Z',
});

const pho = dish('d1', 'Phở bò', 65000);
const tra = dish('d2', 'Trà đá', 5000, false);

function setup(overrides: Partial<QrCartSheetProps> = {}) {
  const props: QrCartSheetProps = {
    open: true,
    onOpenChange: vi.fn(),
    lines: [{ dishId: 'd1', qty: 2, notes: ['Không cay'] }],
    byId: new Map([
      [pho.id, pho],
      [tra.id, tra],
    ]),
    subtotal: 130000,
    sending: false,
    onQty: vi.fn(),
    onNotes: vi.fn(),
    onSend: vi.fn(),
    ...overrides,
  };
  renderWithIntl(<QrCartSheet {...props} />);
  return props;
}

describe('QrCartSheet', () => {
  it('changes quantity, toggles quick notes and sends', async () => {
    const props = setup();
    expect(screen.getByRole('dialog', { name: 'Giỏ hàng' })).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: 'Tăng số lượng' }));
    expect(props.onQty).toHaveBeenCalledWith('d1', 3);

    expect(screen.getByRole('button', { name: 'Không cay' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Ít đá' }));
    expect(props.onNotes).toHaveBeenCalledWith('d1', ['Không cay', 'Ít đá']);

    await userEvent.click(screen.getByRole('button', { name: 'Gửi order' }));
    expect(props.onSend).toHaveBeenCalledOnce();
  });

  it('cannot send when only sold-out dishes are in the cart', () => {
    setup({ lines: [{ dishId: 'd2', qty: 1, notes: [] }], subtotal: 0 });
    expect(screen.getByText('Món tạm hết')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Gửi order' })).toBeDisabled();
  });
});
