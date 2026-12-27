# What the home page should show

**[J]** marks my judgment. The section designs in (b) are also my judgment, based on the sources in (d).

## (a) Questions to answer, ranked

1. How much have I spent this month, and is that more or less than usual?
2. Which tags did it go to?
3. Was it a few big payments or many small ones?
4. What is still to come this month?
5. Is this month normal compared with earlier months?

## (b) Sections, in order

### Rules for every number [J]

- **Spending** = payments dated in the month, each counted once. Never transfers or earnings.
- **Pending payments count**, as they already do elsewhere in the app. Show "includes EGP X to confirm" when there are any.
- **Never add currencies together.** Charts use EGP. Other currencies get one text line: "Also spent: USD 40".
- **One comparison everywhere:** day 1 to today, against day 1 to the same day last month. If last month is shorter, stop at its last day.
- **Days 1 to 4:** hide comparisons and say "Too early to compare".
- **Month arrows** at the top change sections 1 to 3. Finished months compare full month with full month.

### 1. Spent this month

- **Shows:** the total in large type, then one sentence: "EGP 1,200 less than by this day last month".
- **Chart:** a running-total line. This month is strong and stops at today. Last month is pale and runs to its end. If there is an overall budget, add a flat line at that amount.
- **Budget text:** small, under the total: "8,000 of 15,000 budget".
- **One big payment:** if a single payment is at least 25% of the month's total, add "Includes 12,000 for Laptop. Without it: 6,500." If the matching part of last month had one, say so too.
- **Tap:** the total opens this month's payments. Touching the line shows both totals for that day.
- **Empty:** "Nothing spent yet this month" and an "Add payment" button. With no last month, leave out the pale line and the sentence.

### 2. Where it went

- **Shows:** tags ranked by amount. Each row has the name, amount, share of the month's total, and change since last month in EGP.
- **Chart:** horizontal bars. The longest bar is the biggest tag. Show 6 rows, then "Show all".
- **Budget:** if the tag has one, add text: "300 left" or "200 over". Do not add a second bar.
- **Several tags:** count the full amount under each tag. The row then matches the list that opens on tap. Under the rows write: "Some payments have more than one tag, so these add up to EGP 900 more than your total." The figure is the sum of all rows, including "No tag", minus the real total. Hide the note when it is zero.
- **No tag:** always a grey row, last, even if it is large. It has an "Add tags" action.
- **Tap:** a row opens the payments for that tag and month.
- **Empty:** if nothing is tagged, show only the "No tag" row and "Add tags to see where your money goes".

### 3. Biggest payments

- **Shows:** a plain list of the month's 5 largest payments: note, date, tags, amount. Above them: "These 5 are 62% of this month."
- **Tap:** opens the payment. "See all" opens the month sorted by amount.
- **Empty:** hide it when there are fewer than 6 payments.

### 4. Still to come this month

- **Shows:** a plain list of recurring payments due after today and before the month ends, soonest first, with their total. Then: "Spent plus known bills: EGP 14,300".
- **Calculation:** use due dates that have not yet become payments, so nothing counts twice. Do not guess other spending.
- **Tap:** opens the recurring page.
- **Empty:** with no rules, one line and an "Add recurring payment" link. With rules but nothing due: "Nothing else due this month". Hide it for past months.

### 5. Month by month

- **Shows:** total spending for the last 6 months.
- **Chart:** vertical bars starting at zero, each labelled with its amount. The current month is outlined and marked "so far".
- **Average:** a thin line using finished months only. Skip months with no payments.
- **Income:** one text line for the chosen month: "Came in 20,000 · Went out 14,300 · Difference +5,700". Hide it when there are no earnings.
- **Tap:** a bar moves the whole page to that month.
- **Empty:** needs 2 finished months. Before that: "Your monthly history will appear here".

### Layout

One column on a phone, in this order. On desktop, section 1 is full width, 2 and 3 sit side by side, then 4 and 5.

### What the current code needs

- The payments filter has no "No tag" choice, so add one.
- Filters are saved in the browser, not in the page address. A tap needs a way to open the payments page with a tag and month set.

## (c) Leave out

- **Pie, donut and gauge charts.** They are weaker for ranking. Overlapping tags also cannot form a true whole [J].
- **Stacked tag bars by month.** They have the same overlap problem [J].
- **A large "left to spend" number.** One set of studies links exact "money left" figures to more spending late in the period.
- **A month-end forecast.** There is too little data, and one big payment would distort it [J].
- **Balances, transfers and net worth.** They answer "what do I have?", which has its own page [J].
- **An income chart.** Hand-typed income may be incomplete, so one line is enough [J].

## (d) Evidence

**What helps people**

- In a 9,035-person trial, budgeting tools made people look more often but did not change spending. [Irrational Labs](https://irrationallabs.com/?p=4954). So aim for understanding, not promised savings [J].
- Smaller studies found exact budget feedback can raise spending late in the period, though one key field result was borderline. [Huang and Ghosh, PDF](https://cepr.org/system/files/2022-08/Dynamic%20Budget%20Monitoring%20-%20When%20Access%20to%20Budget%20Feedback%20Leads%20to%20Increase%20in%20Spending%20-%20Anastasiya%20Pocheptsova%20Ghosh%20&%20Liang%20Huang.pdf)
- People underestimate unusual purchases because they see each as a one-off. Viewing them together helps. [Sussman and Alter](https://ideas.repec.org/a/oup/jconrs/doi10.1086-665833.html). This supports section 3.
- The effort of collecting data was the top reason people stopped tracking money. [Epstein and others](https://pmc.ncbi.nlm.nih.gov/articles/PMC5428074). So the page must work with untagged payments [J].
- Users of [Emma](https://community.emma-app.com/t/feature-request-cumulative-spend-relative-to-last-month/5906) and [Monzo](https://community.monzo.com/t/compare-month-to-month-in-trends-or-budgets/140990) asked for this month against last month.

**What other apps show first**

- **Copilot:** a running spending line, then items to review, budgets, upcoming bills, and income against spending. [Dashboard](https://help.copilot.money/en/articles/6045480-dashboard-tab-overview). Without budgets, it compares with [last month](https://help.copilot.money/en/articles/6282850-optional-budgeting).
- **Lunch Money:** accounts, income and spending, then category bars. [Overview](https://support.lunchmoney.app/home/overview)
- **YNAB:** pinned categories, a goal, and a month summary. [Home](https://support.ynab.com/en_us/spotlight-BkdHBZUokg.md). Its ranked spending view is [separate](https://support.ynab.com/en_us/spending-breakdown-H1H7YxmD0.md).
- **Monarch:** movable widgets. [Dashboard](https://www.monarch.com/features/dashboard). Its spending average now [skips empty months](https://www.monarch.com/blog/august-product-update).
- **Actual:** custom [reports](https://raw.githubusercontent.com/actualbudget/actual/master/packages/docs/docs/reports/index.md). **Emma:** [budget progress](https://emma-app.com/budgeting).

**Charts**

- Length and position are easiest to compare. Pies, donuts and gauges are harder. [Nielsen Norman Group](https://www.nngroup.com/articles/dashboards-preattentive/)
- Pies are not always bad: a newer study found bars better for ranking, but no better for judging a share of the whole. [Hill](http://openresearch.surrey.ac.uk/discovery/fulldisplay?&context=L&vid=44SUR_INST:ResearchRepository&docid=alma99941166102346)
- Bars were fastest and most accurate overall. Lines were poor for exact values, so print the numbers. [Saket and others](https://ar5iv.labs.arxiv.org/html/1709.08546)
- On phones, straight layouts were quicker to read than circular ones. [Brehmer and others](https://www.microsoft.com/en-us/research/publication/visualizing-ranges-over-time-on-mobile-phones-a-task-based-crowdsourced-evaluation/)

**Data problems**

- Compare months as of the same date. Very early comparisons mislead. [Month-to-date](https://en.wikipedia.org/wiki/Month-to-date)
- QuickBooks also keeps the whole amount under each tag. [Support reply](https://quickbooks.intuit.com/community/other-questions-9/tags-splitting-charges-87695)
- Empty areas should say why they are empty and offer a next step. [Nielsen Norman Group](https://www.nngroup.com/articles/empty-state-interface-design)

## (e) Not verified

- I found no strong study of what people look at first on a money dashboard, and nothing relevant from Baymard.
- Web pages were read through a tool that summarises them. I read only parts of the budget-feedback PDF.
- Monarch's help page blocked access, so its default widgets are unconfirmed.
- The 25%, 4-day, 5-payment and 6-month limits are my choices.
- This layout has not been tested with real payments.
