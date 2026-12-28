<script lang="ts">
	import { resolve } from '$app/paths'
	import { endOfMonth, getLocalTimeZone, startOfMonth, today, type CalendarDate } from '@internationalized/date'
	import PaymentEditDialog from '#lib/components/payment-edit-dialog.svelte'
	import PaymentsForm from '#lib/components/payments-form.svelte'
	import TagChip from '#lib/components/pp/tag-chip.svelte'
	import { Button } from '#lib/components/ui/button/index.js'
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js'
	import { MAIN_CURRENCY } from '#lib/currencies.js'
	import { nextOccurrences } from '#lib/recurrence.js'
	import { getBalances, getEarned } from '#lib/remote/balances.remote.js'
	import { getSpending } from '#lib/remote/payments.remote.js'
	import { getRecurringPayments } from '#lib/remote/recurring.remote.js'
	import { getTags } from '#lib/remote/tags.remote.js'
	import { dayOf, inMonths, monthBounds, runningTotals, spendingByTag, totalOf } from '#lib/spending.js'
	import { getIcon, getSwatch } from '#lib/tag-meta.js'
	import { formatMoney } from '#lib/utils/index.js'
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left'
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right'
	import LandmarkIcon from '@lucide/svelte/icons/landmark'
	import { PersistedState } from 'runed'
	import { saveFilters } from '../payments/filters.svelte'
	import BalanceFilter, { balancesLabel } from '../payments/filter-bar/balance-filter.svelte'
	import FilterPill from '../payments/filter-bar/filter-pill.svelte'
	import MonthBars from './month-bars.svelte'
	import RunningTotalChart from './running-total-chart.svelte'

	const LENGTHS = [1, 3, 6, 12]
	const FEWEST_BARS = 6
	const TAGS_SHOWN = 6
	const BIGGEST_SHOWN = 5
	const FIRST_COMPARABLE_DAY = 5
	const BIG_PAYMENT_SHARE = 0.25

	const now = today(getLocalTimeZone())
	const thisMonth = startOfMonth(now)

	const savedView = new PersistedState<{ months: number; balanceIds: (number | null)[] }>('pp:dashboard-view', {
		months: 1,
		balanceIds: []
	})
	const length = $derived(savedView.current.months)
	const isOneMonth = $derived(length === 1)

	let lastMonth = $state.raw<CalendarDate>(thisMonth)
	let showAllTags = $state(false)

	const firstMonth = $derived(lastMonth.subtract({ months: length - 1 }))
	const lastMonthBefore = $derived(firstMonth.subtract({ months: 1 }))
	const firstMonthBefore = $derived(firstMonth.subtract({ months: length }))
	const isCurrent = $derived(lastMonth.compare(thisMonth) === 0)

	const barCount = $derived(Math.max(FEWEST_BARS, length))
	const lastBar = $derived(
		firstMonth.compare(thisMonth.subtract({ months: barCount - 1 })) >= 0 ? thisMonth : lastMonth
	)
	const barMonths = $derived(Array.from({ length: barCount }, (_, i) => lastBar.subtract({ months: barCount - 1 - i })))
	const loaded = $derived(
		monthBounds(firstMonthBefore.compare(barMonths[0]) < 0 ? firstMonthBefore : barMonths[0], lastBar)
	)

	const balances = $derived(await getBalances())
	const balanceIds = $derived(
		savedView.current.balanceIds.filter((id) => id === null || balances.some((b) => b.id === id))
	)
	const isFiltered = $derived(balanceIds.length > 0)
	const inBalances = <T extends { balanceId: number | null }>(rows: T[]) =>
		isFiltered ? rows.filter((row) => balanceIds.includes(row.balanceId)) : rows

	// Filtered in a step of their own, because what is read after an `await` isn't tracked.
	const allPayments = $derived(await getSpending(loaded))
	const allEarned = $derived(await getEarned(monthBounds(firstMonth, lastMonth)))
	const allRules = $derived(await getRecurringPayments())
	const payments = $derived(inBalances(allPayments))
	const earnedPerBalance = $derived(inBalances(allEarned))
	const rules = $derived(inBalances(allRules))
	const tags = $derived(await getTags())

	const spent = $derived(inMonths(payments, firstMonth, lastMonth))
	const total = $derived(totalOf(spent))
	const unconfirmed = $derived(totalOf(spent.filter((p) => !p.confirmed)))

	const lastDay = $derived(endOfMonth(lastMonth))
	const lastDayBefore = $derived(endOfMonth(lastMonthBefore))

	// An unfinished period is compared with the same days of the period before.
	const spentUntil = $derived(
		isCurrent ? spent.map((p) => dayOf(p.createdAt)).reduce((a, b) => (b.compare(a) > 0 ? b : a), now) : lastDay
	)
	const comparedUntil = $derived(isCurrent ? spentUntil.subtract({ months: length }) : lastDayBefore)
	const allSpentBefore = $derived(inMonths(payments, firstMonthBefore, lastMonthBefore))
	const spentBefore = $derived(allSpentBefore.filter((p) => dayOf(p.createdAt).compare(comparedUntil) <= 0))
	const tooEarly = $derived(isCurrent && isOneMonth && now.day < FIRST_COMPARABLE_DAY)
	const canCompare = $derived(allSpentBefore.length > 0 && !tooEarly)
	const difference = $derived(total - totalOf(spentBefore))

	const totals = $derived(runningTotals(spent, firstMonth, spentUntil))
	const totalsBefore = $derived(
		allSpentBefore.length > 0 ? runningTotals(allSpentBefore, firstMonthBefore, lastDayBefore) : []
	)

	const byTag = $derived(spendingByTag(spent, spentBefore))
	const visibleTags = $derived(
		showAllTags ? byTag : [...byTag.filter((r) => r.tag).slice(0, TAGS_SHOWN), ...byTag.filter((r) => !r.tag)]
	)
	const largestTag = $derived(Math.max(...byTag.map((r) => r.amount), 1))
	const countedTwice = $derived(byTag.reduce((sum, r) => sum + r.amount, 0) - total)
	// Budgets are for everything spent on a tag in one month.
	const budgets = $derived(new Map(isOneMonth && !isFiltered ? tags.map((t) => [t.id, t.budget]) : []))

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
			amount: totalOf(inMonths(payments, m)),
			finished: m.compare(thisMonth) < 0
		}))
	)
	const finishedAmounts = $derived(bars.filter((b) => b.finished && b.amount > 0))
	const average = $derived(Math.round(totalOf(finishedAmounts) / Math.max(finishedAmounts.length, 1)))

	const earned = $derived(
		[...new Set(earnedPerBalance.map((e) => e.currency))].map((currency) => ({
			currency,
			amount: totalOf(earnedPerBalance.filter((e) => e.currency === currency))
		}))
	)
	const onlyMainCurrencyEarned = $derived(earned.length === 1 && earned[0].currency === MAIN_CURRENCY)

	let paymentsForm = $state<PaymentsForm>()
	let editing = $state.raw<(typeof payments)[number] | null>(null)

	const refresh = () => getSpending(loaded).refresh()

	const monthName = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' })
	const monthAndYear = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
	const dayFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })
	const monthRange = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
	const nameOf = (first: CalendarDate, last: CalendarDate) =>
		isOneMonth ? monthName.format(first.toDate('UTC')) : monthRange.formatRange(first.toDate('UTC'), last.toDate('UTC'))
	const name = $derived(nameOf(firstMonth, lastMonth))
	const nameBefore = $derived(nameOf(firstMonthBefore, lastMonthBefore))
	const when = $derived(isCurrent && isOneMonth ? 'this month' : `in ${name}`)
	const share = $derived(isOneMonth ? 'of the month' : 'of the total')
	const from = $derived.by(() => {
		if (!isFiltered) return ''
		if (balanceIds.length > 1) return ` from ${balanceIds.length} balances`
		return balanceIds[0] === null ? ' without a balance' : ` from ${balancesLabel(balanceIds, balances)}`
	})

	const inThisView = $derived({ from: firstMonth.toString(), to: lastDay.toString(), balances: balanceIds })
	const comparedWith = $derived.by(() => {
		if (!isCurrent) return `in ${nameBefore}`
		return isOneMonth ? `by ${nameBefore} ${comparedUntil.day}` : `in the same part of ${nameBefore}`
	})

	function show(last: CalendarDate, months = length) {
		lastMonth = last.compare(thisMonth) > 0 ? thisMonth : last
		savedView.current.months = months
		showAllTags = false
	}

	function shareText(tagId: number | null, amount: number) {
		const part = `${Math.round((amount / total) * 100)}% ${share}`
		if (tagId === null) return `${part} · add tags`
		const budget = budgets.get(tagId)
		if (!budget) return part
		const left = budget - amount
		return left >= 0
			? `${part} · ${formatMoney(left)} left of ${formatMoney(budget)}`
			: `${part} · ${formatMoney(-left)} over budget`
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
				aria-label="Earlier"
				onclick={() => show(lastMonthBefore)}
			>
				<ChevronLeftIcon class="size-4" />
			</Button>
			<Button
				variant="secondary"
				size="icon-sm"
				class="rounded-full"
				aria-label="Later"
				disabled={isCurrent}
				onclick={() => show(lastMonth.add({ months: length }))}
			>
				<ChevronRightIcon class="size-4" />
			</Button>
			<h1 class="ml-1 font-display text-xl font-bold tracking-[-0.03em] md:text-2xl">
				{isOneMonth ? monthAndYear.format(lastMonth.toDate('UTC')) : name}
			</h1>
		</div>
		<PaymentsForm bind:this={paymentsForm} onsaved={refresh} />
	</div>

	<div class="flex flex-wrap items-center gap-x-5 gap-y-2">
		<ToggleGroup.Root
			type="single"
			aria-label="How much to show"
			bind:value={() => String(length), (months) => months && show(lastMonth, Number(months))}
		>
			{#each LENGTHS as months (months)}
				<ToggleGroup.Item value={String(months)}>{months} month{months === 1 ? '' : 's'}</ToggleGroup.Item>
			{/each}
		</ToggleGroup.Root>
		{#if balances.length > 0}
			<FilterPill
				icon={LandmarkIcon}
				label={balancesLabel(balanceIds, balances)}
				active={isFiltered}
				onclear={() => (savedView.current.balanceIds = [])}
				contentClass="w-auto max-w-[320px] p-3"
			>
				<BalanceFilter bind:balanceIds={() => balanceIds, (ids) => (savedView.current.balanceIds = ids)} {balances} />
			</FilterPill>
		{/if}
	</div>

	<section class="rounded-card border bg-card p-4 md:p-6">
		<h2 class="caption">Spent{from} {isCurrent ? 'so far ' : ''}{when}</h2>
		{#if spent.length === 0}
			<p class="m-0 mt-2 text-[15px] text-muted-foreground">
				Nothing spent{from}
				{isCurrent ? 'yet ' : ''}{when}.
			</p>
		{:else}
			<div class="mt-1 text-[40px] leading-tight font-bold tracking-[-0.03em] md:text-5xl">{formatMoney(total)}</div>
			<div class="mt-1 flex flex-col gap-0.5 text-[14px] text-muted-foreground">
				{#if tooEarly}
					<p class="m-0">Too early to compare with {nameBefore}.</p>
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
				<RunningTotalChart {totals} {totalsBefore} first={firstMonth} last={lastDay} {name} {nameBefore} />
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
					{canCompare ? `Compared with ${isCurrent ? 'the same days of ' : ''}${nameBefore}` : 'By tag, biggest first'}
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
							These {BIGGEST_SHOWN} are {Math.round((totalOf(biggest) / total) * 100)}% {share}.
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
				{isFiltered
					? `There aren't two finished months with payments${from} yet.`
					: 'Your monthly history will appear here once you have two finished months.'}
			</p>
		{:else}
			<MonthBars
				months={bars}
				{average}
				isSelected={(m) => m.compare(firstMonth) >= 0 && m.compare(lastMonth) <= 0}
				onselect={(m) => show(m, 1)}
			/>
		{/if}
		{#if earned.length > 0}
			<p class="m-0 mt-3 text-[14px]">
				{name}: {earned.map((e) => formatMoney(e.amount, e.currency)).join(' and ')} came in,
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
				{allRules.length === 0 ? 'Add a recurring payment' : 'See recurring'}
			</a>
		</div>
		{#if upcoming.length === 0}
			<p class="m-0 mt-1 text-[14px] text-muted-foreground">
				{allRules.length === 0
					? 'Bills that repeat will show up here before they are due.'
					: `Nothing else is due${from} this month.`}
			</p>
		{:else}
			<p class="m-0 mt-0.5 mb-2 text-[13px] text-muted-foreground">
				{isOneMonth ? `Spent plus known bills: ${formatMoney(total + upcomingTotal)}` : 'Due before this month ends'}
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
