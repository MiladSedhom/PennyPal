import { onMount } from 'svelte'
import { Debounced, PersistedState, watch } from 'runed'
import { getLocalTimeZone, parseDate, toCalendarDate } from '@internationalized/date'
import type { DateRange } from 'bits-ui'

export type SortKey = 'date' | 'amount'
export type SortDir = 'asc' | 'desc'
export type RecurringStatusFilter = 'all' | 'pending' | 'confirmed'

type FilterSnapshot = {
	search: string
	/** `null` stands for payments without a tag. */
	tags: (number | null)[]
	/** `null` stands for payments without a balance. */
	balances: (number | null)[]
	min: number | null
	max: number | null
	from: string | null
	to: string | null
	sort: SortKey
	dir: SortDir
	status: RecurringStatusFilter
	recurringOnly: boolean
}

const DEFAULTS: FilterSnapshot = {
	search: '',
	tags: [],
	balances: [],
	min: null,
	max: null,
	from: null,
	to: null,
	sort: 'date',
	dir: 'desc',
	status: 'all',
	recurringOnly: false
}

const STORAGE_KEY = 'pp:payment-filters'

/** Replaces the saved filters, so the payments page opens with exactly these. */
export function saveFilters(filters: Partial<FilterSnapshot>) {
	localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...DEFAULTS, ...filters }))
}

/**
 * The payments filter bar state — search, tags, amount, date range, sort — with
 * its localStorage persistence handled internally. Instantiate once at the top of
 * the page `<script>`; components bind to the public fields directly.
 */
export class PaymentFilters {
	search = $state(DEFAULTS.search)
	tagIds = $state<(number | null)[]>([...DEFAULTS.tags])
	balanceIds = $state<(number | null)[]>([...DEFAULTS.balances])
	amountMin = $state<number | null>(DEFAULTS.min)
	amountMax = $state<number | null>(DEFAULTS.max)
	dateRange = $state<DateRange>({ start: undefined, end: undefined })
	sortKey = $state<SortKey>(DEFAULTS.sort)
	sortDir = $state<SortDir>(DEFAULTS.dir)
	status = $state<RecurringStatusFilter>(DEFAULTS.status)
	recurringOnly = $state(DEFAULTS.recurringOnly)

	#debouncedSearch = new Debounced(() => this.search, 300)
	#debouncedAmount = new Debounced(() => this.amountRange, 300)
	#store = new PersistedState<FilterSnapshot>(STORAGE_KEY, DEFAULTS)

	constructor() {
		onMount(() => this.#restore())
		watch(
			() => this.snapshot,
			(snapshot) => {
				this.#store.current = snapshot
			},
			{ lazy: true }
		)
	}

	/** `tagIds` as toggle group values. */
	get tagKeys(): string[] {
		return this.tagIds.map((id) => (id === null ? 'none' : String(id)))
	}
	set tagKeys(keys: string[]) {
		this.tagIds = keys.map((key) => (key === 'none' ? null : Number(key)))
	}

	get debouncedSearch(): string {
		return this.#debouncedSearch.current
	}

	get debouncedAmount(): { min: number | null; max: number | null } {
		return this.#debouncedAmount.current
	}

	// Typing a min above the max is allowed mid-edit; everything downstream reads the ordered range.
	get amountRange(): { min: number | null; max: number | null } {
		const { amountMin: min, amountMax: max } = this
		return min != null && max != null && min > max ? { min: max, max: min } : { min, max }
	}

	get isDateRangeActive(): boolean {
		return Boolean(this.dateRange.start || this.dateRange.end)
	}
	get isAmountActive(): boolean {
		return this.amountMin != null || this.amountMax != null
	}
	get isBalanceActive(): boolean {
		return this.balanceIds.length > 0
	}
	get isStatusActive(): boolean {
		return this.status !== DEFAULTS.status || this.recurringOnly !== DEFAULTS.recurringOnly
	}
	get activeCount(): number {
		return (
			[this.isDateRangeActive, this.isAmountActive, this.isBalanceActive, this.isStatusActive].filter(Boolean).length +
			this.tagIds.length
		)
	}

	// Resolved to instants here so the range follows the user's timezone, not the server's.
	get createdFrom(): string | null {
		const { start } = this.dateRange
		return start ? toCalendarDate(start).toDate(getLocalTimeZone()).toISOString() : null
	}
	get createdBefore(): string | null {
		const { end } = this.dateRange
		return end ? toCalendarDate(end).add({ days: 1 }).toDate(getLocalTimeZone()).toISOString() : null
	}

	/** Serializable view of the filters; also the change signal for persistence. */
	get snapshot(): FilterSnapshot {
		return {
			search: this.search,
			tags: this.tagIds,
			balances: this.balanceIds,
			min: this.amountMin,
			max: this.amountMax,
			from: this.dateRange.start?.toString() ?? null,
			to: this.dateRange.end?.toString() ?? null,
			sort: this.sortKey,
			dir: this.sortDir,
			status: this.status,
			recurringOnly: this.recurringOnly
		}
	}

	#restore() {
		const stored = this.#store.current
		this.search = stored.search ?? DEFAULTS.search
		this.tagIds = [...(stored.tags ?? DEFAULTS.tags)]
		this.balanceIds = [...(stored.balances ?? DEFAULTS.balances)]
		this.amountMin = stored.min ?? DEFAULTS.min
		this.amountMax = stored.max ?? DEFAULTS.max
		this.dateRange = {
			start: stored.from ? parseDate(stored.from) : undefined,
			end: stored.to ? parseDate(stored.to) : undefined
		}
		this.sortKey = stored.sort ?? DEFAULTS.sort
		this.sortDir = stored.dir ?? DEFAULTS.dir
		this.status = stored.status ?? DEFAULTS.status
		this.recurringOnly = stored.recurringOnly ?? DEFAULTS.recurringOnly
	}

	clearTags = () => {
		this.tagIds = []
	}

	clearBalances = () => {
		this.balanceIds = []
	}

	setAmount = (min: number | null, max: number | null) => {
		this.amountMin = min
		this.amountMax = max
	}
	clearAmount = () => {
		this.amountMin = null
		this.amountMax = null
	}

	clearDateRange = () => {
		this.dateRange = { start: undefined, end: undefined }
	}

	clearStatus = () => {
		this.status = DEFAULTS.status
		this.recurringOnly = DEFAULTS.recurringOnly
	}

	clearAll = () => {
		this.clearDateRange()
		this.clearAmount()
		this.clearTags()
		this.clearBalances()
		this.clearStatus()
	}

	setSort = (key: SortKey) => {
		this.sortKey = key
		this.sortDir = 'desc'
	}
}
