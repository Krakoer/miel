<script lang="ts">
	import { enhance } from '$app/forms';
	import OrderCard from '#lib/components/OrderCard.svelte';
	import Flower from '#lib/components/Flower.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { jars, money } from '#lib/format.ts';

	let { data, form } = $props();

	const client = $derived(data.client);
	const open = $derived(data.orders.filter((o) => !o.delivered_at || !o.paid_at));
	const closed = $derived(data.orders.filter((o) => o.delivered_at && o.paid_at));
	const owed = $derived(data.orders.filter((o) => !o.paid_at).reduce((s, o) => s + o.total_cents, 0));
	const toDeliver = $derived(
		data.orders.filter((o) => !o.delivered_at).reduce((s, o) => s + o.jars, 0)
	);
	const spent = $derived(data.orders.reduce((s, o) => s + o.total_cents, 0));
	const totalJars = $derived(data.orders.reduce((s, o) => s + o.jars, 0));

	let editing = $state(false);
	let showHistory = $state(false);
	const newOrderHref = $derived(
		`/orders/new?client=${encodeURIComponent(client.name)}&from=${encodeURIComponent(`/clients/${client.id}`)}`
	);
</script>

<svelte:head><title>{client.name} · Miel</title></svelte:head>

<a class="back" href="/clients"><Icon name="back" size={16} /> All clients</a>

<section class="profile card">
	<Flower class="deco" size={150} petal="#ffd1dc" petals={7} />
	<div class="who">
		{#if editing}
			<form
				method="POST"
				action="?/rename"
				class="rename"
				use:enhance={() =>
					async ({ result, update }) => {
						await update({ reset: false });
						if (result.type === 'success') editing = false;
					}}
			>
				<input name="name" value={client.name} aria-label="Name" required />
				<button class="btn small">Save</button>
				<button type="button" class="link-btn" onclick={() => (editing = false)}>Cancel</button>
			</form>
		{:else}
			<h1>
				{client.name}
				<button class="rename-btn" onclick={() => (editing = true)} aria-label="Rename">
					<Icon name="edit" size={16} />
				</button>
			</h1>
		{/if}
		{#if form?.error}<p class="error-msg">{form.error}</p>{/if}

		<div class="stats">
			<div class="stat pink">
				<span class="label">Owes you</span>
				<strong class="tabular">{money(owed)}</strong>
			</div>
			<div class="stat lavender">
				<span class="label">To deliver</span>
				<strong class="tabular">{jars(toDeliver)}</strong>
			</div>
			<div class="stat honey">
				<span class="label">All-time</span>
				<strong class="tabular">{money(spent)}</strong>
				<span class="sub">{jars(totalJars)}</span>
			</div>
		</div>
	</div>
	<a class="btn" href={newOrderHref}><Icon name="plus" /> New order for {client.name.split(' ')[0]}</a>
</section>

<h2 class="section">Open orders <span class="pill honey">{open.length}</span></h2>
{#if open.length}
	<div class="grid">
		{#each open as order (order.id)}
			<OrderCard {order} showClient={false} />
		{/each}
	</div>
{:else}
	<p class="calm"><Flower size={28} petal="#cfe8c1" /> Nothing pending with {client.name}. Sweet!</p>
{/if}

{#if closed.length}
	<h2 class="section">
		<button class="toggle" onclick={() => (showHistory = !showHistory)} aria-expanded={showHistory}>
			History <span class="pill sage">{closed.length}</span>
			<span class="chev" class:open={showHistory}>▸</span>
		</button>
	</h2>
	{#if showHistory}
		<div class="grid">
			{#each closed as order (order.id)}
				<OrderCard {order} showClient={false} />
			{/each}
		</div>
	{/if}
{/if}

{#if data.orders.length === 0}
	<form method="POST" action="?/delete" use:enhance class="remove">
		<button class="link-btn">Remove {client.name} from the hive</button>
	</form>
{/if}

<style>
	.back {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font-weight: 800;
		text-decoration: none;
		margin-bottom: 0.75rem;
	}
	.profile {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: end;
		gap: 1.5rem;
		padding: 1.75rem 2rem;
		overflow: hidden;
		background: linear-gradient(120deg, var(--paper) 55%, var(--pink-50));
	}
	.profile :global(.deco) {
		position: absolute;
		right: -40px;
		top: -50px;
		opacity: 0.55;
	}
	.profile > * {
		position: relative;
	}
	.who {
		display: grid;
		gap: 1rem;
	}
	h1 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	.rename-btn {
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		border: 0;
		border-radius: 50%;
		background: var(--honey-50);
		color: var(--brown-soft);
		cursor: pointer;
	}
	.rename-btn:hover {
		background: var(--honey-100);
	}
	.rename {
		display: flex;
		gap: 0.5rem;
		align-items: center;
	}
	.rename input {
		font-size: 1.3rem;
		font-weight: 700;
		max-width: 320px;
	}
	.error-msg {
		margin: 0;
	}
	.stats {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}
	.stat {
		display: grid;
		padding: 0.6rem 1.1rem;
		border-radius: 16px;
		min-width: 130px;
	}
	.stat.pink {
		background: var(--pink-50);
		color: var(--pink-deep);
	}
	.stat.lavender {
		background: var(--lavender-50);
		color: var(--lavender-deep);
	}
	.stat.honey {
		background: var(--honey-50);
		color: var(--amber);
	}
	.stat .label {
		font-size: 0.78rem;
		font-weight: 800;
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
	.stat strong {
		font-family: var(--font-display);
		font-size: 1.6rem;
		line-height: 1.2;
	}
	.stat .sub {
		font-size: 0.8rem;
		font-weight: 700;
	}

	.section {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin: 2.25rem 0 1rem;
	}
	.toggle {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		border: 0;
		background: none;
		padding: 0;
		font: inherit;
		color: inherit;
		cursor: pointer;
	}
	.chev {
		transition: transform 0.2s;
		color: var(--brown-soft);
	}
	.chev.open {
		transform: rotate(90deg);
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
		gap: 1.25rem;
		align-items: start;
	}
	.calm {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-weight: 700;
		color: var(--sage-deep);
	}
	.remove {
		margin-top: 3rem;
		text-align: center;
	}
</style>
