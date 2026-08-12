const crypto = require('crypto');

function generateResetCode() {
  // 6-digit numeric code — easy to type into a mobile app manually, unlike a
  // long URL-based token that would need deep-linking to be usable.
  return crypto.randomInt(100000, 1000000).toString();
}

function hashResetCode(code) {
  return crypto.createHash('sha256').update(code).digest('hex');
}

module.exports = { generateResetCode, hashResetCode };
