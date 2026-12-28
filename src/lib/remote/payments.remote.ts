import { command, query } from '$app/server'
import { db } from '#lib/server/db/index.js'
import { payment, paymentsToTags, tag } from '#lib/server/db/schema/index.js'
import { and, asc, desc, eq, gte, ilike, inArray, isNotNull, isNull, lt, lte, notInArray, or, sql } from 'drizzle-orm'
import type { Currency } from '#lib/currencies.js'
import { getLoggedInUser } from '#lib/remote/auth.remote.js'
import { getBalances } from '#lib/remote/balances.remote.js'
import { reanchorRollingRule } from '#lib/server/recurring.js'
import { foreignAmountFor, requireOwnBalance } from '#lib/server/balances.js'
import * as v from 'valibot'

export const getPayments = query(async () => {
	const user = await getLoggedInUser()

	const payments = await db.query.payment.findMany({
		where: eq(payment.userId, user.id),
		with: {
			paymentsToTags: {
				with: {
					tag: true
				}
			}
		}
	})

	return payments.map((p) => ({
		id: p.id,
		amount: p.amount,
		note: p.note,
		createdAt: p.createdAt,
		recurringPaymentId: p.recurringPaymentId,
		balanceId: p.balanceId,
		confirmed: p.confirmed,
		tags: p.paymentsToTags.map((ptt) => ({
			id: ptt.tag.id,
			name: ptt.tag.name,
			color: ptt.tag.color,
			icon: ptt.tag.icon
		}))
	}))
})

const paymentsSchema = v.object({
	payments: v.array(
		v.object({
			amount: v.pipe(v.number(), v.minValue(0)),
			foreignAmount: v.nullable(v.pipe(v.number(), v.minValue(0.01))),
			note: v.string(),
			tags: v.array(v.number()),
			date: v.date()
		})
	),
	balanceId: v.nullable(v.number())
})

export const createPayments = command(paymentsSchema, async ({ payments, balanceId }) => {
	const user = await getLoggedInUser()
	const currency = await requireOwnBalance(user.id, balanceId)

	await db.transaction(async (tx) => {
		const insertedPayments = await tx
			.insert(payment)
			.values(
				payments.map((p) => ({
					amount: p.amount,
					foreignAmount: foreignAmountFor(currency, p.foreignAmount),
					note: p.note,
					createdAt: p.date,
					balanceId,
					userId: user.id
				}))
			)
			.returning({ id: payment.id })

		const paymentTagRelations = payments.flatMap((p, index) =>
			(p.tags || []).map((tagId) => ({
				paymentId: insertedPayments[index].id,
				tagId: tagId
			}))
		)

		if (paymentTagRelations.length > 0) {
			await tx.insert(paymentsToTags).values(paymentTagRelations)
		}
	})

	getBalances().refresh()
})

/** Fields that are left out keep their value. `foreignAmount` belongs to `balanceId` and is only read with it. */
const paymentUpdateSchema = v.object({
	id: v.number(),
	amount: v.optional(v.pipe(v.number(), v.minValue(0))),
	note: v.optional(v.string()),
	tags: v.optional(v.array(v.number())),
	date: v.optional(v.date()),
	balanceId: v.optional(v.nullable(v.number())),
	foreignAmount: v.optional(v.nullable(v.pipe(v.number(), v.minValue(0.01))))
})

export const updatePayment = command(
	paymentUpdateSchema,
	async ({ id, amount, note, tags, date, balanceId, ...rest }) => {
		const user = await getLoggedInUser()
		const foreignAmount =
			balanceId === undefined
				? undefined
				: foreignAmountFor(await requireOwnBalance(user.id, balanceId), rest.foreignAmount)

		let recurringId: number | null = null
		await db.transaction(async (tx) => {
			const [updated] = await tx
				.update(payment)
				// `userId` stays the same. An update needs at least one value, even when only the tags change.
				.set({ userId: user.id, amount, foreignAmount, note, createdAt: date, balanceId })
				.where(and(eq(payment.id, id), eq(payment.userId, user.id)))
				.returning({ id: payment.id, recurringPaymentId: payment.recurringPaymentId })
			if (!updated) return
			recurringId = updated.recurringPaymentId

			if (!tags) return
			await tx.delete(paymentsToTags).where(eq(paymentsToTags.paymentId, id))
			if (tags.length > 0) {
				await tx.insert(paymentsToTags).values(tags.map((tagId) => ({ paymentId: id, tagId })))
			}
		})

		// Editing a rolling rule's payment date moves its cycle (no-op for fixed rules).
		if (recurringId != null) await reanchorRollingRule(recurringId)

		getPayments().refresh()
		getBalances().refresh()
	}
)

export const confirmPayment = command(v.number(), async (id) => {
	const user = await getLoggedInUser()

	await db
		.update(payment)
		.set({ confirmed: true })
		.where(and(eq(payment.id, id), eq(payment.userId, user.id)))

	getPayments().refresh()
})

export const confirmAllPendingPayments = command(async () => {
	const user = await getLoggedInUser()

	await db
		.update(payment)
		.set({ confirmed: true })
		.where(and(eq(payment.userId, user.id), eq(payment.confirmed, false)))

	getPayments().refresh()
})

export const deletePayment = command(v.number(), async (id) => {
	const user = await getLoggedInUser()

	let recurringId: number | null = null
	await db.transaction(async (tx) => {
		const [owned] = await tx
			.select({ id: payment.id, recurringPaymentId: payment.recurringPaymentId })
			.from(payment)
			.where(and(eq(payment.id, id), eq(payment.userId, user.id)))
		if (!owned) return
		recurringId = owned.recurringPaymentId

		await tx.delete(paymentsToTags).where(eq(paymentsToTags.paymentId, id))
		await tx.delete(payment).where(eq(payment.id, id))
	})

	// Deleting a rolling rule's latest payment rolls its cycle back (no-op for fixed rules).
	if (recurringId != null) await reanchorRollingRule(recurringId)

	getPayments().refresh()
	getBalances().refresh()
})

const paymentFiltersSchema = v.object({
	search: v.string(),
	/** `null` matches payments without a tag. */
	tagIds: v.array(v.nullable(v.number())),
	/** `null` matches payments without a balance. */
	balanceIds: v.array(v.nullable(v.number())),
	amountMin: v.nullable(v.number()),
	amountMax: v.nullable(v.number()),
	createdFrom: v.nullable(v.pipe(v.string(), v.isoTimestamp())),
	createdBefore: v.nullable(v.pipe(v.string(), v.isoTimestamp())),
	status: v.picklist(['all', 'pending', 'confirmed']),
	recurringOnly: v.boolean()
})

const pageArgsSchema = v.object({
	...paymentFiltersSchema.entries,
	page: v.pipe(v.number(), v.integer(), v.minValue(0)),
	pageSize: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(200)),
	sort: v.picklist(['date', 'amount']),
	dir: v.picklist(['asc', 'desc'])
})

function matching(userId: string, args: v.InferOutput<typeof paymentFiltersSchema>) {
	const filters = [eq(payment.userId, userId)]

	if (args.amountMin != null) filters.push(gte(payment.amount, args.amountMin))
	if (args.amountMax != null) filters.push(lte(payment.amount, args.amountMax))
	if (args.createdFrom) filters.push(gte(payment.createdAt, new Date(args.createdFrom)))
	if (args.createdBefore) filters.push(lt(payment.createdAt, new Date(args.createdBefore)))
	if (args.search.trim()) {
		const like = `%${args.search.trim()}%`
		const tagMatch = db
			.select({ id: paymentsToTags.paymentId })
			.from(paymentsToTags)
			.innerJoin(tag, eq(tag.id, paymentsToTags.tagId))
			.where(ilike(tag.name, like))
		filters.push(or(ilike(payment.note, like), inArray(payment.id, tagMatch))!)
	}
	if (args.tagIds.length) {
		const ids = args.tagIds.filter((id) => id !== null)
		const tagged = db
			.select({ id: paymentsToTags.paymentId })
			.from(paymentsToTags)
			.where(inArray(paymentsToTags.tagId, ids))
		const hasTag = inArray(payment.id, tagged)
		const hasNoTag = notInArray(payment.id, db.select({ id: paymentsToTags.paymentId }).from(paymentsToTags))
		filters.push(args.tagIds.includes(null) ? or(hasTag, hasNoTag)! : hasTag)
	}
	if (args.balanceIds.length) {
		const ids = args.balanceIds.filter((id) => id !== null)
		const inBalances = inArray(payment.balanceId, ids)
		filters.push(args.balanceIds.includes(null) ? or(inBalances, isNull(payment.balanceId))! : inBalances)
	}
	if (args.status !== 'all') filters.push(eq(payment.confirmed, args.status === 'confirmed'))
	if (args.recurringOnly) filters.push(isNotNull(payment.recurringPaymentId))

	return and(...filters)
}

/** Only the date and amount of every match, for totals per day in the viewer's own timezone. */
export const getPaymentAmounts = query(paymentFiltersSchema, async (args) => {
	const user = await getLoggedInUser()
	return db
		.select({ createdAt: payment.createdAt, amount: payment.amount })
		.from(payment)
		.where(matching(user.id, args))
})

const withTagsAndCurrency = {
	paymentsToTags: { with: { tag: true } },
	balance: { columns: { currency: true } }
} as const

type PaymentWithTags = typeof payment.$inferSelect & {
	paymentsToTags: { tag: typeof tag.$inferSelect }[]
	balance: { currency: Currency } | null
}

const toRow = (p: PaymentWithTags) => ({
	id: p.id,
	amount: p.amount,
	foreign: p.foreignAmount !== null && p.balance ? { amount: p.foreignAmount, currency: p.balance.currency } : null,
	note: p.note,
	createdAt: p.createdAt,
	recurringPaymentId: p.recurringPaymentId,
	balanceId: p.balanceId,
	confirmed: p.confirmed,
	tags: p.paymentsToTags.map((ptt) => ({
		id: ptt.tag.id,
		name: ptt.tag.name,
		color: ptt.tag.color,
		icon: ptt.tag.icon
	}))
})

const spendingRangeSchema = v.object({
	from: v.pipe(v.string(), v.isoTimestamp()),
	before: v.pipe(v.string(), v.isoTimestamp())
})

/** Every payment in the range, newest first. */
export const getSpending = query(spendingRangeSchema, async ({ from, before }) => {
	const user = await getLoggedInUser()
	const rows = await db.query.payment.findMany({
		where: and(
			eq(payment.userId, user.id),
			gte(payment.createdAt, new Date(from)),
			lt(payment.createdAt, new Date(before))
		),
		orderBy: desc(payment.createdAt),
		with: withTagsAndCurrency
	})
	return rows.map(toRow)
})

export const getPaymentsPage = query(pageArgsSchema, async (args) => {
	const user = await getLoggedInUser()
	const where = matching(user.id, args)

	const orderCol = args.sort === 'amount' ? payment.amount : payment.createdAt
	const orderBy = args.dir === 'asc' ? asc(orderCol) : desc(orderCol)

	const rows = await db.query.payment.findMany({
		where,
		orderBy,
		limit: args.pageSize,
		offset: args.page * args.pageSize,
		with: withTagsAndCurrency
	})

	const [{ sum, total }] = await db
		.select({ total: sql<number>`count(*)::int`, sum: sql<number>`coalesce(sum(${payment.amount}), 0)::float8` })
		.from(payment)
		.where(where)

	return {
		rows: rows.map(toRow),
		sum: sum,
		total: total
	}
})

export const getPaymentTagsFilterOptions = query(async () => {
	const user = await getLoggedInUser()

	const cutoff = new Date(Date.now() - 45 * 86_400_000)

	const recentTags = await db
		.select({
			id: tag.id,
			name: tag.name,
			color: tag.color,
			icon: tag.icon,
			count: sql<number>`count(*)::int`,
			spend: sql<number>`coalesce(sum(${payment.amount}), 0)::float8`
		})
		.from(tag)
		.innerJoin(paymentsToTags, eq(paymentsToTags.tagId, tag.id))
		.innerJoin(payment, eq(payment.id, paymentsToTags.paymentId))
		.where(and(eq(tag.userId, user.id), gte(payment.createdAt, cutoff)))
		.groupBy(tag.id, tag.name, tag.color, tag.icon)

	const [{ biggestPayment }] = await db
		.select({ biggestPayment: sql<number>`ceil(coalesce(max(${payment.amount}), 0))::int` })
		.from(payment)
		.where(eq(payment.userId, user.id))

	return { recentTags, biggestPayment }
})
