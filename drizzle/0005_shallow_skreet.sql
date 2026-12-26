CREATE TABLE "Transfer" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "Transfer_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"amount" numeric(12, 2) NOT NULL,
	"confirmed" boolean DEFAULT true NOT NULL,
	"fromBalanceId" integer,
	"toBalanceId" integer,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"userId" uuid NOT NULL,
	CONSTRAINT "Transfer_different_balances" CHECK ("Transfer"."fromBalanceId" <> "Transfer"."toBalanceId")
);
--> statement-breakpoint
ALTER TABLE "Transfer" ADD CONSTRAINT "Transfer_fromBalanceId_Balance_id_fk" FOREIGN KEY ("fromBalanceId") REFERENCES "public"."Balance"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Transfer" ADD CONSTRAINT "Transfer_toBalanceId_Balance_id_fk" FOREIGN KEY ("toBalanceId") REFERENCES "public"."Balance"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Transfer" ADD CONSTRAINT "Transfer_userId_User_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE no action ON UPDATE no action;