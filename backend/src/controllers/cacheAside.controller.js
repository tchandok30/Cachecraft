
const ProductCacheService = require("../services/productCache.service");

const getProduct = async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID"
      });
    }

    const product = await ProductCacheService.getProduct(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: product
    });
  } catch (error) {
    next(error);
  }
};

const getStats = (req, res) => {
  return res.status(200).json({
    success: true,
    data: ProductCacheService.getStats()
  });
};

const runExperiment = async (req, res, next) => {
  try {
    const productId = Number(req.body.productId);
    const concurrency = Number(req.body.concurrency);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID"
      });
    }

    if (![10, 50, 100, 500].includes(concurrency)) {
      return res.status(400).json({
        success: false,
        message: "Concurrency must be 10, 50, 100 or 500"
      });
    }

    const result = await ProductCacheService.runExperiment({
      productId,
      concurrency
    });

    return res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProduct,
  getStats,
  runExperiment
};
