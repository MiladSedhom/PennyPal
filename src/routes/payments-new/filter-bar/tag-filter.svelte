<script lang="ts">
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js'
	import SearchIcon from '@lucide/svelte/icons/search'
	import type { PaymentFilters } from '../../payments/filters.svelte'
	import type { Tag } from '../../payments/payments-format'
	import { matchTagsByName } from '../../payments/filter-bar/tag-ranking'
	import TagToggle from './tag-toggle.svelte'

	let { filters, tags, showNoTag = false }: { filters: PaymentFilters; tags: Tag[]; showNoTag?: boolean } = $props()

	let search = $state('')
	const visibleTags = $derived(matchTagsByName(tags, search))
</script>

<div class="mb-2.5 flex items-center gap-2 rounded-full bg-muted px-3 py-1.5">
	<SearchIcon size={13} class="text-faint" />
	<input
		bind:value={search}
		aria-label="Search tags"
		placeholder="Search tags…"
		class="flex-1 border-none bg-transparent text-[13px] text-foreground outline-none placeholder:text-faint"
	/>
</div>

<ToggleGroup.Root type="multiple" aria-label="Tags" bind:value={filters.tagKeys}>
	{#each visibleTags as tag (tag.id)}
		<TagToggle {tag} />
	{:else}
		<p class="w-full py-3 text-center text-[12.5px] text-faint">No tags match.</p>
	{/each}
	{#if showNoTag && search === ''}
		<ToggleGroup.Item
			value="none"
			class="border border-dashed border-faint bg-background hover:bg-accent data-[state=on]:border-solid data-[state=on]:border-primary data-[state=on]:bg-primary/15 data-[state=on]:text-foreground data-[state=on]:hover:bg-primary/25"
		>
			Untagged
		</ToggleGroup.Item>
	{/if}
</ToggleGroup.Root>
