<script lang="ts">
	import TagChip from '#lib/components/pp/tag-chip.svelte'
	import { formatMoney } from '#lib/utils/index.js'
	import RepeatIcon from '@lucide/svelte/icons/repeat'
	import PaymentActions from './payment-actions.svelte'
	import { formatRowDate, type Row } from './payments-format'

	let {
		rows,
		...actions
	}: {
		rows: Row[]
		onedit: (row: Row) => void
		ondelete: (row: Row) => void
		onconfirm: (row: Row) => void
	} = $props()
</script>

{#if rows.length === 0}
	<p class="px-4 py-12 text-center text-sm text-faint">No payments match your filters.</p>
{:else}
	<ul class="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3 p-3 md:p-4">
		{#each rows as row (row.id)}
			<li
				class={['flex flex-col gap-3 rounded-xl p-4 transition-colors', row.confirmed ? 'bg-muted/60' : 'bg-warn/10']}
			>
				<div>
					<div class="text-lg font-semibold tabular-nums">{formatMoney(row.amount)}</div>
					<div class="flex items-center gap-1.5 text-xs text-muted-foreground">
						{formatRowDate(row.createdAt)}
						{#if row.foreign}
							<span class="text-xs font-normal text-muted-foreground tabular-nums">
								{formatMoney(row.foreign.amount, row.foreign.currency)}
							</span>
						{/if}
						{#if row.recurringPaymentId}
							<RepeatIcon class="size-3" aria-label="Created by a recurring payment" />
						{/if}
					</div>
				</div>
				{#if row.note}
					<p class="m-0 line-clamp-3 text-[13px] break-words text-muted-foreground" title={row.note}>{row.note}</p>
				{/if}
				<div class="mt-auto flex items-end justify-between gap-2">
					<div class="flex min-w-0 flex-wrap gap-1.5 self-center">
						{#each row.tags as tag (tag.id)}
							<TagChip name={tag.name} color={tag.color} icon={tag.icon} size="sm" />
						{:else}
							<span class="text-xs text-faint">Untagged</span>
						{/each}
					</div>
					<PaymentActions {row} {...actions} />
				</div>
			</li>
		{/each}
	</ul>
{/if}
