<script lang="ts">
	import ResponsiveDialog from '#lib/components/pp/responsive-dialog.svelte'
	import * as Select from '#lib/components/ui/select/index.js'
	import { CURRENCIES, MAIN_CURRENCY, type Currency } from '#lib/currencies.js'
	import AmountInput from '#lib/components/amount-input.svelte'
	import DatePicker from '#lib/components/ui/date-picker/date-picker.svelte'
	import { Button } from '#lib/components/ui/button/index.js'
	import { createBalance, updateBalance } from '#lib/remote/balances.remote.js'
	import { fromDate, getLocalTimeZone, isSameDay, toCalendarDate, today, type DateValue } from '@internationalized/date'

	type Balance = {
		id: number
		name: string
		currency: Currency
		startingAmount: number
		startsAt: Date
		moneyIn: number
		moneyOut: number
	}

	let {
		balance,
		onclose
	}: {
		/** A balance to edit, 'new' for create mode, or null when closed. */
		balance: Balance | 'new' | null
		onclose: () => void
	} = $props()

	const editing = $derived(balance !== null && balance !== 'new' ? balance : null)

	let name = $derived(editing?.name ?? '')
	let currency = $derived<Currency>(editing?.currency ?? MAIN_CURRENCY)
	const currencyNames = new Intl.DisplayNames('en', { type: 'currency' })
	let startingAmount = $derived<number | null>(editing?.startingAmount ?? null)
	const savedStartDate = $derived(editing && toCalendarDate(fromDate(editing.startsAt, getLocalTimeZone())))
	let startDate = $derived<DateValue>(savedStartDate ?? today(getLocalTimeZone()))

	const toCents = (amount: number) => Math.round(amount * 100) / 100
	const changeSinceStart = $derived(editing ? editing.moneyIn - editing.moneyOut : 0)

	const canSave = $derived(name.trim() !== '' && startingAmount !== null)
	let saving = $state(false)

	async function save() {
		if (!balance || startingAmount === null || !canSave) return
		saving = true
		try {
			const values = { name, startingAmount, startsAt: startDate.toDate(getLocalTimeZone()) }
			if (editing) await updateBalance({ id: editing.id, ...values })
			else await createBalance({ ...values, currency })
			onclose()
		} finally {
			saving = false
		}
	}
</script>

<ResponsiveDialog
	open={balance !== null}
	title={editing ? 'Edit balance' : 'New balance'}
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
		<label class="flex flex-col gap-1.5">
			<span class="caption">Name</span>
			<input
				bind:value={name}
				maxlength="255"
				placeholder="e.g. Bank account"
				class="w-full rounded-[10px] border border-transparent bg-muted px-3 py-2 text-[13.5px] text-foreground"
			/>
		</label>

		{#if !editing}
			<div class="flex flex-col gap-1.5">
				<span class="caption">Currency</span>
				<Select.Root type="single" bind:value={currency}>
					<Select.Trigger
						aria-label="Currency"
						class="w-full rounded-[10px] border-transparent bg-muted text-[13.5px] font-medium"
					>
						{currency} · {currencyNames.of(currency)}
					</Select.Trigger>
					<Select.Content class="max-h-72 rounded-xl border-none bg-card shadow-xl">
						{#each CURRENCIES as code (code)}
							<Select.Item value={code} label="{code} · {currencyNames.of(code)}" />
						{/each}
					</Select.Content>
				</Select.Root>
				<span class="text-[12px] text-faint">You can't change this later.</span>
			</div>
		{/if}

		<div class="flex flex-col gap-1.5">
			<div class="grid grid-cols-2 gap-3">
				<div class="flex flex-col gap-1.5">
					<span class="caption">Start date</span>
					<DatePicker
						bind:value={startDate}
						class="w-full rounded-[10px]! border-transparent bg-muted! px-3!"
						title={startDate.toString()}
					/>
				</div>
				<label class="flex flex-col gap-1.5">
					<span class="caption">Starting amount ({currency})</span>
					<AmountInput bind:value={startingAmount} {currency} />
				</label>
			</div>
			<span class="text-[12px] text-faint">
				What was in it at the start of that day. Payments, earnings and transfers from then on change it.
			</span>
		</div>

		{#if savedStartDate && isSameDay(startDate, savedStartDate)}
			<label class="flex flex-col gap-1.5">
				<span class="caption">In it right now ({currency})</span>
				<AmountInput
					{currency}
					bind:value={
						() => (startingAmount === null ? null : toCents(startingAmount + changeSinceStart)),
						(current) => (startingAmount = current === null ? null : toCents(current - changeSinceStart))
					}
				/>
				<span class="text-[12px] text-faint">
					If this doesn't match the real amount, type the real one and the starting amount follows.
				</span>
			</label>
		{/if}

		<div class="mt-1 flex gap-2 md:justify-end">
			<Button type="button" variant="ghost" onclick={onclose} class="flex-1 rounded-full md:flex-none">Cancel</Button>
			<Button type="submit" disabled={saving || !canSave} class="flex-1 rounded-full md:flex-none">
				{editing ? 'Save changes' : 'Create balance'}
			</Button>
		</div>
	</form>
</ResponsiveDialog>
