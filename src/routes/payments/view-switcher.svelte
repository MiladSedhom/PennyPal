<script lang="ts" module>
	export type View = 'list' | 'sheet' | 'calendar'
</script>

<script lang="ts">
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js'
	import CalendarDaysIcon from '@lucide/svelte/icons/calendar-days'
	import ListIcon from '@lucide/svelte/icons/list'
	import SheetIcon from '@lucide/svelte/icons/sheet'

	let { view = $bindable() }: { view: View } = $props()

	const VIEWS = [
		{ key: 'list', label: 'List', Icon: ListIcon },
		{ key: 'sheet', label: 'Sheet', Icon: SheetIcon },
		{ key: 'calendar', label: 'Calendar', Icon: CalendarDaysIcon }
	] as const
</script>

<ToggleGroup.Root
	type="single"
	aria-label="View"
	class="w-full gap-0 rounded-full bg-muted p-0.5 md:ml-auto md:p-1 md:w-auto"
	bind:value={() => view, (key) => key && (view = key as View)}
>
	{#each VIEWS as { key, label, Icon } (key)}
		<ToggleGroup.Item
			value={key}
			class="h-9 flex-1 md:h-7 bg-transparent shadow-none hover:bg-transparent data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-xs data-[state=on]:hover:bg-background"
		>
			<Icon />
			{label}
		</ToggleGroup.Item>
	{/each}
</ToggleGroup.Root>
