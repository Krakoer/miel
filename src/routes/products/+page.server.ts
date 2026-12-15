import { fail } from '@sveltejs/kit';
import {
	createProduct,
	deleteProduct,
	listProducts,
	setProductActive,
	updateProduct
} from '#lib/server/db.ts';
import { parseEuros } from '#lib/format.ts';

export const load = () => ({ products: listProducts() });

function readProduct(data: FormData) {
	const name = String(data.get('name') ?? '').trim();
	const size = String(data.get('size') ?? '').trim();
	const price_cents = parseEuros(data.get('price'));
	if (!name) return { error: 'Give your honey a name.' };
	if (price_cents === null) return { error: 'The price should be a number, like 8.50.' };
	return { product: { name, size, price_cents } };
}

const idOf = (data: FormData) => Number(data.get('id'));

export const actions = {
	add: async ({ request }) => {
		const r = readProduct(await request.formData());
		if ('error' in r) return fail(400, { error: r.error, where: 'add' });
		createProduct(r.product);
		return { added: true };
	},
	update: async ({ request }) => {
		const data = await request.formData();
		const r = readProduct(data);
		if ('error' in r) return fail(400, { error: r.error, where: idOf(data) });
		updateProduct(idOf(data), r.product);
	},
	archive: async ({ request }) => setProductActive(idOf(await request.formData()), false),
	unarchive: async ({ request }) => setProductActive(idOf(await request.formData()), true),
	delete: async ({ request }) => {
		const id = idOf(await request.formData());
		if (!deleteProduct(id))
			return fail(400, { error: 'Already ordered or stocked: archive it instead.', where: id });
	}
};
