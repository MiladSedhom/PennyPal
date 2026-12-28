<script lang="ts">
	import * as Select from '#lib/components/ui/select/index.js'
	import { getBalances } from '#lib/remote/balances.remote.js'
	import { cn } from '#lib/utils/index.js'

	let {
		value = $bindable(null),
		label,
		optional = true,
		placeholder = optional ? 'Not from a balance' : 'Choose a balance',
		class: className
	}: {
		value?: number | null
		label: string
		optional?: boolean
		placeholder?: string
		class?: string
	} = $props()

	const balances = $derived(await getBalances())
	const selectedName = $derived(balances.find((b) => b.id === value)?.name)
</script>

{#if balances.length > 0}
	<div class={cn('flex flex-col gap-1.5', className)}>
		<span class="caption whitespace-nowrap">{label}</span>
		<Select.Root
			type="single"
			bind:value={() => (value === null ? 'none' : String(value)), (id) => (value = id === 'none' ? null : Number(id))}
		>
			<Select.Trigger
				aria-label={label}
				class="w-full min-w-[160px] rounded-[10px] border-transparent bg-muted text-[13.5px] font-medium"
			>
				{selectedName ?? placeholder}
			</Select.Trigger>
			<Select.Content class="rounded-xl border-none bg-card shadow-xl">
				{#each balances as b (b.id)}
					<Select.Item value={String(b.id)} label={b.name} />
				{/each}
				{#if optional}
					<Select.Separator />
					<Select.Item value="none" label={placeholder}>
						<div>
							{placeholder}
							<div class="text-[12px] text-muted-foreground">Your balances stay the same</div>
						</div>
					</Select.Item>
				{/if}
			</Select.Content>
		</Select.Root>
	</div>
{/if}
