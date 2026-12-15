<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import Flower from '#lib/components/Flower.svelte';
	import Bee from '#lib/components/Bee.svelte';
	import Icon from '#lib/components/Icon.svelte';

	let { children } = $props();

	const nav = [
		{ href: '/', label: 'Orders' },
		{ href: '/clients', label: 'Clients' },
		{ href: '/stock', label: 'Stock' },
		{ href: '/products', label: 'Honey shelf' }
	];

	const isActive = (href: string) =>
		href === '/'
			? page.url.pathname === '/' || page.url.pathname.startsWith('/orders')
			: page.url.pathname.startsWith(href);
</script>

<svelte:head>
	<title>Miel · honey orders</title>
</svelte:head>

<!-- decorative meadow in the corners -->
<div class="meadow" aria-hidden="true">
	<Flower class="f f1" size={120} petal="#ffd1dc" petals={7} />
	<Flower class="f f2" size={70} petal="#d9ccf5" heart="#ffcf5a" />
	<Flower class="f f3" size={90} petal="#fff4c7" heart="#f6b42c" petals={8} />
	<Flower class="f f4" size={56} petal="#ffd1dc" />
	<Flower class="f f5" size={110} petal="#d9ccf5" heart="#ffcf5a" petals={5} />
</div>

<header class="top">
	<div class="inner">
		<a class="brand" href="/">
			<span class="logo">
				<svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
					<path
						d="M32 4 56 18v28L32 60 8 46V18z"
						fill="#f6b42c"
						stroke="#b66a10"
						stroke-width="3.5"
						stroke-linejoin="round"
					/>
					<path d="M32 13 48 22v20L32 51 16 42V22z" fill="#ffd56b" />
					<path
						d="M22 28c4 3 16 3 20 0M22 36c4 3 16 3 20 0"
						stroke="#b66a10"
						stroke-width="3"
						fill="none"
						stroke-linecap="round"
					/>
				</svg>
				<span class="bee-wrap"><Bee size={34} /></span>
			</span>
			<span class="brand-text">
				<span class="name">Miel</span>
				<span class="tag">sweet little order book</span>
			</span>
		</a>

		<nav aria-label="Main">
			{#each nav as item}
				<a href={item.href} class="chip" aria-current={isActive(item.href) ? 'page' : undefined}>
					{item.label}
				</a>
			{/each}
		</nav>

		<a class="btn new" href="/orders/new"><Icon name="plus" /> New order</a>
	</div>
</header>

<main>
	{@render children()}
</main>

<footer>
	<Flower size={18} petal="#f58fa8" /> made with honey &amp; love <Flower size={18} petal="#a68bdc" />
</footer>

<style>
	.meadow {
		position: fixed;
		inset: 0;
		pointer-events: none;
		z-index: 0;
		overflow: hidden;
	}
	.meadow :global(.f) {
		position: absolute;
		opacity: 0.75;
		animation: sway 7s ease-in-out infinite alternate;
	}
	.meadow :global(.f1) {
		left: -40px;
		bottom: -36px;
	}
	.meadow :global(.f2) {
		left: 70px;
		bottom: 40px;
		animation-delay: -2s;
	}
	.meadow :global(.f3) {
		right: -30px;
		bottom: 60px;
		animation-delay: -4s;
	}
	.meadow :global(.f4) {
		right: 90px;
		bottom: -14px;
		animation-delay: -1s;
	}
	.meadow :global(.f5) {
		right: -44px;
		top: 130px;
		opacity: 0.45;
		animation-delay: -3s;
	}
	@keyframes sway {
		from {
			transform: rotate(-8deg);
		}
		to {
			transform: rotate(10deg);
		}
	}

	.top {
		position: sticky;
		top: 0;
		z-index: 10;
		background: rgba(255, 248, 233, 0.82);
		backdrop-filter: blur(10px);
		border-bottom: 2px dashed var(--honey-100);
	}
	.inner {
		max-width: 1100px;
		margin: 0 auto;
		padding: 0.75rem 1.25rem;
		display: flex;
		align-items: center;
		gap: 1.25rem;
		flex-wrap: wrap;
	}
	.brand {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		text-decoration: none;
		color: var(--brown);
		margin-right: auto;
	}
	.logo {
		position: relative;
		display: grid;
	}
	.bee-wrap {
		position: absolute;
		top: -12px;
		right: -22px;
		animation: buzz 3.2s ease-in-out infinite;
	}
	@keyframes buzz {
		0%,
		100% {
			transform: translate(0, 0) rotate(-6deg);
		}
		25% {
			transform: translate(4px, -4px) rotate(4deg);
		}
		50% {
			transform: translate(-2px, -7px) rotate(-2deg);
		}
		75% {
			transform: translate(3px, -2px) rotate(6deg);
		}
	}
	.brand-text {
		display: grid;
		line-height: 1;
		padding-left: 0.6rem;
	}
	.name {
		font-family: var(--font-display);
		font-variation-settings:
			'SOFT' 100,
			'WONK' 1;
		font-weight: 800;
		font-size: 2rem;
		font-style: italic;
		color: var(--amber);
	}
	.tag {
		font-size: 0.78rem;
		font-weight: 700;
		color: var(--brown-soft);
		letter-spacing: 0.04em;
	}

	nav {
		display: flex;
		gap: 0.35rem;
		background: var(--paper);
		padding: 0.3rem;
		border-radius: 999px;
		box-shadow: var(--shadow-sm);
	}
	.chip {
		padding: 0.45em 1em;
		border-radius: 999px;
		text-decoration: none;
		font-weight: 800;
		color: var(--brown-soft);
		transition: background 0.15s;
	}
	.chip:hover {
		background: var(--honey-50);
		color: var(--brown);
	}
	.chip[aria-current='page'] {
		background: var(--honey-100);
		color: var(--brown);
	}

	main {
		position: relative;
		z-index: 1;
		max-width: 1100px;
		margin: 0 auto;
		padding: 2rem 1.25rem 4rem;
	}

	footer {
		position: relative;
		z-index: 1;
		display: flex;
		justify-content: center;
		align-items: center;
		gap: 0.5rem;
		padding: 1rem 0 2rem;
		font-size: 0.85rem;
		font-weight: 700;
		color: var(--brown-soft);
	}

	@media (max-width: 720px) {
		.top {
			position: static;
		}
		.inner {
			gap: 0.75rem;
		}
		nav {
			order: 3;
			width: 100%;
			justify-content: space-between;
		}
		.chip {
			flex: 1 1 auto;
			text-align: center;
			white-space: nowrap;
			padding-inline: 0.4em;
			font-size: 0.92rem;
		}
	}
</style>
