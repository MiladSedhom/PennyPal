import { command, query } from '$app/server'
import { and, desc, eq, gte, isNull, lt, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import * as v from 'valibot'
import { db } from '#lib/server/db/index.js'
import { CURRENCIES } from '#lib/currencies.js'
import { balance, earning, transfer, user as userTable } from '#lib/server/db/schema/index.js'
import { getLoggedInUser } from '#lib/remote/auth.remote.js'
import { listBalanceHistory, listBalances, requireOwnBalance } from '#lib/server/balances.js'

export const getBalances = query(async () => {
	const user = await getLoggedInUser()

	return listBalances(user.id)
})

const historySchema = v.object({
	balanceId: v.pipe(v.number(), v.integer()),
	limit: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(10_000))
})

export const getBalanceHistory = query(historySchema, async ({ balanceId, limit }) => {
	const user = await getLoggedInUser()
	await requireOwnBalance(user.id, balanceId)

	return listBalanceHistory(balanceId, limit)
})

const balanceName = v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(255))

const balanceFields = {
	name: balanceName,
	startingAmount: v.number(),
	startsAt: v.date()
}

const createBalanceSchema = v.object({ ...balanceFields, currency: v.picklist(CURRENCIES) })

export const createBalance = command(createBalanceSchema, async ({ name, currency, startingAmount, startsAt }) => {
	const user = await getLoggedInUser()

	await db.transaction(async (tx) => {
		const isFirst = (await tx.$count(balance, eq(balance.userId, user.id))) === 0
		const [created] = await tx
			.insert(balance)
			.values({ name, currency, startingAmount, startsAt, userId: user.id })
			.returning({ id: balance.id })
		if (isFirst) await tx.update(userTable).set({ defaultBalanceId: created.id }).where(eq(userTable.id, user.id))
	})
	getBalances().refresh()
})

/** New payments start with the default balance. Null means they start without one. */
export const setDefaultBalance = command(v.nullable(v.number()), async (defaultBalanceId) => {
	const user = await getLoggedInUser()
	await requireOwnBalance(user.id, defaultBalanceId)

	await db.update(userTable).set({ defaultBalanceId }).where(eq(userTable.id, user.id))
	getBalances().refresh()
})

const updateBalanceSchema = v.object({ id: v.number(), ...balanceFields })

export const updateBalance = command(updateBalanceSchema, async ({ id, name, startingAmount, startsAt }) => {
	const user = await getLoggedInUser()

	await db
		.update(balance)
		.set({ name, startingAmount, startsAt })
		.where(and(eq(balance.id, id), eq(balance.userId, user.id)))
	getBalances().refresh()
	getRecentEarnings().refresh()
	getRecentTransfers().refresh()
})

export const deleteBalance = command(v.number(), async (id) => {
	const user = await getLoggedInUser()

	await db.transaction(async (tx) => {
		await tx.delete(balance).where(and(eq(balance.id, id), eq(balance.userId, user.id)))
		await tx
			.delete(transfer)
			.where(and(eq(transfer.userId, user.id), isNull(transfer.fromBalanceId), isNull(transfer.toBalanceId)))
	})
	getBalances().refresh()
	getRecentEarnings().refresh()
	getRecentTransfers().refresh()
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
			currency: balance.currency,
			counted: sql<boolean>`${earning.createdAt} >= ${balance.startsAt}`
		})
		.from(earning)
		.innerJoin(balance, eq(balance.id, earning.balanceId))
		.where(eq(earning.userId, user.id))
		.orderBy(desc(earning.createdAt), desc(earning.id))
		.limit(100)
})

const earnedRangeSchema = v.object({
	from: v.pipe(v.string(), v.isoTimestamp()),
	before: v.pipe(v.string(), v.isoTimestamp())
})

/** One total per balance. */
export const getEarned = query(earnedRangeSchema, async ({ from, before }) => {
	const user = await getLoggedInUser()

	return db
		.select({
			balanceId: balance.id,
			currency: balance.currency,
			amount: sql<number>`sum(${earning.amount})::float8`
		})
		.from(earning)
		.innerJoin(balance, eq(balance.id, earning.balanceId))
		.where(
			and(eq(earning.userId, user.id), gte(earning.createdAt, new Date(from)), lt(earning.createdAt, new Date(before)))
		)
		.groupBy(balance.id)
		.orderBy(balance.id)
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

export const getRecentTransfers = query(async () => {
	const user = await getLoggedInUser()

	const fromBalance = alias(balance, 'fromBalance')
	const toBalance = alias(balance, 'toBalance')
	return db
		.select({
			id: transfer.id,
			amount: transfer.amount,
			receivedAmount: transfer.receivedAmount,
			createdAt: transfer.createdAt,
			confirmed: transfer.confirmed,
			fromBalanceId: transfer.fromBalanceId,
			fromBalanceName: fromBalance.name,
			fromCurrency: fromBalance.currency,
			toBalanceId: transfer.toBalanceId,
			toBalanceName: toBalance.name,
			toCurrency: toBalance.currency,
			counted: sql<boolean>`${transfer.createdAt} >= least(${fromBalance.startsAt}, ${toBalance.startsAt})`
		})
		.from(transfer)
		.leftJoin(fromBalance, eq(fromBalance.id, transfer.fromBalanceId))
		.leftJoin(toBalance, eq(toBalance.id, transfer.toBalanceId))
		.where(eq(transfer.userId, user.id))
		.orderBy(desc(transfer.createdAt), desc(transfer.id))
		.limit(100)
})

const transferFields = {
	amount: v.pipe(v.number(), v.minValue(0.01)),
	/** Ignored between balances that share a currency, where the same amount arrives. */
	receivedAmount: v.pipe(v.number(), v.minValue(0.01)),
	date: v.date()
}
const sameBalance = 'Pick two different balances.'

const createTransferSchema = v.pipe(
	v.object({ ...transferFields, fromBalanceId: v.number(), toBalanceId: v.number() }),
	v.check((t) => t.fromBalanceId !== t.toBalanceId, sameBalance)
)

export const createTransfer = command(
	createTransferSchema,
	async ({ date, fromBalanceId, toBalanceId, ...amounts }) => {
		const user = await getLoggedInUser()
		const fromCurrency = await requireOwnBalance(user.id, fromBalanceId)
		const toCurrency = await requireOwnBalance(user.id, toBalanceId)

		const { amount } = amounts
		const receivedAmount = fromCurrency === toCurrency ? amount : amounts.receivedAmount
		await db
			.insert(transfer)
			.values({ amount, receivedAmount, createdAt: date, fromBalanceId, toBalanceId, userId: user.id })
		getRecentTransfers().refresh()
		getBalances().refresh()
	}
)

// A side is null once its balance is deleted. The rest of the transfer can still be edited.
const updateTransferSchema = v.pipe(
	v.object({
		id: v.number(),
		...transferFields,
		fromBalanceId: v.nullable(v.number()),
		toBalanceId: v.nullable(v.number())
	}),
	v.check((t) => t.fromBalanceId !== t.toBalanceId, sameBalance)
)

export const updateTransfer = command(
	updateTransferSchema,
	async ({ id, date, fromBalanceId, toBalanceId, ...amounts }) => {
		const user = await getLoggedInUser()
		const fromCurrency = await requireOwnBalance(user.id, fromBalanceId)
		const toCurrency = await requireOwnBalance(user.id, toBalanceId)

		const { amount } = amounts
		const receivedAmount = fromCurrency === toCurrency ? amount : amounts.receivedAmount
		await db
			.update(transfer)
			.set({ amount, receivedAmount, createdAt: date, fromBalanceId, toBalanceId })
			.where(and(eq(transfer.id, id), eq(transfer.userId, user.id)))
		getRecentTransfers().refresh()
		getBalances().refresh()
	}
)

export const confirmTransfer = command(v.number(), async (id) => {
	const user = await getLoggedInUser()

	await db
		.update(transfer)
		.set({ confirmed: true })
		.where(and(eq(transfer.id, id), eq(transfer.userId, user.id)))
	getRecentTransfers().refresh()
})

export const deleteTransfer = command(v.number(), async (id) => {
	const user = await getLoggedInUser()

	await db.delete(transfer).where(and(eq(transfer.id, id), eq(transfer.userId, user.id)))
	getRecentTransfers().refresh()
	getBalances().refresh()
})
