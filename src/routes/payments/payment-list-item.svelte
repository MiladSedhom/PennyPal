<script lang="ts">
	import type { ComponentProps } from 'svelte'
	import TagChip from '#lib/components/pp/tag-chip.svelte'
	import { formatMoney } from '#lib/utils/index.js'
	import RepeatIcon from '@lucide/svelte/icons/repeat'
	import PaymentActions from './payment-actions.svelte'
	import { formatRowDate } from './payments-format'

	let { row, showDate = false, ...actions }: ComponentProps<typeof PaymentActions> & { showDate?: boolean } = $props()
</script>

<li class={['flex items-start gap-3 border-b border-border px-4 py-3', !row.confirmed && 'bg-warn/5']}>
	<div class="flex min-w-0 flex-1 flex-col gap-2">
		<div class="flex items-baseline gap-2">
			<span class="text-base font-semibold tabular-nums">{formatMoney(row.amount)}</span>
			{#if row.foreign}
				<span class="text-xs font-normal text-muted-foreground tabular-nums">
					{formatMoney(row.foreign.amount, row.foreign.currency)}
				</span>
			{/if}
			{#if row.recurringPaymentId}
				<RepeatIcon
					class="size-3 shrink-0 self-center text-muted-foreground"
					aria-label="Created by a recurring payment"
				/>
			{/if}
			{#if showDate}
				<span class="text-xs text-muted-foreground tabular-nums">{formatRowDate(row.createdAt)}</span>
			{/if}
		</div>
		{#if row.tags.length > 0}
			<span class="flex flex-wrap gap-1.5">
				{#each row.tags as tag (tag.id)}
					<TagChip name={tag.name} color={tag.color} icon={tag.icon} size="sm" />
				{/each}
			</span>
		{/if}
		{#if row.note}
			<span class="min-w-0 text-[13px] break-words text-muted-foreground">{row.note}</span>
		{/if}
	</div>
	<PaymentActions {row} {...actions} />
</li>
