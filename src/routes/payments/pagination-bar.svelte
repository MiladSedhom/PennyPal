<script lang="ts">
	import type { PaginationState } from '@tanstack/table-core'
	import { Button } from '#lib/components/ui/button/index.js'
	import { formatMoney } from '#lib/utils/index.js'
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left'
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right'

	let {
		pagination = $bindable(),
		total,
		sum
	}: {
		pagination: PaginationState
		total: number
		sum: number
	} = $props()

	const pageCount = $derived(Math.max(Math.ceil(total / pagination.pageSize), 1))
</script>

<div class="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-4 md:px-6">
	<div class="flex items-center gap-3">
		<Button
			variant="outline"
			size="icon-sm"
			onclick={() => (pagination.pageIndex -= 1)}
			disabled={pagination.pageIndex === 0}
			class="rounded-full text-muted-foreground"
			aria-label="Previous page"
		>
			<ChevronLeftIcon />
		</Button>
		<span class="caption">Page {pagination.pageIndex + 1} of {pageCount}</span>
		<Button
			variant="outline"
			size="icon-sm"
			onclick={() => (pagination.pageIndex += 1)}
			disabled={pagination.pageIndex + 1 >= pageCount}
			class="rounded-full text-muted-foreground"
			aria-label="Next page"
		>
			<ChevronRightIcon />
		</Button>
		<span class="caption ml-1">{total} total</span>
	</div>
	<div class="flex items-baseline gap-2.5">
		<span class="caption">Total</span>
		<span class="font-display text-[22px] font-bold tracking-[-0.02em] tabular-nums">{formatMoney(sum)}</span>
	</div>
</div>
