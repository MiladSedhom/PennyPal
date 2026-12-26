import { pgTable, integer, numeric, timestamp, uuid, varchar } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'
import { timestamps } from './helpers'
import { user } from './user'
import { payment } from './payment'
import { earning } from './earning'
import { transfer } from './transfer'

// The current amount is never stored: it is startingAmount plus earnings and transfers in,
// minus payments and transfers out, all since startsAt.
export const balance = pgTable('Balance', {
	id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
	name: varchar('name', { length: 255 }).notNull(),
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
