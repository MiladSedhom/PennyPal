<script lang="ts">
	import { settled } from 'svelte'
	import { prefersReducedMotion } from 'svelte/motion'
	import {
		DateFormatter,
		endOfMonth,
		endOfWeek,
		getLocalTimeZone,
		isSameMonth,
		startOfMonth,
		startOfWeek,
		today,
		type CalendarDate
	} from '@internationalized/date'
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left'
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right'
	import RepeatIcon from '@lucide/svelte/icons/repeat'
	import TagChip from '#lib/components/pp/tag-chip.svelte'
	import { Button } from '#lib/components/ui/button/index.js'
	import { MAIN_CURRENCY } from '#lib/currencies.js'
	import { getPaymentAmounts, getPaymentsPage } from '#lib/remote/payments.remote.js'
	import { formatMoney } from '#lib/utils/index.js'
	import PaymentActions from './payment-actions.svelte'
	import { formatDayHeader, toIsoDay, type Row } from './payments-format'

	let {
		filters,
		activeFilters,
		...actions
	}: {
		filters: Parameters<typeof getPaymentAmounts>[0]
		activeFilters: number
		onedit: (row: Row) => void
		ondelete: (row: Row) => void
		onconfirm: (row: Row) => void
	} = $props()

	const LOCALE = 'en-US'
	const FIRST_SHOWN = 5
	const REVEAL_GAP = 16
	const SHADES = [
		{ from: 0, shade: 7, label: 'Under 300' },
		{ from: 300, shade: 16, label: '300 to 999' },
		{ from: 1000, shade: 30, label: '1,000 to 1,999' },
		{ from: 2000, shade: 45, label: '2,000 or more' }
	]

	const zone = getLocalTimeZone()
	const monthFormat = new DateFormatter(LOCALE, { month: 'long', year: 'numeric' })
	const weekdayFormat = new DateFormatter(LOCALE, { weekday: 'short' })
	const dayFormat = new DateFormatter(LOCALE, { dateStyle: 'long' })
	const compactFormat = new Intl.NumberFormat(LOCALE, { notation: 'compact', maximumFractionDigits: 1 })
	const amountFormat = new Intl.NumberFormat(LOCALE, {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
		trailingZeroDisplay: 'stripIfInteger'
	})

	let selected = $state(today(zone))
	let month = $state(startOfMonth(today(zone)))
	let showAll = $state(false)

	function daysOf(month: CalendarDate) {
		const list: CalendarDate[] = []
		const last = endOfWeek(endOfMonth(month), LOCALE)
		for (let day = startOfWeek(month, LOCALE); day.compare(last) <= 0; day = day.add({ days: 1 })) list.push(day)
		return list
	}

	const between = (from: CalendarDate, before: CalendarDate) => ({
		...filters,
		createdFrom: from.toDate(zone).toISOString(),
		createdBefore: before.toDate(zone).toISOString()
	})
	const monthArgs = $derived(between(month, month.add({ months: 1 })))
	const dayArgs = $derived({
		...between(selected, selected.add({ days: 1 })),
		page: 0,
		pageSize: 200,
		sort: 'date' as const,
		dir: 'desc' as const
	})

	const amounts = $derived(await getPaymentAmounts(monthArgs))
	const selectedDay = $derived(await getPaymentsPage(dayArgs))
	const sumOf = (payments: { amount: number }[]) => payments.reduce((sum, p) => sum + p.amount, 0)
	const byDay = $derived(
		new Map(
			Array.from(
				Map.groupBy(amounts, (p) => toIsoDay(p.createdAt)),
				([day, payments]) => [day, { count: payments.length, total: sumOf(payments) }]
			)
		)
	)
	const shownRows = $derived(showAll ? selectedDay.rows : selectedDay.rows.slice(0, FIRST_SHOWN))
	const hiddenRows = $derived(selectedDay.rows.slice(shownRows.length))

	const isMonthStale = $derived($state.eager(month) !== month)
	const isDayStale = $derived($state.eager(selected) !== selected)
	// The delay keeps fast responses from flickering.
	const fadeWhen = (stale: boolean) => ['transition-opacity', stale && 'opacity-40 delay-150']

	let panel = $state<HTMLElement>()

	const shadeOf = (total: number) => SHADES.findLast((step) => total >= step.from)?.shade ?? 0
	const countLabel = (count: number) => `${count} payment${count === 1 ? '' : 's'}`

	export function refresh() {
		getPaymentAmounts(monthArgs).refresh()
		getPaymentsPage(dayArgs).refresh()
	}

	function select(day: CalendarDate) {
		selected = day
		showAll = false
	}

	async function selectAndReveal(day: CalendarDate, cell: HTMLElement) {
		select(day)
		await settled()
		if (!panel || selected !== day) return

		const cellBox = cell.getBoundingClientRect()
		const panelBox = panel.getBoundingClientRect()
		const isBelowCalendar = panelBox.top > cellBox.bottom
		const hidden = panelBox.bottom + REVEAL_GAP - window.innerHeight
		const room = cellBox.top - REVEAL_GAP
		const distance = Math.min(hidden, room)
		if (isBelowCalendar && distance > 0) {
			window.scrollBy({ top: distance, behavior: prefersReducedMotion.current ? 'auto' : 'smooth' })
		}
	}

	function show(next: CalendarDate) {
		month = startOfMonth(next)
		select(isSameMonth(next, today(zone)) ? today(zone) : month)
	}
</script>

<div class="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
	<section aria-label="Calendar" class="overflow-hidden rounded-card border border-border bg-card">
		<div class="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3 md:px-6">
			<Button
				variant="outline"
				size="icon-sm"
				onclick={() => show(month.subtract({ months: 1 }))}
				class="rounded-full text-muted-foreground"
				aria-label="Previous month"
			>
				<ChevronLeftIcon />
			</Button>
			<Button
				variant="outline"
				size="icon-sm"
				onclick={() => show(month.add({ months: 1 }))}
				class="rounded-full text-muted-foreground"
				aria-label="Next month"
			>
				<ChevronRightIcon />
			</Button>
			<h2 class="ml-1 font-display text-[19px] font-semibold tracking-[-0.02em]" aria-live="polite">
				{monthFormat.format($state.eager(month).toDate(zone))}
			</h2>
			{#if !isSameMonth($state.eager(month), today(zone))}
				<Button
					variant="secondary"
					size="sm"
					onclick={() => show(today(zone))}
					class="rounded-full text-[12.5px] font-semibold"
				>
					Back to today
				</Button>
			{/if}
			<div class="ml-auto text-right">
				<div class="text-xs font-semibold text-muted-foreground">
					{activeFilters === 0
						? 'Total spent'
						: `Total spent · ${activeFilters} filter${activeFilters === 1 ? '' : 's'} on`}
				</div>
				<div class={['font-display text-[19px] leading-tight font-bold tabular-nums', fadeWhen(isMonthStale)]}>
					{formatMoney(sumOf(amounts))}
				</div>
			</div>
		</div>

		<div class="grid grid-cols-7">
			{#each daysOf(month).slice(0, 7) as day (day.toString())}
				<div class="border-b border-border px-1.5 py-2 text-xs font-semibold text-muted-foreground md:px-2.5">
					{weekdayFormat.format(day.toDate(zone))}
				</div>
			{/each}
			{#each daysOf($state.eager(month)) as day (day.toString())}
				{#if isSameMonth(day, $state.eager(month))}
					{@const spent = byDay.get(day.toString())}
					{@const isSelected = day.compare($state.eager(selected)) === 0}
					{@const isToday = day.compare(today(zone)) === 0}
					<button
						type="button"
						onclick={(event) => selectAndReveal(day, event.currentTarget)}
						aria-pressed={isSelected}
						aria-label="{dayFormat.format(day.toDate(zone))}, {spent
							? `${formatMoney(spent.total)}, ${countLabel(spent.count)}`
							: 'no payments'}"
						style:--shade="{spent ? shadeOf(spent.total) : 0}%"
						class="flex min-h-16 min-w-0 flex-col items-start border-r border-b border-border bg-[color-mix(in_oklab,var(--primary)_var(--shade),transparent)] px-1.5 text-left outline-offset-[-2px] active:bg-linear-to-b active:from-foreground/10 active:to-foreground/10 hover:inset-ring hover:inset-ring-chart aria-pressed:inset-ring-2 aria-pressed:inset-ring-chart md:min-h-24 md:px-2.5 [&:nth-child(7n)]:border-r-0"
					>
						<span class="flex h-7 items-center">
							<span
								class={[
									'text-xs font-semibold',
									(isSelected || isToday) && '-ml-1 inline-flex size-5.5 items-center justify-center rounded-full',
									isSelected ? 'bg-chart text-white' : isToday && 'bg-foreground text-background'
								]}
							>
								{day.day}
							</span>
						</span>
						{#if spent}
							<span class="mt-1.5 text-[12px] font-semibold tabular-nums md:hidden">
								{compactFormat.format(spent.total)}
							</span>
							<span class="mt-2 hidden max-w-full truncate text-base leading-5 font-semibold tabular-nums md:block">
								{amountFormat.format(spent.total)}
							</span>
							<span class="mt-0.5 hidden text-[11.5px] text-muted-foreground md:block dark:text-foreground/85"
								>{countLabel(spent.count)}</span
							>
						{/if}
					</button>
				{:else}
					<div class="border-r border-b border-border bg-muted/20 [&:nth-child(7n)]:border-r-0"></div>
				{/if}
			{/each}
		</div>

		<div
			class="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs font-semibold text-muted-foreground md:px-6"
		>
			<span>Amounts in {MAIN_CURRENCY}</span>
			<div class="flex items-center gap-1.5">
				<span>Daily spend: less</span>
				{#each SHADES as { from, shade, label } (from)}
					<span
						role="img"
						aria-label={label}
						title={label}
						style:--shade="{shade}%"
						class="size-4 rounded-[4px] border border-border bg-[color-mix(in_oklab,var(--primary)_var(--shade),transparent)]"
					></span>
				{/each}
				<span>more</span>
			</div>
		</div>
	</section>

	<aside bind:this={panel} aria-label="Selected day" class="overflow-hidden rounded-card border border-border bg-card">
		<div class="flex items-start justify-between gap-3 bg-muted px-4 py-3">
			<div>
				<h2 class="font-display text-base font-semibold tracking-[-0.02em]">
					{formatDayHeader($state.eager(selected).toString())}
				</h2>
				<div class={['text-xs font-semibold text-muted-foreground', fadeWhen(isDayStale)]}>
					{selectedDay.total === 0 ? 'No payments' : countLabel(selectedDay.total)}
				</div>
			</div>
			<div class={['font-display text-base font-bold whitespace-nowrap tabular-nums', fadeWhen(isDayStale)]}>
				{formatMoney(selectedDay.sum)}
			</div>
		</div>
		<ul class={fadeWhen(isDayStale)} aria-busy={isDayStale}>
			{#each shownRows as row (row.id)}
				<li class={['flex items-start gap-2 border-t border-border py-2.5 pr-2 pl-4', !row.confirmed && 'bg-warn/5']}>
					<div class="flex min-w-0 flex-1 flex-col items-start gap-1.5">
						<span class="flex max-w-full items-center gap-1.5 text-sm">
							{#if row.note}
								<span dir="auto" class="min-w-0 font-medium break-words">{row.note}</span>
							{:else}
								<span class="text-muted-foreground">No note</span>
							{/if}
							{#if row.recurringPaymentId}
								<RepeatIcon class="size-3 shrink-0 text-muted-foreground" aria-label="Created by a recurring payment" />
							{/if}
						</span>
						{#if row.tags.length > 0}
							<span class="flex flex-wrap gap-1.5">
								{#each row.tags as tag (tag.id)}
									<TagChip name={tag.name} color={tag.color} icon={tag.icon} size="sm" />
								{/each}
							</span>
						{/if}
					</div>
					<span class="flex flex-col items-end text-sm font-semibold whitespace-nowrap tabular-nums">
						{formatMoney(row.amount)}
						{#if row.foreign}
							<span class="text-xs font-normal text-muted-foreground">
								{formatMoney(row.foreign.amount, row.foreign.currency)}
							</span>
						{/if}
					</span>
					<div class="-mt-1.5"><PaymentActions {row} {...actions} /></div>
				</li>
			{/each}
		</ul>
		{#if hiddenRows.length > 0}
			<Button
				variant="ghost"
				onclick={() => (showAll = true)}
				class="h-10 w-full justify-between rounded-none active:bg-foreground/10 motion-safe:active:not-aria-[haspopup]:scale-100 border-t border-border px-4 text-[12.5px] font-semibold text-muted-foreground outline-offset-[-2px]"
			>
				<span>Show {hiddenRows.length} more</span>
				<span class="tabular-nums">{formatMoney(sumOf(hiddenRows))}</span>
			</Button>
		{/if}
	</aside>
</div>
