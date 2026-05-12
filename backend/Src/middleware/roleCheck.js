const checkRole = (req, res, next) => {
  const userRole = req.headers['x-user-role'];

  if (!userRole) {
    // Если роль не пришла с фронтенда, ставим самую ограниченную
    req.headers['x-user-role'] = 'role_analyst';
  }

  // Переходим к выполнению SQL
  next();
};

module.exports = checkRole;