<script lang="ts">
	import { enhance } from '$app/forms';
	import OrderForm from '#lib/components/OrderForm.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { PAYMENT_METHODS } from '#lib/types.ts';
	import { day } from '#lib/format.ts';

	let { data, form } = $props();
	const order = $derived(data.order);
	let confirming = $state(false);

	const keep = () => async ({ update }: { update: (o?: { reset?: boolean }) => Promise<void> }) =>
		update({ reset: false });
</script>

<svelte:head><title>Order #{order.id} · Miel</title></svelte:head>

<a class="back" href={data.returnTo}><Icon name="back" size={16} /> Back</a>

<div class="head">
	<h1>Order #{order.id}</h1>

	<div class="status card">
		<form method="POST" action="?/{order.delivered_at ? 'undeliver' : 'deliver'}" use:enhance={keep}>
			{#if order.delivered_at}
				<span class="pill sage">Delivered {day(order.delivered_at)}</span>
				<button class="link-btn">undo</button>
			{:else}
				<span class="pill lavender">Not delivered yet</span>
				<button class="btn small lavender"><Icon name="truck" size={16} /> Mark delivered</button>
			{/if}
		</form>
		{#if order.paid_at}
			<form method="POST" action="?/unpay" use:enhance={keep}>
				<span class="pill honey">
					Paid · {PAYMENT_METHODS[order.payment_method ?? 'cash']} · {day(order.paid_at)}
				</span>
				<button class="link-btn">undo</button>
			</form>
		{:else}
			<form method="POST" action="?/pay" use:enhance={keep}>
				<span class="pill pink">Unpaid</span>
				{#each Object.entries(PAYMENT_METHODS) as [key, label]}
					<button class="btn small pink" name="method" value={key}>{label}</button>
				{/each}
			</form>
		{/if}
	</div>
</div>

<OrderForm
	products={data.products}
	clientNames={data.clientNames}
	{order}
	returnTo={data.returnTo}
	error={form?.error}
/>

<form method="POST" action="?/delete" class="danger-zone" use:enhance>
	<input type="hidden" name="return_to" value={data.returnTo} />
	{#if confirming}
		<span>Delete this order? Its jars go back on the shelf.</span>
		<button class="btn small danger"><Icon name="trash" size={15} /> Yes, delete</button>
		<button type="button" class="link-btn" onclick={() => (confirming = false)}>Keep it</button>
	{:else}
		<button type="button" class="link-btn" onclick={() => (confirming = true)}>Delete this order…</button>
	{/if}
</form>

<style>
	.back {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font-weight: 800;
		text-decoration: none;
		margin-bottom: 0.5rem;
	}
	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 1.5rem;
	}
	.status {
		display: grid;
		gap: 0.5rem;
		padding: 0.8rem 1.1rem;
	}
	.status form {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem;
	}
	.danger-zone {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
		margin-top: 2.5rem;
		color: var(--pink-deep);
		font-weight: 700;
	}
	.danger-zone .link-btn {
		color: var(--pink-deep);
	}
</style>
