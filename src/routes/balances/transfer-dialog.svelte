<script lang="ts">
	import ResponsiveDialog from '#lib/components/pp/responsive-dialog.svelte'
	import BalanceSelect from '#lib/components/balance-select.svelte'
	import DatePicker from '#lib/components/ui/date-picker/date-picker.svelte'
	import { Button } from '#lib/components/ui/button/index.js'
	import { createTransfer, updateTransfer } from '#lib/remote/balances.remote.js'
	import { fromDate, getLocalTimeZone, now, toCalendarDate, type DateValue } from '@internationalized/date'

	type Transfer = {
		id: number
		amount: number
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
	let fromBalanceId = $derived<number | null>(transfer?.fromBalanceId ?? null)
	let toBalanceId = $derived<number | null>(transfer?.toBalanceId ?? null)
	let date = $derived<DateValue>(
		toCalendarDate(editing ? fromDate(editing.createdAt, getLocalTimeZone()) : now(getLocalTimeZone()))
	)

	const canSave = $derived(amount !== null && amount >= 0.01 && fromBalanceId !== toBalanceId)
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
			const values = { amount, date: date.toDate(getLocalTimeZone()) }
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
				<span class="caption">Amount (EGP)</span>
				<input
					type="number"
					bind:value={amount}
					placeholder="0"
					step="any"
					min="0"
					class="w-full rounded-[10px] border border-transparent bg-muted px-3 py-2 text-right font-mono text-[13.5px] font-medium text-foreground"
				/>
			</label>
		</div>

		<BalanceSelect bind:value={() => fromBalanceId, pickFrom} label="From" optional={false} {placeholder} />
		<BalanceSelect bind:value={() => toBalanceId, pickTo} label="To" optional={false} {placeholder} />

		<div class="mt-1 flex gap-2 md:justify-end">
			<Button type="button" variant="ghost" onclick={onclose} class="flex-1 rounded-full md:flex-none">Cancel</Button>
			<Button type="submit" disabled={saving || !canSave} class="flex-1 rounded-full md:flex-none">
				{editing ? 'Save changes' : 'Add transfer'}
			</Button>
		</div>
	</form>
</ResponsiveDialog>
