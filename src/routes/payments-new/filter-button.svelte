<script lang="ts">
	import type { Snippet } from 'svelte'
	import XIcon from '@lucide/svelte/icons/x'
	import { Button } from '#lib/components/ui/button/index.js'
	import * as Popover from '#lib/components/ui/popover/index.js'
	import { cn } from '#lib/utils/index.js'

	let {
		label,
		active = false,
		onclear,
		contentClass,
		children
	}: {
		label: string
		active?: boolean
		onclear?: () => void
		contentClass?: string
		children: Snippet
	} = $props()
</script>

<div
	class={[
		'flex h-11 items-center rounded-[10px] border',
		active ? 'border-primary bg-(--soft) text-(--soft-ink)' : 'border-input bg-background'
	]}
>
	<Popover.Root>
		<Popover.Trigger>
			{#snippet child({ props })}
				<Button
					{...props}
					variant="ghost"
					class={[
						'h-full rounded-[9px] px-3.5 -outline-offset-2',
						active ? 'pr-1 font-semibold hover:bg-transparent hover:text-inherit' : 'font-normal'
					]}
				>
					{label}
				</Button>
			{/snippet}
		</Popover.Trigger>
		<Popover.Content align="start" class={cn('rounded-2xl', contentClass)}>
			{@render children()}
		</Popover.Content>
	</Popover.Root>
	{#if active}
		<Button
			variant="ghost"
			onclick={onclear}
			class="h-full w-9 rounded-[9px] px-0 -outline-offset-2 hover:bg-transparent hover:text-inherit has-[>svg]:px-0"
			aria-label="Clear {label}"
		>
			<XIcon class="size-3.5" strokeWidth={2.5} />
		</Button>
	{/if}
</div>
