<script lang="ts">
	import ResponsiveDialog from '#lib/components/pp/responsive-dialog.svelte'
	import { Button } from '#lib/components/ui/button/index.js'
	import AmountInput from '#lib/components/amount-input.svelte'
	import DatePicker from '#lib/components/ui/date-picker/date-picker.svelte'
	import TagMultiSelect from '#lib/components/pp/tag-multiselect.svelte'
	import BalanceSelect from '#lib/components/balance-select.svelte'
	import ForeignAmountField from '#lib/components/foreign-amount-field.svelte'
	import { getBalances } from '#lib/remote/balances.remote.js'
	import { MAIN_CURRENCY, type Currency } from '#lib/currencies.js'
	import { updatePayment } from '#lib/remote/payments.remote.js'
	import { moveToDay } from '#lib/utils/move-to-day.js'
	import { CalendarDate } from '@internationalized/date'
	import CheckIcon from '@lucide/svelte/icons/check'
	import LoaderCircleIcon from '@lucide/svelte/icons/loader-circle'

	type Tag = { id: number; name: string; color: string; icon: string }
	type PaymentRow = {
		id: number
		amount: number
		foreign: { amount: number; currency: Currency } | null
		note: string | null
		createdAt: string | Date
		balanceId: number | null
		tags: Tag[]
	}

	let {
		payment,
		tags,
		onclose,
		onsaved
	}: {
		payment: PaymentRow | null
		tags: Tag[]
		onclose: () => void
		onsaved?: () => void
	} = $props()

	// Writable deriveds: editable copies that reset whenever a different payment opens.
	let amount = $derived<number | null>(payment?.amount ?? null)
	let note = $derived(payment?.note ?? '')
	let selectedTags = $derived(payment?.tags.map((t) => t.id) ?? [])
	let balanceId = $derived(payment?.balanceId ?? null)
	let foreignAmount = $derived<number | null>(payment?.foreign?.amount ?? null)
	const balances = $derived(await getBalances())
	const currency = $derived(balances.find((b) => b.id === balanceId)?.currency ?? MAIN_CURRENCY)
	const missingForeignAmount = $derived(currency !== MAIN_CURRENCY && !foreignAmount)
	let date = $derived.by(() => {
		const d = payment ? new Date(payment.createdAt) : new Date()
		return new CalendarDate(d.getFullYear(), d.getMonth() + 1, d.getDate())
	})

	let saving = $state(false)

	async function save() {
		if (!payment || !amount || amount < 0 || missingForeignAmount) return
		saving = true
		try {
			await updatePayment({
				id: payment.id,
				amount,
				note,
				tags: selectedTags,
				date: moveToDay(payment.createdAt, date),
				balanceId,
				foreignAmount
			})
			onsaved?.()
			onclose()
		} finally {
			saving = false
		}
	}
</script>

<ResponsiveDialog open={payment !== null} title="Edit payment" {onclose} class="max-w-[440px]">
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
			<div class="flex flex-col gap-1.5">
				<span class="caption">Amount (EGP)</span>
				<AmountInput bind:value={amount} aria-label="Amount" />
			</div>
		</div>

		<div class="flex flex-col gap-1.5">
			<span class="caption">Tags</span>
			<div class="rounded-[10px] bg-muted">
				<TagMultiSelect {tags} bind:selected={selectedTags} />
			</div>
		</div>

		<div class="flex flex-col gap-1.5">
			<span class="caption">Note</span>
			<input
				bind:value={note}
				placeholder="—"
				class="w-full rounded-[10px] border border-transparent bg-muted px-3 py-2 text-[13.5px] text-foreground"
			/>
		</div>

		<BalanceSelect bind:value={balanceId} label="Paid from" />
		<ForeignAmountField bind:value={foreignAmount} {currency} {amount} />

		<div class="mt-1 flex gap-2 md:justify-end">
			<button
				type="button"
				onclick={onclose}
				class="flex-1 border-none bg-transparent px-3 py-2 text-[13.5px] font-semibold text-muted-foreground hover:text-foreground md:flex-none"
			>
				Cancel
			</button>
			<Button
				type="submit"
				class="h-[36px] flex-1 gap-2 rounded-full bg-muted px-[18px] text-[13.5px] font-semibold text-foreground hover:bg-foreground/10 md:flex-none"
				disabled={saving || !amount || amount < 0 || missingForeignAmount}
			>
				{#if saving}
					<LoaderCircleIcon size={15} class="animate-spin" />
				{:else}
					<CheckIcon size={15} />
				{/if}
				Save changes
			</Button>
		</div>
	</form>
</ResponsiveDialog>
