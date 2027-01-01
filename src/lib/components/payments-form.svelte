<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js'
	import { createPayments, getPayments } from '#lib/remote/payments.remote.js'
	import { getTags } from '#lib/remote/tags.remote.js'
	import XIcon from '@lucide/svelte/icons/x'
	import PlusIcon from '@lucide/svelte/icons/plus'
	import CheckIcon from '@lucide/svelte/icons/check'
	import LoaderIcon from '@lucide/svelte/icons/loader-circle'
	import { MAIN_CURRENCY, type Currency } from '#lib/currencies.js'
	import AmountInput from '#lib/components/amount-input.svelte'
	import DatePicker from '#lib/components/ui/date-picker/date-picker.svelte'
	import { settled } from 'svelte'
	import { type DateValue, getLocalTimeZone, today } from '@internationalized/date'
	import * as Dialog from '#lib/components/ui/dialog/index.js'
	import * as Drawer from '#lib/components/ui/drawer/index.js'
	import { MediaQuery } from 'svelte/reactivity'
	import * as Kbd from '#lib/components/ui/kbd/index.js'
	import TagMultiSelect from '#lib/components/pp/tag-multiselect.svelte'
	import BalanceSelect from '#lib/components/balance-select.svelte'
	import { getBalances } from '#lib/remote/balances.remote.js'
	import { PersistedState } from 'runed'
	import { formatMoney } from '#lib/utils/index.js'

	const { onsaved, showTrigger = true }: { onsaved?: () => void; showTrigger?: boolean } = $props()

	let open = $state(false)
	const isDesktop = new MediaQuery('min-width: 768px')

	type PaymentRow = { amount: number | null; tags: number[]; note: string; date: DateValue }

	const blankPayment = (): PaymentRow => ({
		amount: null,
		tags: [],
		note: '',
		date: today(getLocalTimeZone())
	})
	const paymentsForms = $state<PaymentRow[]>([blankPayment()])

	const refs = $state<Record<keyof PaymentRow, (HTMLInputElement | null)[]>>({
		amount: [null],
		tags: [null],
		date: [null],
		note: [null]
	})

	const tags = $derived(await getTags())
	const balances = $derived(await getBalances())

	const defaultBalanceId = $derived(balances.find((b) => b.isDefault)?.id ?? null)
	let pickedBalanceId = $derived(defaultBalanceId)
	const paidFrom = $derived(balances.find((b) => b.id === pickedBalanceId))
	const balanceId = $derived(paidFrom?.id ?? null)
	const currency = $derived(paidFrom?.currency ?? MAIN_CURRENCY)

	const lastRates = new PersistedState<Partial<Record<Currency, number | null>>>('pp:exchange-rates', {})
	const rate = $derived(currency === MAIN_CURRENCY ? 1 : (lastRates.current[currency] ?? null))
	const inMainCurrency = (amount: number) => Math.round(amount * (rate ?? 0) * 100) / 100

	export function openFor(paidFromId: number) {
		pickedBalanceId = paidFromId
		open = true
	}

	// Rows left over from closing without saving keep the balance they were typed for.
	export function openForm() {
		const isUntouched = paymentsForms.every((p) => p.amount === null && p.tags.length === 0 && p.note === '')
		if (isUntouched) pickedBalanceId = defaultBalanceId
		open = true
	}

	const isPaymentComplete = (p: PaymentRow): p is PaymentRow & { amount: number } => p.amount !== null && p.amount > 0
	const completeRows = $derived(paymentsForms.filter(isPaymentComplete))
	const canSave = $derived(completeRows.length > 0 && rate !== null && rate > 0)
	const completeAmountTotal = $derived(completeRows.reduce((a, r) => a + r.amount, 0))

	async function focusDate(index: number) {
		await settled()
		refs.date[index]?.focus()
	}

	function addRow() {
		const lastDate = paymentsForms.at(-1)?.date ?? today(getLocalTimeZone())
		paymentsForms.push({ amount: null, tags: [], note: '', date: lastDate })

		for (const key in refs) refs[key as keyof typeof refs].push(null)

		focusDate(paymentsForms.length - 1)
	}

	function removeRow(index: number) {
		if (paymentsForms.length <= 1) return
		paymentsForms.splice(index, 1)
		for (const key in refs) refs[key as keyof typeof refs].splice(index, 1)
	}

	function addRowOnTab(e: KeyboardEvent, index: number) {
		if (e.key === 'Tab' && !e.shiftKey && index === paymentsForms.length - 1) {
			e.preventDefault()
			addRow()
		}
	}

	// Holding Backspace to clear a field stops there instead of running on into the previous one.
	function stepBack(e: KeyboardEvent, previous: HTMLElement | null) {
		e.preventDefault()
		if (!e.repeat) previous?.focus()
	}

	function noteKeydown(e: KeyboardEvent, index: number, hasTrailingButton: boolean) {
		if (!hasTrailingButton) addRowOnTab(e, index)
		if (e.key === 'Backspace' && paymentsForms[index].note === '') stepBack(e, refs.tags[index])
	}

	function amountKeydown(e: KeyboardEvent & { currentTarget: HTMLInputElement }, index: number) {
		if (e.key === 'Backspace' && e.currentTarget.value === '') stepBack(e, refs.date[index])
	}

	let rowAboutToDelete = $state<number | null>(null)

	// Backspace on the date marks the row, and a second press deletes it.
	function dateKeydown(e: KeyboardEvent, index: number) {
		if (e.key !== 'Backspace' || index === 0) {
			rowAboutToDelete = null
			return
		}
		e.preventDefault()
		if (e.repeat) return
		if (rowAboutToDelete !== index) {
			rowAboutToDelete = index
			return
		}
		refs.note[index - 1]?.focus()
		removeRow(index)
	}

	async function saveAllCompleted() {
		if (createPayments.pending > 0 || !canSave) return
		const unfinishedAmount = refs.amount.find((input) => input?.ariaInvalid === 'true')
		if (unfinishedAmount) return unfinishedAmount.focus()
		await createPayments({
			payments: completeRows.map((pf) => ({
				amount: inMainCurrency(pf.amount),
				foreignAmount: currency === MAIN_CURRENCY ? null : pf.amount,
				note: pf.note,
				tags: pf.tags,
				date: pf.date.toDate(getLocalTimeZone())
			})),
			balanceId
		}).updates(getPayments())
		paymentsForms.splice(0, paymentsForms.length, blankPayment())
		for (const key in refs) refs[key as keyof typeof refs].splice(0, refs[key as keyof typeof refs].length, null)
		open = false
		onsaved?.()
	}
</script>

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'n' && e.altKey) {
			if (open) open = false
			else openForm()
			e.preventDefault()
			return
		}
		// Ctrl/⌘+Enter commits every complete row, from anywhere in the dialog.
		if (open && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
			e.preventDefault()
			saveAllCompleted()
		}
	}}
/>

{#if showTrigger}
	<Button type="button" onclick={openForm}>
		<PlusIcon size={15} /> Add Payments
	</Button>
{/if}
{#snippet body()}
	<div
		class="hidden items-center gap-3 border-b border-border bg-muted px-7 py-3 md:grid md:grid-cols-[32px_190px_170px_1.4fr_1fr_32px]"
	>
		<span></span>
		<span class="font-mono text-xs font-semibold uppercase tracking-[0.04em] text-faint text-center">Date</span>
		<span class="font-mono text-xs font-semibold uppercase tracking-[0.04em] text-faint text-center">Amount</span>
		<span class="font-mono text-xs font-semibold uppercase tracking-[0.04em] text-faint text-center">Tags</span>
		<span class="font-mono text-xs font-semibold uppercase tracking-[0.04em] text-faint text-center">Note</span>
		<span></span>
	</div>

	<div class="min-h-0 overflow-y-auto md:h-[35vh] md:max-h-[55vh]">
		{#each paymentsForms as p, index (index)}
			<div
				class={[
					'relative grid grid-cols-[24px_1fr_1fr_32px] items-center gap-2 border-b border-border px-4 py-3 transition-colors md:grid-cols-[32px_190px_170px_1.4fr_1fr_32px] md:gap-3 md:px-7 md:py-2',
					rowAboutToDelete === index && 'bg-destructive/10'
				]}
			>
				{#if rowAboutToDelete === index}
					<span
						role="status"
						class="absolute bottom-0 left-1/2 z-10 -translate-x-1/2 translate-y-1/2 rounded-full bg-destructive px-3 py-1 text-[12px] font-semibold whitespace-nowrap text-white"
					>
						Press ⌫ again to delete this row
					</span>
				{/if}
				<span
					class="col-[1] row-[1] text-center font-mono text-[11px] tracking-[0.04em] text-faint md:col-auto md:row-auto"
				>
					{String(index + 1).padStart(2, '0')}
				</span>

				<DatePicker
					bind:value={p.date}
					bind:ref={refs.date[index]}
					class="col-[2/4] row-[1] w-full rounded-sm! border-transparent bg-muted! px-2.5! hover:bg-muted! md:bg-transparent! md:col-auto md:row-auto"
					title={p.date.toString()}
					onkeydown={(e) => dateKeydown(e, index)}
					onblur={() => (rowAboutToDelete = null)}
				/>

				<AmountInput
					bind:value={p.amount}
					bind:ref={refs.amount[index]}
					{currency}
					aria-label="Amount"
					onkeydown={(e) => amountKeydown(e, index)}
					class="col-[2] row-[2] md:col-auto md:row-auto"
					inputClass="rounded-sm px-2.5 md:bg-transparent"
				/>

				<div class="col-[3/5] row-[2] min-w-0 rounded-sm bg-muted md:col-auto md:row-auto md:bg-transparent">
					<TagMultiSelect
						{tags}
						bind:selected={p.tags}
						bind:trigger={refs.tags[index]}
						triggerProps={{
							onkeydown: (e) => {
								if (e.key === 'Backspace') stepBack(e, refs.amount[index])
							}
						}}
					/>
				</div>

				<input
					bind:value={p.note}
					bind:this={refs.note[index]}
					placeholder="—"
					onkeydown={(e) => noteKeydown(e, index, paymentsForms.length > 1)}
					class="col-[2/5] row-[3] w-full rounded-sm border border-transparent bg-muted px-2.5 py-2 text-[13.5px] text-foreground hover:bg-muted md:bg-transparent md:col-auto md:row-auto"
				/>

				<span class="col-[4] row-[1] flex items-center justify-center md:col-auto md:row-auto">
					{#if paymentsForms.length > 1}
						<Button
							variant="ghost"
							size="icon-sm"
							onclick={() => removeRow(index)}
							onkeydown={(e) => addRowOnTab(e, index)}
							class="size-6 rounded-full text-faint hover:text-foreground"
							aria-label="Remove row"
						>
							<XIcon class="size-3.5" />
						</Button>
					{/if}
				</span>
			</div>
		{/each}

		<div class="flex flex-wrap items-center justify-between gap-3 px-4 pb-4 pt-3 md:px-7">
			<Button
				variant="secondary"
				size="sm"
				onclick={addRow}
				class="rounded-full text-[12.5px] font-semibold text-muted-foreground hover:text-foreground"
			>
				<PlusIcon class="size-3.5" />
				Add Another Payment
			</Button>
			<BalanceSelect
				bind:value={() => balanceId, (id) => (pickedBalanceId = id)}
				label="Paid from"
				class="flex-row items-center"
			/>
			{#if currency !== MAIN_CURRENCY}
				<label class="flex items-center gap-2">
					<span class="caption">1 {currency} in EGP</span>
					<AmountInput
						bind:value={() => rate, (value) => (lastRates.current = { ...lastRates.current, [currency]: value })}
						decimals={4}
						class="w-28"
					/>
				</label>
				<span class="text-[13px] text-muted-foreground tabular-nums">
					{rate ? `= ${formatMoney(inMainCurrency(completeAmountTotal))}` : 'Needed to save'}
				</span>
			{/if}
		</div>
	</div>

	<!-- Sticky commit bar -->
	<div class="flex justify-center px-4 pb-4 pt-2 md:px-7 md:pb-5">
		<div
			class="flex w-full max-w-[1000px] flex-wrap items-center gap-3 rounded-2xl bg-foreground/85 px-4 py-3 text-background shadow-xl md:flex-nowrap md:gap-5 md:rounded-full md:px-6"
		>
			<div class="flex items-baseline gap-2">
				<span class="font-display text-[22px] font-bold tracking-[-0.02em] text-background">
					{formatMoney(completeAmountTotal, currency)}
				</span>
				<span class="hidden text-[13px] text-background/60 sm:inline">
					{completeRows.length} payment{completeRows.length === 1 ? '' : 's'} ready to be saved
				</span>
			</div>
			<div class="flex-1"></div>
			<Button
				variant="ghost"
				onclick={() => (open = false)}
				class="h-[36px] rounded-full px-3 text-[13.5px] font-semibold text-background/70 hover:bg-background/10 hover:text-background dark:hover:bg-background/10"
			>
				Cancel
			</Button>
			<Button
				type="button"
				class="h-[36px] gap-2 rounded-full px-[18px] text-[13.5px] font-semibold"
				disabled={!canSave || createPayments.pending > 0}
				onclick={saveAllCompleted}
			>
				{#if createPayments.pending > 0}
					<LoaderIcon size={15} class="animate-spin" />
					Saving…
				{:else}
					<CheckIcon size={15} />
					Save {completeRows.length} payment{completeRows.length === 1 ? '' : 's'}
				{/if}
			</Button>
		</div>
	</div>
{/snippet}

{#if isDesktop.current}
	<Dialog.Root bind:open>
		<Dialog.Content
			class="max-h-[90dvh] w-3/4 max-w-[1100px]! gap-0 rounded-2xl border-none bg-card p-0 shadow-2xl"
			showCloseButton={false}
			onOpenAutoFocus={(e) => {
				e.preventDefault()
				focusDate(0)
			}}
		>
			<div class="flex items-center justify-between border-b border-border p-4">
				<Dialog.Title class="m-0 font-display text-[22px] font-bold tracking-[-0.025em]">Add Payments</Dialog.Title>
				<div class="flex items-center gap-3">
					<span class="inline-flex items-center gap-4 text-[12px] text-faint">
						<span><Kbd.Root class="px-2">Tab</Kbd.Root> add row</span>
						<span><Kbd.Root class="px-2">⌫</Kbd.Root> remove</span>
						<span><Kbd.Root class="px-2">⌘ + ↵</Kbd.Root> save</span>
					</span>
					<Button
						variant="secondary"
						size="icon-sm"
						onclick={() => (open = false)}
						class="rounded-full text-muted-foreground hover:text-foreground"
						aria-label="Close"
					>
						<XIcon />
					</Button>
				</div>
			</div>
			{@render body()}
		</Dialog.Content>
	</Dialog.Root>
{:else}
	<Drawer.Root bind:open>
		<Drawer.Content class="data-[vaul-drawer-direction=bottom]:max-h-[92dvh]">
			<Drawer.Header>
				<Drawer.Title class="font-display text-[19px] font-bold tracking-[-0.025em]">Add Payments</Drawer.Title>
			</Drawer.Header>
			{@render body()}
		</Drawer.Content>
	</Drawer.Root>
{/if}
