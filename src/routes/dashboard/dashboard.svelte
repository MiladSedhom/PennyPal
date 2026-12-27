<script lang="ts">
	import { resolve } from '$app/paths'
	import { endOfMonth, getLocalTimeZone, startOfMonth, today, type CalendarDate } from '@internationalized/date'
	import PaymentEditDialog from '#lib/components/payment-edit-dialog.svelte'
	import PaymentsForm from '#lib/components/payments-form.svelte'
	import TagChip from '#lib/components/pp/tag-chip.svelte'
	import { Button } from '#lib/components/ui/button/index.js'
	import { MAIN_CURRENCY } from '#lib/currencies.js'
	import { nextOccurrences } from '#lib/recurrence.js'
	import { getEarned } from '#lib/remote/balances.remote.js'
	import { getSpending } from '#lib/remote/payments.remote.js'
	import { getRecurringPayments } from '#lib/remote/recurring.remote.js'
	import { getTags } from '#lib/remote/tags.remote.js'
	import { inMonth, monthBounds, runningTotals, spendingByTag, totalOf } from '#lib/spending.js'
	import { getIcon, getSwatch } from '#lib/tag-meta.js'
	import { formatMoney } from '#lib/utils/index.js'
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left'
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right'
	import { saveFilters } from '../payments/filters.svelte'
	import MonthBars from './month-bars.svelte'
	import RunningTotalChart from './running-total-chart.svelte'

	const MONTHS_SHOWN = 6
	const TAGS_SHOWN = 6
	const BIGGEST_SHOWN = 5
	const FIRST_COMPARABLE_DAY = 5
	const BIG_PAYMENT_SHARE = 0.25

	const now = today(getLocalTimeZone())
	const thisMonth = startOfMonth(now)

	let month = $state.raw<CalendarDate>(thisMonth)
	let showAllTags = $state(false)

	const isCurrent = $derived(month.compare(thisMonth) === 0)
	const monthBefore = $derived(month.subtract({ months: 1 }))

	const lastBar = $derived(month.compare(thisMonth.subtract({ months: MONTHS_SHOWN - 1 })) >= 0 ? thisMonth : month)
	const barMonths = $derived(
		Array.from({ length: MONTHS_SHOWN }, (_, i) => lastBar.subtract({ months: MONTHS_SHOWN - 1 - i }))
	)
	const loaded = $derived(monthBounds(barMonths[0].subtract({ months: 1 }), lastBar))

	const payments = $derived(await getSpending(loaded))
	const earned = $derived(await getEarned(monthBounds(month)))
	const rules = $derived(await getRecurringPayments())
	const tags = $derived(await getTags())

	const spent = $derived(inMonth(payments, month))
	const total = $derived(totalOf(spent))
	const unconfirmed = $derived(totalOf(spent.filter((p) => !p.confirmed)))

	// An unfinished month is compared with the same days of the month before.
	const lastDay = $derived(isCurrent ? Math.max(now.day, ...spent.map((p) => p.createdAt.getDate())) : 31)
	const allSpentBefore = $derived(inMonth(payments, monthBefore))
	const spentBefore = $derived(allSpentBefore.filter((p) => p.createdAt.getDate() <= lastDay))
	const tooEarly = $derived(isCurrent && now.day < FIRST_COMPARABLE_DAY)
	const canCompare = $derived(allSpentBefore.length > 0 && !tooEarly)
	const difference = $derived(total - totalOf(spentBefore))

	const daysIn = (m: CalendarDate) => endOfMonth(m).day
	const totals = $derived(runningTotals(spent, Math.min(lastDay, daysIn(month))))
	const totalsBefore = $derived(allSpentBefore.length > 0 ? runningTotals(allSpentBefore, daysIn(monthBefore)) : [])

	const byTag = $derived(spendingByTag(spent, spentBefore))
	const visibleTags = $derived(
		showAllTags ? byTag : [...byTag.filter((r) => r.tag).slice(0, TAGS_SHOWN), ...byTag.filter((r) => !r.tag)]
	)
	const largestTag = $derived(Math.max(...byTag.map((r) => r.amount), 1))
	const countedTwice = $derived(byTag.reduce((sum, r) => sum + r.amount, 0) - total)
	const budgets = $derived(new Map(tags.map((t) => [t.id, t.budget])))

	const biggest = $derived(spent.toSorted((a, b) => b.amount - a.amount).slice(0, BIGGEST_SHOWN))
	const bigPayment = $derived(
		spent.length > 2 && biggest[0].amount >= total * BIG_PAYMENT_SHARE ? biggest[0] : undefined
	)

	const upcoming = $derived(
		rules
			.filter((rule) => !rule.paused)
			.flatMap((rule) =>
				nextOccurrences(rule, rule.nextRunAt, rule.rolling ? 1 : 31, rule.endDate).map((date) => ({ rule, date }))
			)
			.filter(({ date }) => date > new Date() && date.toISOString() < monthBounds(thisMonth).before)
			.sort((a, b) => a.date.getTime() - b.date.getTime())
	)
	const upcomingTotal = $derived(totalOf(upcoming.map((u) => u.rule)))

	const bars = $derived(
		barMonths.map((m) => ({
			month: m,
			amount: totalOf(inMonth(payments, m)),
			finished: m.compare(thisMonth) < 0
		}))
	)
	const finishedAmounts = $derived(bars.filter((b) => b.finished && b.amount > 0))
	const average = $derived(Math.round(totalOf(finishedAmounts) / Math.max(finishedAmounts.length, 1)))

	const onlyMainCurrencyEarned = $derived(earned.length === 1 && earned[0].currency === MAIN_CURRENCY)

	let paymentsForm = $state<PaymentsForm>()
	let editing = $state.raw<(typeof payments)[number] | null>(null)

	const refresh = () => getSpending(loaded).refresh()

	const monthName = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' })
	const monthAndYear = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
	const dayFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })
	const nameOf = (m: CalendarDate) => monthName.format(m.toDate('UTC'))

	const inThisView = $derived({ from: month.toString(), to: endOfMonth(month).toString() })
	const comparedWith = $derived(
		isCurrent ? `by ${nameOf(monthBefore)} ${Math.min(lastDay, daysIn(monthBefore))}` : `in ${nameOf(monthBefore)}`
	)

	function selectMonth(next: CalendarDate) {
		month = next
		showAllTags = false
	}

	function shareText(tagId: number | null, amount: number) {
		const share = `${Math.round((amount / total) * 100)}% of the month`
		if (tagId === null) return `${share} · add tags`
		const budget = budgets.get(tagId)
		if (!budget) return share
		const left = budget - amount
		return left >= 0
			? `${share} · ${formatMoney(left)} left of ${formatMoney(budget)}`
			: `${share} · ${formatMoney(-left)} over budget`
	}
</script>

{#snippet paymentsLink(label: string, filters: Parameters<typeof saveFilters>[0])}
	<a
		href={resolve('/payments')}
		onclick={() => saveFilters({ ...inThisView, ...filters })}
		class="text-[13px] font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
	>
		{label}
	</a>
{/snippet}

<div class="flex flex-col gap-4 p-4 md:p-10 md:pt-4">
	<div class="flex flex-wrap items-center justify-between gap-2.5">
		<div class="flex items-center gap-2">
			<Button
				variant="secondary"
				size="icon-sm"
				class="rounded-full"
				aria-label="Previous month"
				onclick={() => selectMonth(monthBefore)}
			>
				<ChevronLeftIcon class="size-4" />
			</Button>
			<Button
				variant="secondary"
				size="icon-sm"
				class="rounded-full"
				aria-label="Next month"
				disabled={isCurrent}
				onclick={() => selectMonth(month.add({ months: 1 }))}
			>
				<ChevronRightIcon class="size-4" />
			</Button>
			<h1 class="ml-1 font-display text-xl font-bold tracking-[-0.03em] md:text-2xl">
				{monthAndYear.format(month.toDate('UTC'))}
			</h1>
		</div>
		<PaymentsForm bind:this={paymentsForm} onsaved={refresh} />
	</div>

	<section class="rounded-card border bg-card p-4 md:p-6">
		<h2 class="caption">Spent {isCurrent ? 'so far this month' : `in ${nameOf(month)}`}</h2>
		{#if spent.length === 0}
			<p class="m-0 mt-2 text-[15px] text-muted-foreground">
				Nothing spent {isCurrent ? 'yet this month' : 'in this month'}.
			</p>
		{:else}
			<div class="mt-1 text-[40px] leading-tight font-bold tracking-[-0.03em] md:text-5xl">{formatMoney(total)}</div>
			<div class="mt-1 flex flex-col gap-0.5 text-[14px] text-muted-foreground">
				{#if tooEarly}
					<p class="m-0">Too early to compare with {nameOf(monthBefore)}.</p>
				{:else if canCompare}
					<p class="m-0">
						{#if Math.abs(difference) < 1}
							About the same as {comparedWith}.
						{:else}
							<strong class="font-semibold text-foreground">
								{formatMoney(Math.abs(Math.round(difference)))}
								{difference > 0 ? 'more' : 'less'}
							</strong>
							than {comparedWith}.
						{/if}
					</p>
				{/if}
				{#if bigPayment}
					<p class="m-0">
						Includes {formatMoney(bigPayment.amount)} for {bigPayment.note ||
							bigPayment.tags[0]?.name ||
							'one payment'}. Without it: {formatMoney(total - bigPayment.amount)}.
					</p>
				{/if}
				{#if unconfirmed > 0}
					<p class="m-0">Includes {formatMoney(unconfirmed)} you haven't confirmed yet.</p>
				{/if}
			</div>
		{/if}
		{#if spent.length > 0 || totalsBefore.length > 0}
			<div class="mt-5">
				<RunningTotalChart {totals} {totalsBefore} name={nameOf(month)} nameBefore={nameOf(monthBefore)} />
			</div>
		{/if}
	</section>

	{#if spent.length > 0}
		<div class="grid items-start gap-4 lg:grid-cols-2">
			<section class="rounded-card border bg-card p-4 md:p-6">
				<div class="flex items-baseline justify-between gap-3">
					<h2 class="font-display text-[19px] font-semibold tracking-[-0.02em]">Where it went</h2>
					{@render paymentsLink('See payments', {})}
				</div>
				<p class="m-0 mt-0.5 mb-2 text-[13px] text-muted-foreground">
					{canCompare
						? `Compared with ${isCurrent ? 'the same days of ' : ''}${nameOf(monthBefore)}`
						: 'By tag, biggest first'}
				</p>
				<ul class="-mx-2 my-0 list-none p-0">
					{#each visibleTags as { tag, amount, amountBefore } (tag?.id ?? 'none')}
						{@const Icon = tag && getIcon(tag.icon)}
						{@const ink = tag && getSwatch(tag.color).ink}
						{@const change = Math.round(amount - amountBefore)}
						<li>
							<a
								href={resolve('/payments')}
								onclick={() => saveFilters({ ...inThisView, tags: [tag?.id ?? null] })}
								class="group block rounded-lg px-2 py-2 text-foreground no-underline hover:bg-muted/60"
							>
								<span class="flex items-baseline justify-between gap-3">
									<span class="flex min-w-0 items-center gap-1.5 text-[14px] font-medium">
										{#if Icon}<Icon class="size-3.5 shrink-0" style="color: {ink}" />{/if}
										<span class={['truncate', !tag && 'text-muted-foreground']}>{tag?.name ?? 'No tag'}</span>
									</span>
									<span class="shrink-0 text-[14px] font-semibold tabular-nums">{formatMoney(amount)}</span>
								</span>
								<span
									class={[
										'my-1.5 block h-2 min-w-1 rounded-r transition-opacity group-hover:opacity-80',
										!tag && 'bg-foreground/20'
									]}
									style:width="{(amount / largestTag) * 100}%"
									style:background-color={ink && `oklch(from ${ink} 0.62 0.13 h)`}
								></span>
								<span class="flex flex-wrap justify-between gap-x-3 text-[12.5px] text-muted-foreground tabular-nums">
									<span>{shareText(tag?.id ?? null, amount)}</span>
									{#if canCompare}
										<span
											>{change === 0
												? 'the same'
												: `${formatMoney(Math.abs(change))} ${change > 0 ? 'more' : 'less'}`}</span
										>
									{/if}
								</span>
							</a>
						</li>
					{/each}
				</ul>
				{#if visibleTags.length < byTag.length}
					<Button variant="secondary" size="sm" class="mt-2 rounded-full" onclick={() => (showAllTags = true)}>
						Show all {byTag.length}
					</Button>
				{/if}
				{#if countedTwice >= 0.01}
					<p class="m-0 mt-3 text-[12.5px] text-muted-foreground">
						Some payments have more than one tag, so these add up to {formatMoney(countedTwice)} more than your total.
					</p>
				{/if}
			</section>

			<div class="flex flex-col gap-4">
				{#if spent.length > BIGGEST_SHOWN}
					<section class="rounded-card border bg-card p-4 md:p-6">
						<div class="flex items-baseline justify-between gap-3">
							<h2 class="font-display text-[19px] font-semibold tracking-[-0.02em]">Biggest payments</h2>
							{@render paymentsLink('See all', { sort: 'amount' })}
						</div>
						<p class="m-0 mt-0.5 mb-2 text-[13px] text-muted-foreground">
							These {BIGGEST_SHOWN} are {Math.round((totalOf(biggest) / total) * 100)}% of the month.
						</p>
						<ul class="-mx-2 my-0 list-none p-0">
							{#each biggest as payment (payment.id)}
								<li>
									<button
										type="button"
										onclick={() => (editing = payment)}
										class="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-muted/60"
									>
										<span class="min-w-0 flex-1">
											<span class="block truncate text-[14px] font-medium">{payment.note || 'No note'}</span>
											<span class="block text-[12.5px] text-muted-foreground">
												{dayFormat.format(payment.createdAt)}
											</span>
										</span>
										<span class="hidden shrink-0 gap-1 sm:flex">
											{#each payment.tags.slice(0, 2) as tag (tag.id)}
												<TagChip name={tag.name} color={tag.color} icon={tag.icon} size="sm" />
											{/each}
										</span>
										<span class="shrink-0 text-[14px] font-semibold tabular-nums">{formatMoney(payment.amount)}</span>
									</button>
								</li>
							{/each}
						</ul>
					</section>
				{/if}
				{#if isCurrent}{@render stillToCome()}{/if}
			</div>
		</div>
	{:else if isCurrent}
		{@render stillToCome()}
	{/if}

	<section class="rounded-card border bg-card p-4 md:p-6">
		<h2 class="mb-3 font-display text-[19px] font-semibold tracking-[-0.02em]">Month by month</h2>
		{#if finishedAmounts.length < 2}
			<p class="m-0 text-[14px] text-muted-foreground">
				Your monthly history will appear here once you have two finished months.
			</p>
		{:else}
			<MonthBars months={bars} {average} selected={month} onselect={selectMonth} />
		{/if}
		{#if earned.length > 0}
			<p class="m-0 mt-3 text-[14px]">
				{nameOf(month)}: {earned.map((e) => formatMoney(e.amount, e.currency)).join(' and ')} came in,
				{formatMoney(total)} went out{#if onlyMainCurrencyEarned}{@const kept = totalOf(earned) - total},
					<strong class="font-semibold">{formatMoney(Math.abs(kept))} {kept >= 0 ? 'kept' : 'more than came in'}</strong
					>{/if}.
			</p>
		{/if}
	</section>
</div>

{#snippet stillToCome()}
	<section class="rounded-card border bg-card p-4 md:p-6">
		<div class="flex items-baseline justify-between gap-3">
			<h2 class="font-display text-[19px] font-semibold tracking-[-0.02em]">Still to come</h2>
			<a
				href={resolve('/recurring')}
				class="text-[13px] font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
			>
				{rules.length === 0 ? 'Add a recurring payment' : 'See recurring'}
			</a>
		</div>
		{#if upcoming.length === 0}
			<p class="m-0 mt-1 text-[14px] text-muted-foreground">
				{rules.length === 0
					? 'Bills that repeat will show up here before they are due.'
					: 'Nothing else is due this month.'}
			</p>
		{:else}
			<p class="m-0 mt-0.5 mb-2 text-[13px] text-muted-foreground">
				Spent plus known bills: {formatMoney(total + upcomingTotal)}
			</p>
			<ul class="m-0 list-none p-0">
				{#each upcoming as { rule, date } (`${rule.id}-${date.getTime()}`)}
					<li class="flex items-center gap-3 py-2 text-[14px]">
						<span class="min-w-0 flex-1 truncate font-medium">
							{rule.note || rule.tags[0]?.name || 'Recurring payment'}
						</span>
						<span class="shrink-0 text-[12.5px] text-muted-foreground">{dayFormat.format(date)}</span>
						<span class="shrink-0 font-semibold tabular-nums">{formatMoney(rule.amount)}</span>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
{/snippet}

<PaymentEditDialog payment={editing} {tags} onclose={() => (editing = null)} onsaved={refresh} />
