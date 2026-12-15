<script lang="ts">
	import { page } from '$app/state';
	import Bee from '#lib/components/Bee.svelte';
</script>

<div class="card oops">
	<Bee size={90} />
	<h1>Bzzt… {page.status}</h1>
	<p class="muted">{page.error?.message ?? 'Something went wrong.'}</p>
	<a class="btn" href="/">Back to the orders</a>
</div>

<style>
	.oops {
		display: grid;
		justify-items: center;
		gap: 0.6rem;
		text-align: center;
		padding: 3rem 1rem;
		max-width: 520px;
		margin: 2rem auto;
	}
</style>
