const arrearsService = require('../services/arrears.service');

async function search(req, res, next) {
  try {
    const results = await arrearsService.searchByPlate(req.query.plateNumber);
    res.json(results);
  } catch (err) { next(err); }
}

async function payMock(req, res, next) {
  try {
    const arrears = await arrearsService.payMock(Number.parseInt(req.params.id, 10));
    res.json(arrears);
  } catch (err) { next(err); }
}

module.exports = { search, payMock };
