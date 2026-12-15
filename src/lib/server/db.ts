import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import {
	MOVES,
	PLACE_KEYS,
	type Client,
	type ClientSummary,
	type MoveKind,
	type Order,
	type OrderItem,
	type PaymentMethod,
	type Place,
	type Product,
	type StockEvent,
	type StockLine
} from '#lib/types.ts';

const DB_PATH = resolve(process.env.MIEL_DB ?? 'data/miel.db');
mkdirSync(dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS clients (
	id INTEGER PRIMARY KEY,
	name TEXT NOT NULL UNIQUE COLLATE NOCASE
);
CREATE TABLE IF NOT EXISTS products (
	id INTEGER PRIMARY KEY,
	name TEXT NOT NULL,
	size TEXT NOT NULL DEFAULT '',
	price_cents INTEGER NOT NULL,
	active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS orders (
	id INTEGER PRIMARY KEY,
	client_id INTEGER NOT NULL REFERENCES clients(id),
	created_at TEXT NOT NULL,
	note TEXT NOT NULL DEFAULT '',
	delivered_at TEXT,
	paid_at TEXT,
	payment_method TEXT
);
CREATE TABLE IF NOT EXISTS order_items (
	id INTEGER PRIMARY KEY,
	order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
	product_id INTEGER NOT NULL REFERENCES products(id),
	quantity INTEGER NOT NULL CHECK (quantity > 0),
	unit_price_cents INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_client ON orders(client_id);
CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id);

-- Stock history: every jar movement between home, the office and the outside
-- world (NULL place: the producer, a colleague, a broken jar...). Counts per place are sums over these lines.
CREATE TABLE IF NOT EXISTS stock_events (
	id INTEGER PRIMARY KEY,
	kind TEXT NOT NULL,
	happened_on TEXT NOT NULL,
	note TEXT NOT NULL DEFAULT '',
	-- set for deliveries; kept (as NULL) if the order is deleted afterwards
	order_id INTEGER UNIQUE REFERENCES orders(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS stock_lines (
	id INTEGER PRIMARY KEY,
	event_id INTEGER NOT NULL REFERENCES stock_events(id) ON DELETE CASCADE,
	product_id INTEGER NOT NULL REFERENCES products(id),
	quantity INTEGER NOT NULL CHECK (quantity > 0),
	from_place TEXT CHECK (from_place IN ('home', 'office')),
	to_place TEXT CHECK (to_place IN ('home', 'office')),
	CHECK (from_place IS NOT NULL OR to_place IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_stock_lines_product ON stock_lines(product_id);
`);

// v1 kept a hand-edited "free to sell" number on each product. Stock now comes
// from the history above, so that column goes.
if ((db.prepare('PRAGMA table_info(products)').all() as { name: string }[]).some((c) => c.name === 'stock')) {
	db.exec('ALTER TABLE products DROP COLUMN stock');
}

const today = () => new Date().toISOString().slice(0, 10);

/* ---------- Products ---------- */

const placeSum = (place: Place) =>
	`COALESCE((SELECT SUM(CASE WHEN l.to_place = '${place}' THEN l.quantity ELSE -l.quantity END)
		FROM stock_lines l WHERE l.product_id = p.id
			AND (l.to_place = '${place}' OR l.from_place = '${place}')), 0) AS at_${place}`;

export function listProducts(includeArchived = true): Product[] {
	return (
		db
			.prepare(
				`SELECT p.*, ${PLACE_KEYS.map(placeSum).join(', ')},
					COALESCE((SELECT SUM(i.quantity) FROM order_items i JOIN orders o ON o.id = i.order_id
						WHERE i.product_id = p.id AND o.delivered_at IS NULL), 0) AS promised
				FROM products p
				${includeArchived ? '' : 'WHERE p.active = 1'}
				ORDER BY p.active DESC, p.name COLLATE NOCASE, p.size`
			)
			.all() as any[]
	).map((r) => {
		const at = { home: r.at_home, office: r.at_office };
		return {
			id: r.id,
			name: r.name,
			size: r.size,
			price_cents: r.price_cents,
			active: !!r.active,
			at,
			promised: r.promised,
			free: at.home + at.office - r.promised
		};
	});
}

export function createProduct(p: { name: string; size: string; price_cents: number }) {
	db.prepare('INSERT INTO products (name, size, price_cents) VALUES (@name, @size, @price_cents)').run(p);
}

export function updateProduct(id: number, p: { name: string; size: string; price_cents: number }) {
	db.prepare('UPDATE products SET name=@name, size=@size, price_cents=@price_cents WHERE id=@id').run({
		...p,
		id
	});
}

export function setProductActive(id: number, active: boolean) {
	db.prepare('UPDATE products SET active = ? WHERE id = ?').run(active ? 1 : 0, id);
}

/** Deletes a product only if it was never ordered nor stocked. Returns false otherwise. */
export function deleteProduct(id: number): boolean {
	const used = db
		.prepare(
			`SELECT 1 FROM order_items WHERE product_id = ?
			UNION ALL SELECT 1 FROM stock_lines WHERE product_id = ? LIMIT 1`
		)
		.get(id, id);
	if (used) return false;
	db.prepare('DELETE FROM products WHERE id = ?').run(id);
	return true;
}

/* ---------- Clients ---------- */

export function getClient(id: number): Client | undefined {
	return db.prepare('SELECT * FROM clients WHERE id = ?').get(id) as Client | undefined;
}

export function findOrCreateClient(name: string): number {
	const existing = db.prepare('SELECT id FROM clients WHERE name = ?').get(name) as
		| { id: number }
		| undefined;
	if (existing) return existing.id;
	return Number(db.prepare('INSERT INTO clients (name) VALUES (?)').run(name).lastInsertRowid);
}

export function renameClient(id: number, name: string): boolean {
	const clash = db.prepare('SELECT id FROM clients WHERE name = ? AND id != ?').get(name, id);
	if (clash) return false;
	db.prepare('UPDATE clients SET name = ? WHERE id = ?').run(name, id);
	return true;
}

export function deleteClient(id: number): boolean {
	const used = db.prepare('SELECT 1 FROM orders WHERE client_id = ? LIMIT 1').get(id);
	if (used) return false;
	db.prepare('DELETE FROM clients WHERE id = ?').run(id);
	return true;
}

export function listClientSummaries(): ClientSummary[] {
	return db
		.prepare(
			`WITH totals AS (
				SELECT o.id, o.client_id, o.delivered_at, o.paid_at,
					SUM(i.quantity * i.unit_price_cents) AS total,
					SUM(i.quantity) AS jars
				FROM orders o JOIN order_items i ON i.order_id = o.id
				GROUP BY o.id
			)
			SELECT c.id, c.name,
				COUNT(t.id) AS order_count,
				COALESCE(SUM(t.total), 0) AS spent_cents,
				COALESCE(SUM(CASE WHEN t.paid_at IS NULL THEN t.total END), 0) AS owed_cents,
				COALESCE(SUM(CASE WHEN t.delivered_at IS NULL THEN t.jars END), 0) AS jars_to_deliver
			FROM clients c LEFT JOIN totals t ON t.client_id = c.id
			GROUP BY c.id
			ORDER BY (owed_cents > 0 OR jars_to_deliver > 0) DESC, c.name COLLATE NOCASE`
		)
		.all() as ClientSummary[];
}

export function clientNames(): string[] {
	return (
		db.prepare('SELECT name FROM clients ORDER BY name COLLATE NOCASE').all() as { name: string }[]
	).map((r) => r.name);
}

/* ---------- Orders ---------- */

function hydrate(rows: any[]): Order[] {
	if (rows.length === 0) return [];
	const ids = rows.map((r) => r.id);
	const items = db
		.prepare(
			`SELECT i.*, p.name AS product_name, p.size AS product_size
			FROM order_items i JOIN products p ON p.id = i.product_id
			WHERE i.order_id IN (${ids.map(() => '?').join(',')})
			ORDER BY p.name COLLATE NOCASE, p.size`
		)
		.all(...ids) as OrderItem[];
	const byOrder = new Map<number, OrderItem[]>();
	for (const it of items) {
		if (!byOrder.has(it.order_id)) byOrder.set(it.order_id, []);
		byOrder.get(it.order_id)!.push(it);
	}
	return rows.map((r) => {
		const its = byOrder.get(r.id) ?? [];
		return {
			...r,
			items: its,
			total_cents: its.reduce((s, i) => s + i.quantity * i.unit_price_cents, 0),
			jars: its.reduce((s, i) => s + i.quantity, 0)
		};
	});
}

const ORDER_SELECT = `SELECT o.*, c.name AS client_name FROM orders o JOIN clients c ON c.id = o.client_id`;
const ORDER_SORT = `ORDER BY o.created_at DESC, o.id DESC`;

export function listOrders(clientId?: number): Order[] {
	const rows = clientId
		? db.prepare(`${ORDER_SELECT} WHERE o.client_id = ? ${ORDER_SORT}`).all(clientId)
		: db.prepare(`${ORDER_SELECT} ${ORDER_SORT}`).all();
	return hydrate(rows);
}

export function getOrder(id: number): Order | undefined {
	return hydrate(db.prepare(`${ORDER_SELECT} WHERE o.id = ?`).all(id))[0];
}

export type OrderInput = {
	clientName: string;
	createdAt: string;
	note: string;
	lines: { productId: number; quantity: number }[];
};

const priceOf = db.prepare('SELECT price_cents FROM products WHERE id = ?');
const insertItem = db.prepare(
	'INSERT INTO order_items (order_id, product_id, quantity, unit_price_cents) VALUES (?, ?, ?, ?)'
);

/** Removes the lines of an order and returns the price each product was sold at. */
function releaseItems(orderId: number): Map<number, number> {
	const old = db
		.prepare('SELECT product_id, unit_price_cents FROM order_items WHERE order_id = ?')
		.all(orderId) as { product_id: number; unit_price_cents: number }[];
	db.prepare('DELETE FROM order_items WHERE order_id = ?').run(orderId);
	return new Map(old.map((o) => [o.product_id, o.unit_price_cents]));
}

function writeItems(orderId: number, lines: OrderInput['lines'], keepPrices = new Map<number, number>()) {
	for (const l of lines) {
		const price =
			keepPrices.get(l.productId) ??
			(priceOf.get(l.productId) as { price_cents: number } | undefined)?.price_cents;
		if (price === undefined) throw new Error(`Unknown product ${l.productId}`);
		insertItem.run(orderId, l.productId, l.quantity, price);
	}
}

export const createOrder = db.transaction((input: OrderInput): number => {
	const clientId = findOrCreateClient(input.clientName);
	const id = Number(
		db
			.prepare('INSERT INTO orders (client_id, created_at, note) VALUES (?, ?, ?)')
			.run(clientId, input.createdAt || today(), input.note).lastInsertRowid
	);
	writeItems(id, input.lines);
	return id;
});

export const updateOrder = db.transaction((id: number, input: OrderInput) => {
	const clientId = findOrCreateClient(input.clientName);
	db.prepare('UPDATE orders SET client_id = ?, created_at = ?, note = ? WHERE id = ?').run(
		clientId,
		input.createdAt || today(),
		input.note,
		id
	);
	// Lines that stay keep the price they were sold at; new lines take today's price.
	const previousPrices = releaseItems(id);
	writeItems(id, input.lines, previousPrices);
	// A delivered order that changes takes the new jars out of stock instead.
	if (deliveryOf.get(id)) {
		undoDelivery(id);
		recordDelivery(id);
	}
});

export const deleteOrder = db.transaction((id: number) => {
	releaseItems(id);
	db.prepare('DELETE FROM orders WHERE id = ?').run(id);
});

export const setDelivered = db.transaction((id: number, delivered: boolean) => {
	db.prepare('UPDATE orders SET delivered_at = ? WHERE id = ?').run(delivered ? today() : null, id);
	if (delivered && !deliveryOf.get(id)) recordDelivery(id);
	if (!delivered) undoDelivery(id);
});

export function setPaid(id: number, method: PaymentMethod | null) {
	db.prepare('UPDATE orders SET paid_at = ?, payment_method = ? WHERE id = ?').run(
		method ? today() : null,
		method,
		id
	);
}

/* ---------- Stock ---------- */

const countAt = db.prepare(
	`SELECT COALESCE(SUM(CASE WHEN to_place = @place THEN quantity ELSE -quantity END), 0) AS n
	FROM stock_lines WHERE product_id = @product AND (to_place = @place OR from_place = @place)`
);
const placeCount = (product: number, place: Place) =>
	(countAt.get({ product, place }) as { n: number }).n;

const insertEvent = db.prepare(
	'INSERT INTO stock_events (kind, happened_on, note, order_id) VALUES (?, ?, ?, ?)'
);
const insertLine = db.prepare(
	'INSERT INTO stock_lines (event_id, product_id, quantity, from_place, to_place) VALUES (?, ?, ?, ?, ?)'
);
const deliveryOf = db.prepare("SELECT id FROM stock_events WHERE kind = 'delivery' AND order_id = ?");

type Line = { productId: number; quantity: number; from: Place | null; to: Place | null };

function writeEvent(kind: string, date: string, note: string, lines: Line[], orderId: number | null = null) {
	const kept = lines.filter((l) => l.quantity > 0);
	if (kept.length === 0) return null;
	const id = Number(insertEvent.run(kind, date || today(), note, orderId).lastInsertRowid);
	for (const l of kept) insertLine.run(id, l.productId, l.quantity, l.from, l.to);
	return id;
}

/**
 * Takes `quantity` jars out of the first places that have some, in order. What the
 * places cannot cover comes from `rest` (a place, which then goes negative, or
 * null: from outside).
 */
function takeFrom(productId: number, quantity: number, places: Place[], rest: Place | null, to: Place | null) {
	const lines: Line[] = [];
	let left = quantity;
	for (const place of places) {
		const take = Math.min(left, Math.max(0, placeCount(productId, place)));
		if (take > 0) lines.push({ productId, quantity: take, from: place, to });
		left -= take;
	}
	if (left > 0) lines.push({ productId, quantity: left, from: rest, to });
	return lines;
}

/** Hands over the jars of an order: from the office first, then from home. */
function recordDelivery(orderId: number) {
	const items = db
		.prepare('SELECT product_id, SUM(quantity) AS quantity FROM order_items WHERE order_id = ? GROUP BY product_id')
		.all(orderId) as { product_id: number; quantity: number }[];
	const lines = items.flatMap((it) => takeFrom(it.product_id, it.quantity, ['office', 'home'], 'office', null));
	writeEvent('delivery', today(), '', lines, orderId);
}

function undoDelivery(orderId: number) {
	db.prepare("DELETE FROM stock_events WHERE kind = 'delivery' AND order_id = ?").run(orderId);
}

export type MoveInput = {
	kind: MoveKind;
	date: string;
	note: string;
	lines: { productId: number; quantity: number }[];
};

/** Records jars coming from the producer or going from one place to another. */
export const recordMove = db.transaction((m: MoveInput) => {
	const { from, to } = MOVES[m.kind];
	return writeEvent(
		m.kind,
		m.date,
		m.note,
		m.lines.map((l) => ({ productId: l.productId, quantity: l.quantity, from, to }))
	);
});

/** Sets the counts you found; the differences are saved as one "count" entry. */
export const recordCount = db.transaction(
	(date: string, note: string, counts: { productId: number; place: Place; value: number }[]) => {
		const lines: Line[] = [];
		for (const c of counts) {
			const diff = c.value - placeCount(c.productId, c.place);
			if (diff > 0) lines.push({ productId: c.productId, quantity: diff, from: null, to: c.place });
			if (diff < 0) lines.push({ productId: c.productId, quantity: -diff, from: c.place, to: null });
		}
		return writeEvent('count', date, note, lines);
	}
);

export function listStockEvents(limit = 200): StockEvent[] {
	const events = db
		.prepare(
			`SELECT e.*, c.name AS client_name
			FROM stock_events e
			LEFT JOIN orders o ON o.id = e.order_id
			LEFT JOIN clients c ON c.id = o.client_id
			ORDER BY e.happened_on DESC, e.id DESC LIMIT ?`
		)
		.all(limit) as Omit<StockEvent, 'lines'>[];
	if (events.length === 0) return [];
	const lines = db
		.prepare(
			`SELECT l.*, p.name AS product_name, p.size AS product_size
			FROM stock_lines l JOIN products p ON p.id = l.product_id
			WHERE l.event_id IN (${events.map(() => '?').join(',')})
			ORDER BY p.name COLLATE NOCASE, p.size, l.id`
		)
		.all(...events.map((e) => e.id)) as (StockLine & { event_id: number })[];
	return events.map((e) => ({ ...e, lines: lines.filter((l) => l.event_id === e.id) }));
}

/** Deletes a history entry. Deliveries are undone from their order instead. */
export function deleteStockEvent(id: number): boolean {
	const ev = db.prepare('SELECT kind, order_id FROM stock_events WHERE id = ?').get(id) as
		| { kind: string; order_id: number | null }
		| undefined;
	if (!ev || (ev.kind === 'delivery' && ev.order_id !== null)) return false;
	db.prepare('DELETE FROM stock_events WHERE id = ?').run(id);
	return true;
}
