# User-Facing Figures Reference

Every number the app displays, how it is calculated, and where. When adding or
changing a displayed figure, update this doc and reuse the canonical function —
most inconsistencies below exist because a second computation was written
instead of reusing the first.

**Status legend:** ✅ canonical/consistent · ⚠️ inconsistent duplicates exist · 🐛 active bug

---

## Canonical functions (reuse these)

| Function | File | Definition |
|---|---|---|
| `getPersonBaseAnnualIncome` | `breeze.web/features/planning/lib/plannerMath.ts` | hourly: `hourlyRate × hours × 52`; else `annualSalary` |
| `getPersonBonusPerYear` | plannerMath.ts | dollars: `annualBonus` (yearly total); percent: `base × annualBonus × perYear / 100` |
| `getTotalAnnualIncome` | plannerMath.ts | **CANONICAL household/person annual income** = `annualSalary + getPersonBonusPerYear` |
| `getPersonTotalIncome` | plannerMath.ts | hourly-aware variant used by the People page |
| `getPersonsAnnualIncome` | plannerMath.ts | Σ owners' `annualSalary` — **contribution/match math only** (deliberately bonus-free) |
| `getEmployeeMonthlyContribution` | plannerMath.ts | per-mode normalization (weekly ×52/12, biweekly ×26/12, yearly ÷12, salary-% of owner income) |
| `getLiabilityPrincipalMonthly` | plannerMath.ts | `max(0, payment − balance × rate/12)` |
| `getEmployerMatchMonthly` | plannerMath.ts | `min(contrib×12, income × matchMax) × matchRate ÷ 12` |
| `getPretaxShare` | `future/lib/paycheck.ts` | `pretaxSharePercent ?? (taxTreatment === 'ROTH' ? 0 : 1)`, clamped 0–1 |
| `getFederalTax` / `getFicaTax` / `getEffectiveTaxRate` | `future/lib/tax.ts` | bracket walk; `min(income, ssWageBase)×6.2% + income×1.45%`; `(federal+fica)/income` |
| `getSuggestedAnnualLimit` | plannerMath.ts | IRS base + catch-up (50+) / super catch-up (60–63); family HSA limit when household >1 |

---

## Future page

| Figure | Shown | Formula |
|---|---|---|
| Income tile | Current Snapshot | `household.annualHouseholdIncome ÷ 12` — Σ `getTotalAnnualIncome` ⚠️ hourly-blind (see I-1) |
| Waterfall Gross | Income Waterfall | `computeHouseholdWaterfall` → `(hourly-aware base + bonus) ÷ 12` ✅ |
| − Pre-tax savings | Income Waterfall | Σ contribution × `getPretaxShare` ✅ |
| − Pre-tax withholdings | Income Waterfall | Σ pretax withholdings per person ✅ |
| Taxes (est. X% effective) | Income Waterfall | `taxableMonthly × getEffectiveTaxRate(taxableAnnual)` ⚠️ I-2/I-3: subtracts the standard deduction from already-reduced income, applies it per person, and FICA is computed on the reduced income |
| − Roth savings · post-tax withholdings | Income Waterfall | Σ roth contributions + post-tax withholdings ✅ |
| Take-home | Income Waterfall | `gross − taxes − savings − post-tax withholdings` ✅ |
| − Debt principal paydown | Income Waterfall | Σ `getLiabilityPrincipalMonthly` (principal only) ✅ but ⚠️ I-5 |
| Free after recurring expenses | Income Waterfall | `takeHome − snapshot.monthlyExpenses` (Σ recurring templates) ✅ |
| Savings rate (of gross income) | Income Waterfall | `(totalPlannedMonthlyInvestment × 12) ÷ snapshot.grossIncome`, capped at 100 🐛 I-5, ⚠️ I-7 |
| Net Worth / Assets / Liabilities | Current Snapshot | equity-based for combined assets ⚠️ I-8 |
| Progress to target | Current Snapshot | `totalStartingBalance ÷ projectedNetWorthAtTargetAge` ✅ |
| Wealth by tax treatment | Taxes page | pre-tax/Roth/taxable via `getPretaxShare`, property+liabilities excluded ✅ |
| Retirement income plan (per-year source split) | Future page | `getProjection` with a `withdrawalPlan` — post-retirement withdrawals sequence HSA receipts (≤ receipt balance) → taxable → pre-tax → clocked Roth conversions → remaining Roth, monthly, from live balances ✅ |
| Penalty exposure | Future page | Σ 10% of pre-tax + unclocked-Roth draws in years the primary is under 59½ ✅ |
| First unfunded year | Future page | first sequenced row with `shortfall > 0` ("None" when covered through the projection end) ✅ |
| Portfolio left at 95 | Future page | `spendableBalance` of the last sequenced row — taxable + pre-tax + Roth + HSA accounts (property is never a spending source) ✅ |

## Retirement income page (ledger)

| Figure | Shown | Formula |
|---|---|---|
| Available to reimburse | Retirement Access | receipts − reimbursements, computed server-side in `RetirementAccessService.hsaSummaryFromRecords`; reimbursements above it are rejected ✅ |
| Roth conversion buckets | Retirement Access | conversions grouped by tax year; `availableOn` = Jan 1 of year+5; `accessible` = today ≥ availableOn ✅ |
| When your money unlocks chart | Retirement Access | HSA receipt balance flat (spendable now) vs cumulative Roth principal stepping up at each bucket's unlock year ✅ |

## People page

| Figure | Shown | Formula |
|---|---|---|
| Household header (Base Pay / Bonus / Total / Taxes / Savings / Withholdings / Take-home) | People page header | Σ `getPersonTotalIncome` (hourly-aware) with bonus split out ✅ except ⚠️ I-3 (inline effective-rate recompute) |
| Payday calendar amounts | Payday Calendar | `takeHomeAnnual ÷ paychecksPerYear`, unrounded ⚠️ I-12 |
| Person card "Total: X/yr" | Person card | ⚠️ I-1: local salary-only computation — disagrees with the header for hourly workers |
| Person modal waterfall | Edit person | per-person `computePersonWaterfall` ✅ except ⚠️ I-3 (effective rate = tax ÷ *taxable*) |

## Accounts page

| Figure | Shown | Formula |
|---|---|---|
| Personal contributions | Page footer | Σ full employee contributions + liability principal 🐛 I-5 (double count with Total), ⚠️ I-6 |
| Employer match | Page footer | Σ `getEmployerMatchMonthly` ⚠️ I-4 |
| Debt payments | Page footer | Σ **full payments** (principal + interest) ⚠️ I-5 — different from the principal-only figure elsewhere |
| Total | Page footer | `plannerSummary.totalPlannedMonthlyInvestment ?? computedTotal` 🐛 I-5 — the four footer lines are not additive |
| Per-account "$X/mo ($Y/yr) · Z% return" | Account card | `getEmployeeMonthlyContribution` + real-mode Fisher conversion of the rate ⚠️ I-9 (APR deflated in real mode) |
| incl. $X/mo employer match | Account card | `getEmployerMatchMonthlyFromAnnual` with the **oldest owner's** salary ⚠️ I-4 |
| Maxed Out / Over Limit / IRS hint | Account card | `getPersonGroupAnnualContribution` vs `getSuggestedAnnualLimit` with the **oldest owner's** age ⚠️ I-4 |
| Projected at target-age (tables) | Future → Projection tables | per-account balances of the target-age projection row ✅ |

## Taxes page

| Figure | Shown | Formula |
|---|---|---|
| Scenario columns (total tax) | Pre-tax effect | bracket walk on income-tax wages + FICA on FICA wages (§125-only reductions), Additional Medicare over the filing-status threshold ✅ I-2 resolved |
| Effective rate | Pre-tax effect | `totalTax ÷ gross` ⚠️ I-3 |
| "You're in the N% bracket… $Y more…" | Pre-tax effect | `buildBracketLadder(current.taxableIncome)` ✅ |
| Bracket ladder table | Pre-tax effect | every bracket: range, used, remaining, tax ✅ |
| Tax saved per year | Summary strip | `baseline.totalTax − current.totalTax` — equals federal-bracket savings only (FICA cancels) ✅ |
| Wealth by tax treatment | Taxes page | balances split via `getPretaxShare`; property + liabilities excluded ✅ |

## Other pages

| Figure | Shown | Formula |
|---|---|---|
| Dashboard Net Worth / Assets / Liabilities | Dashboard | server `currentValue − currentBalance` sums (full home value, loans subtracted) ⚠️ I-8 |
| Net worth history | Dashboard | stored snapshots only |
| Budget Income / Expenses / Difference | Budget page | server Σ income rows (NET take-home per payday) vs Σ category allocations (planned) |
| Goal progress | Goals page | Σ connected accounts' `startingBalance` ÷ target 🐛 I-10 (connected liabilities would *add*) |
| Expenses Monthly/Yearly Total | Recurring Expenses page | Σ recurring templates normalized (weekly ×52/12 …) ✅ |
| Mortgage payment/interest/payoff | Mortgage page | standard annuity `P·r/(1−(1+r)⁻ⁿ)` + amortization simulation ⚠️ I-11 |
| Retirement ladder | Retirement ladder page | server simulation: 5-year Roth rule, 10% penalty under 59, **no standard deduction, no growth** ⚠️ I-11 |

---

## Known inconsistencies

### 🐛 Bugs — ALL FIXED 2026-10-02

1. ✅ **FIXED — debt-principal double count.** `usePlannerModel` now passes only *linked* liability principal into `usePortfolioCalculation`; `getPlannerContributionTotals` reports unlinked principal as a separate `totalPlannedMonthlyDebtPrincipal` field.
2. ✅ **FIXED — tax-planning page rates.** Rates are now ×100 on display; "Total Income" relabeled "Taxable Income"; STANDARD applies the seeded standard deduction server-side (nil deduction on the wire).
3. ✅ **FIXED — goal progress** filters out connected liabilities.
4. ✅ **FIXED — Accounts footer is additive**: "Personal contributions" (investment accounts only) + "Employer match" + "Debt principal paydown" = "Total".

### ⚠️ Inconsistent duplicates (same concept, different formulas)

- **I-1 Income — FIXED 2026-10-02**: one function, `getPersonTotalIncome` (hourly-aware: hours × 52; missing hours = zero income), is the only total-income definition — the old salary-based `getTotalAnnualIncome` is removed and the household snapshot denominator now counts hourly households (a correction: they were understated). `getPersonsAnnualIncome` stays salary-only by design (contribution/match math).
- **I-2 FICA basis — RESOLVED 2026-10-02 (per-deduction wage treatment)**. **Withheld vs owed are two different numbers** (`lib/calc/payrollTaxes.ts`):
  - **Withheld** (`additionalMedicareWithheld`): 0.9% on ONE person's FICA wages over $200,000, regardless of filing status — what actual paychecks mirror. Budget payroll rows and person take-home use this.
  - **Owed** (`additionalMedicareOwed`): 0.9% on COMBINED household FICA wages over the filing-status threshold ($250k MFJ / $125k MFS / $200k single+HOH — statutory, frozen since 2013, per IRS). The household waterfall nets them: only the shortfall between owed and withheld is added to household taxes.
  - Dual-$150k MFJ test: withheld $0, owed $450; verified thresholds against IRS guidance (irs.gov Additional Medicare Tax Q&A).
- **I-2 FICA basis (history)**: the Taxes-page scenario bars now use the same §125-only FICA reductions as the waterfall (previously they applied FICA to full gross, overstating FICA for pre-tax savers and understating the Tax saved figure). Historical note: FICA wages are now reduced ONLY by §125 cafeteria-plan deductions (payroll HSA, insurance, FSA); traditional/Roth 401(k) deferrals never reduce FICA wages. This CHANGED household take-home figures for 401(k) savers (FICA was previously understated by the full deferral). Golden fixtures: `tests/fixtures/payroll-taxes.json` (hand-checked FICA cases). The Taxes page scenario bars still apply FICA to full gross for the baseline bar (correct — no reductions) and use §125-only reductions for the current-setup bar (HSA reduces both bases); the 401(k) slice reduces income tax only. Verified against SSA 2026 figures: wage base $184,500; Additional Medicare 0.9% thresholds are statutory ($200k single/HOH, $250k MFJ, $125k MFS — not indexed) and now modeled at the HOUSEHOLD level on combined FICA wages.
- **I-3 "Effective rate" has five meanings**: (a) Taxes page `(federal+fica on gross)/gross`; (b) per-person waterfall `(federal on (taxable − deduction) + fica)/taxable` — which also subtracts the standard deduction from already-reduced income; (c) household `Σtaxes/Σgross`; (d) HouseholdPayPanel recomputes inline; (e) tax-planning API `federal/taxable`, no FICA.
- **I-4 Employer match — PARTIALLY RESOLVED 2026-10-02**: the account card and footer/breakdown totals both use `getEmployerMatchMonthly` (Σ owners' salaries, monthly basis, 401(k)-only). The projection engine still uses the first owner's grown, IRS-capped salary (intentional: multi-year growth).
- **I-5 Debt figures — RESOLVED 2026-10-02**: both surfaces now show principal only, labeled 'Debt principal paydown'.
- **I-6 "Monthly expenses" — RESOLVED 2026-12-28**: planning surfaces (Future snapshot, Income Waterfall, Dashboard setup) all use the recurring-template total; the Budget page shows that month's planned allocations. The legacy profile field was removed. **(Also fixed 2026-10-02: salary-percent liabilities now resolve their payment against owner income — `getLiabilityPrincipalMonthly` takes `people`.)**
- **I-7 Savings rate caps**: one display caps at 100%, another (same card) doesn't.
- **I-8 Net worth**: Dashboard = full value − loans; Future = equity for combined assets, 0 for detail-less home/vehicle; Taxes wealth map excludes property entirely; goal progress sums raw `startingBalance`.
- **I-9 Real-mode rate conversion — FIXED 2026-10-02**: liability APR is never inflation-deflated.
- **I-10 IRS owner-age**: oldest owner (cards) vs max age (tables) vs first owner aged +growth (projections) — catch-up eligibility can differ per view.
- **I-11 Mortgage/retirement-ladder conventions**: closing costs financed *and* counted upfront; 720-month simulation cap; ladder applies no standard deduction, no growth, and a 59 (not 59½) penalty threshold.
- **I-12 Currency — FIXED 2026-10-02**: Budget tables and the bracket ladder use the user's currency.
- **I-13 Bonus percent-mode storage — FIXED 2026-10-02**: the income family now lives in `breeze.web/lib/calc/income.ts` (pure, no React) with the storage contract pinned by tests: `annualBonus` is the annual-equivalent in BOTH modes; frequency never rescales totals. PersonSummaryCard uses the canonical functions (also fixes its hourly blindness). Storage verified against the data (2026-10-02, local DB): both rows are annual-equivalent (Sean 10% annual, Aalissia $4,000 quarterly — a per-occurrence write would show $16k/yr).

### 🗑️ Dead code

Removed 2026-10-02: `getPersonPaycheckAmount`, `getYearsUntilGoalEstimate`, `FIREVariantCard`, `computeRefinanceNpv`, `computeBreakEvenMonths`, `loanPaidDownPercent` (lib copy), `PLANNER_SAFE_WITHDRAWAL_RATE_SUGGESTIONS`, BudgetProvider `totalSpent`.
Still present (deliberate or harmless): `currentSavingsRateEmployee` (computed + synced, never rendered), snapshot fields `yearlySavings`/`netIncome`/`emergencyFund3/6/12Months`, retirement ladder `earlyWithdrawalPenalty` (fetched, never rendered).

---

## Cross-implementation fixtures

`tests/fixtures/tax-bracket-walk.json` (repo root) holds golden cases for the
federal bracket walk — taxable income → federal tax over a fixed bracket set.
Both the TS suite (`tax-bracket-walk.golden.test.ts`) and the Go suite
(`bracket_walk_golden_test.go`) load it; if the implementations drift, CI fails
in both languages. Add a case there whenever a bracket-walk behavior changes.
Tax tables stay data (served by the API) — never bake them into either
implementation.

## Convention decisions this doc encodes

1. **Household income = salaries + ALL bonuses** (both modes, all frequencies), via `getTotalAnnualIncome`. Hourly households should use the hourly-aware base — `getTotalAnnualIncome` needs the hourly fix (I-1).
2. **Savings rate counts loan principal, not interest**, and the denominator is canonical household income.
3. **Employer match never appears in tax or waterfall figures** — it isn't paycheck cash flow and isn't taxable income.
4. **Debt "payments" vs "principal" must be labeled explicitly** — they are different numbers by intent.
