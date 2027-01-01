<script lang="ts">
	import { onMount } from 'svelte'
	import { PersistedState, watch } from 'runed'
	import type { PaginationState } from '@tanstack/table-core'
	import CheckIcon from '@lucide/svelte/icons/check'
	import { dialogs } from '#lib/components/pp/confirm-dialog/index.js'
	import PaymentEditDialog from '#lib/components/payment-edit-dialog.svelte'
	import PaymentsForm from '#lib/components/payments-form.svelte'
	import { Button } from '#lib/components/ui/button/index.js'
	import {
		confirmAllPendingPayments,
		confirmPayment,
		deletePayment,
		getPaymentsPage,
		getPaymentTagsFilterOptions
	} from '#lib/remote/payments.remote.js'
	import { getTags } from '#lib/remote/tags.remote.js'
	import { formatMoney } from '#lib/utils/index.js'
	import { PaymentFilters } from '../payments/filters.svelte'
	import PaginationBar from '../payments/pagination-bar.svelte'
	import { formatRowDate, type Row } from '../payments/payments-format'
	import PaymentsTable from '../payments/payments-table.svelte'
	import SheetView from '../payments/sheet-view.svelte'
	import PaymentsFilterBar from '../payments/filter-bar/filter-bar.svelte'
	import ViewSwitcher, { type View } from '../payments/view-switcher.svelte'
	import Calendar from './calendar.svelte'

	const filters = new PaymentFilters()
	let pagination = $state<PaginationState>({ pageIndex: 0, pageSize: 25 })

	const savedView = new PersistedState<View>('pp:payments-new-view', 'calendar')
	let view = $state<View>('calendar')
	onMount(() => (view = savedView.current))

	let calendar = $state<ReturnType<typeof Calendar>>()
	let editing = $state<Row | null>(null)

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
	const calendarFilterCount = $derived(
		filters.activeCount - (filters.isDateRangeActive ? 1 : 0) + (filters.search ? 1 : 0)
	)

	const pageData = $derived(await getPaymentsPage(args))
	const tags = $derived(await getTags())

	watch(
		() => filters.snapshot,
		() => {
			pagination.pageIndex = 0
		}
	)

	function refreshPayments() {
		getPaymentsPage(args).refresh()
		getPaymentTagsFilterOptions().refresh()
		calendar?.refresh()
	}

	async function confirmRow(row: Row) {
		await confirmPayment(row.id)
		refreshPayments()
	}

	async function confirmAllPending() {
		await confirmAllPendingPayments()
		refreshPayments()
	}

	function confirmDelete(row: Row) {
		dialogs.danger(
			async () => {
				const willEmptyPage = pageData.rows.length === 1 && pagination.pageIndex > 0
				await deletePayment(row.id)
				if (willEmptyPage) pagination.pageIndex -= 1
				refreshPayments()
			},
			{
				title: 'Delete this payment?',
				message: `${formatMoney(row.amount)} on ${formatRowDate(row.createdAt)}${row.note ? ` — “${row.note}”` : ''}. This can't be undone.`,
				confirmText: 'Delete payment'
			}
		)
	}

	const rowActions = { onedit: (row: Row) => (editing = row), ondelete: confirmDelete, onconfirm: confirmRow }
</script>

<svelte:head>
	<title>Payments (new) · PennyPal</title>
</svelte:head>

<div class="p-4 md:p-10 md:pt-4">
	<div class="mb-4 flex items-end justify-between">
		<h1 class="font-display text-xl font-bold tracking-[-0.03em] text-foreground md:text-2xl">Payments</h1>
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
			<ViewSwitcher
				class="md:border-l md:border-border md:pl-3"
				bind:view={() => view, (next) => (view = savedView.current = next)}
			/>
		</PaymentsFilterBar>
	</div>

	{#if view === 'calendar'}
		<Calendar bind:this={calendar} filters={matching} activeFilters={calendarFilterCount} {...rowActions} />
	{:else}
		<div class="overflow-hidden rounded-card border border-border bg-card">
			{#if view === 'list'}
				<PaymentsTable {filters} rows={pageData.rows} {...rowActions} />
			{:else}
				<SheetView rows={pageData.rows} {tags} onsaved={refreshPayments} {...rowActions} />
			{/if}
			<PaginationBar bind:pagination total={pageData.total} sum={pageData.sum} />
		</div>
	{/if}
</div>

<PaymentEditDialog payment={editing} {tags} onclose={() => (editing = null)} onsaved={refreshPayments} />
