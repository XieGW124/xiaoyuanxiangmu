const statsRepository = require('../repositories/stats.repository');
const permission = require('./permission.service');

function overview(ctx) {
  permission.assertAdmin(ctx);
  return statsRepository.overview();
}

module.exports = { overview };
