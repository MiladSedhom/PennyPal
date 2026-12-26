import { and, eq, gte, sql } from 'drizzle-orm'
import { error } from '@sveltejs/kit'
import { db } from '#lib/server/db/index.js'
import { balance, earning, payment } from '#lib/server/db/schema/index.js'

export async function requireOwnBalance(userId: string, balanceId: number | null) {
	if (balanceId === null) return
	const [owned] = await db
		.select({ id: balance.id })
		.from(balance)
		.where(and(eq(balance.id, balanceId), eq(balance.userId, userId)))
	if (!owned) error(404, 'Balance not found')
}

const toCents = (amount: number) => Math.round(amount * 100) / 100

export async function listBalances(userId: string) {
	const [balances, spent, earned] = await Promise.all([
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
			.groupBy(balance.id)
	])

	return balances.map((b) => {
		const totalSpent = spent.find((s) => s.balanceId === b.id)?.total ?? 0
		const totalEarned = earned.find((e) => e.balanceId === b.id)?.total ?? 0
		return {
			id: b.id,
			name: b.name,
			startsAt: b.startsAt,
			startingAmount: b.startingAmount,
			spent: totalSpent,
			earned: totalEarned,
			current: toCents(b.startingAmount + totalEarned - totalSpent)
		}
	})
}
