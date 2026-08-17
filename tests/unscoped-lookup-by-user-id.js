// Test fixture for rule: unscoped-lookup-by-user-id
// Run: semgrep --test --config rules/ tests/
//
// `ruleid:` marks a line the rule MUST flag.
// `ok:` marks a line the rule MUST NOT flag.

const express = require('express');
const app = express();

// ---------------------------------------------------------------------------
// TRUE POSITIVES -- the rule must fire on all of these
// ---------------------------------------------------------------------------

app.get('/api/invoices/:id', requireAuth, async (req, res) => {
  // ruleid: unscoped-lookup-by-user-id
  const invoice = await db.invoice.findUnique({ where: { id: req.params.id } });
  res.json(invoice);
});

app.get('/api/docs/:id', requireAuth, async (req, res) => {
  // ruleid: unscoped-lookup-by-user-id
  const doc = await db.document.findFirst({ where: { id: req.query.docId } });
  res.json(doc);
});

// Extra top-level keys (select/include) must not defeat the rule.
app.get('/api/orders/:id', requireAuth, async (req, res) => {
  // ruleid: unscoped-lookup-by-user-id
  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    select: { id: true, total: true }
  });
  res.json(order);
});

app.delete('/api/notes/:id', requireAuth, async (req, res) => {
  // ruleid: unscoped-lookup-by-user-id
  await db.note.delete({ where: { id: req.body.noteId } });
  res.sendStatus(204);
});

// ---------------------------------------------------------------------------
// TRUE NEGATIVES -- the rule must stay silent on all of these
// ---------------------------------------------------------------------------

// Scoped to the caller's org. This is the fix; it must not be flagged.
app.get('/api/invoices-fixed/:id', requireAuth, async (req, res) => {
  // ok: unscoped-lookup-by-user-id
  const invoice = await db.invoice.findFirst({
    where: { id: req.params.id, orgId: req.user.orgId }
  });
  if (!invoice) return res.sendStatus(404);
  res.json(invoice);
});

// Scoped by userId.
app.get('/api/notes-fixed/:id', requireAuth, async (req, res) => {
  // ok: unscoped-lookup-by-user-id
  const note = await db.note.findFirst({
    where: { id: req.params.id, userId: req.user.id }
  });
  res.json(note);
});

// Id does not come from the request at all -- internal lookup.
async function loadSystemConfig(configId) {
  // ok: unscoped-lookup-by-user-id
  return db.config.findUnique({ where: { id: configId } });
}

// Id comes from the authenticated session, not from user input.
app.get('/api/me', requireAuth, async (req, res) => {
  // ok: unscoped-lookup-by-user-id
  const me = await db.user.findUnique({ where: { id: req.user.id } });
  res.json(me);
});
