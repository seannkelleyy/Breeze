# 01 — Frontend (Web App)

## Stack

| Layer           | Choice                          | Why                                                            |
| --------------- | ------------------------------- | -------------------------------------------------------------- |
| Framework       | Next.js 16 + React 19           | App Router, server/client components                           |
| UI components   | shadcn/ui + Radix + Tailwind v4 | Owned in repo, not node_modules                                |
| Data fetching   | TanStack React Query v5         | Stable cache keys, mutations, invalidation                     |
| HTTP client     | Axios                           | Direct HTTP calls to GraphQL endpoint                          |
| Auth            | Clerk (`@clerk/react`)          | Client-side SPA auth, CurrentUserProvider                      |
| Forms           | React Hook Form + Zod           | Pairs with shadcn form components                              |
| Charts          | Recharts                        | Works with Tailwind, included in shadcn chart                  |
| Memoization     | React Compiler (build-time)     | Auto-memoizes components/hooks; manual memos only for identity |
| Package manager | npm                             |                                                                |

---

## Quick Start

**Prerequisites:** Node.js 20+, npm 10+, API running at `http://localhost:8080`

```bash
cd breeze.web
npm install
npm run dev
```

App runs at `http://localhost:3000`.

### Common Commands

```bash
npm run dev        # start dev server
npm run build      # static export to out/
npm run lint       # ESLint check
npm run typecheck  # TypeScript check
npm run check      # typecheck + lint + build (no tests)
npm run test       # Vitest only
npm run verify     # lint + typecheck + tests + build
```

### Navigation

The nav bar is driven by `components/common/navigation/navConfig.ts` as the
single source of truth. `routeNavItems` feeds the mobile bottom tab bar (four
core destinations: Dashboard, Accounts, Budget, Future); `mobileMoreGroups`
defines the grouped mobile "More" menu (Household, Money & taxes, Retirement &
tools), and `secondaryNavItems` is the flat list derived from those groups.
`standaloneNavItems` + `navGroups` (Money, Plan, Retirement) render the desktop
bar. Every route in `navGroups` must also appear in `routeNavItems` or
`secondaryNavItems` so mobile users can reach it; `navConfig.test.ts` guards
this, caps the bottom bar at four tabs, and checks that every item's `title`
matches its page heading (`label` stays concise for the nav; `title` is the
link tooltip). Add new routes there and both navs pick them up. Both navs
render the full list until Clerk resolves, then filter through
`visibleNavItems` / `visibleNavGroups` / `visibleMobileMoreGroups` using
`isPublic` (Dashboard and Mortgage).

### Shared Page Layout & UI Primitives

Every route page composes the same shell and header from `components/common/` so
width, gutters, top/bottom nav offsets, typography, and loading/empty states
stay consistent:

| Component | Use |
| --- | --- |
| `PageShell` | Standard page container: centered `max-w-6xl`, responsive gutters, clears the fixed desktop/mobile top nav (`pt-24`) and leaves room for the mobile bottom tab bar (`pb-24`, `pb-12` at `sm+`). Every route page wraps its content in it. |
| `PageHeader` | Page `h1` + optional icon tile + subtitle + right-side actions (`children`). The header sits outside loading/error conditionals so the page title stays visible while content loads. |
| `PageLoader` | Shared spinner/label loading state; use for `Suspense` fallbacks and in-page loading bodies. |
| `CardLoader` | Compact spinner/label block for loading states inside an existing card or panel. |
| `ErrorState` | Shared inline error surface (`role="alert"`, destructive border/background, optional description/action) for failed loads, mutations, and calculations. |
| `EmptyState` | Centered dashed-border empty block with optional icon, description, and action for lists, tables, and cards. |
| `Stat` | Label/value/hint metric for grids inside a card (label is `text-xs uppercase muted`, value `text-lg font-semibold`). |
| `StatCard` | Card-wrapped headline metric for page-level summary rows (`text-2xl` value, optional hint). |
| `SectionHeading` | Section `h2` + optional description + right-aligned action for page-level sections. |
| `RangeSlider` | Labeled range input row with a right-aligned formatted value; supports `primary` and `destructive` tones (`components/common/RangeSlider.tsx`). |
| `HelpDisclosure` | Inline "How this works" expander for explanations longer than a sentence; keeps cards scannable and uses native `<details>` (keyboard-accessible, no state). |
| `InfoTip` | Small info icon with a hover/focus tooltip for defining one field, column, or metric inline (shares the root `TooltipProvider` in `app/providers.tsx`). |
| `DataCard` | Compact card row for people/accounts; edit/delete actions use ghost icon buttons (`text-muted-foreground`, destructive only on hover) with `aria-label`/`title`. |

Use semantic color tokens (`text-success`, `text-warning`, `text-destructive`,
`chart-*`) rather than hardcoded colors. Semantic tokens have separate light and
dark values: `--primary` is lightened in dark mode so `text-primary` stays
readable, and `--accent` is a subtle hover/surface tint (not a brand color).
Series and chart colors come from `lib/chartPalette.ts`
(`CHART_PALETTE` / `chartColorAt`) and `features/planning/lib/plannerMath.ts`
(`plannerSeriesColors`, `accountLineColorAt`) so they reference `var(--chart-N)`
directly and stay in sync across themes. Format digits with
`formatCurrencyWithCode` from `lib/utils.ts` using the user's `currencyCode` —
never hardcode `'USD'` or build `Intl.NumberFormat` in components. Parse and
format calendar dates with `lib/dates.ts` (`todayISO`, `toISODate`, `formatDate`,
`formatMonthYear`, `formatTimestampDate`) instead of ad-hoc
`toISOString().slice(0, 10)` or `toLocaleDateString()`, which can shift dates
across time zones.

### Design System & Layout Rules

"Right elements, right place, right size." Follow these rules before adding a
new card, metric, or action:

- **Less is more.** Every block on a page must answer a question the user came
  for. Do not duplicate navigation as quick-link cards; do not repeat a page's
  primary content in another panel. Fewer icons, fewer borders, fewer colors.
- **Similar = same treatment.** Same-level cards share anatomy: `CardHeader` >
  `CardTitle` + optional one-line `CardDescription`, then `CardContent`. Do not
  invent per-card title sizes. Page-level sections outside cards use
  `SectionHeading`; a card owns its own title via `CardHeader` (do not wrap a
  card in `SectionHeading` just to name it).
- **Hierarchy is fixed by scale**, not by ad-hoc overrides:
  - Page title: `PageHeader` (`text-2xl sm:text-3xl`, bold)
  - Section heading: `SectionHeading` (`text-lg`, semibold)
  - Card title: `CardTitle` default (`text-base`, medium)
  - Body: `text-sm`
  - Meta, hints, labels: `text-xs` (uppercase only for `Stat` labels and table
    column headers)
  - Hero metric: one dominant number per page (`text-3xl sm:text-4xl`, e.g.
    Dashboard net worth)
  - Headline metric row: `StatCard` (`text-2xl` value)
  - In-card metric grid: `Stat` (`text-lg` value)
- **Spacing scale** (4px base, Tailwind defaults): `gap-1` (4px) icon + label
  only; `gap-2` (8px) tightly coupled rows; `gap-3` (12px) controls and inline
  groups; `gap-4` (16px) card grids and card interior rhythm; `gap-6` (24px)
  between page sections (`PageShell`); `gap-8` (32px) for major splits only.
  Prefer `gap-*` over nested margins, and keep at least 8px between distinct
  lines in a card — don't pack hints, badges, and rows at 2–4px.
- **Radii:** `rounded-xl` for cards, `rounded-lg`/`rounded-md` for controls,
  inputs, buttons, and chips, `rounded-full` for pills/toggles/progress. All
  derive from `--radius` in `app/globals.css`.
- **Colors:** neutral light/dark backgrounds plus **one brand hue** (purple
  `--primary`). That single brand accent is deliberate — `--accent` is a subtle
  hover/surface tint, not a second brand color, and `--chart-*` exists only for
  data series. State uses semantic tokens (`--success`, `--warning`, `--info`,
  `--destructive`) with paired dark values; never hardcode hex/rgb.
- **Borders, not shadows:** cards use a hairline `ring-1`, sections separate
  with spacing. Avoid decorative shadows or gradients.
- **Action hierarchy:** one filled primary action per view (e.g. Add Goal, Add
  Person, Add Asset, Continue Setup); supporting actions use `outline`; inline
  or tertiary actions use `ghost`; destructive actions only use `destructive`
  for the confirming action. Navigation shortcuts are links or muted buttons,
  not repeated primary CTAs.
- **Dashboard order:** net worth is the single dominant answer; assets /
  liabilities breakdowns and net-worth history support it; setup, financial
  order, and goals stay secondary. Do not add a quick-links grid — navigation
  already covers it.

### Copy & Disclosure

Cards should be scannable in one pass; keep explanations out of the default view:

- **Page subtitles** — one short sentence, optionally followed by `·`-separated metadata (year, filing status, deduction). No pitch or explanation.
- **Card descriptions** — at most one sentence. If a concept needs more, move it behind a disclosure or tooltip.
- **`HelpDisclosure`** (`components/common/HelpDisclosure.tsx`) — native `<details>` expander labeled "How this works" (or similar). Use for method notes, caveats, exclusions, and "what's not included" copy, e.g. the projection chart reading guide, withdrawal ordering, or tax comparison rules.
- **`InfoTip`** — for defining a single field, column, or metric inline (e.g. `Req. Rate`, `Effective Tax Rate`, tax-treatment buckets). Tooltip text can be a sentence; keep it to one.
- **Hints** (`Stat` / `StatCard`) — ≤ ~10 words, no parenthetical essays. If a number needs more explanation, link it to the page that drives it (e.g. "from your recurring expenses") or use a disclosure.
- **Empty states** — say what's missing and link/action where to add it.

### Module Entry Points

- `app/future/` — route entry point for the planner slice (projections, retirement math, Coast FIRE live in `features/planning/`)
- `app/accounts/` — accounts route (feature code in `features/planning/` and `features/connections/`)
- `app/people/` — household members route (feature code in `features/planning/`)
- `app/goals/` — goals route (feature code in `features/goals/`)
- `app/budget/` — budget route (feature code in `features/budget/`, `features/categories/`, `features/income/`, `features/expenses/`, `features/recurring/`)
- `app/taxes/` — taxes route (feature code in `features/taxes/`)
- `app/mortgage/`, `app/debts/`, `app/retirement-income/`, `app/retirement-ladder/`, `app/tax-planning/` — route entry points composing `features/mortgage/`, `features/debts/`, `features/retirement-access/`, `features/retirement-ladder/`, `features/taxes/`
- `app/expenses/` — Recurring Expenses route (recurring expense templates + bank transactions; feature code in `features/recurring/` and `features/expenses/`; form validation in `features/recurring/lib/validation.ts`, next-occurrence in `nextOccurrence.ts`)
- `components/ui/` — shared shadcn components
- `components/common/setup/` — setup wizard (auto-shows on first login) and the shared `SETUP_STEPS` definition used by the Dashboard checklist
- `components/common/connections/` — bank connections dialog (opens from user menu, dashboard, empty states), root-level `PlaidAutoSync`, + Plaid Link button

---

## Architecture Patterns

### Feature Code vs. App Router

`app/` owns URL structure and route composition. Keep reusable domain code out of route folders so other routes and pure libraries do not depend on an unrelated page module. Shared domain code belongs under `features/<feature>/`; route-only components may remain beside their route (or in a private `_components/` folder), and route-only data hooks may live in a private `_hooks/` folder (for example `app/_hooks/useDashboardSummary.ts`).

A feature owns the code that changes together: GraphQL fragments and operations, generated-type aliases, form schemas and input mappers, and eventually its hooks/components. Use Codegen operation result types for API response shapes, fragment-derived types for reusable feature entities, generated schema input types for GraphQL variables, and separate form types where UI state differs from the API input. Pure functions in `lib/calc/` should accept minimal structural types such as `Pick<Expense, 'amount'>`, not depend on GraphQL-generated fragments.

Domain code lives under `features/<domain>/`; `app/` contains route entry points and route composition. The planner module is owned by `features/planning/`, while `app/future/page.tsx` is its route entry point. Shared GraphQL transport and generated documents/types remain in `lib/services/` and `lib/gql/`.

```text
features/
├── expenses/                    # transaction/expense documents, hooks, UI, and types
├── income/                      # income documents, hooks, UI, and types
├── categories/                  # category documents, hooks, UI, and types
├── budget/                      # budget operations, hooks, types, and context
├── recurring/                   # recurring expense operations, hooks, validation, next occurrence, and UI
├── goals/                       # goal operations, API hook, types, logic, and UI
├── assets/                      # asset/liability operations
├── connections/                 # Plaid operations and hooks
├── debts/                       # debt payoff hook over liabilities
├── planning/                    # planner/paycheck/net-worth operations and hooks
├── mortgage/                    # mortgage calculator logic, hooks, and UI
├── retirement-access/           # conversion-ledger operations, hook, and UI
├── retirement-ladder/            # projection operation, hook, and UI
└── taxes/                       # tax operations, hooks, logic, and UI
```

### Auth Flow (Clerk, client-side)

Auth is handled via Clerk's client-side React SDK (`@clerk/react`, v6). The app is a pure static SPA: there is no Next.js middleware (`proxy.ts`) and no `force-dynamic` — auth state lives entirely in the browser. Conditionally render auth UI with `<Show when="signed-in">` / `<Show when="signed-out">` (v6 removed `SignedIn`/`SignedOut`).

The authenticated user is available via the `CurrentUserProvider` context wrapper:

```typescript
// lib/providers/CurrentUserProvider.tsx
const { user, userId } = useCurrentUser(); // access anywhere in tree
```

Pages that read or write user data wrap their content in the `RequireAuth` guard
(`components/common/auth/RequireAuth.tsx`). While the signed-in user resolves it
shows a spinner; if Clerk confirms the visitor is signed out it redirects to the
homepage (the sign-in screen) and the children never mount. If the user's account
cannot be loaded or provisioned, `CurrentUserProvider` sets `accountError` and the
guard renders `AccountLoadError` with a retry action instead of spinning forever. Public calculator
pages (`/mortgage`, `/retirement-ladder`, `/tax-planning`) skip the guard (the
dashboard at `/` also renders a signed-out hero). The nav mirrors this with
`isPublic` in `navConfig.ts` (currently Dashboard and Mortgage), and both navs
filter through `visibleNavItems`/`visibleNavGroups`.

```tsx
<RequireAuth>
	<AccountsContent />
</RequireAuth>
```

### Retirement Income Planner (projection engine)

Retirement withdrawal sequencing lives inside the projection engine:
`getProjection` (`breeze.web/features/planning/lib/projection.ts`) takes an optional
`withdrawalPlan` (saved HSA receipt balance + Roth conversion clocks from the
retirement-access ledger) and sequences post-retirement withdrawals in tax
order — HSA receipts, taxable, pre-tax, clocked Roth, remaining Roth —
flagging 10% penalty exposure on pre-59½ draws. Without it the drawdown stays
proportional. The plan renders on /future
(`RetirementIncomeSection`); the ledger that feeds it lives on
/retirement-income.

### Pure Domain Library (lib/calc)

Reusable financial math lives in `breeze.web/lib/calc/` — plain TypeScript, no
React, no I/O, unit-tested directly. Income definitions (`income.ts`), payroll
wage-base treatment and FICA (`payrollWages.ts`, `payrollTaxes.ts`). Components
and hooks import from it; never re-derive these figures locally. Golden
fixtures in `tests/fixtures/` (repo root) pin the federal bracket walk and
payroll tax split, shared with the Go suite so implementations can't drift.

### Memoization & React Compiler

The React Compiler is enabled (`reactCompiler` in `next.config.ts`), so components and hooks are
memoized at build time. Consequences for everyday code:

- **New code** does not need `useMemo`/`useCallback` for render performance. Derive values inline and
  define plain functions inside the component.
- **The repo has been swept.** Render-only memos were removed across `app/`, `features/`, `lib/`, and
  `components/`. The handful that remain are deliberate; do not delete them without checking why.
- **Keep a memo when identity is the point**, not the computation: context provider `value` objects,
  callbacks used in effect dependency arrays, and arrays/objects handed to third-party hooks that
  compare by identity (TanStack Table columns, Recharts `data`, React Query `queryKey`).
- **Vitest does not run the compiler.** Never write a test that asserts a hook's return object is
  `Object.is`-stable across rerenders — with the memo gone, identity is only stable in built output.
  Assert behavior (results, request documents, cache contents) instead.
- **Never disable a React rule.** The compiler skips any component or hook containing
  `eslint-disable(-next-line) react-hooks/...`, and the build fails on that skip
  (`panicThreshold: 'critical_errors'`). Fix the dependency array, or keep the latest value in a ref
  when an effect must run once per key — see `lib/hooks/useAutoSave.ts` and the preference flush in
  `lib/providers/CurrentUserProvider.tsx`.
- `React.memo` is unnecessary for components the compiler can compile, but still valid for ones it skips.

### Testing Hooks That Call the API

Service hooks (`features/*/hooks/`) are tested with Vitest + Testing Library by mocking
`useGraphql` and wrapping the hook in a `QueryClientProvider`. See
`features/expenses/hooks/__tests__/useTransactions.test.tsx` for the reference pattern:

- `vi.hoisted` + `vi.mock('@/lib/services/useGraphql')` — replace the transport with a `vi.fn()`
- A named `QueryWrapper` component supplies a fresh `QueryClient` (`retry: false`) per test
- Drive mutations with `act(() => result.current.someMutation.mutate(...))`, then assert the
  cache via `result.current.<data>` inside `waitFor`
- Pure math stays in `lib/__tests__` / `features/*/lib/__tests__` — hook tests are only for
  mapping, cache updates, and error semantics
- When one hook issues several documents, route the mock with `print(document)` (for example
  `if (print(doc).includes('createIncome')) …`) instead of call ordering, so tests survive
  refactors
- Provider hooks are tested by mocking `usePlannerState` / `useCurrentUser` setters and asserting
  the payload mapping; `PlannerStateProvider` itself gets a `renderHook(..., { wrapper })` test
  for defaults and the missing-provider error

### Testing UI Components

Components are tested with Testing Library and mocked boundaries rather than a full provider tree:
mock `@/features/budget/providers` (`useBudgetContext`), the entity mutation hook
(`usePostExpense`), and any dialog child that owns its own data. Then drive the real
form/dialog with `fireEvent`, assert the mutation payload, and check rendered rows inside the
table's `title` region. Keep the number of these interaction tests small: they cover wiring
(submit payloads, refetch callbacks, filters), not financial math.

`vitest.config.mts` measures `app/`, `features/`, `lib/`, and `components/`; the headline number
is depressed by UI chrome and generated GraphQL types, so judge logic coverage separately with
`--coverage.include='{features/**/lib/**,lib/calc/**,features/**/hooks/**,lib/hooks/**,features/**/providers/**}'`.
CI also runs `npm audit --omit=dev --audit-level=high` to block high-severity production
dependency advisories.

### Data Fetching (TanStack React Query)

GraphQL documents live with the feature that owns the operation (for example,
`features/assets/asset.operations.ts`). Use the generated client's `graphql()` tag from `lib/gql/`.
Feature hooks own `useGraphql()` requests and React Query state; components consume those hooks or
receive data through props. Do not pass raw query strings or handwritten response generics to
`request`, and do not make authenticated GraphQL requests directly from components.

```typescript
// features/assets/hooks/useFinancialAccounts.ts
export function useAssets() {
	const { userId } = useCurrentUser();
	const { request } = useGraphql();

	return useQuery({
		queryKey: ["assets", userId],
		queryFn: async () => {
			const response = await request(GET_ASSETS_BY_USER);
			return response.assets ?? [];
		},
		enabled: Boolean(userId),
	});
}
```

The authenticated GraphQL transport supplies the caller identity. Do not add a `userId` GraphQL
variable just to identify the signed-in user; pass domain/resource IDs only when the operation
requires them. Still include the current user in cache keys for user-owned data, followed by
resource IDs or filters as needed (for example, `['budget', userId, month]`).

**Codegen workflow:** operations and fragments across the web TypeScript/TSX source are validated and typed against
`breeze.api/graph/schema.graphqls`. `npm run typecheck` and `npm run build` regenerate
before checking/building; run `npm run codegen` directly when you want to refresh after a
schema or document edit. Output lives in `lib/gql/` (generated — never edit by hand).
Pass generated documents directly to `request`; TypeScript infers both variables and response data.
Use generated operation results for response-derived types and generated input types for mutation payloads,
rather than maintaining parallel DTOs. A field that no longer exists in the schema fails codegen.

**Bundle note:** the client preset's operation map (`lib/gql/gql.ts`) is not
tree-shakeable, so all document strings ship in the client bundle. At the
current app size this costs only a few KB gzipped, so we ship it as-is. The
SWC optimizer (`@swc-contrib/plugin-graphql-codegen-client-preset` +
`experimental.swcPlugins`) is the documented fix, but we measured negligible
savings on Next 16/Turbopack — revisit if the document count grows enough to
matter.

Use a stable domain-first query key hierarchy, with user identity on user-owned data:
`['<domain>', userId, ...resourceIdsOrFilters]`. This matches existing keys such as
`['goals', userId]`, `['assets', userId]`, and `['budget', userId, month]`. For queries scoped by a
parent resource (such as categories by budget ID), include that resource ID. Use a shared key
factory when multiple hooks read or invalidate the same cache.

### Mutation Pattern

Mutation hooks own the request and invalidate the affected query key after success. Keep invalidation
scoped to the current user's cache when the data is user-owned:

```typescript
const queryKey = goalQueryKeys.byUser(userId);
return useMutation({
	mutationFn: (input: CreateGoalInput) => api.createGoal(input),
	onSuccess: () => queryClient.invalidateQueries({ queryKey }),
});
```

### Monorepo Layout

```
breeze.web/
├── app/                    # Next.js routes and route composition
│   ├── accounts/           # Accounts route
│   ├── budget/             # Budget route and layout
│   ├── debts/              # Debt payoff route
│   ├── expenses/           # Recurring Expenses route
│   ├── future/             # /future route entry point
│   ├── goals/              # Goals route
│   ├── mortgage/           # Mortgage calculator route
│   ├── people/             # People route
│   ├── retirement-income/  # Retirement income route
│   ├── retirement-ladder/  # Retirement ladder route
│   ├── tax-planning/       # Tax planning route
│   ├── taxes/              # Taxes route
│   ├── layout.tsx          # Root layout with Clerk + CurrentUserProvider
│   ├── providers.tsx       # Client provider tree
│   └── page.tsx            # Dashboard
├── features/               # Reusable domain features, independent of route ownership
│   ├── expenses/           # Expense/transaction documents, hooks, and UI
│   ├── income/              # Income documents, types, hooks, and UI
│   ├── categories/          # Category documents, types, hooks, and UI
│   ├── budget/              # Budget documents, hooks, types, and context
│   ├── recurring/           # Recurring expense documents, hooks, validation, and UI
│   ├── goals/               # Goal documents, API hook, types, logic, and UI
│   ├── assets/              # Asset/liability operations
│   ├── connections/         # Plaid operations/hooks
│   ├── debts/               # Debt payoff hook over liabilities
│   ├── planning/            # Planner UI, state, types, calculations, hooks, and operations
│   ├── mortgage/            # Mortgage calculations, hooks, and UI
│   ├── retirement-access/   # Retirement-access operations/hook/UI
│   ├── retirement-ladder/   # Retirement-ladder operation/hook/UI
│   └── taxes/               # Tax operations, hooks, logic, and UI
├── components/             # Shared UI components (shadcn)
│   └── ui/
├── lib/
│   ├── calc/               # Pure, framework-free financial calculations
│   ├── gql/                # Generated GraphQL documents and types (never edit by hand)
│   ├── hooks/              # Shared hooks
│   ├── providers/          # CurrentUserProvider, planner/budget providers
│   ├── services/           # Shared GraphQL transport (useGraphql)
│   ├── queryClient.ts      # Shared TanStack Query client
│   └── utils.ts            # Shared UI utilities (cn, etc.)
└── package.json
```

---

## Key Types

Account and liability types are defined in `features/planning/types/account.ts`:

```typescript
export type AccountType =
	| "checking"
	| "emergency-fund"
	| "brokerage"
	| "401k"
	| "403b"
	| "457"
	| "roth-ira"
	| "traditional-ira"
	| "hsa"
	| "home"
	| "vehicle"
	| "student-loan"
	| "credit-card"
	| "personal-loan"
	| "auto-loan"
	| "mortgage"
	| "other";

export type ContributionMode = "monthly" | "yearly" | "salary-percent";
export type AccountOwner = "self" | "spouse";
```

Type mapping between frontend `AccountType` and API `ApiAssetType`/`ApiLiabilityType` lives in:
`features/planning/lib/typeMapping.ts`

---

## GraphQL Conventions on the Wire

- All monetary amounts are `String` (not `Float`) — avoids floating point precision loss
- Parse on client: `parseFloat(category.totalSpent)` or use a formatting utility
- Nullable fields have no `!` — non-nullable fields have `!`
- All IDs are `ID!` (non-null ID type)

---

## Key shadcn Components in Use

| Component          | Used For                                          |
| ------------------ | ------------------------------------------------- |
| `Select`           | Account type, owner, contribution mode dropdowns  |
| `Input`            | Name, balance, rate fields                        |
| `Card`             | Account cards, budget overview, net worth summary |
| `Button`           | Add/delete/save actions                           |
| `Badge`            | Account type labels, tags                         |
| `Chart` (Recharts) | Net worth history, account projections            |
| `Dialog`           | Add account, confirm delete                       |
| `Progress`         | Category spending, FI number progress             |

---

## UI Patterns for This Codebase

- **Client components**: All planner components are `'use client'` — they manage form state and React Query hooks
- **Form state**: Kept local to the component via `useState` or React Hook Form, saved on blur or explicit save button
- **Owner pattern**: Accounts have an `owner` field (`self` / `spouse`) with people reference for age calculations
- **Contribution mode**: Controls how contribution values are interpreted — monthly, yearly, or salary-percent

---

## Deployment

Next.js is configured with `output: 'export'` and builds to `out/` via `npm run build`. The result is a fully static site that can be hosted on any static file server (nginx, Vercel, Cloudflare Pages, S3, etc.).

```bash
npm run build    # produces out/ (static export)
```
