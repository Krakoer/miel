<script lang="ts">
	const paths = {
		check: 'M5 12.5l4.5 4.5L19 7.5',
		coin: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 9.5h4.5a2 2 0 0 1 0 4H9.5M10 7.5v9',
		truck: 'M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM17 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
		undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
		plus: 'M12 5v14M5 12h14',
		minus: 'M5 12h14',
		edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
		jar: 'M8 3h8v3H8zM7 6h10a2 2 0 0 1 2 2v10a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V8a2 2 0 0 1 2-2zM5 12h14',
		user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
		search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
		trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
		back: 'M15 5l-7 7 7 7',
		archive: 'M3 4h18v4H3zM5 8v12h14V8M10 12h4',
		home: 'M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5h4v5',
		office: 'M4 8h16v12H4zM9 8V5h6v3M4 13h16',
		hive: 'M12 3l7 4v8l-7 4-7-4V7zM5 11h14M7 15h10M12 19v2',
		clipboard: 'M8 4h8v3H8zM6 5.5H5v15h14v-15h-1M9 12l2 2 4-4',
		arrow: 'M5 12h14M13 6l6 6-6 6'
	} as const;

	let { name, size = 18 }: { name: keyof typeof paths; size?: number } = $props();
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="2.4"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"><path d={paths[name]} /></svg
>
