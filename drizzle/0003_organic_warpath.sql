ALTER TABLE "Payment" ALTER COLUMN "amount" SET DATA TYPE numeric(12, 2);--> statement-breakpoint
ALTER TABLE "RecurringPayment" ALTER COLUMN "amount" SET DATA TYPE numeric(12, 2);