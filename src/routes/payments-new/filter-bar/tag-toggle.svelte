<script lang="ts">
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js'
	import { getIcon } from '#lib/tag-meta.js'
	import type { Tag } from '../../payments/payments-format'

	let { tag }: { tag: Tag } = $props()

	const Icon = $derived(getIcon(tag.icon))
</script>

<ToggleGroup.Item
	value={String(tag.id)}
	class="border bg-background hover:bg-accent dark:border-input dark:bg-input/30 dark:hover:bg-input/50 data-[state=on]:border-primary data-[state=on]:bg-primary/15 data-[state=on]:text-foreground data-[state=on]:hover:bg-primary/25 dark:data-[state=on]:border-primary dark:data-[state=on]:bg-primary/15"
>
	<Icon class="size-3" />
	{tag.name}
</ToggleGroup.Item>
