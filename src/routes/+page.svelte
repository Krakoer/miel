<script lang="ts">
	import { page } from '$app/state';
	import OrderCard from '#lib/components/OrderCard.svelte';
	import Flower from '#lib/components/Flower.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { money } from '#lib/format.ts';
	import type { Order } from '#lib/types.ts';

	let { data } = $props();

	const filters = {
		open: { label: 'Open', test: (o: Order) => !o.delivered_at || !o.paid_at },
		deliver: { label: 'To deliver', test: (o: Order) => !o.delivered_at },
		unpaid: { label: 'Unpaid', test: (o: Order) => !o.paid_at },
		done: { label: 'All done', test: (o: Order) => !!o.delivered_at && !!o.paid_at },
		all: { label: 'Everything', test: () => true }
	} as const;
	type FilterKey = keyof typeof filters;

	const current = $derived.by((): FilterKey => {
		const s = page.url.searchParams.get('show');
		return s && s in filters ? (s as FilterKey) : 'open';
	});

	let search = $state('');

	const counts = $derived(
		Object.fromEntries(
			Object.entries(filters).map(([k, f]) => [k, data.orders.filter(f.test).length])
		) as Record<FilterKey, number>
	);

	const owed = $derived(
		data.orders.filter((o) => !o.paid_at).reduce((s, o) => s + o.total_cents, 0)
	);
	const jarsToDeliver = $derived(
		data.orders.filter((o) => !o.delivered_at).reduce((s, o) => s + o.jars, 0)
	);

	const shown = $derived.by(() => {
		const q = search.trim().toLowerCase();
		return data.orders.filter(filters[current].test).filter(
			(o) =>
				!q ||
				o.client_name.toLowerCase().includes(q) ||
				o.items.some((i) => i.product_name.toLowerCase().includes(q))
		);
	});
</script>

<section class="hero">
	<div>
		<h1>What's buzzing</h1>
		<p class="muted lead">
			{#if counts.open === 0}
				Everything is delivered and paid. Time for a tartine!
			{:else}
				<strong>{jarsToDeliver}</strong> jar{jarsToDeliver === 1 ? '' : 's'} to hand out ·
				<strong>{money(owed)}</strong> still to collect
			{/if}
		</p>
	</div>
	<label class="search">
		<span class="visually-hidden">Search orders</span>
		<Icon name="search" />
		<input type="search" placeholder="Search a colleague or honey…" bind:value={search} />
	</label>
</section>

<nav class="filters" aria-label="Filter orders">
	{#each Object.entries(filters) as [key, f]}
		<a
			href="?show={key}"
			data-sveltekit-noscroll
			data-sveltekit-replacestate
			class="filter {key}"
			aria-current={current === key ? 'true' : undefined}
		>
			{f.label}
			<span class="count">{counts[key as FilterKey]}</span>
		</a>
	{/each}
</nav>

{#if shown.length}
	<div class="grid">
		{#each shown as order (order.id)}
			<OrderCard {order} />
		{/each}
	</div>
{:else}
	<div class="empty card">
		<Flower size={72} petal="#d9ccf5" />
		{#if data.orders.length === 0}
			<h2>No orders yet</h2>
			<p class="muted">When a colleague asks for a jar, write it down here.</p>
			<a class="btn" href="/orders/new"><Icon name="plus" /> First order</a>
		{:else if search}
			<h2>Nothing matches “{search}”</h2>
		{:else}
			<h2>Nothing here, all good!</h2>
			<p class="muted">No order in “{filters[current].label}”.</p>
		{/if}
	</div>
{/if}

<style>
	.hero {
		display: flex;
		justify-content: space-between;
		align-items: end;
		gap: 1rem 2rem;
		flex-wrap: wrap;
		margin-bottom: 1.5rem;
	}
	.lead {
		margin: 0.4rem 0 0;
		font-size: 1.1rem;
	}
	.lead strong {
		color: var(--brown);
	}
	.search {
		position: relative;
		display: flex;
		align-items: center;
		width: min(100%, 320px);
		color: var(--brown-soft);
	}
	.search :global(svg) {
		position: absolute;
		left: 0.85rem;
	}
	.search input {
		padding-left: 2.5rem;
		border-radius: 999px;
		background: var(--paper);
	}

	.filters {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-bottom: 1.5rem;
	}
	.filter {
		--tint: var(--honey-50);
		--ink: var(--amber);
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.45rem 0.6rem 0.45rem 1rem;
		border-radius: 999px;
		background: var(--paper);
		border: 2px solid var(--tint);
		color: var(--brown-soft);
		font-weight: 800;
		text-decoration: none;
		transition: background 0.15s;
	}
	.filter.deliver {
		--tint: var(--lavender-50);
		--ink: var(--lavender-deep);
	}
	.filter.unpaid {
		--tint: var(--pink-50);
		--ink: var(--pink-deep);
	}
	.filter.done {
		--tint: var(--sage-50);
		--ink: var(--sage-deep);
	}
	.filter:hover {
		background: var(--tint);
	}
	.filter[aria-current='true'] {
		background: var(--tint);
		border-color: var(--ink);
		color: var(--ink);
	}
	.count {
		min-width: 1.7em;
		padding: 0 0.45em;
		border-radius: 999px;
		background: var(--tint);
		color: var(--ink);
		text-align: center;
		font-size: 0.85rem;
	}
	.filter[aria-current='true'] .count {
		background: var(--ink);
		color: white;
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
		gap: 1.25rem;
		align-items: start;
	}

	.empty {
		display: grid;
		justify-items: center;
		gap: 0.6rem;
		text-align: center;
		padding: 3rem 1rem;
	}
	.empty p {
		margin: 0 0 0.5rem;
	}
</style>
