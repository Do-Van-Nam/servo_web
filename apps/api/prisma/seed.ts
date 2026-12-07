/**
 * Idempotent seed: reference data (settings, accounts, menu, tables) is upserted on every run;
 * demo activity (35 days of orders/payments, live orders, reservations, notifications) is
 * generated only when the database has no orders yet. Data comes from the design prototype
 * (`design/Servo Web.dc.html`). Run with `pnpm db:seed`.
 */
import { PrismaPg } from '@prisma/adapter-pg';
import { computeTotals, DEFAULT_VAT_RATE } from '@servo/contracts';
import { hash, argon2id } from 'argon2';
import { randomBytes } from 'node:crypto';
import { uuidv7 } from 'uuidv7';
import { loadRootEnv } from '../src/core/config/load-env';
import {
  type Fulfilment,
  type OrderSource,
  type PaymentMethod,
  type Prisma,
  PrismaClient,
  type Role,
  type Shift,
  type TableStatus,
  type Zone,
} from '../src/generated/prisma/client';

loadRootEnv(__dirname);

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) throw new Error('DATABASE_URL is required to seed');
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) });

const DEFAULT_PASSWORD = 'Servo@12345';
const VAT = DEFAULT_VAT_RATE;
const DELIVERY_FEE = 25_000;
const log = (message: string): void => {
  process.stdout.write(`[seed] ${message}\n`);
};

// ----- Reference data (from the design) ---------------------------------------------------

const RESTAURANT = {
  name: 'Servo',
  openTime: '10:00',
  closeTime: '22:00',
  addressVi: 'Quận 1, TP. Hồ Chí Minh',
  addressEn: 'District 1, Ho Chi Minh City',
  hotline: '028 3822 0000',
  vatRate: VAT,
  deliveryFee: DELIVERY_FEE,
  deliveryRadiusKm: 5,
  reservationSlots: [
    '11:00',
    '11:30',
    '12:00',
    '12:30',
    '13:00',
    '17:30',
    '18:00',
    '18:30',
    '19:00',
    '19:30',
    '20:00',
    '20:30',
  ],
  reservationHoldMinutes: 120,
};
const KITCHEN = { lateThresholdMinutes: 15 };

const CATEGORIES = [
  { slug: 'starters', nameVi: 'Khai vị', nameEn: 'Starters' },
  { slug: 'mains', nameVi: 'Món chính', nameEn: 'Mains' },
  { slug: 'hotpot-grill', nameVi: 'Lẩu & Nướng', nameEn: 'Hotpot & Grill' },
  { slug: 'drinks', nameVi: 'Đồ uống', nameEn: 'Drinks' },
  { slug: 'desserts', nameVi: 'Tráng miệng', nameEn: 'Desserts' },
] as const;

interface SeedDish {
  ref: number;
  cat: number;
  nameVi: string;
  nameEn: string;
  price: number;
  inStock: boolean;
}

const DISHES: SeedDish[] = [
  {
    ref: 101,
    cat: 0,
    nameVi: 'Nem cuốn tôm thịt',
    nameEn: 'Fresh spring rolls',
    price: 65_000,
    inStock: true,
  },
  {
    ref: 102,
    cat: 0,
    nameVi: 'Chả giò hải sản',
    nameEn: 'Seafood spring rolls',
    price: 78_000,
    inStock: true,
  },
  {
    ref: 103,
    cat: 0,
    nameVi: 'Gỏi ngó sen tôm',
    nameEn: 'Lotus stem salad',
    price: 95_000,
    inStock: false,
  },
  { ref: 201, cat: 1, nameVi: 'Bò lúc lắc', nameEn: 'Shaking beef', price: 185_000, inStock: true },
  { ref: 202, cat: 1, nameVi: 'Cá kho tộ', nameEn: 'Clay pot fish', price: 155_000, inStock: true },
  {
    ref: 203,
    cat: 1,
    nameVi: 'Cơm chiên cá mặn',
    nameEn: 'Salted fish fried rice',
    price: 120_000,
    inStock: true,
  },
  {
    ref: 204,
    cat: 1,
    nameVi: 'Gà nướng lá chanh',
    nameEn: 'Lime leaf grilled chicken',
    price: 210_000,
    inStock: true,
  },
  {
    ref: 205,
    cat: 1,
    nameVi: 'Canh chua cá bớp',
    nameEn: 'Sour fish soup',
    price: 165_000,
    inStock: false,
  },
  {
    ref: 301,
    cat: 2,
    nameVi: 'Lẩu thái hải sản',
    nameEn: 'Thai seafood hotpot',
    price: 350_000,
    inStock: true,
  },
  {
    ref: 302,
    cat: 2,
    nameVi: 'Sườn nướng mật ong',
    nameEn: 'Honey grilled ribs',
    price: 245_000,
    inStock: true,
  },
  {
    ref: 401,
    cat: 3,
    nameVi: 'Trà đào cam sả',
    nameEn: 'Peach lemongrass tea',
    price: 45_000,
    inStock: true,
  },
  {
    ref: 402,
    cat: 3,
    nameVi: 'Nước mía tắc',
    nameEn: 'Sugarcane kumquat',
    price: 35_000,
    inStock: true,
  },
  { ref: 403, cat: 3, nameVi: 'Bia Saigon', nameEn: 'Saigon beer', price: 28_000, inStock: true },
  {
    ref: 501,
    cat: 4,
    nameVi: 'Chè khúc bạch',
    nameEn: 'Panna cotta sweet soup',
    price: 45_000,
    inStock: true,
  },
  {
    ref: 502,
    cat: 4,
    nameVi: 'Kem dừa',
    nameEn: 'Coconut ice cream',
    price: 55_000,
    inStock: true,
  },
];
/** Home page "signature dishes" (design order). */
const FEATURED = [201, 301, 204, 101];
/** Relative popularity used to generate history (design TOP list sells most). */
const POPULARITY: Record<number, number> = {
  201: 9,
  204: 7,
  301: 6,
  302: 5,
  401: 12,
  402: 4,
  403: 6,
};

const TABLES: { name: string; seats: number; zone: Zone; status: TableStatus }[] = [
  { name: 'B01', seats: 2, zone: 'INDOOR', status: 'FREE' },
  { name: 'B02', seats: 4, zone: 'INDOOR', status: 'SERVING' },
  { name: 'B03', seats: 4, zone: 'INDOOR', status: 'BILLING' },
  { name: 'B04', seats: 6, zone: 'INDOOR', status: 'FREE' },
  { name: 'B05', seats: 2, zone: 'INDOOR', status: 'SERVING' },
  { name: 'B06', seats: 8, zone: 'INDOOR', status: 'FREE' },
  { name: 'T01', seats: 4, zone: 'OUTDOOR', status: 'SERVING' },
  { name: 'T02', seats: 4, zone: 'OUTDOOR', status: 'FREE' },
  { name: 'T03', seats: 6, zone: 'OUTDOOR', status: 'BILLING' },
  { name: 'V01', seats: 10, zone: 'VIP', status: 'FREE' },
];

interface SeedAccount {
  key: string;
  email: string;
  name: string;
  phone: string | null;
  role: Role;
  shift: Shift | null;
  pin: string | null;
  password: string;
}

const adminEmail = (process.env.SEED_ADMIN_EMAIL ?? 'admin@servo.local').toLowerCase();
const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? DEFAULT_PASSWORD;

const ACCOUNTS: SeedAccount[] = [
  {
    key: 'admin',
    email: adminEmail,
    name: 'Servo Admin',
    phone: null,
    role: 'ADMIN',
    shift: 'FULL_TIME',
    pin: null,
    password: adminPassword,
  },
  {
    key: 'linh',
    email: 'linh@servo.local',
    name: 'Nguyễn Thị Linh',
    phone: '0903118274',
    role: 'WAITER',
    shift: 'AFTERNOON',
    pin: '1111',
    password: DEFAULT_PASSWORD,
  },
  {
    key: 'khoa',
    email: 'khoa@servo.local',
    name: 'Trần Văn Khoa',
    phone: '0912445809',
    role: 'WAITER',
    shift: 'MORNING',
    pin: '2222',
    password: DEFAULT_PASSWORD,
  },
  {
    key: 'tuan',
    email: 'tuan@servo.local',
    name: 'Lê Minh Tuấn',
    phone: '0938220157',
    role: 'CHEF',
    shift: 'FULL_TIME',
    pin: '3333',
    password: DEFAULT_PASSWORD,
  },
  {
    key: 'ha',
    email: 'ha@servo.local',
    name: 'Phạm Hà',
    phone: '0909661432',
    role: 'MANAGER',
    shift: 'EVENING',
    pin: '4444',
    password: DEFAULT_PASSWORD,
  },
  {
    key: 'customer',
    email: 'khach@servo.local',
    name: 'Khách Demo',
    phone: '0901234567',
    role: 'CUSTOMER',
    shift: null,
    pin: null,
    password: DEFAULT_PASSWORD,
  },
];

// ----- Helpers ----------------------------------------------------------------------------

/** Deterministic PRNG (mulberry32) so every fresh seed produces the same history. */
function prng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}
const rand = prng(20261207);
const int = (min: number, max: number): number => min + Math.floor(rand() * (max - min + 1));
function weighted<T>(items: readonly { value: T; weight: number }[]): T {
  const total = items.reduce((sum, i) => sum + i.weight, 0);
  let r = rand() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item.value;
  }
  const last = items.at(-1);
  if (!last) throw new Error('weighted() needs items');
  return last.value;
}
const minutes = (n: number): number => n * 60_000;
const randomToken = (): string => randomBytes(24).toString('base64url');
const hashSecret = (plain: string): Promise<string> =>
  hash(plain, { type: argon2id, memoryCost: 19_456, timeCost: 2, parallelism: 1 });

const PAYMENT_WEIGHTS: { value: PaymentMethod; weight: number }[] = [
  { value: 'CASH', weight: 22 },
  { value: 'BANK_QR', weight: 41 },
  { value: 'CARD', weight: 24 },
  { value: 'EWALLET', weight: 13 },
];

// ----- Reference data upserts -------------------------------------------------------------

async function seedSettings(): Promise<void> {
  for (const [key, value] of [
    ['restaurant', RESTAURANT],
    ['kitchen', KITCHEN],
  ] as const) {
    await prisma.setting.upsert({ where: { key }, create: { key, value }, update: {} });
  }
  log('settings ok');
}

async function seedAccounts(): Promise<Map<string, string>> {
  const ids = new Map<string, string>();
  const now = new Date();
  for (const account of ACCOUNTS) {
    const existing = await prisma.user.findUnique({ where: { email: account.email } });
    if (existing) {
      ids.set(account.key, existing.id);
      continue;
    }
    const created = await prisma.user.create({
      data: {
        id: uuidv7(),
        email: account.email,
        name: account.name,
        phone: account.phone,
        role: account.role,
        shift: account.shift,
        passwordHash: await hashSecret(account.password),
        pinHash: account.pin ? await hashSecret(account.pin) : null,
        emailVerifiedAt: now,
      },
    });
    ids.set(account.key, created.id);
  }
  log(
    `accounts ok (admin: ${adminEmail}, staff PINs 1111/2222/3333/4444, password ${DEFAULT_PASSWORD})`,
  );
  return ids;
}

interface DishRow {
  id: string;
  ref: number;
  categoryId: string;
  nameVi: string;
  nameEn: string;
  price: number;
  inStock: boolean;
}

async function seedMenu(): Promise<DishRow[]> {
  const categoryIds: string[] = [];
  for (const [index, cat] of CATEGORIES.entries()) {
    const row = await prisma.category.upsert({
      where: { slug: cat.slug },
      create: { id: uuidv7(), ...cat, sortOrder: index },
      update: {},
    });
    categoryIds.push(row.id);
  }
  const dishes: DishRow[] = [];
  for (const [index, dish] of DISHES.entries()) {
    const categoryId = categoryIds[dish.cat];
    if (!categoryId) throw new Error(`unknown category ${dish.cat}`);
    const existing = await prisma.dish.findFirst({ where: { nameVi: dish.nameVi } });
    const row =
      existing ??
      (await prisma.dish.create({
        data: {
          id: uuidv7(),
          categoryId,
          nameVi: dish.nameVi,
          nameEn: dish.nameEn,
          price: dish.price,
          inStock: dish.inStock,
          featured: FEATURED.includes(dish.ref),
          sortOrder: index,
        },
      }));
    dishes.push({ ...row, ref: dish.ref });
  }
  log(`menu ok (${categoryIds.length} categories, ${dishes.length} dishes)`);
  return dishes;
}

async function seedTables(): Promise<Map<string, string>> {
  const ids = new Map<string, string>();
  for (const table of TABLES) {
    const row = await prisma.diningTable.upsert({
      where: { name: table.name },
      create: {
        id: uuidv7(),
        name: table.name,
        seats: table.seats,
        zone: table.zone,
        qrToken: randomToken(),
      },
      update: {},
    });
    ids.set(table.name, row.id);
  }
  log(`tables ok (${ids.size})`);
  return ids;
}

// ----- Demo activity ----------------------------------------------------------------------

interface Line {
  dish: DishRow;
  qty: number;
  notes: string[];
}

const d4 = (): number => (rand() < 0.7 ? 1 : int(2, 3));

function pickLines(dishes: DishRow[], count: number): Line[] {
  const available = dishes.filter((d) => d.inStock);
  const chosen = new Map<string, Line>();
  for (let i = 0; i < count; i += 1) {
    const dish = weighted(available.map((d) => ({ value: d, weight: POPULARITY[d.ref] ?? 3 })));
    const line = chosen.get(dish.id);
    if (line) line.qty += 1;
    else chosen.set(dish.id, { dish, qty: d4(), notes: rand() < 0.12 ? ['Không cay'] : [] });
  }
  return [...chosen.values()];
}
function itemsData(lines: Line[]): Prisma.OrderItemCreateWithoutOrderInput[] {
  return lines.map((l) => ({
    id: uuidv7(),
    dish: { connect: { id: l.dish.id } },
    nameVi: l.dish.nameVi,
    nameEn: l.dish.nameEn,
    unitPrice: l.dish.price,
    qty: l.qty,
    notes: l.notes,
  }));
}
const subtotalOf = (lines: Line[]): number =>
  lines.reduce((sum, l) => sum + l.dish.price * l.qty, 0);

/** Local opening time of `daysAgo` at `hour:minute`. */
function at(daysAgo: number, hour: number, minute: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, int(0, 59), 0);
  return d;
}

const HISTORY_DAYS = 35;
const FIRST_LIVE_ORDER = 1042;
const NEXT_RECEIPT = 7412;

async function seedHistory(
  dishes: DishRow[],
  tableIds: Map<string, string>,
  accounts: Map<string, string>,
): Promise<void> {
  const waiterIds = [accounts.get('linh'), accounts.get('khoa')].filter((v): v is string =>
    Boolean(v),
  );
  const customerId = accounts.get('customer') ?? null;
  const tableList = [...tableIds.values()];
  const now = Date.now();

  interface Planned {
    createdAt: Date;
    source: OrderSource;
    fulfilment: Fulfilment;
    lines: Line[];
  }
  const planned: Planned[] = [];
  for (let day = HISTORY_DAYS; day >= 0; day -= 1) {
    const date = at(day, 12, 0);
    const weekend = date.getDay() === 0 || date.getDay() >= 5;
    const count = int(14, 22) + (weekend ? int(6, 10) : 0) + Math.floor((HISTORY_DAYS - day) / 6);
    for (let i = 0; i < count; i += 1) {
      const hour = weighted([
        { value: 10, weight: 1 },
        { value: 11, weight: 4 },
        { value: 12, weight: 6 },
        { value: 13, weight: 3 },
        { value: 14, weight: 1 },
        { value: 15, weight: 1 },
        { value: 16, weight: 1 },
        { value: 17, weight: 3 },
        { value: 18, weight: 6 },
        { value: 19, weight: 6 },
        { value: 20, weight: 3 },
        { value: 21, weight: 1 },
      ]);
      const createdAt = at(day, hour, int(0, 59));
      // Today: only orders that are at least 40 minutes old are history (live ones come later).
      if (createdAt.getTime() > now - minutes(40)) continue;
      const source = weighted<OrderSource>([
        { value: 'POS', weight: 55 },
        { value: 'QR', weight: 25 },
        { value: 'WEB', weight: 20 },
      ]);
      const fulfilment: Fulfilment =
        source === 'WEB' ? (rand() < 0.7 ? 'DELIVERY' : 'PICKUP') : 'DINE_IN';
      planned.push({ createdAt, source, fulfilment, lines: pickLines(dishes, int(1, 5)) });
    }
  }
  planned.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  let orderNumber = Math.max(1, FIRST_LIVE_ORDER - planned.length);
  const dineIn = planned.filter((p) => p.fulfilment === 'DINE_IN').length;
  let receiptNumber = Math.max(1, NEXT_RECEIPT - dineIn);

  for (const p of planned) {
    const subtotal = subtotalOf(p.lines);
    const fee = p.fulfilment === 'DELIVERY' ? DELIVERY_FEE : 0;
    const totals = computeTotals(subtotal, VAT, fee);
    const method = weighted(PAYMENT_WEIGHTS);
    const acceptedAt = new Date(p.createdAt.getTime() + minutes(int(1, 4)));
    const readyAt = new Date(acceptedAt.getTime() + minutes(int(8, 18)));
    const servedAt = new Date(readyAt.getTime() + minutes(int(2, 25)));
    const tableId =
      p.fulfilment === 'DINE_IN' ? (tableList[int(0, tableList.length - 1)] ?? null) : null;

    let paymentId: string | null = null;
    if (p.fulfilment === 'DINE_IN') {
      paymentId = uuidv7();
      await prisma.payment.create({
        data: {
          id: paymentId,
          number: receiptNumber,
          method,
          tableId,
          cashierId: waiterIds[int(0, waiterIds.length - 1)] ?? null,
          subtotal: totals.subtotal,
          vat: totals.vat,
          total: totals.total,
          createdAt: new Date(servedAt.getTime() + minutes(int(10, 40))),
        },
      });
      receiptNumber += 1;
    }

    await prisma.order.create({
      data: {
        id: uuidv7(),
        number: orderNumber,
        source: p.source,
        fulfilment: p.fulfilment,
        status: 'SERVED',
        tableId,
        waiterId: p.source === 'POS' ? (waiterIds[int(0, waiterIds.length - 1)] ?? null) : null,
        customerId: p.source === 'WEB' && rand() < 0.3 ? customerId : null,
        customerName: p.source === 'WEB' ? 'Khách online' : null,
        customerPhone: p.source === 'WEB' ? '0901234567' : null,
        deliveryAddress: p.fulfilment === 'DELIVERY' ? '12 Lê Lợi, Bến Nghé, Quận 1' : null,
        paymentMethod: method,
        paymentStatus: 'PAID',
        paymentId,
        subtotal: totals.subtotal,
        deliveryFee: totals.deliveryFee,
        vat: totals.vat,
        total: totals.total,
        createdAt: p.createdAt,
        acceptedAt,
        readyAt,
        servedAt,
        items: { create: itemsData(p.lines) },
      },
    });
    orderNumber += 1;
  }
  log(`history ok (${planned.length} orders, ${dineIn} payments over ${HISTORY_DAYS} days)`);
}

/** Live floor matching the design: orders 1042–1047, tables serving / awaiting bill. */
async function seedLive(
  dishes: DishRow[],
  tableIds: Map<string, string>,
  accounts: Map<string, string>,
): Promise<void> {
  const byRef = (ref: number): DishRow => {
    const dish = dishes.find((d) => d.ref === ref);
    if (!dish) throw new Error(`dish ${ref} missing`);
    return dish;
  };
  const line = (ref: number, qty: number, notes: string[] = []): Line => ({
    dish: byRef(ref),
    qty,
    notes,
  });
  const live: {
    number: number;
    table: string | null;
    source: OrderSource;
    status: 'PENDING' | 'COOKING' | 'READY' | 'SERVED';
    agoMin: number;
    lines: Line[];
    web?: { fulfilment: Fulfilment; method: PaymentMethod };
  }[] = [
    {
      number: 1042,
      table: 'B02',
      source: 'POS',
      status: 'COOKING',
      agoMin: 14,
      lines: [line(201, 1), line(204, 1), line(203, 1), line(401, 2)],
    },
    {
      number: 1043,
      table: 'T01',
      source: 'POS',
      status: 'PENDING',
      agoMin: 4,
      lines: [line(301, 1), line(403, 2)],
    },
    {
      number: 1044,
      table: 'T03',
      source: 'POS',
      status: 'SERVED',
      agoMin: 55,
      lines: [line(302, 1), line(202, 1), line(402, 3)],
    },
    {
      number: 1045,
      table: 'B05',
      source: 'POS',
      status: 'READY',
      agoMin: 18,
      lines: [line(101, 1), line(401, 1)],
    },
    {
      number: 1046,
      table: 'B03',
      source: 'QR',
      status: 'SERVED',
      agoMin: 48,
      lines: [line(102, 1), line(204, 1)],
    },
    {
      number: 1047,
      table: 'B03',
      source: 'QR',
      status: 'COOKING',
      agoMin: 9,
      lines: [line(501, 2), line(502, 1), line(401, 1, ['Ít đá'])],
    },
    {
      number: 1048,
      table: null,
      source: 'WEB',
      status: 'COOKING',
      agoMin: 12,
      lines: [line(201, 1), line(401, 2)],
      web: { fulfilment: 'DELIVERY', method: 'BANK_QR' },
    },
  ];

  const waiterId = accounts.get('linh') ?? null;
  const customerId = accounts.get('customer') ?? null;
  for (const o of live) {
    const createdAt = new Date(Date.now() - minutes(o.agoMin));
    const fee = o.web?.fulfilment === 'DELIVERY' ? DELIVERY_FEE : 0;
    const totals = computeTotals(subtotalOf(o.lines), VAT, fee);
    const progressed = o.status !== 'PENDING';
    await prisma.order.create({
      data: {
        id: uuidv7(),
        number: o.number,
        source: o.source,
        fulfilment: o.web?.fulfilment ?? 'DINE_IN',
        status: o.status,
        tableId: o.table ? (tableIds.get(o.table) ?? null) : null,
        waiterId: o.source === 'POS' ? waiterId : null,
        customerId: o.web ? customerId : null,
        customerName: o.web ? 'Khách Demo' : null,
        customerPhone: o.web ? '0901234567' : null,
        customerEmail: o.web ? 'khach@servo.local' : null,
        deliveryAddress: o.web?.fulfilment === 'DELIVERY' ? '12 Lê Lợi, Bến Nghé, Quận 1' : null,
        paymentMethod: o.web?.method ?? null,
        subtotal: totals.subtotal,
        deliveryFee: totals.deliveryFee,
        vat: totals.vat,
        total: totals.total,
        createdAt,
        acceptedAt: progressed ? new Date(createdAt.getTime() + minutes(2)) : null,
        readyAt:
          o.status === 'READY' || o.status === 'SERVED'
            ? new Date(createdAt.getTime() + minutes(15))
            : null,
        servedAt: o.status === 'SERVED' ? new Date(createdAt.getTime() + minutes(20)) : null,
        items: { create: itemsData(o.lines) },
      },
    });
  }
  for (const table of TABLES) {
    await prisma.diningTable.update({
      where: { name: table.name },
      data: { status: table.status },
    });
  }
  log(`live floor ok (${live.length} open orders)`);
}

async function seedReservations(
  tableIds: Map<string, string>,
  accounts: Map<string, string>,
): Promise<void> {
  const day = (offset: number): Date => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  };
  const rows = [
    {
      code: 'DB4812',
      offset: 0,
      time: '19:00',
      partySize: 4,
      zone: 'INDOOR' as Zone,
      name: 'Trần Minh Anh',
      phone: '0987654321',
      table: 'B04',
    },
    {
      code: 'DB4813',
      offset: 0,
      time: '12:00',
      partySize: 2,
      zone: 'OUTDOOR' as Zone,
      name: 'Lê Thu Hà',
      phone: '0912000111',
      table: 'T02',
    },
    {
      code: 'DB4814',
      offset: 1,
      time: '18:30',
      partySize: 8,
      zone: 'VIP' as Zone,
      name: 'Công ty ABC',
      phone: '0283822111',
      table: 'V01',
      note: 'Sinh nhật, cần bánh kem',
    },
    {
      code: 'DB4815',
      offset: 2,
      time: '11:30',
      partySize: 3,
      zone: 'INDOOR' as Zone,
      name: 'Khách Demo',
      phone: '0901234567',
      table: 'B06',
      customer: true,
    },
    {
      code: 'DB4816',
      offset: 3,
      time: '20:00',
      partySize: 6,
      zone: 'OUTDOOR' as Zone,
      name: 'Nguyễn Văn Bình',
      phone: '0933444555',
      table: 'T03',
    },
  ];
  for (const r of rows) {
    await prisma.reservation.upsert({
      where: { code: r.code },
      create: {
        id: uuidv7(),
        code: r.code,
        date: day(r.offset),
        time: r.time,
        partySize: r.partySize,
        zone: r.zone,
        name: r.name,
        phone: r.phone,
        note: r.note ?? null,
        tableId: tableIds.get(r.table) ?? null,
        customerId: r.customer ? (accounts.get('customer') ?? null) : null,
      },
      update: {},
    });
  }
  log(`reservations ok (${rows.length})`);
}

async function seedNotifications(accounts: Map<string, string>): Promise<void> {
  const recipients = ['ha', 'admin', 'tuan', 'linh']
    .map((k) => accounts.get(k))
    .filter((v): v is string => Boolean(v));
  const samples: {
    type: Prisma.NotificationCreateManyInput['type'];
    params: Record<string, string | number>;
    link: string;
    ago: number;
    read: boolean;
  }[] = [
    {
      type: 'ORDER_CREATED',
      params: { code: '1043', table: 'T01' },
      link: '/admin/kitchen',
      ago: 4,
      read: false,
    },
    {
      type: 'ORDER_READY',
      params: { code: '1045', table: 'B05' },
      link: '/admin/kitchen',
      ago: 3,
      read: false,
    },
    {
      type: 'TABLE_BILL_REQUESTED',
      params: { table: 'B03' },
      link: '/admin/tables',
      ago: 20,
      read: false,
    },
    {
      type: 'RESERVATION_CREATED',
      params: { code: 'DB4814', name: 'Công ty ABC', partySize: 8, time: '18:30', date: day1() },
      link: '/admin',
      ago: 90,
      read: true,
    },
  ];
  const data = recipients.flatMap((userId) =>
    samples.map((s, i) => ({
      id: uuidv7(),
      userId,
      type: s.type,
      params: s.params,
      link: s.link,
      readAt: s.read ? new Date() : null,
      createdAt: new Date(Date.now() - minutes(s.ago) - i),
    })),
  );
  await prisma.notification.createMany({ data });
  log(`notifications ok (${data.length})`);
}
function day1(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

async function setSequence(table: 'Order' | 'Payment', next: number): Promise<void> {
  await prisma.$executeRawUnsafe(
    `SELECT setval(pg_get_serial_sequence('"${table}"', 'number'), GREATEST($1::bigint, (SELECT COALESCE(MAX(number), 0) FROM "${table}") + 1), false)`,
    next,
  );
}

async function main(): Promise<void> {
  await seedSettings();
  const accounts = await seedAccounts();
  const dishes = await seedMenu();
  const tables = await seedTables();

  if ((await prisma.order.count()) === 0) {
    await seedHistory(dishes, tables, accounts);
    await seedLive(dishes, tables, accounts);
    await seedReservations(tables, accounts);
    await seedNotifications(accounts);
  } else {
    log('orders already present: demo activity skipped');
  }
  await setSequence('Order', 1050);
  await setSequence('Payment', NEXT_RECEIPT);
  log('done');
}

main()
  .catch((error: unknown) => {
    process.stderr.write(
      `[seed] failed: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`,
    );
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
