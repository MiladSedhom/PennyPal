import { pgTable, integer, numeric, boolean, uuid, check } from 'drizzle-orm/pg-core'
import { relations, sql } from 'drizzle-orm'
import { timestamps } from './helpers'
import { user } from './user'
import { balance } from './balance'

// Kept apart from Payment and Earning because moving money is neither spending nor earning.
export const transfer = pgTable(
	'Transfer',
	{
		id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
		amount: numeric('amount', { precision: 12, scale: 2, mode: 'number' }).notNull(),
		// In the receiving balance's currency. Equal to `amount` when both sides share one.
		receivedAmount: numeric('receivedAmount', { precision: 12, scale: 2, mode: 'number' }).notNull(),
		confirmed: boolean('confirmed').notNull().default(true),
		fromBalanceId: integer('fromBalanceId').references(() => balance.id, { onDelete: 'set null' }),
		toBalanceId: integer('toBalanceId').references(() => balance.id, { onDelete: 'set null' }),
		...timestamps,
		userId: uuid('userId')
			.notNull()
			.references(() => user.id)
	},
	(table) => ({
		differentBalances: check('Transfer_different_balances', sql`${table.fromBalanceId} <> ${table.toBalanceId}`)
	})
)
export const transfersRelations = relations(transfer, ({ one }) => ({
	user: one(user, {
		fields: [transfer.userId],
		references: [user.id]
	}),
	fromBalance: one(balance, {
		fields: [transfer.fromBalanceId],
		references: [balance.id],
		relationName: 'transfersOut'
	}),
	toBalance: one(balance, {
		fields: [transfer.toBalanceId],
		references: [balance.id],
		relationName: 'transfersIn'
	})
}))
