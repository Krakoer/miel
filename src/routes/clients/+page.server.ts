import { fail, redirect } from '@sveltejs/kit';
import { findOrCreateClient, listClientSummaries } from '#lib/server/db.ts';

export const load = () => ({ clients: listClientSummaries() });

export const actions = {
	add: async ({ request }) => {
		const name = String((await request.formData()).get('name') ?? '').trim().replace(/\s+/g, ' ');
		if (!name) return fail(400, { error: 'A name, please!' });
		redirect(303, `/clients/${findOrCreateClient(name)}`);
	}
};
