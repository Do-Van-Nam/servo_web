'use client';

import { colorsDark, radius } from '@servo/design-tokens';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Badge, StatusChip } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardMeta, CardTitle } from '@/components/ui/card';
import { CartBar } from '@/components/ui/cart-bar';
import { BarChart, ProgressBar, StatCard } from '@/components/ui/charts';
import { ChoiceChips } from '@/components/ui/choice-chips';
import { DataTable } from '@/components/ui/data-table';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/dialog';
import { EmptyState, ErrorState, LoadMore, Skeleton } from '@/components/ui/feedback';
import { FileUpload } from '@/components/ui/file-upload';
import { ImageSlot } from '@/components/ui/image-slot';
import { Input, Textarea } from '@/components/ui/input';
import { FieldHeading, Label } from '@/components/ui/label';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { Segmented } from '@/components/ui/segmented';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Stepper } from '@/components/ui/stepper';
import { toast } from '@/components/ui/toast';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="m-0 text-section font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

/** Literal class names so Tailwind generates them (one per `fontSize` token). */
const TYPE_SCALE = [
  'text-display',
  'text-h1',
  'text-h2',
  'text-h3',
  'text-h4',
  'text-title',
  'text-sheet',
  'text-section',
  'text-body-lg',
  'text-body-md',
  'text-body',
  'text-body-sm',
  'text-ui',
  'text-label',
  'text-caption',
  'text-micro',
] as const;

const ROWS = [
  { id: '1', name: 'Bò lúc lắc', category: 'Món chính', price: 185_000 },
  { id: '2', name: 'Nem cuốn tôm thịt', category: 'Khai vị', price: 65_000 },
  { id: '3', name: 'Trà đào cam sả', category: 'Đồ uống', price: 45_000 },
];

function Gallery() {
  const t = useTranslations('common');
  const [range, setRange] = useState<'today' | '7d' | '30d'>('7d');
  const [zone, setZone] = useState<'INDOOR' | 'OUTDOOR' | 'VIP'>('INDOOR');
  const [notes, setNotes] = useState<string[]>(['not_spicy']);
  const [qty, setQty] = useState(2);
  const [image, setImage] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-10 bg-app p-6 text-primary">
      <Section title="Colour tokens">
        <div className="grid gap-2 grid-fill-35">
          {Object.keys(colorsDark).map((key) => (
            <div key={key} className="flex items-center gap-2 rounded-tile bg-surface-1 p-2">
              <span
                className="size-8 shrink-0 rounded-thumb border border-subtle"
                style={{ background: `var(--sv-color-${key})` }}
              />
              <span className="truncate text-caption">{key}</span>
            </div>
          ))}
        </div>
      </Section>
      <Section title="Type scale">
        {TYPE_SCALE.map((cls) => (
          <div key={cls} className={cls}>
            {cls} — Bữa cơm Việt, nấu mới mỗi ngày.
          </div>
        ))}
      </Section>
      <Section title="Radius">
        <div className="flex flex-wrap gap-3">
          {Object.entries(radius).map(([key, value]) => (
            <div
              key={key}
              className="flex size-20 items-center justify-center bg-surface-2 text-caption"
              style={{ borderRadius: value }}
            >
              {key}
            </div>
          ))}
        </div>
      </Section>
      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-2.5">
          <Button size="lg">Primary</Button>
          <Button variant="secondary" size="lg">
            Secondary
          </Button>
          <Button variant="accent">＋ Thêm</Button>
          <Button variant="accent-soft" size="sm">
            Mã QR
          </Button>
          <Button variant="outline">Outline</Button>
          <Button variant="danger" size="sm">
            Xóa
          </Button>
          <Button variant="link">Xem thực đơn →</Button>
          <Button disabled>Disabled</Button>
          <Button loading>Loading</Button>
        </div>
      </Section>
      <Section title="Segmented & chips">
        <Segmented
          label="Range"
          value={range}
          onValueChange={setRange}
          size="sm"
          options={[
            { value: 'today', label: 'Hôm nay' },
            { value: '7d', label: '7 ngày' },
            { value: '30d', label: '30 ngày' },
          ]}
        />
        <ChoiceChips
          label="Zone"
          size="xl"
          value={zone}
          onValueChange={setZone}
          options={[
            { value: 'INDOOR', label: 'Trong nhà' },
            { value: 'OUTDOOR', label: 'Ngoài trời' },
            { value: 'VIP', label: 'Phòng VIP' },
          ]}
        />
        <ChoiceChips
          label="Notes"
          multiple
          tone="note"
          size="sm"
          value={notes}
          onValueChange={setNotes}
          options={[
            { value: 'not_spicy', label: 'Không cay' },
            { value: 'less_ice', label: 'Ít đá' },
            { value: 'no_onion', label: 'Không hành' },
          ]}
        />
      </Section>
      <Section title="Form fields">
        <div className="grid max-w-form gap-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="ds-name">Họ tên</Label>
            <Input id="ds-name" placeholder="Nguyễn Văn An" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="ds-note">Ghi chú</Label>
            <Textarea id="ds-note" placeholder="Sinh nhật, ghế em bé, dị ứng…" />
          </div>
          <div className="flex flex-col gap-2">
            <FieldHeading>Select</FieldHeading>
            <Select defaultValue="MORNING">
              <SelectTrigger aria-label="Shift">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="MORNING">Ca sáng</SelectItem>
                <SelectItem value="EVENING">Ca tối</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <FileUpload
            value={image}
            onChange={(v) => {
              setImage(v?.url ?? null);
            }}
            presign={() => Promise.reject(new Error('Design system demo has no storage'))}
            onError={() => toast.error('Upload unavailable in the gallery')}
            alt="Dish"
            labels={{
              upload: t('uploadImage'),
              change: t('changeImage'),
              remove: t('removeImage'),
              uploading: t('uploading'),
              hint: t('uploadHint'),
              placeholder: t('photo'),
            }}
          />
        </div>
      </Section>
      <Section title="Steppers">
        <div className="flex flex-wrap items-center gap-4">
          <QuantityStepper
            label="Bò lúc lắc"
            decreaseLabel="−"
            increaseLabel="+"
            value={qty}
            onChange={setQty}
          />
          <QuantityStepper
            variant="square"
            label="Cart line"
            decreaseLabel="−"
            increaseLabel="+"
            value={qty}
            onChange={setQty}
          />
          <QuantityStepper
            variant="large"
            min={1}
            max={20}
            label="Guests"
            decreaseLabel="−"
            increaseLabel="+"
            value={qty}
            onChange={setQty}
            format={(v) => `${v} khách`}
          />
        </div>
        <Stepper
          label="Order progress"
          steps={[
            { label: 'Đã nhận đơn', sub: '18:02', state: 'done' },
            { label: 'Bếp đang nấu', sub: '18:05', state: 'current' },
            { label: 'Đang giao', sub: '—', state: 'todo' },
            { label: 'Đã giao', sub: '—', state: 'todo' },
          ]}
        />
      </Section>
      <Section title="Cards, stats, charts">
        <div className="grid gap-3 grid-fit-50">
          <StatCard
            label="Doanh thu hôm nay"
            value="18.420.000đ"
            delta="+12% so với hôm qua"
            tone="success"
          />
          <StatCard label="Bàn đang dùng" value="6/10" delta="60% công suất" tone="accent" />
          <StatCard label="Đơn trong bếp" value="3" delta="1 đơn chờ > 15 phút" tone="danger" />
        </div>
        <div className="grid gap-3 grid-fit-90">
          <Card className="flex flex-col gap-4">
            <CardHeader>
              <CardTitle>Doanh thu theo giờ</CardTitle>
              <CardMeta>triệu đ</CardMeta>
            </CardHeader>
            <BarChart
              label="Revenue by hour"
              maxFill={0.78}
              data={[1.2, 2.8, 3.6, 2.1, 1.4, 1.9, 2.6, 2.8].map((v, i) => ({
                key: String(i),
                label: `${11 + i}h`,
                value: v,
                valueLabel: v.toFixed(1),
              }))}
            />
          </Card>
          <Card className="flex flex-col gap-3.5">
            <CardTitle>Tình trạng bàn</CardTitle>
            <ProgressBar label="Trống" value={50} tone="free" />
            <ProgressBar label="Đang phục vụ" value={30} tone="serving" />
            <ProgressBar label="Chờ thanh toán" value={20} tone="billing" />
          </Card>
        </div>
      </Section>
      <Section title="Badges & avatars">
        <div className="flex flex-wrap items-center gap-2">
          <StatusChip kind="order" status="PENDING" />
          <StatusChip kind="order" status="COOKING" />
          <StatusChip kind="order" status="READY" />
          <StatusChip kind="table" status="BILLING" />
          <StatusChip kind="role" status="CHEF" />
          <Badge tone="danger-solid" size="xs">
            TRỄ
          </Badge>
          <Avatar name="Phạm Hà" />
          <Avatar name="Lê Minh Tuấn" tone="warning" />
        </div>
      </Section>
      <Section title="Data table">
        <DataTable
          label="Dishes"
          rows={ROWS}
          rowKey={(r) => r.id}
          minWidth={560}
          columns={[
            {
              id: 'img',
              header: '',
              srHeader: 'Ảnh',
              width: '52px',
              cell: () => (
                <ImageSlot
                  src={null}
                  alt=""
                  placeholder={t('photo')}
                  aspect="1/1"
                  className="size-13 rounded-thumb"
                />
              ),
            },
            {
              id: 'name',
              header: 'Món',
              width: 'minmax(0,2fr)',
              sortValue: (r) => r.name,
              cell: (r) => <span className="text-body-sm font-semibold">{r.name}</span>,
            },
            {
              id: 'cat',
              header: 'Danh mục',
              cell: (r) => <span className="text-ui text-secondary">{r.category}</span>,
            },
            {
              id: 'price',
              header: 'Giá',
              align: 'end',
              sortValue: (r) => r.price,
              cell: (r) => <span className="font-bold">{r.price.toLocaleString('vi-VN')}đ</span>,
            },
          ]}
          hasMore
          onLoadMore={() => toast.info('Load more')}
          loadMoreLabel={t('loadMore')}
        />
      </Section>
      <Section title="States">
        <div className="grid gap-3 grid-fit-80">
          <EmptyState title="Giỏ hàng đang trống" action={<Button>Xem thực đơn</Button>} />
          <ErrorState title="Đã có lỗi xảy ra" retryLabel="Thử lại" onRetry={() => undefined} />
          <div className="flex flex-col gap-2 rounded-card bg-surface-1 p-5">
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="aspect-4/3 w-full" />
          </div>
        </div>
        <LoadMore hasMore label={t('loadMore')} onLoadMore={() => undefined} />
      </Section>
      <Section title="Overlays & toasts">
        <div className="flex flex-wrap gap-2.5">
          <Dialog>
            <DialogTrigger asChild>
              <Button>Dialog</Button>
            </DialogTrigger>
            <DialogContent aria-describedby={undefined}>
              <DialogTitle>Thêm món</DialogTitle>
              <Input placeholder="Tên món" aria-label="Tên món" />
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline" size="lg">
                    Hủy
                  </Button>
                </DialogClose>
                <Button size="lg">Lưu</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="secondary">Bottom sheet</Button>
            </SheetTrigger>
            <SheetContent aria-describedby={undefined}>
              <SheetTitle>Giỏ hàng</SheetTitle>
              <p className="m-0 text-secondary">Bàn B04 · Trong nhà</p>
            </SheetContent>
          </Sheet>
          <Button variant="secondary" onClick={() => toast.success('Đã lưu')}>
            Toast
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              toast.success('Đã xóa Bò lúc lắc', {
                action: { label: t('undo'), onClick: () => undefined },
              })
            }
          >
            Toast + undo
          </Button>
          <Button variant="danger" onClick={() => toast.error('Không kết nối được máy chủ')}>
            Error toast
          </Button>
        </div>
        <CartBar count={3} label="Xem giỏ hàng" amount="275.000đ" />
      </Section>
    </div>
  );
}

export function Showcase() {
  const t = useTranslations('designSystem');
  return (
    <main id="main" className="flex flex-col">
      <header className="flex flex-col gap-1 p-6">
        <h1 className="m-0 text-h1">{t('title')}</h1>
        <p className="m-0 text-secondary">{t('subtitle')}</p>
      </header>
      <div className="grid gap-0 xl:grid-cols-2">
        <div data-theme="dark">
          <Gallery />
        </div>
        <div data-theme="light">
          <Gallery />
        </div>
      </div>
    </main>
  );
}
