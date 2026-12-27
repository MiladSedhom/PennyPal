<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements'
	import { getBalances } from '#lib/remote/balances.remote.js'
	import { loadCalculator, parseNumber, type Calculate } from '#lib/calculator.js'
	import { MAIN_CURRENCY, type Currency } from '#lib/currencies.js'
	import { cn, formatMoney } from '#lib/utils/index.js'

	let {
		value = $bindable(null),
		ref = $bindable(null),
		class: className,
		inputClass,
		currency = MAIN_CURRENCY,
		decimals = 2,
		savesOnBlur = false,
		onkeydown,
		onblur,
		...inputProps
	}: Omit<HTMLInputAttributes, 'value' | 'type'> & {
		value?: number | null
		ref?: HTMLInputElement | null
		inputClass?: string
		currency?: Currency
		decimals?: number
		/** Leaving the field saves it, so the typed math gives way to its result. */
		savesOnBlur?: boolean
	} = $props()

	const OPERATORS = ['+', '−', '×', '÷'] as const
	const TOUCH_KEYS = [...OPERATORS, '(', ')'] as const
	const SYMBOLS = /([+\-−*×/÷%()])/

	const balances = $derived(await getBalances())

	// What was typed, kept next to the amount it gave. Once the amount changes from outside, the typing no longer applies.
	let draft = $state.raw<{ text: string; value: number | null } | null>(null)
	let calculate = $state.raw<Calculate | null>(null)
	let focused = $state(false)
	let caretAtEnd = $state(true)
	let highlight = $state<HTMLElement | null>(null)

	const text = $derived(draft && draft.value === value ? draft.text : value === null ? '' : String(value))
	const isExpression = $derived(SYMBOLS.test(text.trim().replace(/^[-−]/, '')))
	const invalid = $derived(text.trim() !== '' && value === null)

	const suggestions = $derived.by(() => {
		const typedNumber = text.match(/[\d.]{2,}$/)?.[0]
		if (!focused || !caretAtEnd || !typedNumber) return []
		return balances
			.filter((b) => b.currency === currency)
			.map((b) => ({ id: b.id, name: b.name, amount: b.current, digits: String(b.current) }))
			.filter((b) => b.amount > 0 && b.digits.startsWith(typedNumber) && b.digits !== typedNumber)
			.map((b) => ({ ...b, completed: text.slice(0, -typedNumber.length) + b.digits }))
			.slice(0, 3)
	})

	function amountOf(typed: string): number | null {
		return parseNumber(typed, decimals) ?? calculate?.(typed, decimals) ?? null
	}

	function type(typed: string) {
		value = amountOf(typed)
		draft = { text: typed, value }
	}

	async function startEditing() {
		focused = true
		if (calculate) return
		calculate = await loadCalculator()
		if (draft) type(draft.text)
	}

	function finishEditing() {
		focused = false
		if (!invalid && (savesOnBlur || !isExpression)) draft = null
	}

	function insert(symbol: string) {
		if (!ref) return
		ref.setRangeText(symbol, ref.selectionStart ?? text.length, ref.selectionEnd ?? text.length, 'end')
		type(ref.value)
	}

	function followCaret() {
		if (!ref) return
		caretAtEnd = ref.selectionStart === ref.value.length
		if (highlight) highlight.scrollLeft = ref.scrollLeft
	}
</script>

<div class={cn('relative', className)}>
	{#if isExpression}
		<div
			bind:this={highlight}
			aria-hidden="true"
			class={cn(
				'pointer-events-none absolute inset-0 overflow-hidden rounded-[10px] border border-transparent px-3 py-2 font-mono text-[13.5px] font-medium',
				inputClass,
				'bg-transparent hover:bg-transparent md:bg-transparent',
				!focused && 'flex'
			)}
		>
			<span class={['whitespace-pre', !focused && 'overflow-hidden text-ellipsis']}
				>{#each text.split(SYMBOLS) as part, i (i)}<span
						class={invalid
							? 'text-destructive'
							: part === '(' || part === ')'
								? 'text-faint'
								: SYMBOLS.test(part)
									? 'text-primary'
									: 'text-foreground'}>{part}</span
					>{/each}</span
			>
			{#if !focused && !invalid}<span class="shrink-0 pl-1.5 text-faint">= {value}</span>{/if}
		</div>
	{/if}

	<input
		{...inputProps}
		bind:this={ref}
		type="text"
		inputmode="decimal"
		autocomplete="off"
		placeholder="e.g. 15+20"
		value={text}
		aria-invalid={invalid}
		oninput={(e) => {
			type(e.currentTarget.value)
			followCaret()
		}}
		onfocus={startEditing}
		onscroll={followCaret}
		onselectionchange={followCaret}
		onkeydown={(e) => {
			if (e.key === 'ArrowRight' && suggestions.length > 0) {
				e.preventDefault()
				type(suggestions[0].completed)
			}
			onkeydown?.(e)
		}}
		onblur={(e) => {
			finishEditing()
			onblur?.(e)
		}}
		class={cn(
			'w-full rounded-[10px] border border-transparent bg-muted px-3 py-2 [text-align:inherit] font-mono text-[13.5px] font-medium text-foreground',
			inputClass,
			invalid && 'border-destructive text-destructive',
			isExpression && 'text-transparent caret-foreground'
		)}
	/>

	{#if focused}
		<div
			class={[
				'absolute top-full right-0 z-20 mt-1 w-max max-w-[280px] min-w-full flex-col items-stretch gap-1 rounded-xl bg-popover p-1.5 text-[12.5px] text-popover-foreground shadow-xl pointer-coarse:w-full',
				suggestions.length > 0 || isExpression ? 'flex' : 'hidden pointer-coarse:flex'
			]}
		>
			{#if isExpression}
				<output class="px-2 py-1 font-mono font-semibold tabular-nums">
					{value === null ? 'Not finished' : `= ${formatMoney(value, currency)}`}
				</output>
			{/if}
			{#each suggestions as s, i (s.id)}
				<button
					type="button"
					tabindex="-1"
					onpointerdown={(e) => e.preventDefault()}
					onclick={() => type(s.completed)}
					class="flex items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-muted"
				>
					<span class="min-w-0 flex-1 truncate text-muted-foreground">{s.name}</span>
					<span class="font-mono font-semibold tabular-nums">{formatMoney(s.amount, currency)}</span>
					{#if i === 0}<kbd class="text-faint pointer-coarse:hidden">→</kbd>{/if}
				</button>
			{/each}
			<div class="hidden grid-cols-3 gap-1 pointer-coarse:grid">
				{#each TOUCH_KEYS as symbol (symbol)}
					<button
						type="button"
						tabindex="-1"
						onpointerdown={(e) => e.preventDefault()}
						onclick={() => insert(symbol)}
						class="h-9 rounded-lg bg-muted font-mono text-[15px] font-semibold"
					>
						{symbol}
					</button>
				{/each}
			</div>
		</div>
	{/if}
</div>
