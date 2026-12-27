const Joi = require("joi");

const simulationSchema = Joi.object({
  policy: Joi.string()
    .uppercase()
    .valid("LRU", "LFU", "FIFO")
    .required(),

  capacity: Joi.number()
    .integer()
    .min(1)
    .required(),

  operations: Joi.array()
    .items(
      Joi.object({
        type: Joi.string()
          .valid("get", "set")
          .required(),

        key: Joi.string()
          .min(1)
          .required(),

        value: Joi.when("type", {
          is: "set",
          then: Joi.any().required(),
          otherwise: Joi.forbidden()
        })
      })
    )
    .min(1)
    .required()
});
const benchmarkSchema = Joi.object({
  workload: Joi.string()
    .valid(
      "uniform",
      "hotspot",
      "sequential",
      "looping",
      "temporal-shift",
      "scan-pollution"
    )
    .default("hotspot"),

  requestCount: Joi.number()
    .integer()
    .min(100)
    .max(1000000)
    .default(10000),

  keyRange: Joi.number()
    .integer()
    .min(1)
    .max(100000)
    .default(1000),

  capacity: Joi.number()
    .integer()
    .min(1)
    .default(100),

  warmupRuns: Joi.number()
    .integer()
    .min(0)
    .max(10)
    .default(2),

  measuredRuns: Joi.number()
    .integer()
    .min(1)
    .max(20)
    .default(5)
}).custom((value, helpers) => {
  if (value.capacity > value.keyRange) {
    return helpers.error("any.invalid");
  }

  return value;
}, "capacity must not exceed keyRange");
exports.validateSimulation = (req, res, next) => {
  const { error, value } = simulationSchema.validate(req.body, {
    abortEarly: false,
    convert: true
  });

  if (error) {
    return res.status(400).json({
      success: false,
      errors: error.details.map(detail => detail.message)
    });
  }

  req.body = value;
  next();
};
exports.validateBenchmark = (req, res, next) => {
  const { error, value } = benchmarkSchema.validate(req.body, {
    abortEarly: false,
    convert: true
  });

  if (error) {
    return res.status(400).json({
      success: false,
      errors: error.details.map(detail => detail.message)
    });
  }

  req.body = value;
  next();
};