// Test fixture for rule: mass-assignment-request-body
// Run: semgrep --test --config rules/ tests/

const express = require('express');
const { z } = require('zod');
const app = express();

// ---------------------------------------------------------------------------
// TRUE POSITIVES
// ---------------------------------------------------------------------------

app.patch('/api/users/me', requireAuth, async (req, res) => {
  // ruleid: mass-assignment-request-body
  const user = await db.user.update({
    where: { id: req.user.id },
    data: req.body
  });
  res.json(user);
});

app.post('/api/posts', requireAuth, async (req, res) => {
  // ruleid: mass-assignment-request-body
  const post = await db.post.create({ data: req.body });
  res.json(post);
});

app.patch('/api/settings', requireAuth, async (req, res) => {
  // ruleid: mass-assignment-request-body
  await db.setting.updateMany({ where: { userId: req.user.id }, data: req.body });
  res.sendStatus(204);
});

app.patch('/api/profile', requireAuth, async (req, res) => {
  const user = await loadUser(req.user.id);
  // ruleid: mass-assignment-request-body
  Object.assign(user, req.body);
  await user.save();
  res.json(user);
});

// ---------------------------------------------------------------------------
// TRUE NEGATIVES
// ---------------------------------------------------------------------------

// Explicit allowlist by destructuring. This is the fix.
app.patch('/api/users-fixed/me', requireAuth, async (req, res) => {
  const { name, avatarUrl } = req.body;
  // ok: mass-assignment-request-body
  const user = await db.user.update({
    where: { id: req.user.id },
    data: { name, avatarUrl }
  });
  res.json(user);
});

// Schema validation that strips unknown keys.
const ProfileBody = z.object({
  name: z.string().min(1).max(80),
  avatarUrl: z.string().url().optional()
}).strict();

app.patch('/api/users-zod/me', requireAuth, async (req, res) => {
  const data = ProfileBody.parse(req.body);
  // ok: mass-assignment-request-body
  const user = await db.user.update({ where: { id: req.user.id }, data });
  res.json(user);
});

// Server-constructed data object.
async function recordLogin(userId, ip) {
  // ok: mass-assignment-request-body
  return db.loginEvent.create({ data: { userId, ip, at: new Date() } });
}

// Object.assign with a server-controlled source.
function applyDefaults(target) {
  // ok: mass-assignment-request-body
  return Object.assign(target, { createdAt: new Date() });
}
