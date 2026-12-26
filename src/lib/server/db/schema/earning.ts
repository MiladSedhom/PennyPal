import { pgTable, integer, numeric, text, boolean, uuid } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'
import { timestamps } from './helpers'
import { user } from './user'
import { balance } from './balance'

// Kept apart from Payment because every payment total is spending.
export const earning = pgTable('Earning', {
	id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
	amount: numeric('amount', { precision: 12, scale: 2, mode: 'number' }).notNull(),
	note: text('note'),
	confirmed: boolean('confirmed').notNull().default(true),
	balanceId: integer('balanceId')
		.notNull()
		.references(() => balance.id, { onDelete: 'cascade' }),
	...timestamps,
	userId: uuid('userId')
		.notNull()
		.references(() => user.id)
})
export const earningsRelations = relations(earning, ({ one }) => ({
	user: one(user, {
		fields: [earning.userId],
		references: [user.id]
	}),
	balance: one(balance, {
		fields: [earning.balanceId],
		references: [balance.id]
	})
}))
