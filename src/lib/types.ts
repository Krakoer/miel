export const PAYMENT_METHODS = {
	cash: 'Cash',
	lydia: 'Lydia / Wero',
	transfer: 'Transfer'
} as const;

export type PaymentMethod = keyof typeof PAYMENT_METHODS;

export function isPaymentMethod(v: unknown): v is PaymentMethod {
	return typeof v === 'string' && v in PAYMENT_METHODS;
}

/** Where a jar can be before it reaches a colleague. */
export const PLACES = {
	home: 'At home',
	office: 'At the office'
} as const;

export type Place = keyof typeof PLACES;
export const PLACE_KEYS = Object.keys(PLACES) as Place[];

export const isPlace = (v: unknown): v is Place => typeof v === 'string' && v in PLACES;

/** Moves you record by hand. Deliveries and counts are recorded by the app. */
export const MOVES = {
	pickup: { label: 'Got from the producer', short: 'From the producer', from: null, to: 'home' },
	bring: { label: 'Brought to the office', short: 'To the office', from: 'home', to: 'office' },
	direct: { label: 'From the producer, straight to the office', short: 'Straight to the office', from: null, to: 'office' },
	takeback: { label: 'Took back home', short: 'Back home', from: 'office', to: 'home' }
} as const satisfies Record<string, { label: string; short: string; from: Place | null; to: Place }>;

export type MoveKind = keyof typeof MOVES;
export const isMoveKind = (v: unknown): v is MoveKind => typeof v === 'string' && v in MOVES;

export type StockKind = MoveKind | 'count' | 'delivery';

export type Product = {
	id: number;
	name: string;
	size: string;
	price_cents: number;
	active: boolean;
	/** Jars at each place, from the stock history. Can go negative when the history is off. */
	at: Record<Place, number>;
	/** Jars reserved by orders not delivered yet. */
	promised: number;
	/** All jars you have, minus the promised ones. Negative: jars to ask the producer for. */
	free: number;
};

export type StockLine = {
	product_id: number;
	product_name: string;
	product_size: string;
	quantity: number;
	from_place: Place | null;
	to_place: Place | null;
};

export type StockEvent = {
	id: number;
	kind: StockKind;
	happened_on: string;
	note: string;
	order_id: number | null;
	client_name: string | null;
	lines: StockLine[];
};

export type Client = { id: number; name: string };

export type ClientSummary = Client & {
	order_count: number;
	spent_cents: number;
	owed_cents: number;
	jars_to_deliver: number;
};

export type OrderItem = {
	id: number;
	order_id: number;
	product_id: number;
	product_name: string;
	product_size: string;
	quantity: number;
	unit_price_cents: number;
};

export type Order = {
	id: number;
	client_id: number;
	client_name: string;
	created_at: string;
	note: string;
	delivered_at: string | null;
	paid_at: string | null;
	payment_method: PaymentMethod | null;
	items: OrderItem[];
	total_cents: number;
	jars: number;
};
