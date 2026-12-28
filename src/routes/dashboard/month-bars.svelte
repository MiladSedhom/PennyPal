<script lang="ts">
	import { formatMoney } from '#lib/utils/index.js'
	import type { CalendarDate } from '@internationalized/date'

	let {
		months,
		average,
		isSelected,
		onselect
	}: {
		months: { month: CalendarDate; amount: number; finished: boolean }[]
		/** Of the finished months. */
		average: number
		isSelected: (month: CalendarDate) => boolean
		onselect: (month: CalendarDate) => void
	} = $props()

	const BAR_AREA = 120

	const isCrowded = $derived(months.length > 6)
	const highest = $derived(Math.max(average, ...months.map((m) => m.amount), 1))
	const shortName = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' })
	const longName = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
	const short = (amount: number) =>
		new Intl.NumberFormat('en-US', {
			notation: isCrowded || amount >= 10_000 ? 'compact' : 'standard',
			maximumFractionDigits: !isCrowded && amount >= 10_000 ? 1 : 0
		}).format(amount)
</script>

<div class="relative grid auto-cols-fr grid-flow-col">
	{#each months as { month, amount, finished } (month.toString())}
		{@const selected = isSelected(month)}
		<button
			type="button"
			onclick={() => onselect(month)}
			aria-pressed={selected}
			aria-label="{longName.format(month.toDate('UTC'))}{finished ? '' : ' so far'}, {formatMoney(amount)}"
			class="group flex flex-col items-center rounded-lg"
		>
			<span class="flex flex-col items-center justify-end gap-1" style:height="{BAR_AREA + 20}px">
				<span
					class={[
						'relative z-10 bg-card tabular-nums',
						isCrowded ? 'text-[11px] sm:px-1 sm:text-xs' : 'px-1 text-xs',
						selected ? 'font-semibold text-foreground' : 'text-muted-foreground'
					]}
				>
					{short(amount)}
				</span>
				<span
					class={[
						'rounded-t transition-colors',
						isCrowded ? 'w-4 sm:w-6' : 'w-6',
						selected ? 'bg-chart' : 'bg-foreground/20 group-hover:bg-foreground/35'
					]}
					style:height="{(amount / highest) * BAR_AREA}px"
				></span>
			</span>
			<span class="w-full border-t border-border pt-1.5 text-xs text-muted-foreground">
				{shortName.format(month.toDate('UTC'))}
				{#if !finished}<span class="block text-[11px] text-faint">so far</span>{/if}
			</span>
		</button>
	{/each}
	<span
		aria-hidden="true"
		class="pointer-events-none absolute inset-x-0 border-t-[1.5px] border-dashed border-muted-foreground/60"
		style:top="{20 + BAR_AREA - (average / highest) * BAR_AREA}px"
	></span>
</div>
<p class="m-0 mt-3 flex items-center gap-2 text-[13px] text-muted-foreground">
	<span class="w-4 border-t-[1.5px] border-dashed border-muted-foreground"></span>
	Average of finished months: {formatMoney(average)}
</p>
