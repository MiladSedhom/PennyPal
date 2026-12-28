ALTER TABLE "User" ADD COLUMN "defaultBalanceId" integer;--> statement-breakpoint
ALTER TABLE "User" ADD CONSTRAINT "User_defaultBalanceId_Balance_id_fk" FOREIGN KEY ("defaultBalanceId") REFERENCES "public"."Balance"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
UPDATE "User" SET "defaultBalanceId" = (SELECT min("id") FROM "Balance" WHERE "Balance"."userId" = "User"."id");