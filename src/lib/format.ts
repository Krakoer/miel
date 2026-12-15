const euro = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' });

export const money = (cents: number) => euro.format(cents / 100);

export function day(iso: string | null) {
	if (!iso) return '';
	const d = new Date(iso + 'T12:00:00');
	return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export const jars = (n: number) => `${n} jar${n === 1 ? '' : 's'}`;

export const productLabel = (name: string, size: string) => (size ? `${name} · ${size}` : name);

/** "12.50" or "12,50" → 1250 cents. */
export function parseEuros(raw: FormDataEntryValue | null): number | null {
	const n = Number(String(raw ?? '').trim().replace(',', '.'));
	return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
}
