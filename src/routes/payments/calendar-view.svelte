<script lang="ts">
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
	import { getPaymentAmounts, getPaymentsPage } from '#lib/remote/payments.remote.js'
	import { Button } from '#lib/components/ui/button/index.js'
	import { formatMoney } from '#lib/utils/index.js'
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left'
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right'
	import PaymentListItem from './payment-list-item.svelte'
	import { formatDayHeader, toIsoDay, type Row } from './payments-format'

	let {
		filters,
		...actions
	}: {
		filters: Parameters<typeof getPaymentAmounts>[0]
		onedit: (row: Row) => void
		ondelete: (row: Row) => void
		onconfirm: (row: Row) => void
	} = $props()

	const LOCALE = 'en-US'
	const zone = getLocalTimeZone()
	const monthFormat = new DateFormatter(LOCALE, { month: 'long', year: 'numeric' })
	const weekdayFormat = new DateFormatter(LOCALE, { weekday: 'short' })
	const dayFormat = new DateFormatter(LOCALE, { dateStyle: 'long' })
	const compactFormat = new Intl.NumberFormat(LOCALE, { notation: 'compact', maximumFractionDigits: 1 })

	let selected = $state(today(zone))
	let month = $state(startOfMonth(today(zone)))

	const days = $derived.by(() => {
		const list: CalendarDate[] = []
		const last = endOfWeek(endOfMonth(month), LOCALE)
		for (let day = startOfWeek(month, LOCALE); day.compare(last) <= 0; day = day.add({ days: 1 })) list.push(day)
		return list
	})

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
	const monthTotal = $derived(amounts.reduce((sum, p) => sum + p.amount, 0))
	const byDay = $derived(Map.groupBy(amounts, (p) => toIsoDay(p.createdAt)))

	export function refresh() {
		getPaymentAmounts(monthArgs).refresh()
		getPaymentsPage(dayArgs).refresh()
	}

	function show(next: CalendarDate) {
		month = startOfMonth(next)
		selected = isSameMonth(next, today(zone)) ? today(zone) : month
	}
</script>

<div class="overflow-hidden rounded-card border border-border bg-card">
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
		<h2 class="m-0 ml-1 font-display text-[19px] font-semibold tracking-[-0.02em]" aria-live="polite">
			{monthFormat.format(month.toDate(zone))}
		</h2>
		{#if !isSameMonth(month, today(zone))}
			<Button variant="ghost" size="sm" onclick={() => show(today(zone))} class="rounded-full">Today</Button>
		{/if}
		<span class="ml-auto font-display text-[19px] font-bold tabular-nums">{formatMoney(monthTotal)}</span>
	</div>

	<div class="grid grid-cols-7">
		{#each days.slice(0, 7) as day (day.toString())}
			<div class="border-b border-border py-2 text-center text-xs font-semibold text-faint">
				{weekdayFormat.format(day.toDate(zone))}
			</div>
		{/each}
		{#each days as day (day.toString())}
			{#if isSameMonth(day, month)}
				{@const payments = byDay.get(day.toString()) ?? []}
				{@const total = payments.reduce((sum, p) => sum + p.amount, 0)}
				<button
					type="button"
					onclick={() => (selected = day)}
					aria-pressed={day.compare(selected) === 0}
					aria-label="{dayFormat.format(day.toDate(zone))}, {payments.length === 0
						? 'no payments'
						: formatMoney(total)}"
					class="flex min-h-16 min-w-0 flex-col items-start gap-1 border-r border-b border-border p-1.5 text-left outline-offset-[-2px] hover:bg-muted/60 aria-pressed:bg-muted md:min-h-24 md:p-2.5 [&:nth-child(7n)]:border-r-0"
				>
					<span
						class={[
							'inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold',
							day.compare(today(zone)) === 0 ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'
						]}
					>
						{day.day}
					</span>
					{#if payments.length > 0}
						<span class="text-[12px] font-semibold tabular-nums md:hidden">{compactFormat.format(total)}</span>
						<span class="hidden truncate text-[13.5px] font-semibold tabular-nums md:block">{formatMoney(total)}</span>
						<span class="hidden text-[11.5px] text-faint md:block">
							{payments.length} payment{payments.length === 1 ? '' : 's'}
						</span>
					{/if}
				</button>
			{:else}
				<div class="border-r border-b border-border bg-muted/20 [&:nth-child(7n)]:border-r-0"></div>
			{/if}
		{/each}
	</div>

	<div class="flex items-center justify-between gap-3 border-b border-border bg-muted px-4 py-2.5 md:px-6">
		<span class="caption font-bold! text-foreground!">{formatDayHeader(selected.toString())}</span>
		<span class="caption text-foreground!">{formatMoney(selectedDay.sum)}</span>
	</div>
	<ul class="md:px-2">
		{#each selectedDay.rows as row (row.id)}
			<PaymentListItem {row} {...actions} />
		{:else}
			<li class="px-4 py-8 text-center text-sm text-faint">No payments on this day.</li>
		{/each}
	</ul>
</div>
