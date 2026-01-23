const settingsService = require('../services/settingsService');

const getSettings = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;
    const settings = await settingsService.getSettings(restaurantId);

    res.json({
      status: 'success',
      data: { settings },
    });
  } catch (error) {
    next(error);
  }
};

const updateSettings = async (req, res, next) => {
  try {
    const { restaurantId } = req.user;
    const settings = await settingsService.updateSettings(restaurantId, req.body);

    res.json({
      status: 'success',
      data: { settings },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSettings,
  updateSettings,
};
