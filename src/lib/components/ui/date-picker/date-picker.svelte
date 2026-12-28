<script lang="ts">
	import CalendarIcon from '@lucide/svelte/icons/calendar'
	import { type DateValue, DateFormatter, getLocalTimeZone } from '@internationalized/date'
	import { mergeProps } from 'bits-ui'
	import { cn } from '#lib/utils/index.js'
	import { Button, type ButtonProps } from '#lib/components/ui/button/index.js'
	import { Calendar } from '#lib/components/ui/calendar/index.js'
	import * as Popover from '#lib/components/ui/popover/index.js'
	import type { ClassValue } from 'svelte/elements'

	const df = new DateFormatter('en-US', {
		dateStyle: 'medium'
	})

	interface Props extends Omit<ButtonProps, 'value'> {
		value?: DateValue
		class: ClassValue
		ref?: HTMLElement | null
	}

	let { value = $bindable(), class: className, ref = $bindable(null), ...restProps }: Props = $props()
</script>

<Popover.Root>
	<Popover.Trigger bind:ref>
		{#snippet child({ props })}
			<Button
				variant="outline"
				{...mergeProps(restProps, props)}
				class={cn('w-[280px] justify-start text-start font-normal ', !value && 'text-muted-foreground ', className)}
			>
				<CalendarIcon class="me-2 size-4" />
				{value ? df.format(value.toDate(getLocalTimeZone())) : 'Select a date'}
			</Button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Content class="w-auto p-0">
		<Calendar bind:value type="single" initialFocus captionLayout="dropdown" />
	</Popover.Content>
</Popover.Root>
