const checkRole = (req, res, next) => {
  const userRole = req.headers['x-user-role'];

  if (!userRole) {
    req.headers['x-user-role'] = 'role_analyst';
  }

  next();
};

module.exports = checkRole;