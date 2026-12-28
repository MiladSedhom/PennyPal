<script lang="ts">
	import ResponsiveDialog from '#lib/components/pp/responsive-dialog.svelte'
	import BalanceSelect from '#lib/components/balance-select.svelte'
	import AmountInput from '#lib/components/amount-input.svelte'
	import DatePicker from '#lib/components/ui/date-picker/date-picker.svelte'
	import { Button } from '#lib/components/ui/button/index.js'
	import { createEarning, getBalances, updateEarning } from '#lib/remote/balances.remote.js'
	import { MAIN_CURRENCY } from '#lib/currencies.js'
	import { fromDate, getLocalTimeZone, now, toCalendarDate, type DateValue } from '@internationalized/date'

	type Earning = { id: number; amount: number; note: string | null; createdAt: Date; balanceId: number }

	let {
		earning,
		onclose,
		onsaved
	}: {
		/** An earning to edit, the balance to add a new one to, or null when closed. */
		earning: Earning | { balanceId: number } | null
		onclose: () => void
		onsaved?: () => void
	} = $props()

	const editing = $derived(earning && 'id' in earning ? earning : null)

	let amount = $derived<number | null>(editing?.amount ?? null)
	let note = $derived(editing?.note ?? '')
	let balanceId = $derived<number | null>(earning?.balanceId ?? null)
	let date = $derived<DateValue>(
		toCalendarDate(editing ? fromDate(editing.createdAt, getLocalTimeZone()) : now(getLocalTimeZone()))
	)

	const currency = $derived((await getBalances()).find((b) => b.id === balanceId)?.currency ?? MAIN_CURRENCY)
	const canSave = $derived(amount !== null && amount >= 0.01 && balanceId !== null)
	let saving = $state(false)

	async function save() {
		if (!canSave || amount === null || balanceId === null) return
		saving = true
		try {
			const values = { amount, note, date: date.toDate(getLocalTimeZone()), balanceId }
			if (editing) await updateEarning({ id: editing.id, ...values })
			else await createEarning(values)
			onclose()
			onsaved?.()
		} finally {
			saving = false
		}
	}
</script>

<ResponsiveDialog
	open={earning !== null}
	title={editing ? 'Edit earning' : 'Add earning'}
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
				<span class="caption">Amount ({currency})</span>
				<AmountInput bind:value={amount} {currency} />
			</label>
		</div>

		<BalanceSelect bind:value={balanceId} label="Goes to" optional={false} />

		<label class="flex flex-col gap-1.5">
			<span class="caption">Note</span>
			<input
				bind:value={note}
				placeholder="e.g. Salary"
				class="w-full rounded-[10px] border border-transparent bg-muted px-3 py-2 text-[13.5px] text-foreground"
			/>
		</label>

		<div class="mt-1 flex gap-2 md:justify-end">
			<Button type="button" variant="ghost" onclick={onclose} class="flex-1 rounded-full md:flex-none">Cancel</Button>
			<Button type="submit" disabled={saving || !canSave} class="flex-1 rounded-full md:flex-none">
				{editing ? 'Save changes' : 'Add earning'}
			</Button>
		</div>
	</form>
</ResponsiveDialog>
