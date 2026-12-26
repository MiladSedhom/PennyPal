<script lang="ts">
	import ResponsiveDialog from '#lib/components/pp/responsive-dialog.svelte'
	import { Button } from '#lib/components/ui/button/index.js'
	import { createBalance, updateBalance } from '#lib/remote/balances.remote.js'
	import { getLocalTimeZone, today } from '@internationalized/date'

	type Balance = { id: number; name: string; current: number }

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
	let currentAmount = $derived<number | null>(editing?.current ?? null)

	const canSave = $derived(name.trim() !== '' && typeof currentAmount === 'number')
	let saving = $state(false)

	async function save() {
		if (!balance || typeof currentAmount !== 'number' || !canSave) return
		saving = true
		try {
			if (editing) {
				await updateBalance({ id: editing.id, name, correction: currentAmount - editing.current })
			} else {
				await createBalance({
					name,
					currentAmount,
					startsAt: today(getLocalTimeZone()).toDate(getLocalTimeZone())
				})
			}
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
	class="max-w-[400px]"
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

		<label class="flex flex-col gap-1.5">
			<span class="caption">In it right now (EGP)</span>
			<input
				type="number"
				bind:value={currentAmount}
				step="any"
				placeholder="0"
				class="w-full rounded-[10px] border border-transparent bg-muted px-3 py-2 text-right font-mono text-[13.5px] font-medium text-foreground"
			/>
			<span class="text-[12px] text-faint">
				{editing
					? 'Change this if it no longer matches the real amount.'
					: 'Payments, earnings and transfers from today on will change it.'}
			</span>
		</label>

		<div class="mt-1 flex gap-2 md:justify-end">
			<Button type="button" variant="ghost" onclick={onclose} class="flex-1 rounded-full md:flex-none">Cancel</Button>
			<Button type="submit" disabled={saving || !canSave} class="flex-1 rounded-full md:flex-none">
				{editing ? 'Save changes' : 'Create balance'}
			</Button>
		</div>
	</form>
</ResponsiveDialog>
