// Test fixture for rule: fail-open-catch
// Run: semgrep --test --config rules/ tests/

// ---------------------------------------------------------------------------
// TRUE POSITIVES
// ---------------------------------------------------------------------------

// The canonical A10 example: authorization service fails, everyone is allowed.
async function isAllowed(user, resource) {
  // ruleid: fail-open-catch
  try {
    return await authz.check(user, resource);
  } catch (err) {
    logger.warn('authz check failed', err);
    return true;
  }
}

// Signature verification swallowed entirely.
function verifyWebhook(payload, signature) {
  // ruleid: fail-open-catch
  try {
    crypto.verify(payload, signature);
  } catch (err) {
  }
  return true;
}

// Empty catch with no binding (ES2019 optional catch binding).
function parseToken(raw) {
  let claims = null;
  // ruleid: fail-open-catch
  try {
    claims = jwt.verify(raw, KEY, { algorithms: ['RS256'] });
  } catch {
  }
  return claims;
}

// Rate limiter failing open under load.
async function underLimit(key) {
  // ruleid: fail-open-catch
  try {
    return await redis.incr(key) <= LIMIT;
  } catch (e) {
    return true;
  }
}

// ---------------------------------------------------------------------------
// TRUE NEGATIVES
// ---------------------------------------------------------------------------

// Fails closed and makes the failure observable. This is the fix.
async function isAllowedFixed(user, resource) {
  // ok: fail-open-catch
  try {
    return await authz.check(user, resource);
  } catch (err) {
    metrics.increment('authz.check.failed');
    logger.error('authz unavailable', { err });
    throw new AuthzUnavailableError();
  }
}

// Explicit deny on failure.
async function isAllowedDeny(user, resource) {
  // ok: fail-open-catch
  try {
    return await authz.check(user, resource);
  } catch (err) {
    logger.error('authz check failed, denying', err);
    return false;
  }
}

// Non-security catch that rethrows.
function parseConfig(raw) {
  // ok: fail-open-catch
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new ConfigError('config is not valid JSON', { cause: err });
  }
}

// Non-security catch with a real fallback value.
function formatDate(value) {
  // ok: fail-open-catch
  try {
    return new Intl.DateTimeFormat('en-GB').format(value);
  } catch (err) {
    return String(value);
  }
}
