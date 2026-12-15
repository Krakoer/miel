import type { OrderInput } from './db';

/** Reads the order form. Quantities come as `qty-<productId>` fields. */
export function parseOrderForm(data: FormData): { input: OrderInput } | { error: string } {
	const clientName = String(data.get('client') ?? '').trim().replace(/\s+/g, ' ');
	const createdAt = String(data.get('created_at') ?? '').trim();
	const note = String(data.get('note') ?? '').trim();

	const lines: OrderInput['lines'] = [];
	for (const [key, value] of data.entries()) {
		const m = /^qty-(\d+)$/.exec(key);
		if (!m) continue;
		const quantity = Math.floor(Number(value));
		if (Number.isFinite(quantity) && quantity > 0) lines.push({ productId: Number(m[1]), quantity });
	}

	if (!clientName) return { error: 'Who is this order for?' };
	if (createdAt && !/^\d{4}-\d{2}-\d{2}$/.test(createdAt)) return { error: 'That date looks odd.' };
	if (lines.length === 0) return { error: 'Pick at least one jar of honey.' };
	return { input: { clientName, createdAt, note, lines } };
}

/** Only allow redirects to local paths. */
export function safeReturn(raw: FormDataEntryValue | string | null, fallback = '/') {
	const s = String(raw ?? '');
	return s.startsWith('/') && !s.startsWith('//') ? s : fallback;
}
