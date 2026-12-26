<script lang="ts">
	import {
		confirmEarning,
		deleteBalance,
		deleteEarning,
		getBalances,
		getRecentEarnings
	} from '#lib/remote/balances.remote.js'
	import { Button } from '#lib/components/ui/button/index.js'
	import { dialogs } from '#lib/components/pp/confirm-dialog/index.js'
	import { formatMoney } from '#lib/utils/index.js'
	import PlusIcon from '@lucide/svelte/icons/plus'
	import WalletIcon from '@lucide/svelte/icons/wallet'
	import PencilIcon from '@lucide/svelte/icons/pencil'
	import Trash2Icon from '@lucide/svelte/icons/trash-2'
	import CheckIcon from '@lucide/svelte/icons/check'
	import BalanceDialog from './balance-dialog.svelte'
	import EarningDialog from './earning-dialog.svelte'

	const balances = $derived(await getBalances())
	const earnings = $derived(await getRecentEarnings())

	type Balance = (typeof balances)[number]
	type Earning = (typeof earnings)[number]

	let openBalance = $state.raw<Balance | 'new' | null>(null)
	let openEarning = $state.raw<Earning | { balanceId: number } | null>(null)

	const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

	function confirmDeleteBalance(b: Balance) {
		dialogs.danger(() => deleteBalance(b.id), {
			title: `Delete “${b.name}”?`,
			message: "Its earnings are deleted too. Its payments are kept, without a balance. This can't be undone.",
			confirmText: 'Delete balance'
		})
	}

	function confirmDeleteEarning(e: Earning) {
		dialogs.danger(() => deleteEarning(e.id), {
			title: 'Delete this earning?',
			message: `${formatMoney(e.amount)} on ${dateFormat.format(e.createdAt)}${e.note ? ` — “${e.note}”` : ''}. This can't be undone.`,
			confirmText: 'Delete earning'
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
		{#if balances.length > 0}
			<Button onclick={() => (openBalance = 'new')}><PlusIcon size={15} /> New balance</Button>
		{/if}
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
		<ul class="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
			{#each balances as b (b.id)}
				<li class="flex flex-col gap-4 rounded-card border bg-card p-4 md:p-5">
					<div class="flex items-center gap-1">
						<span class="min-w-0 flex-1 truncate text-[14.5px] font-semibold">{b.name}</span>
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
							{formatMoney(b.current)}
						</div>
						<div class="mt-2.5 flex flex-wrap gap-x-3 text-[12.5px] tabular-nums text-muted-foreground">
							<span>{formatMoney(b.earned)} in</span>
							<span>{formatMoney(b.spent)} out</span>
							<span>since {dateFormat.format(b.startsAt)}</span>
						</div>
					</div>
					<Button
						variant="secondary"
						size="sm"
						onclick={() => (openEarning = { balanceId: b.id })}
						class="self-start rounded-full"
					>
						<PlusIcon class="size-3.5" /> Add earning
					</Button>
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
						<div class="text-base font-semibold tabular-nums">{formatMoney(e.amount)}</div>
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
	{/if}
</div>

<BalanceDialog balance={openBalance} onclose={() => (openBalance = null)} />
<EarningDialog earning={openEarning} onclose={() => (openEarning = null)} />
