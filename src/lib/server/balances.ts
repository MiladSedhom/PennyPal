import { and, desc, eq, getTableColumns, gte, sql } from 'drizzle-orm'
import { alias, unionAll } from 'drizzle-orm/pg-core'
import { error } from '@sveltejs/kit'
import { MAIN_CURRENCY, type Currency } from '#lib/currencies.js'
import { db } from '#lib/server/db/index.js'
import { balance, earning, payment, transfer, user } from '#lib/server/db/schema/index.js'

/** Gives the balance's currency, or null without a balance. */
export async function requireOwnBalance(userId: string, balanceId: number | null): Promise<Currency | null> {
	if (balanceId === null) return null
	const [owned] = await db
		.select({ currency: balance.currency })
		.from(balance)
		.where(and(eq(balance.id, balanceId), eq(balance.userId, userId)))
	if (!owned) error(404, 'Balance not found')
	return owned.currency
}

export function foreignAmountFor(currency: Currency | null, foreignAmount: number | null | undefined): number | null {
	if (currency === null || currency === MAIN_CURRENCY) return null
	if (!foreignAmount) error(400, `The amount in ${currency} is missing`)
	return foreignAmount
}

const paidFromBalance = sql`coalesce(${payment.foreignAmount}, ${payment.amount})`

const toCents = (amount: number) => Math.round(amount * 100) / 100

const totalFor = (balanceId: number, totals: { balanceId: number; total: number }[]) =>
	totals.find((t) => t.balanceId === balanceId)?.total ?? 0

export async function listBalances(userId: string) {
	const [balances, payments, earnings, transfersIn, transfersOut] = await Promise.all([
		db
			.select({ ...getTableColumns(balance), defaultBalanceId: user.defaultBalanceId })
			.from(balance)
			.innerJoin(user, eq(user.id, balance.userId))
			.where(eq(balance.userId, userId))
			.orderBy(balance.id),
		db
			.select({ balanceId: balance.id, total: sql<number>`sum(${paidFromBalance})::float8` })
			.from(balance)
			.innerJoin(payment, and(eq(payment.balanceId, balance.id), gte(payment.createdAt, balance.startsAt)))
			.where(eq(balance.userId, userId))
			.groupBy(balance.id),
		db
			.select({ balanceId: balance.id, total: sql<number>`sum(${earning.amount})::float8` })
			.from(balance)
			.innerJoin(earning, and(eq(earning.balanceId, balance.id), gte(earning.createdAt, balance.startsAt)))
			.where(eq(balance.userId, userId))
			.groupBy(balance.id),
		db
			.select({ balanceId: balance.id, total: sql<number>`sum(${transfer.receivedAmount})::float8` })
			.from(balance)
			.innerJoin(transfer, and(eq(transfer.toBalanceId, balance.id), gte(transfer.createdAt, balance.startsAt)))
			.where(eq(balance.userId, userId))
			.groupBy(balance.id),
		db
			.select({ balanceId: balance.id, total: sql<number>`sum(${transfer.amount})::float8` })
			.from(balance)
			.innerJoin(transfer, and(eq(transfer.fromBalanceId, balance.id), gte(transfer.createdAt, balance.startsAt)))
			.where(eq(balance.userId, userId))
			.groupBy(balance.id)
	])

	return balances.map((b) => {
		const moneyIn = toCents(totalFor(b.id, earnings) + totalFor(b.id, transfersIn))
		const moneyOut = toCents(totalFor(b.id, payments) + totalFor(b.id, transfersOut))
		return {
			id: b.id,
			name: b.name,
			currency: b.currency,
			isDefault: b.id === b.defaultBalanceId,
			startsAt: b.startsAt,
			startingAmount: b.startingAmount,
			moneyIn,
			moneyOut,
			current: toCents(b.startingAmount + moneyIn - moneyOut)
		}
	})
}

type HistoryKind = 'payment' | 'earning' | 'transfer'

/** Everything that touched a balance, newest first, with what was left in it after each entry. */
export async function listBalanceHistory(balanceId: number, limit: number) {
	const otherBalance = alias(balance, 'otherBalance')
	const kindOf = (kind: HistoryKind) => sql<HistoryKind>`${sql.raw(`'${kind}'`)}::text`.as('kind')

	const entries = unionAll(
		db
			.select({
				kind: kindOf('payment'),
				id: payment.id,
				change: sql<number>`-${paidFromBalance}`.as('change'),
				label: sql<string | null>`${payment.note}`.as('label'),
				createdAt: payment.createdAt,
				confirmed: payment.confirmed
			})
			.from(payment)
			.where(eq(payment.balanceId, balanceId)),
		db
			.select({
				kind: kindOf('earning'),
				id: earning.id,
				change: sql<number>`${earning.amount}`.as('change'),
				label: sql<string | null>`${earning.note}`.as('label'),
				createdAt: earning.createdAt,
				confirmed: earning.confirmed
			})
			.from(earning)
			.where(eq(earning.balanceId, balanceId)),
		db
			.select({
				kind: kindOf('transfer'),
				id: transfer.id,
				change: sql<number>`-${transfer.amount}`.as('change'),
				label: sql<string | null>`'To ' || coalesce(${otherBalance.name}, 'deleted balance')`.as('label'),
				createdAt: transfer.createdAt,
				confirmed: transfer.confirmed
			})
			.from(transfer)
			.leftJoin(otherBalance, eq(otherBalance.id, transfer.toBalanceId))
			.where(eq(transfer.fromBalanceId, balanceId)),
		db
			.select({
				kind: kindOf('transfer'),
				id: transfer.id,
				change: sql<number>`${transfer.receivedAmount}`.as('change'),
				label: sql<string | null>`'From ' || coalesce(${otherBalance.name}, 'deleted balance')`.as('label'),
				createdAt: transfer.createdAt,
				confirmed: transfer.confirmed
			})
			.from(transfer)
			.leftJoin(otherBalance, eq(otherBalance.id, transfer.fromBalanceId))
			.where(eq(transfer.toBalanceId, balanceId))
	).as('entries')

	const counted = sql<boolean>`${entries.createdAt} >= ${balance.startsAt}`
	const rows = await db
		.select({
			kind: entries.kind,
			id: entries.id,
			change: sql<number>`${entries.change}::float8`,
			label: entries.label,
			createdAt: entries.createdAt,
			confirmed: entries.confirmed,
			counted,
			left: sql<number>`(${balance.startingAmount} + coalesce(sum(${entries.change}) filter (where ${counted}) over (order by ${entries.createdAt}, ${entries.kind}, ${entries.id}), 0))::float8`
		})
		.from(entries)
		.innerJoin(balance, eq(balance.id, balanceId))
		.orderBy(desc(entries.createdAt), desc(entries.kind), desc(entries.id))
		.limit(limit + 1)

	return { entries: rows.slice(0, limit), hasMore: rows.length > limit }
}
