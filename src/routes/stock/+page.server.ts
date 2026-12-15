import { fail } from '@sveltejs/kit';
import {
	deleteStockEvent,
	listProducts,
	listStockEvents,
	recordCount,
	recordMove
} from '#lib/server/db.ts';
import { PLACE_KEYS, isMoveKind, type Place } from '#lib/types.ts';

export const load = () => {
	// archived honeys only show while some jars of them are still around
	const products = listProducts().filter(
		(p) => p.active || p.promised > 0 || PLACE_KEYS.some((place) => p.at[place] !== 0)
	);
	return { products, events: listStockEvents() };
};

const wholeNumber = (raw: FormDataEntryValue | null) => {
	const s = String(raw ?? '').trim();
	if (s === '') return 0;
	const n = Number(s);
	return Number.isInteger(n) && n >= 0 ? n : null;
};

const dateOf = (data: FormData) => String(data.get('date') ?? '').slice(0, 10);
const noteOf = (data: FormData) => String(data.get('note') ?? '').trim();

export const actions = {
	move: async ({ request }) => {
		const data = await request.formData();
		const kind = data.get('kind');
		if (!isMoveKind(kind)) return fail(400, { where: 'move', error: 'Pick what happened.' });

		const lines: { productId: number; quantity: number }[] = [];
		for (const [key, raw] of data) {
			const m = /^qty-(\d+)$/.exec(key);
			if (!m) continue;
			const quantity = wholeNumber(raw);
			if (quantity === null)
				return fail(400, { where: 'move', error: 'Quantities should be whole numbers.' });
			if (quantity > 0) lines.push({ productId: Number(m[1]), quantity });
		}
		if (lines.length === 0) return fail(400, { where: 'move', error: 'How many jars moved?' });

		recordMove({ kind, date: dateOf(data), note: noteOf(data), lines });
		return { where: 'move', saved: true };
	},

	count: async ({ request }) => {
		const data = await request.formData();
		const counts: { productId: number; place: Place; value: number }[] = [];
		for (const [key, raw] of data) {
			const m = /^count-(\d+)-(home|office)$/.exec(key);
			if (!m) continue;
			const value = wholeNumber(raw);
			if (value === null)
				return fail(400, { where: 'count', error: 'Counts should be whole numbers.' });
			counts.push({ productId: Number(m[1]), place: m[2] as Place, value });
		}
		const changed = recordCount(dateOf(data), noteOf(data) || 'Counted the jars', counts);
		return { where: 'count', saved: true, unchanged: changed === null };
	},

	deleteEvent: async ({ request }) => {
		const id = Number((await request.formData()).get('id'));
		if (!deleteStockEvent(id))
			return fail(400, {
				where: 'history',
				error: 'Deliveries are undone by marking the order as not delivered.'
			});
	}
};
