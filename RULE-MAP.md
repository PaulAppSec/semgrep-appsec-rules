# Rule ↔ Post Map

Which content maps to a Semgrep rule, which doesn't, and what still needs building.

**The headline: not every post gets a rule.** Semgrep detects *code shapes*. A principle, a career post, or an architectural argument has no code shape to match. Of roughly 74 content pieces (14 threads + 60 standalone posts), about **24 map to a rule** — and several share one, because one rule backs several posts.

That's the realistic target for a complete repo. Not 60+.

---

## Status legend

- ✅ **built** — rule written, test fixture written, in this repo
- 🔨 **next** — planned, high value, straightforward
- 🕓 **later** — needs taint mode or multi-file analysis
- ❌ **no rule** — not a code pattern; belongs to a different tool or no tool at all

---

## Threads (Volume 1 + 2)

| # | Thread | Rule | Status |
|---|---|---|---|
| 1 | The IDOR every codebase has | `unscoped-lookup-by-user-id` | ✅ built |
| 2 | AI writes the access control bug | *same rule as #1* — that's the point of the post | ✅ built |
| 3 | The Semgrep rule that finds them | **this repo is the artifact** | ✅ built |
| 4 | Fail-open / A10 | `fail-open-catch` | ✅ built |
| 5 | Why your SSRF blocklist doesn't work | `ssrf-blocklist-string-check` | 🔨 next |
| 6 | The race condition in your coupon | `toctou-read-then-write` | 🕓 later — needs cross-statement flow |
| 7 | Your lockfile is a security control | ❌ no rule — CI/config concern, use `npm ci` + `ignore-scripts` | ❌ |
| 8 | The bridge (origin story) | ❌ career narrative | ❌ |
| 9 | Your update endpoint makes admins | `mass-assignment-request-body` | ✅ built |
| 10 | Four ways your JWT validation is wrong | `jwt-unpinned-algorithm`, `jwt-decode-without-verify`, `jwt-missing-audience` | 🔨 next |
| 11 | path.join will not save you | `path-traversal-user-input` | ✅ built |
| 12 | XSS didn't die, it moved | `dangerous-html-sink`, `unvalidated-url-scheme` | 🔨 next |
| 13 | Deleting the commit doesn't help | ❌ no rule — this is gitleaks/trufflehog territory, not SAST | ❌ |
| 14 | Threat modeling a file upload | ❌ design exercise, not a pattern | ❌ |

**Threads: 5 built, 6 more rules to write, 4 have no rule by nature.**

---

## Standalone posts — A series (code-shaped, 20 posts)

These are where the remaining rules live. Almost every A-post is a rule.

| Post | What it shows | Rule | Status |
|---|---|---|---|
| A1 | Two sources of truth for one authz decision | `dual-role-check` | 🔨 next |
| A2 | Authorization scattered across handlers | ❌ architectural, not a pattern | ❌ |
| A3 | `x-is-admin` header trusted | `trusted-client-header` | 🔨 next |
| A4 | Python f-string SQL | `sql-string-interpolation` | 🔨 next |
| A5 | Password reset token requirements | *partly* — covered by A6 + A10 rules | 🕓 later |
| A6 | `token === user.resetToken` timing | `non-constant-time-compare` | 🔨 next |
| A7 | `cors({ origin: true, credentials: true })` | `permissive-cors-reflection` | 🔨 next |
| A8 | Empty catch in security code | *same as* `fail-open-catch` | ✅ built |
| A9 | Cookie missing httpOnly/secure/sameSite | `insecure-cookie-flags` | 🔨 next |
| A10 | `Math.random()` for an OTP | `insecure-random-token` | 🔨 next |
| A11 | GraphQL batching defeats rate limit | ❌ needs runtime/config context | ❌ |
| A12 | Host header poisoning in reset links | `trusted-host-header` | 🔨 next |
| A13 | `GRANT ALL PRIVILEGES` | ❌ SQL/infra, not app code | ❌ |
| A14 | Reading JWT claims without verifying | `jwt-decode-without-verify` | 🔨 next |
| A15 | Debug endpoints in production | ❌ recon finding, not a code pattern | ❌ |
| A16 | `md5(password)` | `weak-password-hash` | 🔨 next |
| A17 | Different responses = user enumeration | `auth-response-enumeration` | 🕓 later |
| A18 | `X-Forwarded-For` trusted | `trusted-client-header` *(shares A3's rule)* | 🔨 next |
| A19 | `exec()` with user filename | `shell-interpolation-user-input` | 🔨 next |
| A20 | Open redirect | `open-redirect-unvalidated` | 🔨 next |

**A-series: 1 built (shared), 14 rules to write, 5 have no rule.**

---

## Standalone posts — B, C, D, E series (40 posts)

**No rules.** All of them.

- **B — principles** (20): "Enumerating badness never terminates" is a mental model, not a pattern.
- **C — career** (10): narrative.
- **D — contrarian** (10): opinion.
- **E — questions** (10): prompts.

These posts are still doing work — they're what makes people follow you rather than just bookmark you. They just don't produce artifacts.

---

## The realistic total

| Category | Count |
|---|---|
| Rules built | **4** |
| Rules to write (🔨 next) | **~16** |
| Rules needing taint mode (🕓 later) | **~4** |
| Content with no rule by nature | **~50 posts** |
| **Realistic finished repo** | **~24 rules** |

24 tuned, tested rules across five OWASP categories is a *strong* portfolio repo. It's more than most people who do this for a living have published publicly.

---

## Folder layout

Rules are grouped by OWASP Top 10:2025 category, with each test fixture sitting next to the rule it tests. This is the layout the Semgrep registry uses, and it makes the repo readable at a glance.

```
rules/
├── a01-broken-access-control/     ← 3 built, most of the remaining work
│   ├── unscoped-lookup-by-user-id.yaml
│   ├── unscoped-lookup-by-user-id.js       ← its test
│   ├── mass-assignment-request-body.yaml
│   ├── mass-assignment-request-body.js
│   ├── path-traversal-user-input.yaml
│   └── path-traversal-user-input.js
├── a02-cryptographic-failures/    ← insecure-random, weak-hash, timing compare
├── a03-injection/                 ← sql-interpolation, shell-interpolation, xss sinks
├── a05-security-misconfiguration/ ← cors, cookies, trusted headers
├── a07-auth-failures/             ← the three jwt rules
└── a10-exceptional-conditions/    ← 1 built
    ├── fail-open-catch.yaml
    └── fail-open-catch.js
```

Empty category folders get created as you write the first rule in them — don't commit empty directories.

---

## How this drives posting

The rule ships **before** the post that references it. That ordering is the whole point: the post links a repo that already exists, so the claim is backed at the moment it's made rather than three weeks later.

When you post a thread with a rule behind it, the last post in the thread is always the same shape:

> The rule is in my repo, tuned and tested in CI: github.com/PaulAppSec/semgrep-appsec-rules

That link is the artifact a hiring manager screenshots.
