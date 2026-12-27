
const benchmarkService = require("../services/benchmark.service");

exports.runBenchmark = async (req, res, next) => {
  try {
    const result = await benchmarkService.runBenchmark(req.body);

    res.status(201).json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};

exports.getHistory = async (req, res, next) => {
  try {
    const experiments = await benchmarkService.getHistory();

    res.status(200).json({
      success: true,
      count: experiments.length,
      data: experiments
    });
  } catch (error) {
    next(error);
  }
};

exports.getExperimentById = async (req, res, next) => {
  try {
    const experiment = await benchmarkService.getExperimentById(
      req.params.id
    );

    res.status(200).json({
      success: true,
      data: experiment
    });
  } catch (error) {
    next(error);
  }
};
