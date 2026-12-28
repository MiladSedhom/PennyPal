<script lang="ts">
	import ResponsiveDialog from '#lib/components/pp/responsive-dialog.svelte'
	import BalanceSelect from '#lib/components/balance-select.svelte'
	import AmountInput from '#lib/components/amount-input.svelte'
	import DatePicker from '#lib/components/ui/date-picker/date-picker.svelte'
	import { Button } from '#lib/components/ui/button/index.js'
	import { createTransfer, getBalances, updateTransfer } from '#lib/remote/balances.remote.js'
	import { MAIN_CURRENCY } from '#lib/currencies.js'
	import { fromDate, getLocalTimeZone, now, toCalendarDate, type DateValue } from '@internationalized/date'

	type Transfer = {
		id: number
		amount: number
		receivedAmount: number
		createdAt: Date
		fromBalanceId: number | null
		toBalanceId: number | null
	}

	let {
		transfer,
		onclose
	}: {
		/** A transfer to edit, the balances to start a new one with, or null when closed. */
		transfer: Transfer | { fromBalanceId: number; toBalanceId: number } | null
		onclose: () => void
	} = $props()

	const editing = $derived(transfer && 'id' in transfer ? transfer : null)
	const placeholder = $derived(editing ? 'Deleted balance' : 'No balance')

	let amount = $derived<number | null>(editing?.amount ?? null)
	let receivedAmount = $derived<number | null>(editing?.receivedAmount ?? null)
	let fromBalanceId = $derived<number | null>(transfer?.fromBalanceId ?? null)
	let toBalanceId = $derived<number | null>(transfer?.toBalanceId ?? null)
	let date = $derived<DateValue>(
		toCalendarDate(editing ? fromDate(editing.createdAt, getLocalTimeZone()) : now(getLocalTimeZone()))
	)

	const balances = $derived(await getBalances())
	const fromCurrency = $derived(balances.find((b) => b.id === fromBalanceId)?.currency)
	const toCurrency = $derived(balances.find((b) => b.id === toBalanceId)?.currency)
	// A deleted balance leaves its side's currency unknown, so both amounts stay visible.
	const sameCurrency = $derived(fromCurrency === toCurrency)

	const canSave = $derived(
		amount !== null &&
			amount >= 0.01 &&
			(sameCurrency || (receivedAmount !== null && receivedAmount >= 0.01)) &&
			fromBalanceId !== toBalanceId
	)
	let saving = $state(false)

	// Picking the balance the other side already uses swaps the two sides.
	function pickFrom(id: number | null) {
		if (id === toBalanceId) toBalanceId = fromBalanceId
		fromBalanceId = id
	}

	function pickTo(id: number | null) {
		if (id === fromBalanceId) fromBalanceId = toBalanceId
		toBalanceId = id
	}

	async function save() {
		if (!canSave || amount === null) return
		saving = true
		try {
			const values = {
				amount,
				receivedAmount: sameCurrency ? amount : receivedAmount!,
				date: date.toDate(getLocalTimeZone())
			}
			if (editing) await updateTransfer({ id: editing.id, ...values, fromBalanceId, toBalanceId })
			else if (fromBalanceId !== null && toBalanceId !== null)
				await createTransfer({ ...values, fromBalanceId, toBalanceId })
			onclose()
		} finally {
			saving = false
		}
	}
</script>

<ResponsiveDialog
	open={transfer !== null}
	title={editing ? 'Edit transfer' : 'New transfer'}
	{onclose}
	class="max-w-[440px]"
>
	<form
		class="flex flex-col gap-4 px-4 pb-4 md:px-6 md:py-5"
		onsubmit={(e) => {
			e.preventDefault()
			save()
		}}
	>
		<div class="grid grid-cols-2 gap-3">
			<div class="flex flex-col gap-1.5">
				<span class="caption">Date</span>
				<DatePicker
					bind:value={date}
					class="w-full rounded-[10px]! border-transparent bg-muted! px-3!"
					title={date.toString()}
				/>
			</div>
			<label class="flex flex-col gap-1.5">
				<span class="caption">{sameCurrency ? 'Amount' : 'Amount sent'}{fromCurrency ? ` (${fromCurrency})` : ''}</span>
				<AmountInput bind:value={amount} currency={fromCurrency ?? MAIN_CURRENCY} />
			</label>
		</div>

		<BalanceSelect bind:value={() => fromBalanceId, pickFrom} label="From" optional={false} {placeholder} />
		<BalanceSelect bind:value={() => toBalanceId, pickTo} label="To" optional={false} {placeholder} />

		{#if !sameCurrency}
			<label class="flex flex-col gap-1.5">
				<span class="caption">Amount received{toCurrency ? ` (${toCurrency})` : ''}</span>
				<AmountInput bind:value={receivedAmount} currency={toCurrency ?? MAIN_CURRENCY} />
			</label>
		{/if}

		<div class="mt-1 flex gap-2 md:justify-end">
			<Button type="button" variant="ghost" onclick={onclose} class="flex-1 rounded-full md:flex-none">Cancel</Button>
			<Button type="submit" disabled={saving || !canSave} class="flex-1 rounded-full md:flex-none">
				{editing ? 'Save changes' : 'Add transfer'}
			</Button>
		</div>
	</form>
</ResponsiveDialog>
