<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import { tick } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Flower from '#lib/components/Flower.svelte';
	import { day, productLabel } from '#lib/format.ts';
	import {
		MOVES,
		PLACES,
		PLACE_KEYS,
		type MoveKind,
		type Place,
		type Product,
		type StockEvent,
		type StockLine
	} from '#lib/types.ts';

	let { data, form } = $props();

	const products = $derived(data.products);
	const sum = (f: (p: Product) => number) => products.reduce((s, p) => s + f(p), 0);
	const placeIcon = { home: 'home', office: 'office' } as const;
	const shortPlace = { home: 'Home', office: 'Office' } as const;

	/* ---------- Helpers ---------- */

	// Jars promised to colleagues that are not at the office yet.
	const toBring = $derived(
		products
			.map((p) => ({ p, need: p.promised - Math.max(0, p.at.office), home: Math.max(0, p.at.home) }))
			.filter((r) => r.need > 0)
	);
	// Jars you don't have for the orders: ask the producer.
	const toAsk = $derived(products.filter((p) => p.free < 0));

	/* ---------- Move form ---------- */

	const today = new Date().toISOString().slice(0, 10);
	const zeros = () => Object.fromEntries(data.products.map((p) => [p.id, 0]));

	let kind = $state<MoveKind>('pickup');
	let qty = $state<Record<number, number>>(zeros());
	let note = $state('');
	let moveCard = $state<HTMLElement>();
	let saving = $state(false);

	const moveFrom = $derived(MOVES[kind].from as Place | null);
	const moveJars = $derived(Object.values(qty).reduce((s, n) => s + (n || 0), 0));
	const step = (id: number, d: number) => (qty[id] = Math.max(0, (qty[id] || 0) + d));

	async function fill(k: MoveKind, quantities: Record<number, number>) {
		kind = k;
		qty = { ...zeros(), ...quantities };
		await tick();
		moveCard?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}

	const afterMove: SubmitFunction = () => {
		saving = true;
		return async ({ result, update }) => {
			await update({ reset: false });
			saving = false;
			if (result.type === 'success') {
				qty = zeros();
				note = '';
			}
		};
	};

	/* ---------- Count form ---------- */

	let counting = $state(false);
	const afterCount: SubmitFunction = () => async ({ result, update }) => {
		await update({ reset: false });
		if (result.type === 'success') counting = false;
	};

	/* ---------- History ---------- */

	const eventLabel = (e: StockEvent) =>
		e.kind === 'count'
			? 'Counted'
			: e.kind === 'delivery'
				? 'Delivered'
				: (MOVES[e.kind as MoveKind]?.short ?? e.kind);
	const eventIcon = (e: StockEvent) =>
		e.kind === 'count'
			? 'clipboard'
			: e.kind === 'delivery'
				? 'truck'
				: MOVES[e.kind as MoveKind]?.from === null
					? 'hive'
					: MOVES[e.kind as MoveKind]?.to === 'home'
						? 'home'
						: 'office';
	const placeName = (p: Place) => PLACES[p].replace('At the ', 'the ').replace('At ', '');

	function lineDetail(e: StockEvent, l: StockLine) {
		if (e.kind === 'count') return l.to_place ? `found at ${placeName(l.to_place)}` : `missing at ${placeName(l.from_place!)}`;
		if (e.kind === 'delivery') return l.from_place ? `from ${placeName(l.from_place)}` : '';
		return '';
	}
	const lineSign = (e: StockEvent, l: StockLine) =>
		e.kind === 'count' ? (l.to_place ? '+' : '−') : '';
</script>

<svelte:head><title>Stock · Miel</title></svelte:head>

<section class="hero">
	<div>
		<h1>Where are my jars?</h1>
		<p class="muted">
			{#each PLACE_KEYS as place, i}
				{#if i > 0}{' · '}{/if}<strong>{sum((p) => p.at[place])}</strong> {PLACES[place].toLowerCase()}
			{/each}
		</p>
	</div>
	<button class="btn lavender" onclick={() => (counting = !counting)} aria-expanded={counting}>
		<Icon name="clipboard" /> Count my jars
	</button>
</section>

{#if counting}
	<form method="POST" action="?/count" use:enhance={afterCount} class="card count-form">
		<Flower class="deco" size={80} petal="#d9ccf5" heart="#ffcf5a" />
		<h2>Count my jars</h2>
		<p class="muted">
			Type what you really have in each place. The app saves the differences in the history, so
			nothing else changes.
		</p>
		<div class="table-wrap">
			<table>
				<thead>
					<tr>
						<th scope="col">Honey</th>
						{#each PLACE_KEYS as place}<th scope="col">{PLACES[place]}</th>{/each}
					</tr>
				</thead>
				<tbody>
					{#each products as p (p.id)}
						<tr>
							<th scope="row">{productLabel(p.name, p.size)}</th>
							{#each PLACE_KEYS as place}
								<td>
									<input
										name="count-{p.id}-{place}"
										type="number"
										min="0"
										inputmode="numeric"
										value={Math.max(0, p.at[place])}
										aria-label="{p.name} {p.size} {PLACES[place].toLowerCase()}"
									/>
								</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<div class="form-foot">
			<div class="field"><label for="count-date">Counted on</label><input id="count-date" name="date" type="date" value={today} /></div>
			<div class="field grow"><label for="count-note">Note <span class="muted">(optional)</span></label><input id="count-note" name="note" placeholder="Counted the jars" /></div>
			<button class="btn"><Icon name="check" /> Save the count</button>
			<button type="button" class="link-btn" onclick={() => (counting = false)}>Cancel</button>
		</div>
		{#if form?.where === 'count' && form.error}<p class="error-msg">{form.error}</p>{/if}
	</form>
{:else if form?.where === 'count' && form.saved}
	<p class="saved">
		<Icon name="check" />
		{form.unchanged ? 'The counts already matched: nothing to change.' : 'Count saved.'}
	</p>
{/if}

<div class="card table-card">
	<div class="table-wrap">
		<table class="overview">
			<thead>
				<tr>
					<th scope="col">Honey</th>
					{#each PLACE_KEYS as place}
						<th scope="col" class="num">
							<span class="th-icon"><Icon name={placeIcon[place]} size={16} /></span>
							<span class="long">{PLACES[place]}</span><span class="short">{shortPlace[place]}</span>
						</th>
					{/each}
					<th scope="col" class="num"><span class="long">Promised</span><span class="short">Prom.</span></th>
					<th scope="col" class="num"><span class="long">Free to sell</span><span class="short">Free</span></th>
				</tr>
			</thead>
			<tbody>
				{#each products as p (p.id)}
					<tr class:archived={!p.active}>
						<th scope="row">
							{p.name}{#if p.size}<span class="pill honey">{p.size}</span>{/if}
						</th>
						{#each PLACE_KEYS as place}
							<td class="num tabular" class:neg={p.at[place] < 0} title={p.at[place] < 0 ? 'Below zero: count your jars to fix it' : undefined}>
								{p.at[place]}
							</td>
						{/each}
						<td class="num tabular promised">{p.promised}</td>
						<td class="num tabular free" class:missing={p.free < 0} class:zero={p.free === 0}>
							{#if p.free < 0}{-p.free}<span class="long"> short</span><span class="short">−</span>{:else}{p.free}{/if}
						</td>
					</tr>
				{:else}
					<tr><td colspan="6" class="muted">No honey yet: add some on the Honey shelf.</td></tr>
				{/each}
			</tbody>
		</table>
	</div>
	{#if products.some((p) => PLACE_KEYS.some((place) => p.at[place] < 0))}
		<p class="hint">
			A count below zero means the history missed something. Use <strong>Count my jars</strong> to set the real numbers.
		</p>
	{/if}
</div>

<div class="helpers">
	<section class="card helper">
		<h2><Icon name="office" size={22} /> To bring to the office</h2>
		{#if toBring.length}
			<ul>
				{#each toBring as r (r.p.id)}
					<li>
						<strong class="tabular">{r.need} ×</strong>
						{productLabel(r.p.name, r.p.size)}
						{#if r.home < r.need}
							<span class="pill pink">{r.home === 0 ? 'none at home' : `only ${r.home} at home`}</span>
						{/if}
					</li>
				{/each}
			</ul>
			{@const fromHome = Object.fromEntries(toBring.map((r) => [r.p.id, Math.min(r.need, r.home)]))}
			{#if Object.values(fromHome).some((n) => n > 0)}
				<button class="btn small sage" onclick={() => fill('bring', fromHome)}>
					<Icon name="arrow" size={15} /> I brought what's at home
				</button>
			{/if}
		{:else}
			<p class="muted">Every promised jar is already at the office.</p>
		{/if}
	</section>

	<section class="card helper">
		<h2><Icon name="hive" size={22} /> To ask the producer</h2>
		{#if toAsk.length}
			<ul>
				{#each toAsk as p (p.id)}
					<li><strong class="tabular">{-p.free} ×</strong> {productLabel(p.name, p.size)}</li>
				{/each}
			</ul>
			<p class="muted small">Promised to colleagues, but not at home nor at the office.</p>
			<button
				class="btn small"
				onclick={() => fill('pickup', Object.fromEntries(toAsk.map((p) => [p.id, -p.free])))}
			>
				<Icon name="home" size={15} /> I got them
			</button>
		{:else}
			<p class="muted">You have enough jars for every order.</p>
		{/if}
	</section>
</div>

<section class="card move" bind:this={moveCard} id="move">
	<h2>Record a move</h2>
	<form method="POST" action="?/move" use:enhance={afterMove}>
		<fieldset class="kinds">
			<legend class="visually-hidden">What happened?</legend>
			{#each Object.entries(MOVES) as [k, m]}
				<label class="kind" class:on={kind === k}>
					<input type="radio" name="kind" value={k} bind:group={kind} class="visually-hidden" />
					{m.label}
				</label>
			{/each}
		</fieldset>
		<p class="route muted">
			{#if moveFrom}{PLACES[moveFrom]}{:else}The producer{/if}
			<Icon name="arrow" size={15} />
			{PLACES[MOVES[kind].to]}
		</p>

		<div class="rows">
			{#each products.filter((p) => p.active) as p (p.id)}
				{@const n = qty[p.id] || 0}
				{@const from = MOVES[kind].from}
				<div class="row" class:picked={n > 0}>
					<div class="row-name">
						<span><strong>{p.name}</strong> <span class="muted">{p.size}</span></span>
						{#if from}
							<span class="have tabular" class:low={n > p.at[from]}>
								{p.at[from]} {from === 'home' ? 'at home' : `at ${placeName(from)}`}
							</span>
						{/if}
					</div>
					<div class="stepper">
						<button type="button" onclick={() => step(p.id, -1)} disabled={n === 0} aria-label="One less {p.name} {p.size}">
							<Icon name="minus" size={16} />
						</button>
						<input
							name="qty-{p.id}"
							type="number"
							min="0"
							inputmode="numeric"
							aria-label="Jars of {p.name} {p.size}"
							bind:value={qty[p.id]}
						/>
						<button type="button" onclick={() => step(p.id, 1)} aria-label="One more {p.name} {p.size}">
							<Icon name="plus" size={16} />
						</button>
					</div>
				</div>
			{/each}
		</div>

		<div class="form-foot">
			<div class="field"><label for="move-date">On</label><input id="move-date" name="date" type="date" value={today} /></div>
			<div class="field grow">
				<label for="move-note">Note <span class="muted">(optional)</span></label>
				<input id="move-note" name="note" bind:value={note} placeholder="e.g. paid 130 € cash to the producer" />
			</div>
			<button class="btn" disabled={saving || moveJars === 0}>
				<Icon name="check" /> Save {moveJars || ''} jar{moveJars === 1 ? '' : 's'}
			</button>
		</div>
		{#if form?.where === 'move' && form.error}<p class="error-msg">{form.error}</p>{/if}
		{#if form?.where === 'move' && form.saved}<p class="saved"><Icon name="check" /> Saved.</p>{/if}
	</form>
</section>

<section class="history">
	<h2>History</h2>
	{#if form?.where === 'history' && form.error}<p class="error-msg">{form.error}</p>{/if}
	{#if data.events.length}
		<ol>
			{#each data.events as e (e.id)}
				<li class="card event {e.kind}">
					<span class="ev-icon"><Icon name={eventIcon(e)} size={20} /></span>
					<div class="ev-body">
						<div class="ev-head">
							<strong>{eventLabel(e)}</strong>
							{#if e.kind === 'delivery'}
								{#if e.order_id}
									<a href="/orders/{e.order_id}?from=/stock">{e.client_name}'s order</a>
								{:else}
									<span class="muted">deleted order</span>
								{/if}
							{/if}
							<span class="pill honey">{day(e.happened_on)}</span>
						</div>
						<ul>
							{#each e.lines as l}
								{@const detail = lineDetail(e, l)}
								<li>
									<strong class="tabular">{lineSign(e, l)}{l.quantity}{lineSign(e, l) ? '' : ' ×'}</strong>
									{productLabel(l.product_name, l.product_size)}{#if detail}<span class="muted">{` · ${detail}`}</span>{/if}
								</li>
							{/each}
						</ul>
						{#if e.note}<p class="ev-note">{e.note}</p>{/if}
					</div>
					{#if e.kind !== 'delivery' || !e.order_id}
						<form method="POST" action="?/deleteEvent" use:enhance={() => async ({ update }) => update({ reset: false })}>
							<input type="hidden" name="id" value={e.id} />
							<button class="icon-btn" aria-label="Delete this entry" title="Delete this entry">
								<Icon name="trash" size={17} />
							</button>
						</form>
					{/if}
				</li>
			{/each}
		</ol>
	{:else}
		<div class="card empty">
			<Flower size={60} petal="#fff0b8" />
			<p class="muted">
				Nothing yet. Start with <strong>Count my jars</strong>, then record each pick-up and trip to the office.
			</p>
		</div>
	{/if}
</section>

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

	/* ---------- Tables ---------- */

	.table-wrap {
		overflow-x: auto;
	}
	table {
		width: 100%;
		border-collapse: collapse;
	}
	th,
	td {
		padding: 0.5rem 0.6rem;
		text-align: left;
		white-space: nowrap;
	}
	thead th {
		font-size: 0.8rem;
		color: var(--brown-soft);
		border-bottom: 2px dashed var(--honey-100);
	}
	tbody tr + tr > * {
		border-top: 1px solid var(--honey-50);
	}
	tbody th {
		font-family: var(--font-display);
		font-weight: 600;
		font-size: 1.05rem;
	}
	tbody th .pill {
		margin-left: 0.5rem;
		font-family: var(--font-body);
	}
	.num {
		text-align: center;
	}
	.short {
		display: none;
	}
	.th-icon {
		display: block;
		color: var(--amber);
	}
	.overview td {
		font-weight: 800;
		font-size: 1.1rem;
	}
	.overview td.neg {
		color: var(--pink-deep);
		background: var(--pink-50);
	}
	.overview td.promised {
		color: var(--lavender-deep);
	}
	.overview td.free {
		color: var(--sage-deep);
	}
	.overview td.free.zero {
		color: var(--brown-soft);
	}
	.overview td.free.missing {
		color: var(--pink-deep);
	}
	tr.archived {
		opacity: 0.6;
	}
	.table-card .hint {
		margin: 0.75rem 0 0;
		font-size: 0.85rem;
		color: var(--pink-deep);
	}

	/* ---------- Count form ---------- */

	.count-form {
		display: grid;
		gap: 0.75rem;
		margin-bottom: 1.5rem;
		overflow: hidden;
		border: 3px dashed var(--lavender-50);
	}
	.count-form p {
		margin: 0;
	}
	.count-form :global(.deco) {
		position: absolute;
		top: -24px;
		right: -24px;
		opacity: 0.6;
	}
	.count-form td input {
		width: 5rem;
		text-align: center;
		font-weight: 800;
	}

	.form-foot {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 0.75rem 1rem;
	}
	.form-foot .field {
		width: 11rem;
	}
	.form-foot .grow {
		flex: 1;
		min-width: 14rem;
	}

	.saved {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		margin: 0 0 1rem;
		color: var(--sage-deep);
		font-weight: 800;
	}

	/* ---------- Helpers ---------- */

	.helpers {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
		gap: 1.25rem;
		margin: 1.5rem 0;
	}
	.helper {
		display: grid;
		align-content: start;
		justify-items: start;
		gap: 0.4rem;
	}
	.helper h2 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 1.25rem;
	}
	.helper h2 :global(svg) {
		color: var(--amber);
	}
	.helper ul {
		list-style: none;
		margin: 0 0 0.4rem;
		padding: 0;
		display: grid;
		gap: 0.25rem;
	}
	.helper li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem;
	}
	.helper p {
		margin: 0;
	}
	.helper p.small {
		font-size: 0.85rem;
		margin-bottom: 0.3rem;
	}

	/* ---------- Move form ---------- */

	.move {
		scroll-margin-top: 6rem;
	}
	.move form {
		display: grid;
		gap: 1rem;
		margin-top: 0.75rem;
	}
	.kinds {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		border: 0;
		margin: 0;
		padding: 0;
	}
	.kind {
		padding: 0.45em 1em;
		border-radius: 999px;
		background: var(--honey-50);
		color: var(--brown-soft);
		font-weight: 800;
		cursor: pointer;
		border: 2px solid transparent;
		transition: background 0.15s;
	}
	.kind:hover {
		background: var(--honey-100);
	}
	.kind.on {
		background: var(--honey);
		color: var(--brown);
		border-color: var(--honey-deep);
	}
	.kind:has(input:focus-visible) {
		outline: 3px solid var(--lavender);
		outline-offset: 2px;
	}
	.route {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem;
		margin: -0.25rem 0 0;
		font-weight: 800;
	}

	.rows {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
		gap: 0.6rem 1rem;
	}
	.row {
		display: grid;
		grid-template-columns: 1fr 8.5rem;
		align-items: center;
		gap: 0.75rem;
		padding: 0.4rem 0.4rem 0.4rem 0.8rem;
		border-radius: var(--radius-sm);
		border: 2px solid var(--honey-50);
		transition: border-color 0.15s, background 0.15s;
	}
	.row.picked {
		border-color: var(--honey);
		background: var(--honey-50);
	}
	.row-name {
		display: grid;
		line-height: 1.2;
	}
	.row-name strong {
		font-family: var(--font-display);
		font-size: 1.05rem;
	}
	.have {
		font-size: 0.8rem;
		font-weight: 800;
		color: var(--sage-deep);
	}
	.have.low {
		color: var(--pink-deep);
	}

	.stepper {
		display: grid;
		grid-template-columns: 2.1rem 1fr 2.1rem;
		gap: 0.3rem;
		align-items: center;
	}
	.stepper button {
		display: grid;
		place-items: center;
		height: 2.1rem;
		border: 0;
		border-radius: 50%;
		background: var(--honey-100);
		color: var(--brown);
		cursor: pointer;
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
		padding: 0.25em 0.1em;
		-moz-appearance: textfield;
		appearance: textfield;
	}
	.stepper input::-webkit-inner-spin-button,
	.stepper input::-webkit-outer-spin-button {
		-webkit-appearance: none;
	}
	.move .error-msg,
	.move .saved {
		margin: 0;
	}

	@media (max-width: 600px) {
		.long {
			display: none;
		}
		.short {
			display: inline;
		}
		.table-card {
			padding-inline: 0.6rem;
		}
		.overview th,
		.overview td {
			padding: 0.45rem 0.3rem;
		}
		.overview tbody th {
			white-space: normal;
			font-size: 0.95rem;
		}
		.overview tbody th .pill {
			display: table;
			margin: 0.15rem 0 0;
		}
		.overview td {
			font-size: 1rem;
		}
		.count-form td input {
			width: 3.6rem;
		}
		.count-form th,
		.count-form td {
			padding-inline: 0.25rem;
			white-space: normal;
		}
	}

	@media (max-width: 600px) {
		.long {
			display: none;
		}
		.short {
			display: inline;
		}
		.table-card {
			padding-inline: 0.6rem;
		}
		.overview th,
		.overview td {
			padding: 0.45rem 0.3rem;
		}
		.overview tbody th {
			white-space: normal;
			font-size: 0.95rem;
		}
		.overview tbody th .pill {
			display: table;
			margin: 0.15rem 0 0;
		}
		.overview td {
			font-size: 1rem;
		}
		.count-form td input {
			width: 3.6rem;
		}
		.count-form th,
		.count-form td {
			padding-inline: 0.25rem;
			white-space: normal;
		}
	}

	/* ---------- History ---------- */

	.history {
		margin-top: 2.5rem;
	}
	.history > h2 {
		margin-bottom: 1rem;
	}
	.history ol {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.75rem;
	}
	.event {
		display: grid;
		grid-template-columns: auto 1fr auto;
		gap: 0.9rem;
		align-items: start;
		padding: 0.9rem 1.1rem;
	}
	.ev-icon {
		display: grid;
		place-items: center;
		width: 2.4rem;
		height: 2.4rem;
		border-radius: 50%;
		background: var(--honey-50);
		color: var(--amber);
	}
	.event.delivery .ev-icon {
		background: var(--sage-50);
		color: var(--sage-deep);
	}
	.event.count .ev-icon {
		background: var(--lavender-50);
		color: var(--lavender-deep);
	}
	.ev-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}
	.ev-body ul {
		list-style: none;
		margin: 0.25rem 0 0;
		padding: 0;
	}
	.ev-note {
		margin: 0.3rem 0 0;
		font-style: italic;
		color: var(--brown-soft);
	}
	.icon-btn {
		display: grid;
		place-items: center;
		width: 2.2rem;
		height: 2.2rem;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--brown-soft);
		cursor: pointer;
	}
	.icon-btn:hover {
		background: var(--pink-50);
		color: var(--pink-deep);
	}
	.empty {
		display: grid;
		justify-items: center;
		text-align: center;
		gap: 0.4rem;
	}
	.empty p {
		margin: 0;
	}

</style>
