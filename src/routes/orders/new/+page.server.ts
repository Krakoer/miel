import { fail, redirect } from '@sveltejs/kit';
import { clientNames, createOrder, listProducts } from '#lib/server/db.ts';
import { parseOrderForm, safeReturn } from '#lib/server/orderForm.ts';

export const load = ({ url }) => ({
	products: listProducts(false),
	clientNames: clientNames(),
	presetClient: url.searchParams.get('client') ?? '',
	returnTo: safeReturn(url.searchParams.get('from'))
});

export const actions = {
	default: async ({ request }) => {
		const data = await request.formData();
		const parsed = parseOrderForm(data);
		if ('error' in parsed) return fail(400, { error: parsed.error });
		createOrder(parsed.input);
		redirect(303, safeReturn(data.get('return_to')));
	}
};
