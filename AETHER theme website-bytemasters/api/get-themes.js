const THEMES = require('../themes.json');

module.exports = function handler(request, response) {
    response.setHeader('Content-Type', 'application/json');
    response.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=3600');
    return response.status(200).json(THEMES);
};
