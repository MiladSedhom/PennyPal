<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity'
	import SearchIcon from '@lucide/svelte/icons/search'
	import { Button } from '#lib/components/ui/button/index.js'
	import * as Popover from '#lib/components/ui/popover/index.js'
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js'
	import { getBalances } from '#lib/remote/balances.remote.js'
	import { getPaymentTagsFilterOptions } from '#lib/remote/payments.remote.js'
	import { getTags } from '#lib/remote/tags.remote.js'
	import type { PaymentFilters, RecurringStatusFilter, SortKey } from '../payments/filters.svelte'
	import AmountFilter, { amountRangeLabel } from '../payments/filter-bar/amount-filter.svelte'
	import BalanceFilter from '../payments/filter-bar/balance-filter.svelte'
	import DateFilter, { dateRangeLabel } from '../payments/filter-bar/date-filter.svelte'
	import TagFilter from '../payments/filter-bar/tag-filter.svelte'
	import { rankTags } from '../payments/filter-bar/tag-ranking'
	import type { View } from '../payments/view-switcher.svelte'
	import FilterButton from './filter-button.svelte'

	let { filters, view = $bindable() }: { filters: PaymentFilters; view: View } = $props()

	const VIEWS: { key: View; label: string }[] = [
		{ key: 'list', label: 'List' },
		{ key: 'sheet', label: 'Sheet' },
		{ key: 'calendar', label: 'Calendar' }
	]
	const STATUSES: { key: RecurringStatusFilter; label: string }[] = [
		{ key: 'all', label: 'All' },
		{ key: 'pending', label: 'Pending' },
		{ key: 'confirmed', label: 'Confirmed' }
	]
	const SORTS: { key: SortKey; label: string }[] = [
		{ key: 'date', label: 'Date' },
		{ key: 'amount', label: 'Amount' }
	]

	const isDesktop = new MediaQuery('min-width: 768px')

	const tags = $derived(await getTags())
	const balances = $derived(await getBalances())
	const { recentTags, biggestPayment } = $derived(await getPaymentTagsFilterOptions())
	const rankedTags = $derived(
		rankTags(
			recentTags,
			tags,
			filters.tagIds.filter((id) => id !== null)
		)
	)

	const balanceLabel = $derived.by(() => {
		const ids = filters.balanceIds
		if (ids.length === 0) return 'Balance'
		if (ids.length > 1) return `Balance: ${ids.length} picked`
		return `Balance: ${ids[0] === null ? 'None' : (balances.find((b) => b.id === ids[0])?.name ?? 'Deleted')}`
	})
	const statusLabel = $derived(
		[filters.recurringOnly && 'Recurring only', filters.status !== 'all' && filters.status].filter(Boolean).join(', ')
	)
</script>

<div class="flex flex-wrap items-center gap-2.5">
	<label
		class="flex h-11 min-w-[260px] flex-1 items-center gap-2 rounded-[10px] border border-input px-3.5 text-faint focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring md:max-w-[400px]"
	>
		<SearchIcon class="size-4" />
		<input
			type="search"
			bind:value={filters.search}
			aria-label="Search notes and tags"
			placeholder="Search notes, tags…"
			class="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none!"
		/>
	</label>

	{#if view !== 'calendar'}
		<FilterButton
			label={dateRangeLabel(filters.dateRange)}
			active={filters.isDateRangeActive}
			onclear={filters.clearDateRange}
			contentClass="w-auto p-2"
		>
			<DateFilter {filters} months={isDesktop.current ? 2 : 1} />
		</FilterButton>
	{/if}
	<FilterButton
		label={amountRangeLabel(filters.amountRange)}
		active={filters.isAmountActive}
		onclear={filters.clearAmount}
		contentClass="w-[280px] p-4"
	>
		<AmountFilter {filters} largestPayment={biggestPayment} />
	</FilterButton>
	{#if balances.length > 0 || filters.isBalanceActive}
		<FilterButton
			label={balanceLabel}
			active={filters.isBalanceActive}
			onclear={filters.clearBalances}
			contentClass="w-auto max-w-[320px] p-3"
		>
			<BalanceFilter bind:balanceIds={filters.balanceIds} {balances} />
		</FilterButton>
	{/if}
	<FilterButton
		label={statusLabel || 'Recurring'}
		active={filters.isStatusActive}
		onclear={filters.clearStatus}
		contentClass="flex w-auto max-w-[320px] flex-wrap gap-2 p-3"
	>
		<ToggleGroup.Root
			type="single"
			aria-label="Status"
			bind:value={() => filters.status, (status) => status && (filters.status = status as RecurringStatusFilter)}
		>
			{#each STATUSES as { key, label } (key)}
				<ToggleGroup.Item value={key}>{label}</ToggleGroup.Item>
			{/each}
		</ToggleGroup.Root>
		<ToggleGroup.Root
			type="multiple"
			aria-label="Recurring"
			bind:value={
				() => (filters.recurringOnly ? ['recurring'] : []), (values) => (filters.recurringOnly = values.length > 0)
			}
		>
			<ToggleGroup.Item value="recurring">Recurring only</ToggleGroup.Item>
		</ToggleGroup.Root>
	</FilterButton>
	{#if view !== 'calendar'}
		<FilterButton label="Sort: {SORTS.find((sort) => sort.key === filters.sortKey)?.label}" contentClass="w-auto p-3">
			<ToggleGroup.Root
				type="single"
				aria-label="Sort by"
				bind:value={() => filters.sortKey, (key) => key && filters.setSort(key as SortKey)}
			>
				{#each SORTS as { key, label } (key)}
					<ToggleGroup.Item value={key}>{label}</ToggleGroup.Item>
				{/each}
			</ToggleGroup.Root>
		</FilterButton>
	{/if}

	<ToggleGroup.Root
		type="single"
		aria-label="View"
		class="w-full gap-0.5 rounded-[12px] bg-muted p-[3px] md:ml-auto md:w-auto"
		bind:value={() => view, (key) => key && (view = key as View)}
	>
		{#each VIEWS as { key, label } (key)}
			<ToggleGroup.Item
				value={key}
				class="h-9.5 flex-1 rounded-[9px] bg-transparent px-4 text-sm font-normal shadow-none hover:bg-transparent data-[state=on]:bg-background data-[state=on]:font-semibold data-[state=on]:text-foreground data-[state=on]:shadow-[0_1px_2px_rgb(16_35_26/0.18)] data-[state=on]:hover:bg-background dark:data-[state=on]:bg-input dark:data-[state=on]:hover:bg-input"
			>
				{label}
			</ToggleGroup.Item>
		{/each}
	</ToggleGroup.Root>
</div>

{#snippet tagPill(value: string, label: string, dashed = false)}
	<ToggleGroup.Item
		{value}
		class={[
			'h-9 border bg-background px-3.5 text-sm font-normal text-foreground shadow-none hover:bg-muted data-[state=on]:border-solid data-[state=on]:border-primary data-[state=on]:bg-(--soft) data-[state=on]:font-semibold data-[state=on]:text-(--soft-ink) data-[state=on]:hover:bg-(--soft)',
			dashed ? 'border-dashed border-faint' : 'border-input'
		]}
	>
		{label}
	</ToggleGroup.Item>
{/snippet}

{#if tags.length > 0 || filters.tagIds.length > 0}
	<div
		class="flex items-center gap-2 max-md:-mx-4 max-md:overflow-x-auto max-md:[scrollbar-width:none] max-md:px-4 max-md:py-1 md:flex-wrap"
	>
		<span class="mr-1 text-xs font-medium text-faint">Tags</span>
		<ToggleGroup.Root
			type="multiple"
			aria-label="Top tags"
			class="max-md:flex-nowrap md:contents"
			bind:value={filters.tagKeys}
		>
			{#each rankedTags.primary as tag (tag.id)}
				{@render tagPill(String(tag.id), tag.name)}
			{/each}
			{@render tagPill('none', 'Untagged', true)}
		</ToggleGroup.Root>
		{#if rankedTags.overflow.length > 0}
			<Popover.Root>
				<Popover.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							variant="ghost"
							class="px-2 font-semibold text-primary hover:bg-transparent hover:text-primary hover:underline"
						>
							+{rankedTags.overflow.length} more
						</Button>
					{/snippet}
				</Popover.Trigger>
				<Popover.Content class="max-h-96 w-[300px] overflow-y-auto rounded-2xl p-3" align="start">
					<TagFilter {filters} tags={rankedTags.overflow} />
				</Popover.Content>
			</Popover.Root>
		{/if}
		{#if filters.tagIds.length > 0}
			<Button variant="ghost" onclick={filters.clearTags} class="px-2 font-normal text-faint">Clear tags</Button>
		{/if}
	</div>
{/if}
