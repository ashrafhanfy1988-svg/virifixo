# VIRIFIXO Identity and Subscription Provider Evaluation (Saudi Arabia)

Status: preliminary desk research only, checked 2026-12-28. No provider selected, account created, sandbox enabled, credentials added, or payment attempted. Confirm all commercial terms and merchant eligibility directly with each provider before implementation.

## Decision criteria

- Can a Saudi-registered merchant legally onboard and receive payouts to a Saudi bank account?
- Supports the intended billing model, including recurring subscriptions and cancellation/refunds.
- Supports the required local and international payment methods and SAR settlement.
- Provides signed webhooks, event identifiers, idempotency guidance, test/sandbox credentials, and server-side APIs.
- Acceptable privacy/data-processing terms, security posture, exportability, fees, reserves, dispute handling, and support.
- No payment provider may control the free report or alter verification findings.

## Identity options

### Supabase Auth + PostgreSQL — leading low-cost prototype candidate
- Official documentation describes password, magic-link, OTP, social sign-in, and OIDC-compatible provider support.
- Current published Free tier includes 50,000 monthly active users and a 500 MB database; projects may pause after one week of inactivity. Pro currently starts at $25/month and includes backups and higher limits.
- Advantage: authentication and PostgreSQL ownership records can share one platform and row-level security model.
- Risks/gates: free-tier pausing and backup limitations make it unsuitable as an assumed production baseline; verify data region, DPA, retention, export/migration, SMTP deliverability, and actual cost before selection.
- Sources: https://supabase.com/docs/guides/auth and https://supabase.com/pricing

### Firebase Authentication — alternative
- Official documentation currently lists a Spark no-cost limit of 3,000 daily active users for most sign-in providers; Blaze has a 50,000 monthly active user no-cost tier for common providers, but requires a billing-enabled project.
- Advantage: mature identity service and broad sign-in methods.
- Risks/gates: database/report ownership architecture remains a separate decision; verify project billing requirements, region, data terms, quotas, and migration/export before selection.
- Source: https://firebase.google.com/docs/auth

## Payment options

### Tap Payments — strongest current Saudi-market candidate to contact
- Tap's Saudi site states it is licensed by the Saudi Central Bank, supports mada and international cards/wallets, and can pay out to Saudi business bank accounts.
- Tap's official support article says businesses can accept recurring/subscription payments; activation may require contacting Tap. Its Saudi fintech product pages also describe subscription flows, sandbox testing, and local payment coverage.
- Gate: obtain written confirmation of merchant eligibility for VIRIFIXO's actual legal form, subscription support for the exact payment methods (especially mada/Apple Pay), SAR settlement, fees, payout timing, refunds/disputes, webhook signing, sandbox availability, and contractual/data terms.
- Sources: https://www.tap.company/en-sa, https://support.tap.company/en/support/solutions/articles/153000140248-can-i-accept-recurring-or-subscription-payments-with-tap-, https://www.tap.company/en-sa/products/fintechs

### PayTabs — viable alternative subject to feature activation
- Official PayTabs support describes Repeat Billing, where the first invoice is paid manually and later charges are automated from a tokenized card, as well as manual repeat invoicing.
- The same support documentation says recurring/tokenization must be enabled on the merchant profile with approval, and repeat billing is limited to the account's local currency.
- Gate: confirm Saudi merchant onboarding, SAR account setup, recurring activation, supported payment methods, API/webhook signature details, sandbox, fees, refunds, and settlement terms.
- Sources: https://support.paytabs.com/en/support/solutions/articles/60000714926-repeat-billing-repeat-invoicing and https://paytabs.com/

### HyperPay — retain as a comparison candidate
- HyperPay's official site describes Saudi-headquartered operations and recurring billing, but the reviewed public page does not establish all onboarding, settlement, and subscription-method details needed for this project.
- Gate: request written confirmation of Saudi merchant eligibility, recurring billing details, supported local methods, sandbox, webhook security, fees, and payouts.
- Source: https://www.hyperpay.com/

### Stripe — do not assume direct Saudi merchant availability
- Stripe's current global availability page does not list Saudi Arabia among supported account countries in the reviewed result.
- Stripe's official cross-border account guidance requires a genuine legal entity, tax ID, physical location, phone, ID, working website, and bank account in a Stripe-supported country when opening an account outside the primary business country.
- Decision: do not design around a foreign Stripe account or imply eligibility. Revisit only if the business has a genuine eligible entity and meets Stripe's requirements.
- Sources: https://stripe.com/global and https://support.stripe.com/questions/requirements-to-open-a-stripe-account-in-another-country

## Preliminary recommendation (not a selection)

1. Keep the existing provider-neutral adapter design.
2. Treat Supabase Auth + PostgreSQL as a candidate for a low-cost isolated prototype, not an approved production service.
3. Contact Tap first for written Saudi merchant and recurring-payment eligibility; compare PayTabs and HyperPay on the same checklist.
4. Do not create provider accounts, provision paid infrastructure, enable sandbox/live billing, or add secrets until the user's legal merchant setup and explicit approval are known.
5. If the founder is operating as an individual without a Saudi legal business entity, ask each provider what legal form they accept before any integration decision.

## Open prerequisite

Before choosing the payment provider, establish whether VIRIFIXO will contract as a Saudi-registered business or as an individual/other legal entity. This is a merchant-onboarding prerequisite, not a request to disclose sensitive identity documents in chat.

## Safety constraints retained

- Free basic report remains free and independent of subscription state.
- Paid access only unlocks genuinely available extended detail; it never changes a result or claims an unperformed check succeeded.
- Entitlements are verified server-side; webhook signatures and idempotency are mandatory.
- No card data is stored by VIRIFIXO.
- No real payments, production secrets, deployment, merge, or provider account setup is authorized by this research.
