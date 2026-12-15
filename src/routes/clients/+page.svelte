<script lang="ts">
	import { enhance } from '$app/forms';
	import Flower from '#lib/components/Flower.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { jars, money } from '#lib/format.ts';

	let { data, form } = $props();
	let search = $state('');

	const shown = $derived(
		data.clients.filter((c) => c.name.toLowerCase().includes(search.trim().toLowerCase()))
	);
	const petals = ['#ffd1dc', '#d9ccf5', '#fff0b8', '#cfe8c1', '#ffd9b8'];
	const initials = (name: string) =>
		name
			.split(/\s+/)
			.map((w) => w[0])
			.slice(0, 2)
			.join('')
			.toUpperCase();
</script>

<svelte:head><title>Clients · Miel</title></svelte:head>

<section class="hero">
	<div>
		<h1>The hive</h1>
		<p class="muted">Everyone who loves your honey, with what's still to hand out or collect.</p>
	</div>
	<div class="tools">
		<label class="search">
			<span class="visually-hidden">Search clients</span>
			<Icon name="search" />
			<input type="search" placeholder="Find a colleague…" bind:value={search} />
		</label>
		<form method="POST" action="?/add" use:enhance class="add">
			<input name="name" placeholder="New colleague" aria-label="New colleague name" required />
			<button class="btn small"><Icon name="plus" size={16} /> Add</button>
		</form>
		{#if form?.error}<p class="error-msg">{form.error}</p>{/if}
	</div>
</section>

{#if shown.length}
	<ul class="grid">
		{#each shown as c, i (c.id)}
			{@const settled = c.owed_cents === 0 && c.jars_to_deliver === 0}
			<li>
				<a class="card client" class:settled href="/clients/{c.id}">
					<span class="avatar">
						<Flower size={64} petal={petals[i % petals.length]} heart="#ffe08a" />
						<span class="ini">{initials(c.name)}</span>
					</span>
					<span class="body">
						<strong class="name">{c.name}</strong>
						<span class="muted small">
							{c.order_count} order{c.order_count === 1 ? '' : 's'} · {money(c.spent_cents)} in total
						</span>
						<span class="pills">
							{#if c.jars_to_deliver > 0}
								<span class="pill lavender">{jars(c.jars_to_deliver)} to deliver</span>
							{/if}
							{#if c.owed_cents > 0}
								<span class="pill pink">owes {money(c.owed_cents)}</span>
							{/if}
							{#if settled && c.order_count > 0}
								<span class="pill sage">All settled ✿</span>
							{/if}
						</span>
					</span>
				</a>
			</li>
		{/each}
	</ul>
{:else}
	<div class="card empty">
		<Flower size={64} petal="#ffd1dc" />
		<p class="muted">
			{data.clients.length ? 'Nobody by that name.' : 'No clients yet. They appear here with their first order.'}
		</p>
	</div>
{/if}

<style>
	.hero {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: end;
		gap: 1rem 2rem;
		margin-bottom: 1.75rem;
	}
	.hero p {
		margin: 0.4rem 0 0;
	}
	.tools {
		display: grid;
		gap: 0.6rem;
		width: min(100%, 340px);
	}
	.search {
		position: relative;
		display: flex;
		align-items: center;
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
	.add {
		display: flex;
		gap: 0.5rem;
	}
	.add input {
		border-radius: 999px;
		padding-block: 0.35em;
	}
	.error-msg {
		margin: 0;
	}

	.grid {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
		gap: 1rem;
	}
	.client {
		display: flex;
		gap: 1rem;
		align-items: center;
		text-decoration: none;
		color: inherit;
		height: 100%;
		border-left: 6px solid var(--honey);
		transition: transform 0.15s;
	}
	.client:hover {
		transform: translateY(-2px) rotate(-0.4deg);
	}
	.client.settled {
		border-left-color: var(--sage);
	}
	.avatar {
		position: relative;
		display: grid;
		place-items: center;
		flex: none;
	}
	.ini {
		position: absolute;
		font-weight: 900;
		font-size: 0.85rem;
		color: var(--brown);
	}
	.body {
		display: grid;
		gap: 0.2rem;
		min-width: 0;
	}
	.name {
		font-family: var(--font-display);
		font-size: 1.25rem;
	}
	.small {
		font-size: 0.85rem;
		font-weight: 600;
	}
	.pills {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		margin-top: 0.2rem;
	}
	.empty {
		display: grid;
		justify-items: center;
		text-align: center;
		padding: 3rem 1rem;
	}
</style>
