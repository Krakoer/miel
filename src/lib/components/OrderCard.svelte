<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import type { SubmitFunction } from '$app/forms';
	import { PAYMENT_METHODS, type Order } from '#lib/types.ts';
	import { day, jars, money } from '#lib/format.ts';
	import Icon from './Icon.svelte';
	import Flower from './Flower.svelte';

	let { order, showClient = true }: { order: Order; showClient?: boolean } = $props();

	const done = $derived(!!order.delivered_at && !!order.paid_at);
	const action = (name: string) => `/orders/${order.id}?/${name}`;

	let busy = $state(false);
	// Status forms post to the order's route but must refresh the page we're on.
	const stay: SubmitFunction = () => {
		busy = true;
		return async ({ update }) => {
			await update({ navigate: false, reset: false });
			busy = false;
		};
	};
</script>

<article class="card order" class:done class:busy>
	{#if done}
		<Flower class="done-flower" size={46} petal="#cfe8c1" heart="#f6b42c" />
	{/if}

	<header>
		{#if showClient}
			<a class="client" href="/clients/{order.client_id}">{order.client_name}</a>
		{:else}
			<span class="client">Order #{order.id}</span>
		{/if}
		<span class="date muted">{day(order.created_at)}</span>
	</header>

	<ul class="lines">
		{#each order.items as it (it.id)}
			<li>
				<span class="qty">{it.quantity}×</span>
				<span class="prod">{it.product_name}{#if it.product_size}<small> {it.product_size}</small>{/if}</span>
				<span class="price tabular">{money(it.quantity * it.unit_price_cents)}</span>
			</li>
		{/each}
	</ul>

	{#if order.note}
		<p class="note">“{order.note}”</p>
	{/if}

	<div class="total">
		<span class="muted">{jars(order.jars)}</span>
		<strong class="tabular">{money(order.total_cents)}</strong>
	</div>

	<div class="status">
		<!-- Delivery -->
		<form method="POST" action={action(order.delivered_at ? 'undeliver' : 'deliver')} use:enhance={stay}>
			{#if order.delivered_at}
				<span class="pill sage state">
					<Icon name="check" size={14} /> Delivered {day(order.delivered_at)}
					<button class="undo" title="Mark as not delivered" aria-label="Undo delivery">
						<Icon name="undo" size={13} />
					</button>
				</span>
			{:else}
				<button class="btn small lavender"><Icon name="truck" size={16} /> Mark delivered</button>
			{/if}
		</form>

		<!-- Payment -->
		{#if order.paid_at}
			<form method="POST" action={action('unpay')} use:enhance={stay}>
				<span class="pill honey state">
					<Icon name="coin" size={14} /> Paid · {PAYMENT_METHODS[order.payment_method ?? 'cash']}
					{day(order.paid_at)}
					<button class="undo" title="Mark as unpaid" aria-label="Undo payment">
						<Icon name="undo" size={13} />
					</button>
				</span>
			</form>
		{:else}
			<form method="POST" action={action('pay')} use:enhance={stay} class="pay">
				<span class="pay-label" title="Mark as paid by…"><Icon name="coin" size={16} /><span class="visually-hidden">Paid by</span></span>
				{#each Object.entries(PAYMENT_METHODS) as [key, label]}
					<button class="btn small pink" name="method" value={key}>{label}</button>
				{/each}
			</form>
		{/if}
	</div>

	<a
		class="edit"
		href="/orders/{order.id}?from={encodeURIComponent(page.url.pathname + page.url.search)}"
		title="Edit order" aria-label="Edit order #{order.id}">
		<Icon name="edit" size={16} />
	</a>
</article>

<style>
	.order {
		display: grid;
		gap: 0.7rem;
		border-top: 6px solid var(--honey);
		transition:
			opacity 0.2s,
			transform 0.15s;
		overflow: hidden;
	}
	.order:hover {
		transform: translateY(-2px);
	}
	.order.done {
		border-top-color: var(--sage);
		background: linear-gradient(180deg, #fbfdf6, var(--paper) 40%);
	}
	.order.busy {
		opacity: 0.6;
	}
	.order :global(.done-flower) {
		position: absolute;
		right: -12px;
		bottom: -12px;
		opacity: 0.9;
		transform: rotate(18deg);
	}

	header {
		display: flex;
		align-items: baseline;
		gap: 0.6rem;
		padding-right: 2rem;
	}
	.client {
		font-family: var(--font-display);
		font-variation-settings: 'SOFT' 100;
		font-size: 1.3rem;
		font-weight: 700;
		color: var(--brown);
		text-decoration: none;
	}
	a.client:hover {
		color: var(--amber);
		text-decoration: underline;
	}
	.date {
		font-size: 0.85rem;
		font-weight: 700;
	}

	.lines {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.2rem;
	}
	.lines li {
		display: grid;
		grid-template-columns: 2.2rem 1fr auto;
		align-items: baseline;
	}
	.qty {
		font-weight: 900;
		color: var(--amber);
	}
	.prod small {
		margin-left: 0.3em;
		color: var(--brown-soft);
		font-weight: 700;
	}
	.price {
		color: var(--brown-soft);
	}

	.note {
		margin: 0;
		font-style: italic;
		color: var(--brown-soft);
		background: var(--honey-50);
		border-radius: var(--radius-sm);
		padding: 0.4rem 0.7rem;
		font-size: 0.92rem;
	}

	.total {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		border-top: 2px dotted var(--honey-100);
		padding-top: 0.55rem;
		font-weight: 700;
	}
	.total strong {
		font-size: 1.25rem;
		font-family: var(--font-display);
	}

	.status {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		align-items: center;
	}
	.state {
		font-size: 0.85rem;
		padding: 0.35em 0.4em 0.35em 0.8em;
	}
	.undo {
		display: inline-grid;
		place-items: center;
		width: 1.6em;
		height: 1.6em;
		border: 0;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.7);
		color: inherit;
		cursor: pointer;
		margin-left: 0.15em;
	}
	.undo:hover {
		background: white;
	}
	.pay {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.3rem;
	}
	.pay-label {
		display: inline-grid;
		color: var(--pink-deep);
	}
	.pay :global(.btn.small) {
		padding: 0.3em 0.7em;
		font-size: 0.82rem;
	}

	.edit {
		position: absolute;
		top: 1rem;
		right: 1rem;
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		border-radius: 50%;
		color: var(--brown-soft);
		background: var(--honey-50);
	}
	.edit:hover {
		background: var(--honey-100);
		color: var(--brown);
	}
</style>
