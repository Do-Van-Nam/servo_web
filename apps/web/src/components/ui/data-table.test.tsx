import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DataTable, type DataTableColumn } from './data-table';

interface Row {
  id: string;
  name: string;
  price: number;
}

const rows: Row[] = [
  { id: 'a', name: 'Bún chả', price: 50 },
  { id: 'b', name: 'Phở', price: 70 },
  { id: 'c', name: 'Cơm tấm', price: 40 },
];

const columns: DataTableColumn<Row>[] = [
  { id: 'name', header: 'Món', cell: (r) => r.name },
  { id: 'price', header: 'Giá', cell: (r) => r.price, sortValue: (r) => r.price, align: 'end' },
];

const bodyNames = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]?.textContent);

describe('DataTable', () => {
  it('renders rows and cycles sorting asc → desc → none', async () => {
    render(<DataTable label="Thực đơn" columns={columns} rows={rows} rowKey={(r) => r.id} />);
    expect(screen.getByRole('table', { name: 'Thực đơn' })).toBeInTheDocument();
    expect(bodyNames()).toEqual(['Bún chả', 'Phở', 'Cơm tấm']);

    const sortButton = screen.getByRole('button', { name: /Giá/ });
    await userEvent.click(sortButton);
    expect(bodyNames()).toEqual(['Cơm tấm', 'Bún chả', 'Phở']);
    expect(screen.getByRole('columnheader', { name: /Giá/ })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );

    await userEvent.click(sortButton);
    expect(bodyNames()).toEqual(['Phở', 'Bún chả', 'Cơm tấm']);

    await userEvent.click(sortButton);
    expect(bodyNames()).toEqual(['Bún chả', 'Phở', 'Cơm tấm']);
  });

  it('shows the empty slot when there are no rows', () => {
    render(
      <DataTable
        label="Trống"
        columns={columns}
        rows={[]}
        rowKey={(r) => r.id}
        empty="Chưa có món"
      />,
    );
    expect(screen.getByText('Chưa có món')).toBeInTheDocument();
  });
});
