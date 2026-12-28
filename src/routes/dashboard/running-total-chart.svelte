<script lang="ts">
	import { daysBetween } from '#lib/spending.js'
	import { formatMoney } from '#lib/utils/index.js'
	import { endOfMonth, type CalendarDate } from '@internationalized/date'

	let {
		totals,
		totalsBefore,
		first,
		last,
		name,
		nameBefore
	}: {
		/** Running total per day, up to the last day that counts. */
		totals: number[]
		totalsBefore: number[]
		/** The first and last day shown, also when there are no totals for them yet. */
		first: CalendarDate
		last: CalendarDate
		name: string
		nameBefore: string
	} = $props()

	const HEIGHT = 200
	const PADDING = { top: 10, right: 8, bottom: 24, left: 44 }

	let width = $state(0)
	let pointedDay = $state<number | null>(null)

	const isOneMonth = $derived(endOfMonth(first).compare(last) === 0)
	const lastDay = $derived(Math.max(daysBetween(first, last), totalsBefore.length))
	const day = $derived(pointedDay ?? totals.length)

	const step = $derived.by(() => {
		const rough = Math.max(totals.at(-1) ?? 0, totalsBefore.at(-1) ?? 0, 1) / 3
		const power = 10 ** Math.floor(Math.log10(rough))
		return [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= rough) ?? rough
	})
	const top = $derived(Math.max(step, Math.ceil(Math.max(totals.at(-1) ?? 0, totalsBefore.at(-1) ?? 0) / step) * step))
	const ticks = $derived(Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step))
	const tickFormat = $derived(
		new Intl.NumberFormat('en-US', { notation: top >= 10_000 ? 'compact' : 'standard', maximumFractionDigits: 1 })
	)

	const dayAndMonth = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
	const shortMonth = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' })
	const nameOfDay = (d: number) => {
		if (isOneMonth) return `day ${d}`
		const date = first.add({ days: d - 1 })
		return dayAndMonth.format((date.compare(last) > 0 ? last : date).toDate('UTC'))
	}

	const dayLabels = $derived.by(() => {
		if (isOneMonth) return [1, 10, 20, lastDay].map((d) => ({ day: d, text: String(d) }))
		const months = (last.year - first.year) * 12 + last.month - first.month + 1
		const every = width < 480 && months > 6 ? 3 : 1
		return Array.from({ length: Math.ceil(months / every) }, (_, i) => {
			const month = first.add({ months: i * every })
			return { day: daysBetween(first, month), text: shortMonth.format(month.toDate('UTC')) }
		})
	})

	const x = (d: number) => PADDING.left + ((d - 1) / (lastDay - 1)) * (width - PADDING.left - PADDING.right)
	const y = (amount: number) => HEIGHT - PADDING.bottom - (amount / top) * (HEIGHT - PADDING.top - PADDING.bottom)
	const line = (values: number[]) => values.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i + 1)},${y(v)}`).join('')

	const valueText = $derived(
		[
			totals[day - 1] !== undefined && `${name} ${formatMoney(totals[day - 1])}`,
			totalsBefore[day - 1] !== undefined && `${nameBefore} ${formatMoney(totalsBefore[day - 1])}`
		]
			.filter(Boolean)
			.join(', ')
	)

	function point(e: PointerEvent & { currentTarget: HTMLElement }) {
		const plot = width - PADDING.left - PADDING.right
		const ratio = (e.clientX - e.currentTarget.getBoundingClientRect().left - PADDING.left) / plot
		pointedDay = Math.min(lastDay, Math.max(1, Math.round(ratio * (lastDay - 1)) + 1))
	}

	function moveWithKeys(e: KeyboardEvent) {
		const target = { ArrowLeft: day - 1, ArrowRight: day + 1, Home: 1, End: lastDay }[e.key]
		if (target === undefined) return
		e.preventDefault()
		pointedDay = Math.min(lastDay, Math.max(1, target))
	}
</script>

{#snippet key(label: string, amount: number | undefined, color: string)}
	<span class="flex items-center gap-2">
		<span class={['h-0.5 w-3.5 rounded-full', color]}></span>
		<span class="text-muted-foreground">{label}</span>
		<span class="font-semibold tabular-nums">{amount === undefined ? '—' : formatMoney(amount)}</span>
	</span>
{/snippet}

<div class="mb-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px]">
	<span class="caption w-[68px] whitespace-nowrap">By {nameOfDay(day)}</span>
	{@render key(name, totals[day - 1], 'bg-chart')}
	{#if totalsBefore.length > 0}
		{@render key(nameBefore, totalsBefore[day - 1], 'bg-faint')}
	{/if}
</div>

<div
	bind:clientWidth={width}
	role="slider"
	tabindex="0"
	aria-label="Total spent by day"
	aria-valuemin={1}
	aria-valuemax={lastDay}
	aria-valuenow={day}
	aria-valuetext="By {nameOfDay(day)}: {valueText}"
	class="touch-pan-y rounded-lg"
	onpointermove={point}
	onpointerdown={point}
	onpointerleave={() => (pointedDay = null)}
	onblur={() => (pointedDay = null)}
	onkeydown={moveWithKeys}
>
	<svg {width} height={HEIGHT} aria-hidden="true" class="block">
		{#each ticks as tick (tick)}
			<line x1={PADDING.left} x2={width - PADDING.right} y1={y(tick)} y2={y(tick)} class="stroke-border" />
			<text
				x={PADDING.left - 8}
				y={y(tick)}
				text-anchor="end"
				dominant-baseline="middle"
				class="fill-muted-foreground text-[11px] tabular-nums">{tickFormat.format(tick)}</text
			>
		{/each}
		{#each dayLabels as label (label.day)}
			<text x={x(label.day)} y={HEIGHT - 6} text-anchor="middle" class="fill-muted-foreground text-[11px] tabular-nums"
				>{label.text}</text
			>
		{/each}
		{#if pointedDay !== null}
			<line x1={x(day)} x2={x(day)} y1={PADDING.top} y2={HEIGHT - PADDING.bottom} class="stroke-faint" />
		{/if}
		<path
			d={line(totalsBefore)}
			class="fill-none stroke-faint stroke-2"
			stroke-linejoin="round"
			stroke-linecap="round"
		/>
		<path d={line(totals)} class="fill-none stroke-chart stroke-2" stroke-linejoin="round" stroke-linecap="round" />
		{#if totals[day - 1] !== undefined}
			<circle cx={x(day)} cy={y(totals[day - 1])} r="5" class="fill-chart stroke-card stroke-2" />
		{/if}
	</svg>
</div>
