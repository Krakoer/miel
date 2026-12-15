<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import Icon from '#lib/components/Icon.svelte';
	import Flower from '#lib/components/Flower.svelte';
	import { money } from '#lib/format.ts';
	import { PLACES, PLACE_KEYS } from '#lib/types.ts';

	let { data, form } = $props();

	const active = $derived(data.products.filter((p) => p.active));
	const archived = $derived(data.products.filter((p) => !p.active));
	const held = (p: (typeof data.products)[number]) => p.at.home + p.at.office;
	const free = $derived(active.reduce((s, p) => s + Math.max(0, p.free), 0));
	const promised = $derived(data.products.reduce((s, p) => s + p.promised, 0));
	const maxShelf = $derived(Math.max(12, ...data.products.map(held)));

	let adding = $state(false);
	let editingId = $state<number | null>(null);

	const tints = ['#f6b42c', '#e08a12', '#ffd56b', '#c9721a', '#f3c64f', '#a85c12'];
	const tint = (id: number) => tints[id % tints.length];

	const afterAdd: SubmitFunction = () => async ({ result, update }) => {
		await update();
		if (result.type === 'success') adding = false;
	};
	const afterEdit: SubmitFunction = () => async ({ result, update }) => {
		await update({ reset: false });
		if (result.type === 'success') editingId = null;
	};
</script>

<svelte:head><title>Honey shelf · Miel</title></svelte:head>

<section class="hero">
	<div>
		<h1>The honey shelf</h1>
		<p class="muted">
			<strong>{free}</strong> jar{free === 1 ? '' : 's'} free to sell ·
			<strong>{promised}</strong> set aside for colleagues ·
			<a href="/stock">move or count jars</a>
		</p>
	</div>
	<button class="btn" onclick={() => (adding = !adding)} aria-expanded={adding}>
		<Icon name="plus" /> Add a honey
	</button>
</section>

{#if adding}
	<form method="POST" action="?/add" use:enhance={afterAdd} class="card add-form">
		<Flower class="deco" size={80} petal="#fff0b8" />
		<div class="field"><label for="n">Name</label><input id="n" name="name" placeholder="Acacia" required /></div>
		<div class="field"><label for="s">Size</label><input id="s" name="size" placeholder="500 g" /></div>
		<div class="field"><label for="p">Price (€)</label><input id="p" name="price" inputmode="decimal" placeholder="8.50" required /></div>
		<button class="btn"><Icon name="check" /> Put it on the shelf</button>
		{#if form?.where === 'add'}<p class="error-msg">{form.error}</p>{/if}
	</form>
{/if}

{#snippet productCard(p: (typeof data.products)[number])}
	{@const shelf = held(p)}
	<article class="card product" class:archived={!p.active} class:short={p.free < 0}>
		<svg class="jar" viewBox="0 0 60 80" aria-hidden="true">
			<defs>
				<clipPath id="jar-{p.id}"><path d="M8 22h44v48a8 8 0 0 1-8 8H16a8 8 0 0 1-8-8z" /></clipPath>
			</defs>
			<rect x="12" y="6" width="36" height="12" rx="4" fill="#c98a3a" />
			<g clip-path="url(#jar-{p.id})">
				<rect x="0" y="22" width="60" height="58" fill="#fff6dc" />
				<rect
					class="honey-fill"
					x="0"
					y={78 - (56 * Math.min(Math.max(shelf, 0), maxShelf)) / maxShelf}
					width="60"
					height="80"
					fill={tint(p.id)}
				/>
			</g>
			<path d="M8 22h44v48a8 8 0 0 1-8 8H16a8 8 0 0 1-8-8z" fill="none" stroke="#7d5a3a" stroke-width="3" />
			<rect x="16" y="40" width="28" height="18" rx="4" fill="#fffdf6" stroke="#7d5a3a" stroke-width="1.5" />
			<path d="M23 49h14" stroke={tint(p.id)} stroke-width="4" stroke-linecap="round" />
		</svg>

		<div class="info">
			<div class="title">
				<h2>{p.name}</h2>
				{#if p.size}<span class="pill honey">{p.size}</span>{/if}
			</div>
			<span class="price tabular">{money(p.price_cents)}</span>
			<div class="counts">
				<span class="big" class:warn={p.free <= 0}>
					{#if p.free < 0}{-p.free} short{:else}{p.free} free{/if}
				</span>
				<span class="muted">{p.promised} promised · {shelf} in stock</span>
			</div>
		</div>

		<dl class="places">
			{#each PLACE_KEYS as place}
				<div class:neg={p.at[place] < 0}>
					<dt>{PLACES[place]}</dt>
					<dd class="tabular">{p.at[place]}</dd>
				</div>
			{/each}
		</dl>

		{#if form?.where === p.id}<p class="error-msg">{form.error}</p>{/if}

		{#if editingId === p.id}
			<form method="POST" action="?/update" use:enhance={afterEdit} class="edit-form">
				<input type="hidden" name="id" value={p.id} />
				<div class="field"><label for="n{p.id}">Name</label><input id="n{p.id}" name="name" value={p.name} required /></div>
				<div class="field"><label for="s{p.id}">Size</label><input id="s{p.id}" name="size" value={p.size} /></div>
				<div class="field">
					<label for="p{p.id}">Price (€)</label>
					<input id="p{p.id}" name="price" inputmode="decimal" value={(p.price_cents / 100).toFixed(2)} required />
				</div>
				<div class="row">
					<button class="btn small">Save</button>
					<button type="button" class="link-btn" onclick={() => (editingId = null)}>Cancel</button>
				</div>
			</form>
			<p class="hint muted">A new price only applies to new orders.</p>
		{/if}

		<footer>
			{#if editingId !== p.id}
				<button class="link-btn" onclick={() => (editingId = p.id)}>Edit</button>
			{/if}
			<form method="POST" action={p.active ? '?/archive' : '?/unarchive'} use:enhance>
				<input type="hidden" name="id" value={p.id} />
				<button class="link-btn">{p.active ? 'Archive' : 'Back on sale'}</button>
			</form>
			{#if !p.active}
				<form method="POST" action="?/delete" use:enhance>
					<input type="hidden" name="id" value={p.id} />
					<button class="link-btn danger">Delete</button>
				</form>
			{/if}
		</footer>
	</article>
{/snippet}

{#if active.length}
	<div class="grid">
		{#each active as p (p.id)}{@render productCard(p)}{/each}
	</div>
{:else}
	<div class="card empty">
		<Flower size={72} petal="#fff0b8" />
		<h2>The shelf is empty</h2>
		<p class="muted">Add your honeys (acacia, chestnut, flowers…) with their price, then record your jars on the Stock page.</p>
	</div>
{/if}

{#if archived.length}
	<h2 class="section">Archived</h2>
	<div class="grid">
		{#each archived as p (p.id)}{@render productCard(p)}{/each}
	</div>
{/if}

<style>
	.hero {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: end;
		gap: 1rem 2rem;
		margin-bottom: 1.5rem;
	}
	.hero p {
		margin: 0.4rem 0 0;
		font-size: 1.1rem;
	}
	.hero strong {
		color: var(--brown);
	}

	.add-form {
		display: grid;
		grid-template-columns: 2fr 1fr 1fr auto;
		gap: 1rem;
		align-items: end;
		margin-bottom: 1.5rem;
		overflow: hidden;
		border: 3px dashed var(--honey-100);
	}
	.add-form :global(.deco) {
		position: absolute;
		top: -24px;
		left: -24px;
		opacity: 0.6;
	}
	.add-form .error-msg {
		grid-column: 1 / -1;
		margin: 0;
	}
	@media (max-width: 760px) {
		.add-form {
			grid-template-columns: 1fr 1fr;
		}
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
		gap: 1.25rem;
		align-items: start;
	}

	.product {
		display: grid;
		grid-template-columns: 76px 1fr;
		gap: 0.9rem 1.1rem;
		align-items: start;
	}
	.product.archived {
		opacity: 0.65;
		filter: saturate(0.6);
	}
	.product.short {
		box-shadow:
			0 0 0 3px var(--pink),
			var(--shadow);
	}
	.jar {
		width: 76px;
		grid-row: span 1;
	}
	.honey-fill {
		transition: y 0.6s cubic-bezier(0.3, 1.4, 0.5, 1);
	}
	.info {
		display: grid;
		gap: 0.25rem;
	}
	.title {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.price {
		font-weight: 800;
		color: var(--amber);
	}
	.counts {
		display: grid;
		font-size: 0.85rem;
		font-weight: 700;
	}
	.big {
		font-family: var(--font-display);
		font-size: 1.5rem;
		font-weight: 700;
		color: var(--sage-deep);
		line-height: 1.2;
	}
	.big.warn {
		color: var(--pink-deep);
	}

	.places,
	.edit-form,
	.hint,
	.product .error-msg,
	footer {
		grid-column: 1 / -1;
	}
	.places {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 0.4rem;
		margin: 0;
	}
	.places div {
		display: grid;
		justify-items: center;
		padding: 0.35rem 0.25rem;
		border-radius: var(--radius-sm);
		background: var(--sage-50);
	}
	.places div.neg {
		background: var(--pink-50);
		color: var(--pink-deep);
	}
	.places dt {
		font-size: 0.72rem;
		font-weight: 800;
		color: var(--brown-soft);
	}
	.places dd {
		margin: 0;
		font-weight: 900;
		font-size: 1.1rem;
	}
	.edit-form {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.6rem;
		padding-top: 0.6rem;
		border-top: 2px dotted var(--honey-100);
	}
	.edit-form .row {
		grid-column: 1 / -1;
		display: flex;
		gap: 0.75rem;
		align-items: center;
	}
	.hint {
		margin: -0.4rem 0 0;
		font-size: 0.8rem;
	}
	.product .error-msg {
		margin: 0;
	}
	footer {
		display: flex;
		gap: 1rem;
		justify-content: flex-end;
		font-size: 0.85rem;
		font-weight: 700;
	}
	.danger {
		color: var(--pink-deep);
	}

	.section {
		margin: 2.5rem 0 1rem;
	}
	.empty {
		display: grid;
		justify-items: center;
		gap: 0.4rem;
		text-align: center;
		padding: 3rem 1rem;
	}
</style>
