import { type CalendarDate, fromDate, getLocalTimeZone, toCalendarDate } from '@internationalized/date'

type Payment<Tag> = { amount: number; createdAt: Date; tags: Tag[] }

const toCents = (amount: number) => Math.round(amount * 100) / 100

export const totalOf = (payments: { amount: number }[]) => toCents(payments.reduce((sum, p) => sum + p.amount, 0))

/** The month's start and the next month's start, in the viewer's own timezone. */
export function monthBounds(first: CalendarDate, last = first) {
	const zone = getLocalTimeZone()
	return {
		from: first.toDate(zone).toISOString(),
		before: last.add({ months: 1 }).toDate(zone).toISOString()
	}
}

/** Payments from the first month through the last, both included. */
export function inMonths<P extends { createdAt: Date }>(payments: P[], first: CalendarDate, last = first): P[] {
	const { from, before } = monthBounds(first, last)
	const [start, end] = [new Date(from), new Date(before)]
	return payments.filter((p) => p.createdAt >= start && p.createdAt < end)
}

export const dayOf = (date: Date) => toCalendarDate(fromDate(date, getLocalTimeZone()))

export const daysBetween = (first: CalendarDate, last: CalendarDate) =>
	last.calendar.toJulianDay(last) - first.calendar.toJulianDay(first) + 1

/** One total per day from the first day through the last, each including every day before it. */
export function runningTotals(
	payments: { amount: number; createdAt: Date }[],
	first: CalendarDate,
	last: CalendarDate
): number[] {
	const perDay = Array<number>(daysBetween(first, last)).fill(0)
	for (const p of payments) perDay[daysBetween(first, dayOf(p.createdAt)) - 1] += p.amount
	let sum = 0
	return perDay.map((amount) => (sum = toCents(sum + amount)))
}

export type TagSpending<Tag> = { tag: Tag | null; amount: number; amountBefore: number }

/** Biggest first, untagged last. A payment counts in full under each of its tags. */
export function spendingByTag<Tag extends { id: number }>(
	payments: Payment<Tag>[],
	paymentsBefore: Payment<Tag>[]
): TagSpending<Tag>[] {
	const rows = new Map<number | null, TagSpending<Tag>>()
	const add = (list: Payment<Tag>[], key: 'amount' | 'amountBefore') => {
		for (const payment of list) {
			for (const tag of payment.tags.length > 0 ? payment.tags : [null]) {
				const id = tag?.id ?? null
				const row = rows.get(id) ?? { tag, amount: 0, amountBefore: 0 }
				row[key] = toCents(row[key] + payment.amount)
				rows.set(id, row)
			}
		}
	}
	add(payments, 'amount')
	add(paymentsBefore, 'amountBefore')
	return [...rows.values()]
		.filter((row) => row.amount > 0)
		.sort((a, b) => Number(a.tag === null) - Number(b.tag === null) || b.amount - a.amount)
}
