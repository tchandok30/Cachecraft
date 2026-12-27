const cacheService = require("../services/cache.service");

exports.simulateCache = (req, res, next) => {
  try {
    const result = cacheService.simulate(req.body);

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};