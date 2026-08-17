# semgrep-appsec-rules

[![tests](https://github.com/PaulAppSec/semgrep-appsec-rules/actions/workflows/test.yml/badge.svg)](https://github.com/PaulAppSec/semgrep-appsec-rules/actions/workflows/test.yml)

Custom [Semgrep](https://semgrep.dev) rules for the access-control bug classes I find most often in JavaScript and TypeScript codebases — each one written as a *shape* rather than an instance, tuned against real code, and tested in CI.

Finding a bug once is a finding. Finding it forever is a control.

---

## Why these four

Every rule here targets a bug class where the vulnerable code looks completely reasonable, passes review, and has no failing test. That's the profile of a bug that survives — and the profile of a bug worth automating.

| Rule | Bug class | OWASP | Severity |
|---|---|---|---|
| `unscoped-lookup-by-user-id` | IDOR / broken object-level authorization | A01:2025 | WARNING |
| `mass-assignment-request-body` | Mass assignment | A01:2025 | ERROR |
| `fail-open-catch` | Security control fails open | A10:2025 | WARNING |
| `path-traversal-user-input` | Path traversal | A01:2025 | ERROR |

---

## Usage

Run against a codebase:

```bash
semgrep --config rules/ path/to/your/code
```

Wire into CI so the bug can't merge — not "gets caught in review", *can't merge*:

```yaml
- run: semgrep --config https://raw.githubusercontent.com/PaulAppSec/semgrep-appsec-rules/main/rules/ --error
```

Run the rule test suite:

```bash
semgrep --test rules/
```

---

## The rules

### `unscoped-lookup-by-user-id`

Flags a Prisma-style lookup where the record id comes straight off the request object and nothing else in the `where` clause ties the record to the caller.

```js
// flagged
const invoice = await db.invoice.findUnique({ where: { id: req.params.id } });

// not flagged -- the query itself is scoped
const invoice = await db.invoice.findFirst({
  where: { id: req.params.id, orgId: req.user.orgId }
});
```

The rule detects the *absence of scoping* rather than the presence of a dangerous call — which turns out to be harder than it looks.

The first version relied on `where: {id: $REQ}` having no ellipsis, on the assumption that a query adding a tenant column would stop matching. **The test suite disproved that.** Semgrep matches JavaScript object patterns *partially*, so the pattern matched any `where` clause merely containing `id`, and the rule fired on the remediated code in its own fixture. A rule that flags the fix is worse than no rule.

The working version matches the id, then excludes the query explicitly when a recognised scoping column is present:

```yaml
- pattern-not: '$DB.$MODEL.$FN({..., where: {..., orgId: ...}})'
- pattern-not: '$DB.$MODEL.$FN({..., where: {..., tenantId: ...}})'
# ... userId, ownerId, accountId, organizationId, workspaceId
```

That is a named list rather than "any second key", deliberately. A second key is not necessarily scoping — `where: { id, deletedAt: null }` is still an unscoped lookup, and a generic exclusion would silently miss it. If your schema names the tenant column something else, add it to the list.

Return **404, not 403**, when the scoped query finds nothing. A 403 confirms the record exists, which is an enumeration oracle.

**Severity is WARNING, not ERROR, deliberately.** Start noisy rules at WARNING, watch them for a week, and promote once the false positives are handled. A rule that gets disabled is worth zero.

### `mass-assignment-request-body`

Flags the raw request body bound directly to a write.

```js
// flagged
await db.user.update({ where: { id: req.user.id }, data: req.body });

// not flagged
const { name, avatarUrl } = req.body;
await db.user.update({ where: { id: req.user.id }, data: { name, avatarUrl } });
```

The vulnerability isn't a missing check — it's that the code never enumerated what was *allowed* to change. Every column in the model becomes user-writable, including columns added six months later by someone who has never seen this handler.

Also covers `Object.assign(target, req.body)`.

### `fail-open-catch`

Flags catch blocks that return `true` or swallow the error entirely.

```js
// flagged -- authz service times out, everyone is authorized
try {
  return await authz.check(user, resource);
} catch (err) {
  logger.warn('authz check failed', err);
  return true;
}
```

This is the noisiest rule in the set, and intentionally so. Semgrep cannot know which `try` blocks are security-relevant, so the rule flags the shape and the message asks you to make the call. Suppress the non-security ones with `// nosemgrep: fail-open-catch`.

The fix isn't just flipping the boolean — it's denying *and* making the denial observable, so that failing closed is a page about a dependency rather than a mystery outage. Failing closed is loud; failing open is silent; availability pressure systematically selects for the dangerous option.

### `path-traversal-user-input`

Flags user-supplied values reaching path construction or file reads.

```js
// flagged
const file = path.join(UPLOAD_DIR, req.query.name);

// not flagged -- basename discards every directory component
const file = path.join(UPLOAD_DIR, path.basename(req.query.name));
```

`path.join` is a string function with no concept of a directory boundary. It normalises correctly, *including* the `..` segments — that's the trap. Stripping `../` fails too, because `....//` survives a single non-recursive pass.

When you do need a containment check, compare against `base + path.sep`, not `base`. Without the separator, `/var/uploads-public` passes a `startsWith('/var/uploads')` check.

---

## What these rules do not do

Being upfront about coverage is the point. Every rule here is a starting shape that needs tuning against your codebase, not a guarantee.

- **Single-expression matching only.** If the user-controlled value passes through an intermediate variable (`const id = req.params.id;` then `where: { id }`), the metavariable regex won't match it. Taint mode (`mode: taint`) is the fix and is the main item on the v2 list.
- **Destructured request params are missed** for the same reason: `const { id } = req.params` breaks the `req.params.*` regex.
- **Prisma-shaped only.** `unscoped-lookup-by-user-id` and `mass-assignment-request-body` match Prisma-style call signatures. TypeORM, Sequelize, Mongoose, and Knex need their own patterns.
- **`fail-open-catch` has no notion of security relevance.** It will fire on ordinary error handling. That's why it ships at WARNING with a suppression instruction in the message.
- **No framework awareness.** A genuinely public endpoint with no authorization requirement will still be flagged by the IDOR rule. Use `.semgrepignore` or inline `nosemgrep` comments.

## Tuning notes

Learned the hard way, and they generalise to any rule you write:

1. **Start at WARNING, promote to ERROR** once you've handled a week of false positives.
2. **Put the fix in the message, not just the complaint.** "Potential IDOR" is annoying. "Scope the query to req.user.orgId, here's the pattern" is useful. That's the difference between a rule developers respect and a rule they route around.
3. **Quote any pattern containing `: `** — single quotes, or a block scalar (`pattern: |`). An unquoted YAML scalar containing a colon-space is parsed as a nested mapping, and Semgrep refuses to load the config. Two rules here shipped with exactly that defect until `semgrep --validate` was actually run, which is why it now runs on every push.
4. **Test both directions.** A rule that fires on the vulnerable code is half a rule. It also has to stay silent on the fixed code, or it teaches people to ignore it. Both of the defects found in this repo were of the second kind, and neither was visible by reading the rule.
5. **Do not trust a rule you have not executed.** Every rule here was carefully reasoned and two of the four were broken. Reasoning about pattern semantics is not a substitute for running the fixture.

## Repository layout

Rules are grouped by OWASP Top 10:2025 category. Each test fixture sits next to
the rule it tests, which is the layout the Semgrep registry uses.

```
rules/
├── a01-broken-access-control/
│   ├── unscoped-lookup-by-user-id.yaml
│   ├── unscoped-lookup-by-user-id.js      ← its test fixture
│   ├── mass-assignment-request-body.yaml
│   ├── mass-assignment-request-body.js
│   ├── path-traversal-user-input.yaml
│   └── path-traversal-user-input.js
└── a10-exceptional-conditions/
    ├── fail-open-catch.yaml
    └── fail-open-catch.js
```

In every fixture, `ruleid:` marks a line the rule must flag and `ok:` marks a
line it must not. CI runs `semgrep --test rules/` on every push and pull
request, so a rule that stops matching — or starts over-matching — fails the
build.

See [RULE-MAP.md](RULE-MAP.md) for which rules exist, which are planned, and
the bug classes that deliberately have no rule.

## Contributing

Issues and PRs welcome, particularly:

- ORM coverage beyond Prisma
- Taint-mode versions of the two access-control rules
- False positives you hit in real codebases — those are the most useful thing you can report

## License

MIT
