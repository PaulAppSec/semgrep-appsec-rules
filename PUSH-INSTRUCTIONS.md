# Pushing this repo

I can't push for you — no GitHub connector is available and I have no access to your credentials. This is the whole process; it's about five minutes.

---

## Step 0 — Verify first. Do not skip this.

**The four rules in this repo have never been executed.** The Linux sandbox never came up during the session that wrote them, so the YAML structure and the pattern logic are reasoned, not run. Publishing a rule that doesn't fire would be exactly the kind of unbacked claim this repo exists to avoid.

```bash
pip install semgrep          # or: brew install semgrep
cd semgrep-appsec-rules

semgrep --validate --config rules/    # YAML is well-formed
semgrep --test rules/                 # rules fire where they should, and only there
```

Expect failures on the first run — most likely in `fail-open-catch` (multi-statement patterns are fiddly) and possibly in the object-ellipsis syntax of `unscoped-lookup-by-user-id`. Fix them until both commands are clean.

**Only push once `semgrep --test rules/` is green.**

Also delete the two superseded folders left over from an earlier layout, if they're still present:

```bash
rm -rf rules/*.yaml tests/          # flat files, replaced by the category folders
```

(Keep everything under `rules/a01-*/` and `rules/a10-*/`.)

---

## Step 1 — Create the repo on GitHub

Go to https://github.com/new

- **Name:** `semgrep-appsec-rules`
- **Description:** `Custom Semgrep rules for access control, mass assignment, fail-open error handling, and path traversal in JS/TS. Tested in CI.`
- **Public** ← the entire point
- **Do not** initialise with a README, .gitignore, or license — you already have them

---

## Step 2 — Push

```bash
cd semgrep-appsec-rules

git init
git add .
git commit -m "Custom Semgrep rules for access control and A10 bug classes"
git branch -M main
git remote add origin https://github.com/USERNAME/semgrep-appsec-rules.git
git push -u origin main
```

Replace `USERNAME` with your GitHub handle. If you have 2FA on (you should), git will prompt for a personal access token rather than your password — generate one at Settings → Developer settings → Personal access tokens, scope `repo`.

---

## Step 3 — Finish the repo page

1. **Check the Actions tab.** The workflow runs `semgrep --test rules/` on push. Confirm it's green.
2. **Add the CI badge** to the top of README.md:
   ```markdown
   ![tests](https://github.com/USERNAME/semgrep-appsec-rules/actions/workflows/test.yml/badge.svg)
   ```
3. **Repo topics** (the gear next to About): `semgrep` `sast` `appsec` `static-analysis` `security` `owasp` `javascript` `typescript`
4. **Replace `USERNAME`** in README.md and RULE-MAP.md with your handle.

---

## Step 4 — Only now, post about it

Day 5 of the plan is thread #3, the Semgrep rule thread. Its last post is the link. The claim and the artifact land together.

---

## Keeping it going

Each new rule after this:

```bash
git add rules/aXX-category/new-rule.yaml rules/aXX-category/new-rule.js
git commit -m "Add new-rule: one-line description of the bug class"
git push
```

Commit the rule and its test fixture in the same commit, always. A rule without a test is a claim without evidence, and the commit history is itself a portfolio artifact — it shows steady, tested work rather than one big dump.

---

## If you'd rather automate this

Claude Code running in your terminal uses your local git credentials, so it can commit and push directly. Install it with `npm install -g @anthropic-ai/claude-code`, run `claude` inside this folder, and ask it to push. It can also help debug the rules when `semgrep --test` fails on day 1.
