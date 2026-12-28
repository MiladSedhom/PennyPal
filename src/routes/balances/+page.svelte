<script lang="ts">
	import {
		confirmEarning,
		confirmTransfer,
		deleteBalance,
		deleteEarning,
		deleteTransfer,
		getBalances,
		getRecentEarnings,
		getRecentTransfers,
		setDefaultBalance
	} from '#lib/remote/balances.remote.js'
	import { resolve } from '$app/paths'
	import PaymentsForm from '#lib/components/payments-form.svelte'
	import { Button } from '#lib/components/ui/button/index.js'
	import { dialogs } from '#lib/components/pp/confirm-dialog/index.js'
	import { formatMoney } from '#lib/utils/index.js'
	import PlusIcon from '@lucide/svelte/icons/plus'
	import WalletIcon from '@lucide/svelte/icons/wallet'
	import PencilIcon from '@lucide/svelte/icons/pencil'
	import Trash2Icon from '@lucide/svelte/icons/trash-2'
	import CheckIcon from '@lucide/svelte/icons/check'
	import StarIcon from '@lucide/svelte/icons/star'
	import ArrowLeftRightIcon from '@lucide/svelte/icons/arrow-left-right'
	import BalanceDialog from './balance-dialog.svelte'
	import EarningDialog from './earning-dialog.svelte'
	import TransferDialog from './transfer-dialog.svelte'

	const balances = $derived(await getBalances())
	const earnings = $derived(await getRecentEarnings())
	const transfers = $derived(await getRecentTransfers())

	type Balance = (typeof balances)[number]
	type Earning = (typeof earnings)[number]
	type Transfer = (typeof transfers)[number]

	let openBalance = $state.raw<Balance | 'new' | null>(null)
	let openEarning = $state.raw<Earning | { balanceId: number } | null>(null)
	let openTransfer = $state.raw<Transfer | { fromBalanceId: number; toBalanceId: number } | null>(null)

	let paymentsForm = $state<PaymentsForm>()

	const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

	function confirmDeleteBalance(b: Balance) {
		dialogs.danger(() => deleteBalance(b.id), {
			title: `Delete “${b.name}”?`,
			message:
				"Its earnings are deleted too. Its payments are kept, without a balance. Its transfers stay on the other balance. This can't be undone.",
			confirmText: 'Delete balance'
		})
	}

	function confirmDeleteEarning(e: Earning) {
		dialogs.danger(() => deleteEarning(e.id), {
			title: 'Delete this earning?',
			message: `${formatMoney(e.amount, e.currency)} on ${dateFormat.format(e.createdAt)}${e.note ? ` — “${e.note}”` : ''}. This can't be undone.`,
			confirmText: 'Delete earning'
		})
	}

	const transferRoute = (t: Transfer) =>
		`${t.fromBalanceName ?? 'Deleted balance'} to ${t.toBalanceName ?? 'Deleted balance'}`

	function transferAmounts(t: Transfer) {
		const sent = t.fromCurrency && formatMoney(t.amount, t.fromCurrency)
		const received = t.toCurrency && formatMoney(t.receivedAmount, t.toCurrency)
		return sent && received && sent !== received ? `${sent} → ${received}` : (sent ?? received)
	}

	function confirmDeleteTransfer(t: Transfer) {
		dialogs.danger(() => deleteTransfer(t.id), {
			title: 'Delete this transfer?',
			message: `${transferAmounts(t)}, ${transferRoute(t)}, on ${dateFormat.format(t.createdAt)}. This can't be undone.`,
			confirmText: 'Delete transfer'
		})
	}
</script>

<svelte:head>
	<title>Balances · PennyPal</title>
</svelte:head>

{#snippet rowActions(kind: string, onedit: () => void, ondelete: () => void)}
	<Button
		variant="ghost"
		size="icon-sm"
		onclick={onedit}
		class="rounded-full text-faint hover:text-foreground"
		aria-label="Edit {kind}"
	>
		<PencilIcon class="size-3.5" />
	</Button>
	<Button
		variant="ghost"
		size="icon-sm"
		onclick={ondelete}
		class="rounded-full text-faint hover:text-destructive"
		aria-label="Delete {kind}"
	>
		<Trash2Icon class="size-3.5" />
	</Button>
{/snippet}

<div class="p-4 md:p-10 md:pt-4">
	<div class="mb-4 flex items-end justify-between">
		<h1 class="font-display text-xl font-bold tracking-[-0.03em] text-foreground md:text-2xl">Balances</h1>
		<div class="flex flex-wrap justify-end gap-2.5">
			{#if balances.length > 1}
				<Button
					variant="secondary"
					onclick={() => (openTransfer = { fromBalanceId: balances[0].id, toBalanceId: balances[1].id })}
				>
					<ArrowLeftRightIcon size={15} /> Transfer
				</Button>
			{/if}
			{#if balances.length > 0}
				<Button onclick={() => (openBalance = 'new')}><PlusIcon size={15} /> New balance</Button>
			{/if}
		</div>
	</div>

	{#if balances.length === 0}
		<div class="flex flex-col items-center gap-3 rounded-card border bg-card px-6 py-16 text-center">
			<span class="flex size-12 items-center justify-center rounded-full bg-muted text-faint">
				<WalletIcon size={20} />
			</span>
			<div class="text-[14.5px] font-semibold">No balances yet</div>
			<p class="m-0 max-w-[380px] text-balance text-[13.5px] text-muted-foreground">
				A balance tracks what's left somewhere, like a bank account or cash. Payments take from it and earnings add to
				it.
			</p>
			<Button onclick={() => (openBalance = 'new')}><PlusIcon size={15} /> New balance</Button>
		</div>
	{:else}
		<ul class="m-0 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
			{#each balances as b (b.id)}
				<li class="flex flex-col gap-4 rounded-card border bg-card p-4 md:p-5">
					<div class="flex items-center gap-1">
						<span class="min-w-0 flex-1 truncate text-[14.5px] font-semibold">{b.name}</span>
						<Button
							variant="ghost"
							size="icon-sm"
							onclick={() => setDefaultBalance(b.isDefault ? null : b.id)}
							aria-pressed={b.isDefault}
							aria-label="Use {b.name} for new payments"
							title={b.isDefault ? 'Used for new payments' : 'Use for new payments'}
							class={[
								'rounded-full',
								b.isDefault ? 'text-primary hover:text-primary' : 'text-faint hover:text-foreground'
							]}
						>
							<StarIcon class={['size-3.5', b.isDefault && 'fill-current']} />
						</Button>
						{@render rowActions(
							b.name,
							() => (openBalance = b),
							() => confirmDeleteBalance(b)
						)}
					</div>
					<div>
						<div
							class={[
								'font-display text-[28px] font-bold leading-none tracking-[-0.03em] tabular-nums',
								b.current < 0 && 'text-destructive'
							]}
						>
							{formatMoney(b.current, b.currency)}
						</div>
						<div class="mt-2.5 flex flex-wrap gap-x-3 text-[12.5px] tabular-nums text-muted-foreground">
							<span>{formatMoney(b.moneyIn, b.currency)} in</span>
							<span>{formatMoney(b.moneyOut, b.currency)} out</span>
							<span>since {dateFormat.format(b.startsAt)}</span>
						</div>
						{#if b.isDefault}
							<div class="mt-1 text-[12.5px] text-muted-foreground">Used for new payments</div>
						{/if}
					</div>
					<div class="flex flex-wrap gap-1.5">
						<Button variant="secondary" size="sm" onclick={() => paymentsForm?.openFor(b.id)} class="rounded-full">
							<PlusIcon class="size-3.5" /> Add payment
						</Button>
						<Button
							variant="secondary"
							size="sm"
							onclick={() => (openEarning = { balanceId: b.id })}
							class="rounded-full"
						>
							<PlusIcon class="size-3.5" /> Add earning
						</Button>
						<Button
							variant="ghost"
							size="sm"
							href={resolve('/balances/[id]', { id: String(b.id) })}
							class="rounded-full px-1.5 text-muted-foreground"
						>
							History
						</Button>
					</div>
				</li>
			{/each}
		</ul>

		<h2 class="mb-3 mt-8 font-display text-[19px] font-semibold tracking-[-0.02em]">Earnings</h2>
		<ul class="m-0 list-none overflow-hidden rounded-card border bg-card p-0">
			{#each earnings as e (e.id)}
				<li
					class={[
						'flex items-center gap-2 border-t border-border px-4 py-3 first:border-t-0 md:px-6',
						!e.confirmed && 'bg-warn/5'
					]}
				>
					<div class="min-w-0 flex-1">
						<div class="text-base font-semibold tabular-nums">{formatMoney(e.amount, e.currency)}</div>
						<div class="text-[13px] break-words text-muted-foreground">
							{[
								e.note,
								e.balanceName,
								dateFormat.format(e.createdAt),
								!e.counted && 'not counted, from before this balance'
							]
								.filter(Boolean)
								.join(' · ')}
						</div>
					</div>
					{#if !e.confirmed}
						<Button
							variant="secondary"
							size="sm"
							onclick={() => confirmEarning(e.id)}
							class="h-7 rounded-full px-2.5 text-[11.5px] font-semibold"
						>
							<CheckIcon class="size-3" /> Confirm
						</Button>
					{/if}
					{@render rowActions(
						'earning',
						() => (openEarning = e),
						() => confirmDeleteEarning(e)
					)}
				</li>
			{:else}
				<li class="px-4 py-8 text-center text-[13.5px] text-faint">No earnings yet.</li>
			{/each}
		</ul>

		{#if transfers.length > 0}
			<h2 class="mb-3 mt-8 font-display text-[19px] font-semibold tracking-[-0.02em]">Transfers</h2>
			<ul class="m-0 list-none overflow-hidden rounded-card border bg-card p-0">
				{#each transfers as t (t.id)}
					<li
						class={[
							'flex items-center gap-2 border-t border-border px-4 py-3 first:border-t-0 md:px-6',
							!t.confirmed && 'bg-warn/5'
						]}
					>
						<div class="min-w-0 flex-1">
							<div class="text-base font-semibold tabular-nums">{transferAmounts(t)}</div>
							<div class="text-[13px] break-words text-muted-foreground">
								{[
									transferRoute(t),
									dateFormat.format(t.createdAt),
									!t.counted && 'not counted, from before this balance'
								]
									.filter(Boolean)
									.join(' · ')}
							</div>
						</div>
						{#if !t.confirmed}
							<Button
								variant="secondary"
								size="sm"
								onclick={() => confirmTransfer(t.id)}
								class="h-7 rounded-full px-2.5 text-[11.5px] font-semibold"
							>
								<CheckIcon class="size-3" /> Confirm
							</Button>
						{/if}
						{@render rowActions(
							'transfer',
							() => (openTransfer = t),
							() => confirmDeleteTransfer(t)
						)}
					</li>
				{/each}
			</ul>
		{/if}
	{/if}
</div>

<BalanceDialog balance={openBalance} onclose={() => (openBalance = null)} />
<EarningDialog earning={openEarning} onclose={() => (openEarning = null)} />
<TransferDialog transfer={openTransfer} onclose={() => (openTransfer = null)} />
<PaymentsForm bind:this={paymentsForm} showTrigger={false} />
