<script lang="ts">
	import { enhance } from '$app/forms';
	import type { Order, Product } from '#lib/types.ts';
	import { jars, money } from '#lib/format.ts';
	import Icon from './Icon.svelte';
	import Flower from './Flower.svelte';

	let {
		products,
		clientNames,
		order,
		presetClient = '',
		returnTo,
		error
	}: {
		products: Product[];
		clientNames: string[];
		order?: Order;
		presetClient?: string;
		returnTo: string;
		error?: string;
	} = $props();

	// Jars this order already holds count as available for it.
	const held = $derived(new Map(order?.items.map((i) => [i.product_id, i.quantity]) ?? []));
	const keptPrice = $derived(
		new Map(order?.items.map((i) => [i.product_id, i.unit_price_cents]) ?? [])
	);

	// svelte-ignore state_referenced_locally
	let qty = $state<Record<number, number>>(
		Object.fromEntries(products.map((p) => [p.id, held.get(p.id) ?? 0]))
	);

	const priceOf = (p: Product) => keptPrice.get(p.id) ?? p.price_cents;
	const availableFor = (p: Product) => p.free + (held.get(p.id) ?? 0);

	const totalJars = $derived(Object.values(qty).reduce((s, n) => s + (n || 0), 0));
	const totalCents = $derived(
		products.reduce((s, p) => s + (qty[p.id] || 0) * priceOf(p), 0)
	);

	const step = (id: number, d: number) => {
		qty[id] = Math.max(0, (qty[id] || 0) + d);
	};

	let saving = $state(false);
	const today = new Date().toISOString().slice(0, 10);
	const petals = ['#ffd1dc', '#d9ccf5', '#fff0b8', '#cfe8c1'];
</script>

<form
	method="POST"
	action={order ? '?/save' : undefined}
	use:enhance={() => {
		saving = true;
		return async ({ update }) => {
			await update({ reset: false });
			saving = false;
		};
	}}
>
	<input type="hidden" name="return_to" value={returnTo} />

	<div class="card who">
		<div class="field client">
			<label for="client">For which colleague?</label>
			<input
				id="client"
				name="client"
				list="client-names"
				autocomplete="off"
				required
				placeholder="Type a name — new ones are added automatically"
				value={order?.client_name ?? presetClient}
			/>
			<datalist id="client-names">
				{#each clientNames as n}<option value={n}></option>{/each}
			</datalist>
		</div>
		<div class="field date">
			<label for="created_at">Ordered on</label>
			<input id="created_at" name="created_at" type="date" value={order?.created_at ?? today} />
		</div>
	</div>

	<h2 class="section-title">Which honey?</h2>

	{#if products.length === 0}
		<div class="card empty">
			<p>Your honey shelf is empty.</p>
			<a class="btn" href="/products">Add honey to the shelf</a>
		</div>
	{:else}
		<div class="tiles">
			{#each products as p, i (p.id)}
				{@const n = qty[p.id] || 0}
				{@const avail = availableFor(p)}
				<div class="tile" class:picked={n > 0} class:over={n > avail}>
					<Flower class="tile-flower" size={38} petal={petals[i % petals.length]} />
					<div class="tile-name">
						<strong>{p.name}</strong>
						{#if p.size}<span class="muted">{p.size}</span>{/if}
					</div>
					<div class="tile-meta">
						<span class="tabular">{money(priceOf(p))}</span>
						<span class="stock" class:low={avail - n <= 0}>
							{#if n > avail}
								{n - avail} short!
							{:else}
								{avail - n} left
							{/if}
						</span>
					</div>
					<div class="stepper">
						<button type="button" onclick={() => step(p.id, -1)} disabled={n === 0} aria-label="One less {p.name}">
							<Icon name="minus" size={16} />
						</button>
						<input
							name="qty-{p.id}"
							type="number"
							min="0"
							inputmode="numeric"
							aria-label="Quantity of {p.name} {p.size}"
							bind:value={qty[p.id]}
						/>
						<button type="button" onclick={() => step(p.id, 1)} aria-label="One more {p.name}">
							<Icon name="plus" size={16} />
						</button>
					</div>
				</div>
			{/each}
		</div>
	{/if}

	<div class="field note">
		<label for="note">Little note <span class="muted">(optional)</span></label>
		<textarea id="note" name="note" placeholder="e.g. will bring back empty jars">{order?.note ?? ''}</textarea>
	</div>

	<div class="bar">
		{#if error}<p class="error-msg">{error}</p>{/if}
		<div class="sum">
			<span class="muted">{jars(totalJars)}</span>
			<strong class="tabular">{money(totalCents)}</strong>
		</div>
		<a class="btn ghost" href={returnTo}>Cancel</a>
		<button class="btn" disabled={saving}>
			<Icon name="check" />
			{order ? 'Save changes' : 'Add order'}
		</button>
	</div>
</form>

<style>
	form {
		display: grid;
		gap: 1.25rem;
	}
	.who {
		display: grid;
		grid-template-columns: 1fr 200px;
		gap: 1rem;
	}
	.client input {
		font-size: 1.15rem;
		font-weight: 700;
	}
	@media (max-width: 600px) {
		.who {
			grid-template-columns: 1fr;
		}
	}

	.section-title {
		margin-top: 0.5rem;
	}

	.tiles {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
		gap: 1rem;
	}
	.tile {
		position: relative;
		display: grid;
		gap: 0.5rem;
		padding: 1rem;
		border-radius: var(--radius);
		background: var(--paper);
		box-shadow: var(--shadow-sm);
		border: 3px solid transparent;
		transition:
			border-color 0.15s,
			background 0.15s,
			transform 0.15s;
		overflow: hidden;
	}
	.tile.picked {
		border-color: var(--honey);
		background: linear-gradient(160deg, var(--honey-50), var(--paper) 70%);
		transform: translateY(-2px);
	}
	.tile.over {
		border-color: var(--pink);
	}
	.tile :global(.tile-flower) {
		position: absolute;
		top: -10px;
		right: -10px;
		opacity: 0.8;
		transition: transform 0.4s;
	}
	.tile.picked :global(.tile-flower) {
		transform: rotate(60deg) scale(1.15);
	}
	.tile-name {
		display: grid;
		padding-right: 1.5rem;
		line-height: 1.25;
	}
	.tile-name strong {
		font-family: var(--font-display);
		font-size: 1.15rem;
	}
	.tile-meta {
		display: flex;
		justify-content: space-between;
		font-weight: 800;
		font-size: 0.9rem;
	}
	.stock {
		color: var(--sage-deep);
	}
	.stock.low {
		color: var(--pink-deep);
	}

	.stepper {
		display: grid;
		grid-template-columns: 2.4rem 1fr 2.4rem;
		gap: 0.35rem;
		align-items: center;
	}
	.stepper button {
		display: grid;
		place-items: center;
		height: 2.4rem;
		border: 0;
		border-radius: 50%;
		background: var(--honey-100);
		color: var(--brown);
		cursor: pointer;
		transition: background 0.15s;
	}
	.stepper button:hover:not(:disabled) {
		background: var(--honey);
	}
	.stepper button:disabled {
		opacity: 0.35;
		cursor: default;
	}
	.stepper input {
		text-align: center;
		font-weight: 900;
		font-size: 1.15rem;
		padding: 0.3em 0.2em;
		-moz-appearance: textfield;
		appearance: textfield;
	}
	.stepper input::-webkit-inner-spin-button,
	.stepper input::-webkit-outer-spin-button {
		-webkit-appearance: none;
	}

	.empty {
		text-align: center;
	}

	.bar {
		position: sticky;
		bottom: 1rem;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: 0.75rem;
		padding: 0.8rem 1rem 0.8rem 1.4rem;
		border-radius: 999px;
		background: rgba(255, 253, 246, 0.92);
		backdrop-filter: blur(8px);
		box-shadow: var(--shadow);
		border: 2px solid var(--honey-100);
	}
	.bar .error-msg {
		margin: 0 auto 0 0;
		border-radius: 999px;
	}
	.sum {
		display: flex;
		align-items: baseline;
		gap: 0.7rem;
		margin-right: auto;
		font-weight: 700;
	}
	.error-msg + .sum {
		margin-right: 0;
	}
	.sum strong {
		font-family: var(--font-display);
		font-size: 1.6rem;
	}
</style>
