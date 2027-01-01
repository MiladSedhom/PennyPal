<script lang="ts" module>
	export type View = 'list' | 'sheet' | 'calendar'
</script>

<script lang="ts">
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js'
	import ListIcon from '@lucide/svelte/icons/list'
	import SheetIcon from '@lucide/svelte/icons/sheet'
	import CalendarDaysIcon from '@lucide/svelte/icons/calendar-days'

	let { view = $bindable(), class: className }: { view: View; class?: string } = $props()

	const VIEWS = [
		{ key: 'list', label: 'List', Icon: ListIcon },
		{ key: 'sheet', label: 'Sheet', Icon: SheetIcon },
		{ key: 'calendar', label: 'Calendar', Icon: CalendarDaysIcon }
	] as const
</script>

<ToggleGroup.Root
	type="single"
	aria-label="View"
	class={className}
	bind:value={() => view, (key) => key && (view = key as View)}
>
	{#each VIEWS as { key, label, Icon } (key)}
		<ToggleGroup.Item value={key}><Icon /> {label}</ToggleGroup.Item>
	{/each}
</ToggleGroup.Root>
