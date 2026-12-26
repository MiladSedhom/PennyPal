import { and, eq, gte, sql } from 'drizzle-orm'
import { error } from '@sveltejs/kit'
import { db } from '#lib/server/db/index.js'
import { balance, earning, payment, transfer } from '#lib/server/db/schema/index.js'

export async function requireOwnBalance(userId: string, balanceId: number | null) {
	if (balanceId === null) return
	const [owned] = await db
		.select({ id: balance.id })
		.from(balance)
		.where(and(eq(balance.id, balanceId), eq(balance.userId, userId)))
	if (!owned) error(404, 'Balance not found')
}

const toCents = (amount: number) => Math.round(amount * 100) / 100

const totalFor = (balanceId: number, totals: { balanceId: number; total: number }[]) =>
	totals.find((t) => t.balanceId === balanceId)?.total ?? 0

export async function listBalances(userId: string) {
	const [balances, payments, earnings, transfersIn, transfersOut] = await Promise.all([
		db.select().from(balance).where(eq(balance.userId, userId)).orderBy(balance.id),
		db
			.select({ balanceId: balance.id, total: sql<number>`sum(${payment.amount})::float8` })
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
			.select({ balanceId: balance.id, total: sql<number>`sum(${transfer.amount})::float8` })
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
			startsAt: b.startsAt,
			startingAmount: b.startingAmount,
			moneyIn,
			moneyOut,
			current: toCents(b.startingAmount + moneyIn - moneyOut)
		}
	})
}
