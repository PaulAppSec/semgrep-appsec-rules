// Test fixture for rule: path-traversal-user-input
// Run: semgrep --test --config rules/ tests/

const path = require('path');
const fs = require('fs');
const express = require('express');
const app = express();

const UPLOAD_DIR = '/var/uploads';

// ---------------------------------------------------------------------------
// TRUE POSITIVES
// ---------------------------------------------------------------------------

app.get('/download', (req, res) => {
  // ruleid: path-traversal-user-input
  const file = path.join(UPLOAD_DIR, req.query.name);
  res.sendFile(file);
});

app.get('/read', (req, res) => {
  // ruleid: path-traversal-user-input
  const file = path.resolve(UPLOAD_DIR, req.params.filename);
  res.send(fs.readFileSync(file));
});

app.get('/raw', (req, res) => {
  // ruleid: path-traversal-user-input
  fs.readFile(req.query.path, (err, data) => res.send(data));
});

app.get('/stream', (req, res) => {
  // ruleid: path-traversal-user-input
  fs.createReadStream(req.body.target).pipe(res);
});

app.get('/send', (req, res) => {
  // ruleid: path-traversal-user-input
  res.sendFile(req.query.file);
});

// ---------------------------------------------------------------------------
// TRUE NEGATIVES
// ---------------------------------------------------------------------------

// basename() discards every directory component. This is the simple fix.
app.get('/download-basename', (req, res) => {
  const name = path.basename(req.query.name);
  // ok: path-traversal-user-input
  const file = path.join(UPLOAD_DIR, name);
  res.sendFile(file);
});

// Resolve, then verify containment against a known-good root.
app.get('/download-contained', (req, res) => {
  const base = path.resolve(UPLOAD_DIR);
  const requested = path.basename(req.query.name);
  // ok: path-traversal-user-input
  const target = path.resolve(base, requested);
  if (target !== base && !target.startsWith(base + path.sep)) {
    return res.sendStatus(400);
  }
  res.sendFile(target);
});

// Opaque id looked up in a scoped query -- neither traversal nor IDOR.
app.get('/download-by-id/:id', requireAuth, async (req, res) => {
  const record = await db.file.findFirst({
    where: { id: req.params.id, orgId: req.user.orgId }
  });
  if (!record) return res.sendStatus(404);
  // ok: path-traversal-user-input
  res.sendFile(path.join(UPLOAD_DIR, record.storedName));
});

// Server-controlled path.
function loadTemplate(name) {
  // ok: path-traversal-user-input
  return fs.readFileSync(path.join(__dirname, 'templates', name));
}
