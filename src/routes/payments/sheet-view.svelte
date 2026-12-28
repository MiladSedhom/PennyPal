<script lang="ts">
	import { getBalances } from '#lib/remote/balances.remote.js'
	import SheetRow from './sheet-row.svelte'
	import type { Row, Tag } from './payments-format'

	let {
		rows,
		tags,
		...actions
	}: {
		rows: Row[]
		tags: Tag[]
		onsaved: () => void
		onedit: (row: Row) => void
		ondelete: (row: Row) => void
		onconfirm: (row: Row) => void
	} = $props()

	const balances = $derived(await getBalances())
</script>

{#if rows.length === 0}
	<p class="px-4 py-12 text-center text-sm text-faint">No payments match your filters.</p>
{:else}
	<div class="relative overflow-x-auto">
		<table class="w-full min-w-[720px] table-fixed border-collapse text-[13.5px]">
			<thead>
				<tr
					class="border-b border-border text-left font-mono text-xs font-semibold tracking-[0.04em] text-faint uppercase"
				>
					<th class="w-[170px] px-3 py-3">Date</th>
					<th class="w-[120px] px-3 py-3 text-right">EGP</th>
					<th class="px-3 py-3">Tags</th>
					<th class="px-3 py-3">Note</th>
					{#if balances.length > 0}<th class="w-[130px] px-3 py-3">Paid from</th>{/if}
					<th class="w-[72px]"><span class="sr-only">Actions</span></th>
				</tr>
			</thead>
			<tbody>
				{#each rows as row (row.id)}
					<SheetRow {row} {tags} {balances} {...actions} />
				{/each}
			</tbody>
		</table>
	</div>
{/if}
