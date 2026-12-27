# A system for managing payments

_My own judgment is marked "Judgment". Numbers like [1] point to section (f)._

## (a) Short answer

**Judgment:** build a **weekly check** first, then **limits on a few tags**.

Each week, the app compares what it thinks you have with what you really have, and asks you to explain the gap. That is the "enforcement". Spending is never blocked, because the app only hears about a payment after it happened. A block would only stop you recording the truth.

## (b) The methods

| Method                                    | How it works                                                                   | What it asks of you                        | Suits                      | Evidence                                                                                                 |
| ----------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------ | -------------------------- | -------------------------------------------------------------------------------------------------------- |
| Envelopes / every pound gets a job (YNAB) | Split the money you have between categories. Overspend one, take from another. | The most work: daily and weekly upkeep [7] | People who like detail     | Real sealed envelopes helped low-income workers save [5]. I found no independent test of an app version. |
| 50/30/20                                  | 50% needs, 30% wants, 20% savings                                              | Little, but needs steady income            | A rough starting point     | Expert opinion only; may not fit tight incomes [12]                                                      |
| Pay yourself first                        | Move savings out before spending                                               | One setup, best if automatic               | Regular salary             | Strong for automatic plans: savers went from 3.5% to 13.6% of pay in 40 months [6]. They chose to join.  |
| Safe-to-spend number                      | Income minus bills and savings, shown as one number                            | Complete, up-to-date records               | People who want one answer | Mixed. Wrong if data is missing [13]. Seeing money left can raise spending [3].                          |
| Track + weekly review                     | Write it down, look back weekly                                                | A few minutes a week (Judgment)            | Manual and cash users      | Weekly goal feedback cut card spending [4]. Manual entry is the weak point [2].                          |

## (c) The recommended system

### Rule 1: Write every payment down, even if incomplete

- **App does:** saves with just an amount and a date.
- **Flags:** "no tag", "no balance" and "pending" become a small to-do list.
- **Blocks:** nothing. _Judgment: required fields add work at the worst moment._

### Rule 2: Check once a week

- **App does:** walks through three steps:
  1. Clear the to-do list.
  2. Type the real amount in each balance, for example counted cash.
  3. See the gap. Add the forgotten payment, or save the gap as "Untracked".
- **Flags:** "Last checked 9 days ago", and the size of the gap.
- **Blocks:** one thing only. The check cannot be marked done while a gap is unexplained. "Untracked" always counts as an explanation.

### Rule 3: Limit only a few flexible tags

- **App does:** shows spent against limit for about 3 to 5 tags, such as eating out. Bills stay in recurring payments.
- **Flags:** near the limit, and over it. In the weekly check, an over-limit tag asks: keep the limit, or change it?
- **Blocks:** nothing.

### Rule 4: Missing a week is fine

- **App does:** the next check covers everything since the last one.
- **Flags:** one quiet reminder. No streaks, no scolding.
- **Blocks:** nothing.

## (d) What to build first

1. **Check a balance.** A "Check" button on each balance: type the real amount, see the gap, then save it as a normal payment or earning called "Untracked". Needs one new saved value: when the balance was last checked.
2. **The to-do list.** Filters for pending, no balance and no tag already exist on the payments page.
3. **Weekly check page.** Joins steps 1 and 2, with a "last checked" line on the dashboard.
4. **Tag limits.** Reuse the limit already stored on each tag. The dashboard already shows what is left of it.
5. **Later, if wanted:** a reminder outside the app, then a safe-to-spend number once records are reliable.

Two things in the current code matter here:

- Pending payments **already count** in every total. A wrong one must be deleted, not just ignored.
- A payment with two limited tags would count **against both limits**.

## (e) Questions for the owner

1. **What should the system protect?** Complete records, spending limits, or savings? _Suggested: records first, limits second._
2. **Is it right that nothing blocks a payment,** and only the weekly check insists on an answer?
3. **How exact should cash be?** Every small purchase, or accept a weekly "Untracked" amount?
4. **When a payment has two limited tags, which limit does it use?** Both, or one main tag?

## (f) Evidence

**Do limits work?**

- [1] Setting an optimistic budget was linked to 21.9% less spending than not budgeting, still visible six months later, even though people often went over. About 70,000 UK app users. [Article by the researchers](https://ca.finance.yahoo.com/news/why-optimistic-budgets-thinking-unusual-171257494.html), [university summary](https://news.st-andrews.ac.uk/?p=22327). _Judgment: going over is normal, so flag it calmly._
- [3] Exact feedback can backfire. In a one-week food budget test with 221 people, those shown their exact spending went about $40 over. The other groups did not. The gap between groups was only borderline. [Report](https://cepr.org/system/files/2022-08/Dynamic%20Budget%20Monitoring%20-%20When%20Access%20to%20Budget%20Feedback%20Leads%20to%20Increase%20in%20Spending%20-%20Anastasiya%20Pocheptsova%20Ghosh%20&%20Liang%20Huang.pdf). _Judgment: show "spent", not a tempting "left to spend"._
- [4] Weekly feedback on a spending goal reduced spending among credit card users. [Study summary](https://alexandria.unisg.ch/handle/20.500.14171/120361)
- [5] Workers in India saved more when savings were split across two envelopes. [Study](https://www.russellsage.org/sites/default/files/u137/jmr-C-s014-s021-online.pdf)
- [6] Automatic saving. [Summary](https://www.chicagobooth.edu/research/rustandy/social-impact-research/research-papers/2004/save-more-tomorrow-using-behavioral-economics-to-increase-employee-saving)

**Why do people stop tracking?**

- [2] About 57% of 56 former money trackers stopped because of the effort of collecting the data. Falling behind was a common story. Some stopped because they had learned enough. [Study](https://escholarship.org/content/qt0655n3p4/qt0655n3p4.pdf)
- In a 27-week trial of a money-recording app, young people's own entries faded. By the end, visiting staff entered most of them. Saving did not improve. [Study](https://docs.iza.org/dp16304.pdf)
- Many people find tracking a burden and rarely compare spending with their budget. [US consumer agency](https://consumerfinance.gov/data-research/research-reports/consumer-insights-managing-spending)

**What helps?**

- Reminders help a little, and short ones help more: bank overdraft fees fell 3.3% with a standard message and 8.9% with a simpler one, over four months. [Study](https://www.fdic.gov/system/files/2024-09/2020-ben-david.pdf)
- A broken streak lowers later effort, less so if it can be repaired. [Summary](https://www.colorado.edu/business/faculty-research/2023/04/19/or-track-how-broken-streaks-affect-consumer-decisions)

**What do apps enforce?** None of the pages I read describes blocking a payment.

- [7] **YNAB:** overspending turns [red or yellow](https://support.ynab.com/en_us/overspending-in-ynab-a-guide-ryWoxEyi.md), and uncovered cash overspending reduces next month's money. It advises [comparing with the bank weekly](https://support.ynab.com/en_us/reconciling-accounts-a-guide-BJFE3fHys.md), adds a correction for any gap, and marks checked payments as locked. It also suggests a [daily and weekly routine](https://www.ynab.com/budgeting-routine). Complaints: [hard to learn, slow to maintain](https://financebuzz.com/ynab-review).
- **Actual Budget:** [checked payments are locked](https://raw.githubusercontent.com/actualbudget/actual/master/packages/docs/docs/accounts/reconciliation.md), but can be edited after a warning. [Overspending](https://raw.githubusercontent.com/actualbudget/actual/master/packages/docs/docs/getting-started/envelope-budgeting.md) is covered from another category or next month. One user disliked it [spilling into next month](https://github.com/actualbudget/docs/issues/107).
- **Monarch:** [sends alerts](https://www.monarch.com/blog/flex-vs-category-budgeting-how-to-choose-whats-right-for-you) over a limit, and offers one flexible total instead of many limits.
- **Goodbudget:** an overspent envelope [goes negative](https://goodbudget.com/help/budgeting-with-goodbudget/why-is-my-available-balance/); it advises you to [stop or refill it](https://goodbudget.com/help/budgeting-with-goodbudget/how-much-left-in-envelope/).

**Cash:** YNAB suggests [logging every cash purchase](https://support.ynab.com/en_us/handling-cash-in-ynab-a-guide-BJVYYkXR9.md) if you use a lot of cash, or treating a withdrawal as spent if you use little.

**Other sources:** [12] [50/30/20](https://www.gobankingrates.com/saving-money/budgeting/does-50-30-20-budgeting-rule-still-work/). [13] [Safe-to-spend review](https://www.thepennyhoarder.com/budgeting/pocketguard-review/).

## (g) What I could not verify

- **The weekly check itself.** I found no study testing whether comparing with real balances keeps people tracking. It is standard app advice plus my judgment.
- **Blocking against nudging** in money apps: no direct comparison found.
- **Full papers for [1], [4], [6] and the streak study.** I read summaries only.
- **Egypt.** None of these studies is Egyptian, and I found no reliable figure for the share of payments made in cash.
- **Complaints** about Monarch and Goodbudget: not found. The YNAB ones come from reviews, not a survey.
- **The bank message feature.** I did not look at it. I read only this branch's code and did not run the app.
