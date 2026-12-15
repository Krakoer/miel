import { error, fail, redirect } from '@sveltejs/kit';
import { deleteClient, getClient, listOrders, renameClient } from '#lib/server/db.ts';

const clientOr404 = (raw: string) => {
	const client = getClient(Number(raw));
	if (!client) error(404, 'No colleague by that name in the hive.');
	return client;
};

export const load = ({ params }) => {
	const client = clientOr404(params.id);
	return { client, orders: listOrders(client.id) };
};

export const actions = {
	rename: async ({ params, request }) => {
		const client = clientOr404(params.id);
		const name = String((await request.formData()).get('name') ?? '').trim().replace(/\s+/g, ' ');
		if (!name) return fail(400, { error: 'A name, please!' });
		if (!renameClient(client.id, name)) return fail(400, { error: `${name} already exists.` });
		return { renamed: true };
	},
	delete: ({ params }) => {
		const client = clientOr404(params.id);
		if (!deleteClient(client.id)) return fail(400, { error: 'Clients with orders cannot be deleted.' });
		redirect(303, '/clients');
	}
};
