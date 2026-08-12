const router = require('express').Router();
const env = require('../config/env');

// Public, unauthenticated — lets the mobile app read the parking-rule values
// that actually drive session behavior (PARKING_SESSION_MINUTES,
// PARKING_WARNING_MINUTES_BEFORE) instead of hardcoding its own separate
// copy, which drifts out of sync the moment .env is changed on one side
// only. Deliberately minimal: no service/model layer for a static readout.
router.get('/', (req, res) => {
  res.json({
    sessionMinutes: env.parking.sessionMinutes,
    warningMinutesBefore: env.parking.warningMinutesBefore,
  });
});

module.exports = router;
