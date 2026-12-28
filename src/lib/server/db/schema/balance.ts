import { pgTable, integer, numeric, timestamp, uuid, varchar } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'
import { timestamps } from './helpers'
import { user } from './user'
import { payment } from './payment'
import { earning } from './earning'
import { transfer } from './transfer'
import { CURRENCIES, MAIN_CURRENCY } from '../../../currencies'

// The current amount is never stored: it is startingAmount plus earnings and transfers in,
// minus payments and transfers out, all since startsAt.
export const balance = pgTable('Balance', {
	id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
	name: varchar('name', { length: 255 }).notNull(),
	// Set once: every amount in the balance is in it.
	currency: varchar('currency', { length: 3, enum: CURRENCIES }).notNull().default(MAIN_CURRENCY),
	startingAmount: numeric('startingAmount', { precision: 12, scale: 2, mode: 'number' }).notNull(),
	startsAt: timestamp('startsAt').notNull(),
	...timestamps,
	userId: uuid('userId')
		.notNull()
		.references(() => user.id)
})
export const balancesRelations = relations(balance, ({ one, many }) => ({
	user: one(user, {
		fields: [balance.userId],
		references: [user.id]
	}),
	payments: many(payment),
	earnings: many(earning),
	transfersOut: many(transfer, { relationName: 'transfersOut' }),
	transfersIn: many(transfer, { relationName: 'transfersIn' })
}))
