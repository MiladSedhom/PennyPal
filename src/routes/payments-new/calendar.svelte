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
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left'
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right'
	import RepeatIcon from '@lucide/svelte/icons/repeat'
	import { Button } from '#lib/components/ui/button/index.js'
	import { MAIN_CURRENCY } from '#lib/currencies.js'
	import { getPaymentAmounts, getPaymentsPage } from '#lib/remote/payments.remote.js'
	import { getSwatch } from '#lib/tag-meta.js'
	import { formatMoney } from '#lib/utils/index.js'
	import PaymentActions from '../payments/payment-actions.svelte'
	import { formatDayHeader, toIsoDay, type Row } from '../payments/payments-format'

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
	const HEAT = [
		{ from: 0, color: 'var(--heat-1)', label: 'Under 300' },
		{ from: 300, color: 'var(--heat-2)', label: '300 to 999' },
		{ from: 1000, color: 'var(--heat-3)', label: '1,000 to 1,999' },
		{ from: 2000, color: 'var(--heat-4)', label: '2,000 or more' }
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

	const heatOf = (total: number) => HEAT.findLast((step) => total >= step.from)?.color
	const countLabel = (count: number) => `${count} payment${count === 1 ? '' : 's'}`

	export function refresh() {
		getPaymentAmounts(monthArgs).refresh()
		getPaymentsPage(dayArgs).refresh()
	}

	function select(day: CalendarDate) {
		selected = day
		showAll = false
	}

	function show(next: CalendarDate) {
		month = startOfMonth(next)
		select(isSameMonth(next, today(zone)) ? today(zone) : month)
	}
</script>

<div class="flex flex-wrap items-start gap-6">
	<section
		aria-label="Calendar"
		class="min-w-0 flex-[999_1_640px] overflow-hidden rounded-card border border-border bg-background max-md:basis-full"
	>
		<div class="flex flex-wrap items-center gap-3 px-4 py-3.5 md:px-5">
			<div class="flex gap-1.5">
				<Button
					variant="outline"
					onclick={() => show(month.subtract({ months: 1 }))}
					class="size-11 rounded-full border-input shadow-none"
					aria-label="Previous month"
				>
					<ChevronLeftIcon class="size-4.5" />
				</Button>
				<Button
					variant="outline"
					onclick={() => show(month.add({ months: 1 }))}
					class="size-11 rounded-full border-input shadow-none"
					aria-label="Next month"
				>
					<ChevronRightIcon class="size-4.5" />
				</Button>
			</div>
			<h2 class="mx-1 text-xl font-semibold tracking-[-0.01em]" aria-live="polite">
				{monthFormat.format(month.toDate(zone))}
			</h2>
			{#if !isSameMonth(month, today(zone))}
				<Button
					variant="outline"
					onclick={() => show(today(zone))}
					class="rounded-[10px] border-input px-3.5 shadow-none"
				>
					Back to today
				</Button>
			{/if}
			<div class="ml-auto text-right">
				<div class="text-xs text-faint">
					{activeFilters === 0
						? 'Total spent'
						: `Total spent · ${activeFilters} filter${activeFilters === 1 ? '' : 's'} on`}
				</div>
				<div class="text-xl font-semibold tabular-nums">{formatMoney(sumOf(amounts))}</div>
			</div>
		</div>

		<div class="grid grid-cols-7 border-t border-border text-xs font-medium text-faint">
			{#each days.slice(0, 7) as day (day.toString())}
				<span class="px-1.5 py-[9px] md:px-3">{weekdayFormat.format(day.toDate(zone))}</span>
			{/each}
		</div>
		<div class="grid grid-cols-7 gap-px border-t border-border bg-border">
			{#each days as day (day.toString())}
				{#if isSameMonth(day, month)}
					{@const spent = byDay.get(day.toString())}
					{@const isSelected = day.compare(selected) === 0}
					<button
						type="button"
						onclick={() => select(day)}
						aria-pressed={isSelected}
						aria-current={day.compare(today(zone)) === 0 ? 'date' : undefined}
						aria-label="{dayFormat.format(day.toDate(zone))}, {spent
							? `${formatMoney(spent.total)}, ${countLabel(spent.count)}`
							: 'no payments'}"
						style:background-color={spent ? heatOf(spent.total) : 'var(--background)'}
						class="group flex min-h-17 min-w-0 flex-col items-start gap-0.5 px-1.5 py-2 text-left -outline-offset-2 hover:inset-ring hover:inset-ring-primary aria-pressed:inset-ring-2 aria-pressed:inset-ring-primary md:min-h-26 md:px-3 md:py-2.5"
					>
						<span
							class={[
								'mb-1 inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[13px] font-semibold group-aria-[current=date]:inset-ring-[1.5px] group-aria-[current=date]:inset-ring-primary md:mb-2.5 md:-ml-1.5',
								isSelected ? 'bg-primary text-primary-foreground' : !spent && 'text-faint'
							]}
						>
							{day.day}
						</span>
						{#if spent}
							<span class="text-xs font-semibold tabular-nums md:hidden">{compactFormat.format(spent.total)}</span>
							<span class="max-w-full truncate text-[17px] leading-tight font-semibold tabular-nums max-md:hidden">
								{amountFormat.format(spent.total)}
							</span>
							<span class="text-xs text-muted-foreground max-md:hidden dark:text-foreground/85"
								>{countLabel(spent.count)}</span
							>
						{/if}
					</button>
				{:else}
					<div class="bg-(--panel)"></div>
				{/if}
			{/each}
		</div>

		<div
			class="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-faint md:px-5"
		>
			<span>Amounts in {MAIN_CURRENCY}</span>
			<div class="flex items-center gap-1.5">
				<span class="mr-0.5">Daily spend: less</span>
				{#each HEAT as { from, color, label } (from)}
					<span
						role="img"
						aria-label={label}
						title={label}
						style:background-color={color}
						class="size-4 rounded-[4px] inset-ring inset-ring-input"
					></span>
				{/each}
				<span class="ml-0.5">more</span>
			</div>
		</div>
	</section>

	<aside
		aria-label="Selected day"
		class="min-w-0 flex-[1_1_340px] overflow-hidden rounded-card border border-border bg-background max-md:basis-full"
	>
		<div class="flex items-start justify-between gap-3 bg-(--panel) px-5 py-[18px]">
			<div>
				<h2 class="text-lg leading-snug font-semibold">{formatDayHeader(selected.toString())}</h2>
				<div class="mt-1 text-[13px] text-faint">
					{selectedDay.total === 0 ? 'No payments' : countLabel(selectedDay.total)}
				</div>
			</div>
			<div class="text-lg leading-snug font-semibold whitespace-nowrap tabular-nums">
				{formatMoney(selectedDay.sum)}
			</div>
		</div>
		<ul>
			{#each shownRows as row (row.id)}
				<li class={['flex items-start gap-2 border-t border-border py-3.5 pr-2 pl-5', !row.confirmed && 'bg-warn/5']}>
					<div class="flex min-w-0 flex-1 flex-col items-start gap-2">
						<span class="flex max-w-full items-center gap-1.5 text-[15px]">
							{#if row.note}
								<span dir="auto" class="min-w-0 font-medium break-words">{row.note}</span>
							{:else}
								<span class="text-faint">No note</span>
							{/if}
							{#if row.recurringPaymentId}
								<RepeatIcon class="size-3 shrink-0 text-faint" aria-label="Created by a recurring payment" />
							{/if}
						</span>
						{#if row.tags.length > 0}
							<span class="flex flex-wrap gap-1.5">
								{#each row.tags as tag (tag.id)}
									{@const swatch = getSwatch(tag.color)}
									<span
										style:background-color={swatch.bg}
										style:color={swatch.ink}
										class="rounded-full px-2.5 py-[3px] text-xs font-medium"
									>
										{tag.name}
									</span>
								{/each}
							</span>
						{/if}
					</div>
					<span class="flex flex-col items-end text-[15px] font-semibold whitespace-nowrap tabular-nums">
						{formatMoney(row.amount)}
						{#if row.foreign}
							<span class="text-xs font-normal text-faint">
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
				class="h-12 w-full justify-between rounded-none border-t border-border px-5 font-semibold text-primary -outline-offset-2 hover:text-primary"
			>
				<span>Show {hiddenRows.length} more</span>
				<span class="tabular-nums">{formatMoney(sumOf(hiddenRows))}</span>
			</Button>
		{/if}
	</aside>
</div>
