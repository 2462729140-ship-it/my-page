const jwt = require('jsonwebtoken');

// JWT 验证中间件
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      code: 401,
      message: '未授权：缺少 Token',
      data: null
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret');
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      code: 401,
      message: 'Token 无效或已过期',
      data: null
    });
  }
};

// 管理员权限验证中间件
const adminMiddleware = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      code: 403,
      message: '禁止访问：需要管理员权限',
      data: null
    });
  }
  next();
};

module.exports = {
  authMiddleware,
  adminMiddleware
};
