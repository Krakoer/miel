<script lang="ts">
	let { size = 44, class: klass = '' }: { size?: number; class?: string } = $props();
</script>

<svg class="bee {klass}" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
	<g class="wings">
		<ellipse cx="26" cy="20" rx="10" ry="13" fill="#e9f4ff" stroke="#9cc3e6" stroke-width="2" transform="rotate(-25 26 20)" />
		<ellipse cx="38" cy="19" rx="9" ry="12" fill="#e9f4ff" stroke="#9cc3e6" stroke-width="2" transform="rotate(20 38 19)" />
	</g>
	<ellipse cx="32" cy="38" rx="18" ry="14" fill="#f6b42c" stroke="#4a2c12" stroke-width="2.5" />
	<path d="M24 25.5c-2 7-2 18 0 25M33 24c-2 8-2 20 0 28" stroke="#4a2c12" stroke-width="5" fill="none" />
	<path d="M50 38l7 1-7 2z" fill="#4a2c12" />
	<circle cx="17" cy="36" r="7.5" fill="#4a2c12" />
	<circle cx="15" cy="34" r="2" fill="white" />
	<path d="M14 29c-3-5-6-6-8-6M19 29c0-5-1-8-3-9" stroke="#4a2c12" stroke-width="2" fill="none" stroke-linecap="round" />
</svg>

<style>
	.wings {
		transform-origin: 32px 28px;
		animation: flutter 0.18s ease-in-out infinite alternate;
	}
	@keyframes flutter {
		to {
			transform: scaleY(0.75);
		}
	}
</style>
