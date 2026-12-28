<script lang="ts">
	import { MAIN_CURRENCY, type Currency } from '#lib/currencies.js'
	import { formatMoney } from '#lib/utils/index.js'
	import AmountInput from './amount-input.svelte'

	let {
		value = $bindable(),
		currency,
		amount
	}: {
		value: number | null
		/** The paying balance's currency. Nothing is asked when it's the main one. */
		currency: Currency
		/** The same payment in the main currency. */
		amount: number | null
	} = $props()
</script>

{#if currency !== MAIN_CURRENCY}
	<label class="flex flex-col gap-1.5">
		<span class="caption">Taken from the balance ({currency})</span>
		<AmountInput bind:value {currency} />
		{#if value && amount}
			<span class="text-[12px] text-faint">
				{formatMoney(1, currency)} = {formatMoney(Math.round((amount / value) * 100) / 100)}
			</span>
		{/if}
	</label>
{/if}
