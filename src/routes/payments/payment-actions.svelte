<script lang="ts">
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js'
	import { Button } from '#lib/components/ui/button/index.js'
	import CheckIcon from '@lucide/svelte/icons/check'
	import EllipsisIcon from '@lucide/svelte/icons/ellipsis'
	import PencilIcon from '@lucide/svelte/icons/pencil'
	import Trash2Icon from '@lucide/svelte/icons/trash-2'
	import type { Row } from './payments-format'

	let {
		row,
		onedit,
		ondelete,
		onconfirm
	}: {
		row: Row
		onedit: (row: Row) => void
		ondelete: (row: Row) => void
		onconfirm: (row: Row) => void
	} = $props()
</script>

<div class="flex shrink-0 items-center gap-1">
	{#if !row.confirmed}
		<Button
			variant="secondary"
			size="sm"
			onclick={() => onconfirm(row)}
			class="h-7 rounded-full px-2.5 text-[11.5px] font-semibold"
		>
			<CheckIcon class="size-3" /> Confirm
		</Button>
	{/if}
	<DropdownMenu.Root>
		<DropdownMenu.Trigger>
			{#snippet child({ props })}
				<Button
					{...props}
					variant="ghost"
					size="icon-sm"
					class="rounded-full text-faint hover:text-foreground"
					aria-label="Payment actions"
				>
					<EllipsisIcon class="size-4" />
				</Button>
			{/snippet}
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="end">
			<DropdownMenu.Item onSelect={() => onedit(row)}>
				<PencilIcon /> Edit
			</DropdownMenu.Item>
			<DropdownMenu.Item variant="destructive" onSelect={() => ondelete(row)}>
				<Trash2Icon /> Delete
			</DropdownMenu.Item>
		</DropdownMenu.Content>
	</DropdownMenu.Root>
</div>
