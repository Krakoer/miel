<script lang="ts">
	let {
		size = 40,
		petal = '#f58fa8',
		heart = '#f6b42c',
		petals = 6,
		class: klass = '',
		style = ''
	}: {
		size?: number;
		petal?: string;
		heart?: string;
		petals?: number;
		class?: string;
		style?: string;
	} = $props();
</script>

<svg
	class={klass}
	{style}
	width={size}
	height={size}
	viewBox="-50 -50 100 100"
	aria-hidden="true"
>
	{#each { length: petals } as _, i}
		<ellipse
			rx="15"
			ry="27"
			cy="-24"
			fill={petal}
			stroke="rgba(74,44,18,.18)"
			stroke-width="2"
			transform="rotate({(360 / petals) * i})"
		/>
	{/each}
	<circle r="15" fill={heart} stroke="rgba(74,44,18,.25)" stroke-width="2" />
	<circle r="5" cx="-4" cy="-4" fill="rgba(255,255,255,.45)" />
</svg>
