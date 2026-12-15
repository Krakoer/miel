<script lang="ts">
	import OrderForm from '#lib/components/OrderForm.svelte';
	import Icon from '#lib/components/Icon.svelte';

	let { data, form } = $props();
</script>

<svelte:head><title>New order · Miel</title></svelte:head>

<a class="back" href={data.returnTo}><Icon name="back" size={16} /> Back</a>
<h1>A new order <span class="sparkle">✿</span></h1>
<p class="muted intro">Pick the jars; they count as promised until you deliver them.</p>

<OrderForm
	products={data.products}
	clientNames={data.clientNames}
	presetClient={data.presetClient}
	returnTo={data.returnTo}
	error={form?.error}
/>

<style>
	.back {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font-weight: 800;
		text-decoration: none;
		margin-bottom: 0.5rem;
	}
	.sparkle {
		color: var(--pink);
	}
	.intro {
		margin: 0.3rem 0 1.5rem;
	}
</style>
