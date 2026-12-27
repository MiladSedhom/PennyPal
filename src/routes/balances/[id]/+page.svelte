<script lang="ts">
	import { page } from '$app/state'
	import { resolve } from '$app/paths'
	import { getBalanceHistory, getBalances } from '#lib/remote/balances.remote.js'
	import PaymentsForm from '#lib/components/payments-form.svelte'
	import { Button } from '#lib/components/ui/button/index.js'
	import { formatMoney } from '#lib/utils/index.js'
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left'
	import PlusIcon from '@lucide/svelte/icons/plus'
	import EarningDialog from '../earning-dialog.svelte'

	const PAGE_SIZE = 50

	const balanceId = $derived(Number(page.params.id))
	let limit = $state(PAGE_SIZE)

	const { entries, hasMore } = $derived(await getBalanceHistory({ balanceId, limit }))
	const balance = $derived((await getBalances()).find((b) => b.id === balanceId))

	const countedEntries = $derived(entries.filter((e) => e.counted))
	const earlierEntries = $derived(entries.filter((e) => !e.counted))
	const reachedStart = $derived(!hasMore || earlierEntries.length > 0)

	let paymentsForm = $state<PaymentsForm>()
	let addingEarning = $state(false)

	const refreshHistory = () => getBalanceHistory({ balanceId, limit }).refresh()

	type Entry = (typeof entries)[number]

	const kindLabel = { payment: 'Payment', earning: 'Earning', transfer: 'Transfer' } as const
	const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
</script>

<svelte:head>
	<title>{balance?.name ?? 'Balance'} history · PennyPal</title>
</svelte:head>

{#snippet entryRow(e: Entry)}
	<li class={['flex items-center gap-4 border-t border-border px-4 py-3 md:px-6', !e.confirmed && 'bg-warn/5']}>
		<div class="min-w-0 flex-1">
			<div class="text-[14.5px] font-medium break-words">{e.label || kindLabel[e.kind]}</div>
			<div class="text-[13px] text-muted-foreground">
				{[kindLabel[e.kind], dateFormat.format(e.createdAt), !e.confirmed && 'pending'].filter(Boolean).join(' · ')}
			</div>
		</div>
		<div class="shrink-0 text-right tabular-nums">
			<div class={['text-base font-semibold', e.change > 0 && 'text-primary']}>
				{e.change > 0 ? '+' : '−'}{formatMoney(Math.abs(e.change), balance?.currency)}
			</div>
			<div class="text-[13px] text-muted-foreground">
				{e.counted ? `${formatMoney(e.left, balance?.currency)} left` : 'not counted'}
			</div>
		</div>
	</li>
{/snippet}

{#if balance}
	<div class="p-4 md:p-10 md:pt-4">
		<a
			href={resolve('/balances')}
			class="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted-foreground no-underline hover:text-foreground"
		>
			<ArrowLeftIcon class="size-3.5" /> Balances
		</a>
		<div class="mb-4 mt-2 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
			<h1 class="min-w-0 font-display text-xl font-bold tracking-[-0.03em] break-words text-foreground md:text-2xl">
				{balance.name}
			</h1>
			<div
				class={[
					'font-display text-xl font-bold tracking-[-0.03em] tabular-nums md:text-2xl',
					balance.current < 0 && 'text-destructive'
				]}
			>
				{formatMoney(balance.current, balance.currency)}
			</div>
		</div>

		<div class="mb-4 flex flex-wrap gap-2">
			<Button variant="secondary" size="sm" onclick={() => paymentsForm?.openFor(balanceId)} class="rounded-full">
				<PlusIcon class="size-3.5" /> Add payment
			</Button>
			<Button variant="secondary" size="sm" onclick={() => (addingEarning = true)} class="rounded-full">
				<PlusIcon class="size-3.5" /> Add earning
			</Button>
		</div>

		<ul class="m-0 list-none overflow-hidden rounded-card border bg-card p-0 [&>li:first-child]:border-t-0">
			{#each countedEntries as e (`${e.kind}-${e.id}`)}
				{@render entryRow(e)}
			{/each}
			{#if reachedStart}
				<li class="flex items-center gap-4 border-t border-border bg-muted/50 px-4 py-3 md:px-6">
					<div class="min-w-0 flex-1">
						<div class="text-[14.5px] font-medium">Starting amount</div>
						<div class="text-[13px] text-muted-foreground">{dateFormat.format(balance.startsAt)}</div>
					</div>
					<div class="shrink-0 text-base font-semibold tabular-nums">
						{formatMoney(balance.startingAmount, balance.currency)}
					</div>
				</li>
			{/if}
			{#each earlierEntries as e (`${e.kind}-${e.id}`)}
				{@render entryRow(e)}
			{/each}
		</ul>

		{#if hasMore}
			<div class="mt-4 flex justify-center">
				<Button variant="secondary" onclick={() => (limit += PAGE_SIZE)} class="rounded-full">Show more</Button>
			</div>
		{/if}
	</div>
{/if}

<PaymentsForm bind:this={paymentsForm} showTrigger={false} onsaved={refreshHistory} />
<EarningDialog
	earning={addingEarning ? { balanceId } : null}
	onclose={() => (addingEarning = false)}
	onsaved={refreshHistory}
/>
