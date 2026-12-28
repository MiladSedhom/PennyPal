ALTER TABLE "Payment" ADD COLUMN "foreignAmount" numeric(12, 2);--> statement-breakpoint
ALTER TABLE "RecurringPayment" ADD COLUMN "foreignAmount" numeric(12, 2);--> statement-breakpoint
ALTER TABLE "Balance" ADD COLUMN "currency" varchar(3) DEFAULT 'EGP' NOT NULL;--> statement-breakpoint
ALTER TABLE "Transfer" ADD COLUMN "receivedAmount" numeric(12, 2);--> statement-breakpoint
UPDATE "Transfer" SET "receivedAmount" = "amount";--> statement-breakpoint
ALTER TABLE "Transfer" ALTER COLUMN "receivedAmount" SET NOT NULL;
