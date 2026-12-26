CREATE TABLE "Balance" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "Balance_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" varchar(255) NOT NULL,
	"startingAmount" numeric(12, 2) NOT NULL,
	"startsAt" timestamp NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"userId" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "Earning" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "Earning_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"amount" numeric(12, 2) NOT NULL,
	"note" text,
	"confirmed" boolean DEFAULT true NOT NULL,
	"balanceId" integer NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"userId" uuid NOT NULL
);
--> statement-breakpoint
ALTER TABLE "Payment" ADD COLUMN "balanceId" integer;--> statement-breakpoint
ALTER TABLE "RecurringPayment" ADD COLUMN "balanceId" integer;--> statement-breakpoint
ALTER TABLE "Balance" ADD CONSTRAINT "Balance_userId_User_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Earning" ADD CONSTRAINT "Earning_balanceId_Balance_id_fk" FOREIGN KEY ("balanceId") REFERENCES "public"."Balance"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Earning" ADD CONSTRAINT "Earning_userId_User_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_balanceId_Balance_id_fk" FOREIGN KEY ("balanceId") REFERENCES "public"."Balance"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "RecurringPayment" ADD CONSTRAINT "RecurringPayment_balanceId_Balance_id_fk" FOREIGN KEY ("balanceId") REFERENCES "public"."Balance"("id") ON DELETE set null ON UPDATE no action;