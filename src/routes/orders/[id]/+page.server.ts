import { error, fail, redirect } from '@sveltejs/kit';
import {
	clientNames,
	deleteOrder,
	getOrder,
	listProducts,
	setDelivered,
	setPaid,
	updateOrder
} from '#lib/server/db.ts';
import { parseOrderForm, safeReturn } from '#lib/server/orderForm.ts';
import { isPaymentMethod } from '#lib/types.ts';

const orderOr404 = (raw: string) => {
	const order = getOrder(Number(raw));
	if (!order) error(404, 'This order flew away.');
	return order;
};

export const load = ({ params, url }) => {
	const order = orderOr404(params.id);
	const inOrder = new Set(order.items.map((i) => i.product_id));
	return {
		order,
		// archived honeys still show when this order contains them
		products: listProducts().filter((p) => p.active || inOrder.has(p.id)),
		clientNames: clientNames(),
		returnTo: safeReturn(url.searchParams.get('from'))
	};
};

export const actions = {
	save: async ({ params, request }) => {
		const order = orderOr404(params.id);
		const data = await request.formData();
		const parsed = parseOrderForm(data);
		if ('error' in parsed) return fail(400, { error: parsed.error });
		updateOrder(order.id, parsed.input);
		redirect(303, safeReturn(data.get('return_to')));
	},
	delete: async ({ params, request }) => {
		const order = orderOr404(params.id);
		deleteOrder(order.id);
		redirect(303, safeReturn((await request.formData()).get('return_to')));
	},
	deliver: ({ params }) => setDelivered(orderOr404(params.id).id, true),
	undeliver: ({ params }) => setDelivered(orderOr404(params.id).id, false),
	pay: async ({ params, request }) => {
		const id = orderOr404(params.id).id;
		const method = (await request.formData()).get('method');
		if (!isPaymentMethod(method)) return fail(400, { error: 'Unknown payment method.' });
		setPaid(id, method);
	},
	unpay: ({ params }) => setPaid(orderOr404(params.id).id, null)
};
