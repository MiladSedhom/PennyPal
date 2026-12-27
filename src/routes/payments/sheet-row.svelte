<script lang="ts">
	import { fromDate, getLocalTimeZone, isSameDay, toCalendarDate, type DateValue } from '@internationalized/date'
	import AmountInput from '#lib/components/amount-input.svelte'
	import DatePicker from '#lib/components/ui/date-picker/date-picker.svelte'
	import TagMultiSelect from '#lib/components/pp/tag-multiselect.svelte'
	import { Button } from '#lib/components/ui/button/index.js'
	import { MAIN_CURRENCY, type Currency } from '#lib/currencies.js'
	import { updatePayment } from '#lib/remote/payments.remote.js'
	import { moveToDay } from '#lib/utils/move-to-day.js'
	import CheckIcon from '@lucide/svelte/icons/check'
	import LoaderCircleIcon from '@lucide/svelte/icons/loader-circle'
	import Trash2Icon from '@lucide/svelte/icons/trash-2'
	import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert'
	import type { Row, Tag } from './payments-format'

	let {
		row,
		tags,
		balances,
		onsaved,
		onedit,
		ondelete,
		onconfirm
	}: {
		row: Row
		tags: Tag[]
		balances: { id: number; name: string; currency: Currency }[]
		onsaved: () => void
		onedit: (row: Row) => void
		ondelete: (row: Row) => void
		onconfirm: (row: Row) => void
	} = $props()

	// Derived from the saved value alone, so another cell's save can't undo what's being typed here.
	const savedAmount = $derived(row.amount)
	let amount = $derived<number | null>(savedAmount)
	const savedTags = $derived(row.tags.map((t) => t.id).join())
	let selectedTags = $derived(savedTags === '' ? [] : savedTags.split(',').map(Number))
	const date = $derived<DateValue>(toCalendarDate(fromDate(new Date(row.createdAt), getLocalTimeZone())))

	let saving = $state(0)
	let failed = $state(false)

	async function save(change: Omit<Parameters<typeof updatePayment>[0], 'id'>) {
		saving += 1
		failed = false
		try {
			await updatePayment({ id: row.id, ...change })
			onsaved()
		} catch {
			failed = true
		} finally {
			saving -= 1
		}
	}

	function pickBalance(select: HTMLSelectElement) {
		const picked = balances.find((b) => String(b.id) === select.value)
		if (!picked || picked.currency === MAIN_CURRENCY) return save({ balanceId: picked?.id ?? null })
		// Another currency needs a second amount, which only the edit dialog asks for.
		select.value = String(row.balanceId ?? '')
		onedit({ ...row, balanceId: picked.id, foreign: null })
	}

	// Enter and the up/down arrows move within a column, like a spreadsheet.
	function moveBetweenRows(e: KeyboardEvent & { currentTarget: HTMLInputElement }) {
		if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) return
		e.preventDefault()
		const input = e.currentTarget
		const column = [
			...(input.closest('tbody')?.querySelectorAll<HTMLInputElement>(`[data-column="${input.dataset.column}"]`) ?? [])
		]
		const goesUp = e.key === 'ArrowUp' || e.shiftKey
		const next = column[column.indexOf(input) + (goesUp ? -1 : 1)]
		input.blur()
		next?.focus()
		next?.select()
	}

	function saveAmount() {
		if (!amount || amount < 0) amount = savedAmount
		else if (amount !== savedAmount) save({ amount })
	}
</script>

<tr
	class={[
		'group border-b border-border [&>td]:border-r [&>td]:border-border [&>td]:p-0 [&>td]:focus-within:bg-muted/60 [&>td:last-child]:border-r-0',
		!row.confirmed && 'bg-warn/5'
	]}
>
	<td>
		<DatePicker
			bind:value={() => date, (day) => day && !isSameDay(day, date) && save({ date: moveToDay(row.createdAt, day) })}
			class="w-full rounded-none! border-none! bg-transparent! px-3! text-[13px]! shadow-none"
			aria-label="Date"
		/>
	</td>
	<td>
		<AmountInput
			bind:value={amount}
			savesOnBlur
			onblur={saveAmount}
			onkeydown={moveBetweenRows}
			aria-label="Amount"
			data-column="amount"
			class="text-right"
			inputClass="rounded-none bg-transparent"
		/>
	</td>
	<td>
		<TagMultiSelect
			{tags}
			bind:selected={
				() => selectedTags,
				(ids) => {
					selectedTags = ids
					save({ tags: ids })
				}
			}
		/>
	</td>
	<td>
		<input
			value={row.note ?? ''}
			onchange={(e) => save({ note: e.currentTarget.value })}
			onkeydown={moveBetweenRows}
			aria-label="Note"
			data-column="note"
			placeholder="—"
			class="w-full border border-transparent bg-transparent px-3 py-2 text-foreground placeholder:text-faint"
		/>
	</td>
	{#if balances.length > 0}
		<td>
			<select
				value={row.balanceId ?? ''}
				onchange={(e) => pickBalance(e.currentTarget)}
				aria-label="Paid from"
				class="w-full border border-transparent bg-transparent px-2 py-2 text-foreground"
			>
				<option value="" class="bg-card">No balance</option>
				{#each balances as b (b.id)}
					<option value={b.id} class="bg-card">{b.name}</option>
				{/each}
			</select>
		</td>
	{/if}
	<td>
		<div class="flex items-center justify-end gap-0.5 px-2">
			{#if saving > 0}
				<LoaderCircleIcon class="size-3.5 animate-spin text-faint" aria-label="Saving" />
			{:else if failed}
				<span role="alert" title="Not saved"
					><TriangleAlertIcon class="size-3.5 text-destructive" aria-label="Not saved" /></span
				>
			{/if}
			{#if !row.confirmed}
				<Button
					variant="ghost"
					size="icon-sm"
					onclick={() => onconfirm(row)}
					class="size-7 rounded-full"
					aria-label="Confirm payment"
					title="Confirm"
				>
					<CheckIcon class="size-3.5" />
				</Button>
			{/if}
			<Button
				variant="ghost"
				size="icon-sm"
				onclick={() => ondelete(row)}
				class="size-7 rounded-full text-faint hover:text-destructive"
				aria-label="Delete payment"
			>
				<Trash2Icon class="size-3.5" />
			</Button>
		</div>
	</td>
</tr>
