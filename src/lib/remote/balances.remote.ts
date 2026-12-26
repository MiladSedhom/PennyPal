import { command, query } from '$app/server'
import { and, desc, eq, sql } from 'drizzle-orm'
import * as v from 'valibot'
import { db } from '#lib/server/db/index.js'
import { balance, earning } from '#lib/server/db/schema/index.js'
import { getLoggedInUser } from '#lib/remote/auth.remote.js'
import { listBalances, requireOwnBalance } from '#lib/server/balances.js'

export const getBalances = query(async () => {
	const user = await getLoggedInUser()

	return listBalances(user.id)
})

const balanceName = v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(255))

const createBalanceSchema = v.object({
	name: balanceName,
	currentAmount: v.number(),
	startsAt: v.date()
})

export const createBalance = command(createBalanceSchema, async ({ name, currentAmount, startsAt }) => {
	const user = await getLoggedInUser()

	await db.insert(balance).values({ name, startingAmount: currentAmount, startsAt, userId: user.id })
	getBalances().refresh()
})

const updateBalanceSchema = v.object({
	id: v.number(),
	name: balanceName,
	/** How much to add to (or take from) the balance so it matches the real one. */
	correction: v.number()
})

export const updateBalance = command(updateBalanceSchema, async ({ id, name, correction }) => {
	const user = await getLoggedInUser()

	await db
		.update(balance)
		.set({ name, startingAmount: sql`${balance.startingAmount} + ${correction}::numeric` })
		.where(and(eq(balance.id, id), eq(balance.userId, user.id)))
	getBalances().refresh()
})

export const deleteBalance = command(v.number(), async (id) => {
	const user = await getLoggedInUser()

	await db.delete(balance).where(and(eq(balance.id, id), eq(balance.userId, user.id)))
	getBalances().refresh()
	getRecentEarnings().refresh()
})

export const getRecentEarnings = query(async () => {
	const user = await getLoggedInUser()

	return db
		.select({
			id: earning.id,
			amount: earning.amount,
			note: earning.note,
			createdAt: earning.createdAt,
			confirmed: earning.confirmed,
			balanceId: earning.balanceId,
			balanceName: balance.name,
			counted: sql<boolean>`${earning.createdAt} >= ${balance.startsAt}`
		})
		.from(earning)
		.innerJoin(balance, eq(balance.id, earning.balanceId))
		.where(eq(earning.userId, user.id))
		.orderBy(desc(earning.createdAt), desc(earning.id))
		.limit(100)
})

const earningFields = {
	amount: v.pipe(v.number(), v.minValue(0.01)),
	note: v.string(),
	date: v.date(),
	balanceId: v.number()
}

export const createEarning = command(v.object(earningFields), async ({ amount, note, date, balanceId }) => {
	const user = await getLoggedInUser()
	await requireOwnBalance(user.id, balanceId)

	await db.insert(earning).values({ amount, note, createdAt: date, balanceId, userId: user.id })
	getRecentEarnings().refresh()
	getBalances().refresh()
})

export const updateEarning = command(
	v.object({ id: v.number(), ...earningFields }),
	async ({ id, amount, note, date, balanceId }) => {
		const user = await getLoggedInUser()
		await requireOwnBalance(user.id, balanceId)

		await db
			.update(earning)
			.set({ amount, note, createdAt: date, balanceId })
			.where(and(eq(earning.id, id), eq(earning.userId, user.id)))
		getRecentEarnings().refresh()
		getBalances().refresh()
	}
)

export const confirmEarning = command(v.number(), async (id) => {
	const user = await getLoggedInUser()

	await db
		.update(earning)
		.set({ confirmed: true })
		.where(and(eq(earning.id, id), eq(earning.userId, user.id)))
	getRecentEarnings().refresh()
})

export const deleteEarning = command(v.number(), async (id) => {
	const user = await getLoggedInUser()

	await db.delete(earning).where(and(eq(earning.id, id), eq(earning.userId, user.id)))
	getRecentEarnings().refresh()
	getBalances().refresh()
})
