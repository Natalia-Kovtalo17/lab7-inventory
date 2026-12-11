const { HttpError } = require('./errors');

// Повертає middleware, яке відповідає 405 і перелічує дозволені методи
function methodNotAllowed(allowed) {
  return (req, res, next) => {
    res.set('Allow', allowed.join(', '));
    next(new HttpError(405, 'Метод не підтримується для цього шляху'));
  };
}

module.exports = { methodNotAllowed };