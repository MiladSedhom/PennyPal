<script lang="ts">
	import { onMount } from 'svelte'
	import { PersistedState, watch } from 'runed'
	import {
		getPaymentsPage,
		getPaymentTagsFilterOptions,
		deletePayment,
		confirmPayment,
		confirmAllPendingPayments
	} from '#lib/remote/payments.remote.js'
	import { getTags } from '#lib/remote/tags.remote.js'
	import { dialogs } from '#lib/components/pp/confirm-dialog/index.js'
	import { type PaginationState } from '@tanstack/table-core'

	import PaymentsForm from '#lib/components/payments-form.svelte'
	import PaymentEditDialog from '#lib/components/payment-edit-dialog.svelte'
	import { formatMoney } from '#lib/utils/index.js'
	import { Button } from '#lib/components/ui/button/index.js'
	import CheckIcon from '@lucide/svelte/icons/check'

	import { PaymentFilters } from './filters.svelte'
	import { formatRowDate, type Row } from './payments-format'
	import PaymentsFilterBar from './filter-bar/filter-bar.svelte'
	import PaymentsTable from './payments-table.svelte'
	import SheetView from './sheet-view.svelte'
	import CalendarView from './calendar-view.svelte'
	import PaginationBar from './pagination-bar.svelte'
	import ViewSwitcher, { type View } from './view-switcher.svelte'

	const filters = new PaymentFilters()
	let pagination = $state<PaginationState>({ pageIndex: 0, pageSize: 25 })

	const savedView = new PersistedState<View>('pp:payments-view', 'list')
	let view = $state<View>('list')
	onMount(() => (view = savedView.current))
	let calendar = $state<ReturnType<typeof CalendarView>>()

	const matching = $derived({
		search: filters.debouncedSearch,
		tagIds: filters.tagIds,
		balanceIds: filters.balanceIds,
		amountMin: filters.debouncedAmount.min,
		amountMax: filters.debouncedAmount.max,
		createdFrom: filters.createdFrom,
		createdBefore: filters.createdBefore,
		status: filters.status,
		recurringOnly: filters.recurringOnly
	})
	const args = $derived({
		...matching,
		page: pagination.pageIndex,
		pageSize: pagination.pageSize,
		sort: filters.sortKey,
		dir: filters.sortDir
	})
	// The calendar ignores the date range, so it doesn't count there.
	const calendarFilterCount = $derived(
		filters.activeCount - (filters.isDateRangeActive ? 1 : 0) + (filters.search ? 1 : 0)
	)

	const pageData = $derived(await getPaymentsPage(args))
	const tags = $derived(await getTags())

	// reset to the first page whenever a filter or sort changes (not on page change).
	watch(
		() => filters.snapshot,
		() => {
			pagination.pageIndex = 0
		}
	)

	// row actions
	let editing = $state<Row | null>(null)

	function refreshPayments() {
		getPaymentsPage(args).refresh()
		getPaymentTagsFilterOptions().refresh()
		calendar?.refresh()
	}

	async function confirmRow(r: Row) {
		await confirmPayment(r.id)
		refreshPayments()
	}

	async function confirmAllPending() {
		await confirmAllPendingPayments()
		refreshPayments()
	}

	function confirmDelete(r: Row) {
		dialogs.danger(
			async () => {
				// Deleting the last row of a non-first page steps back so the user isn't left on an empty page.
				const willEmptyPage = pageData.rows.length === 1 && pagination.pageIndex > 0
				await deletePayment(r.id)
				if (willEmptyPage) pagination.pageIndex -= 1
				refreshPayments()
			},
			{
				title: 'Delete this payment?',
				message: `${formatMoney(r.amount)} on ${formatRowDate(r.createdAt)}${r.note ? ` — “${r.note}”` : ''}. This can't be undone.`,
				confirmText: 'Delete payment'
			}
		)
	}
</script>

<svelte:head>
	<title>Payments · PennyPal</title>
</svelte:head>

<div class="p-4 md:p-10 md:pt-4">
	<div class="flex items-end justify-between mb-4">
		<div>
			<h1 class="font-display text-xl font-bold tracking-[-0.03em] text-foreground md:text-2xl">Payments</h1>
		</div>
		<div class="flex flex-wrap justify-end gap-2.5">
			{#if filters.status === 'pending' && pageData.total > 0}
				<Button variant="secondary" onclick={confirmAllPending} class="rounded-full">
					<CheckIcon class="size-4" /> Confirm all ({pageData.total})
				</Button>
			{/if}
			<PaymentsForm onsaved={refreshPayments} />
		</div>
	</div>

	<div class="mb-4">
		<PaymentsFilterBar {filters} showDateAndSort={view !== 'calendar'}>
			<ViewSwitcher bind:view={() => view, (next) => (view = savedView.current = next)} />
		</PaymentsFilterBar>
	</div>

	{#if view === 'calendar'}
		<CalendarView
			bind:this={calendar}
			filters={matching}
			activeFilters={calendarFilterCount}
			onedit={(r) => (editing = r)}
			ondelete={confirmDelete}
			onconfirm={confirmRow}
		/>
	{:else}
		<div class="overflow-hidden rounded-card border border-border bg-card">
			{#if view === 'list'}
				<PaymentsTable
					{filters}
					rows={pageData.rows}
					onedit={(r) => (editing = r)}
					ondelete={confirmDelete}
					onconfirm={confirmRow}
				/>
			{:else}
				<SheetView
					rows={pageData.rows}
					{tags}
					onsaved={refreshPayments}
					onedit={(r) => (editing = r)}
					ondelete={confirmDelete}
					onconfirm={confirmRow}
				/>
			{/if}
			<PaginationBar bind:pagination total={pageData.total} sum={pageData.sum} />
		</div>
	{/if}
</div>

<PaymentEditDialog payment={editing} {tags} onclose={() => (editing = null)} onsaved={refreshPayments} />
