<script lang="ts" module>
	type Balance = { id: number; name: string }

	export function balancesLabel(selectedIds: (number | null)[], balances: Balance[]): string {
		if (selectedIds.length === 0) return 'Balance'
		if (selectedIds.length > 1) return `${selectedIds.length} balances`
		if (selectedIds[0] === null) return 'No balance'
		return balances.find((b) => b.id === selectedIds[0])?.name ?? 'Deleted balance'
	}
</script>

<script lang="ts">
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js'

	let {
		balanceIds = $bindable(),
		balances
	}: {
		/** `null` stands for payments without a balance. */
		balanceIds: (number | null)[]
		balances: Balance[]
	} = $props()
</script>

<ToggleGroup.Root
	type="multiple"
	aria-label="Balances"
	bind:value={
		() => balanceIds.map((id) => (id === null ? 'none' : String(id))),
		(ids) => (balanceIds = ids.map((id) => (id === 'none' ? null : Number(id))))
	}
>
	{#each balances as balance (balance.id)}
		<ToggleGroup.Item value={String(balance.id)}>{balance.name}</ToggleGroup.Item>
	{/each}
	<ToggleGroup.Item value="none">No balance</ToggleGroup.Item>
</ToggleGroup.Root>
