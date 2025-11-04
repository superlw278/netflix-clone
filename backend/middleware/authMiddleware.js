const jwt = require('jsonwebtoken');
const { promisePool } = require('../config/db');

// JWT认证中间件
const protect = async (req, res, next) => {
  let token;
  
  try {
    // 检查Authorization头
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
      
      // 验证令牌
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default_secret_key');
      
      // 从数据库获取用户信息（不包括密码）
      const [users] = await promisePool.query(
        'SELECT id, username, email FROM users WHERE id = ?',
        [decoded.id]
      );
      
      if (users.length === 0) {
        return res.status(401).json({ message: '未授权，用户不存在' });
      }
      
      // 将用户信息添加到请求对象
      req.user = users[0];
      next();
    } else {
      res.status(401).json({ message: '未授权，缺少令牌' });
    }
  } catch (error) {
    console.error('认证失败:', error);
    if (error.name === 'JsonWebTokenError') {
      res.status(401).json({ message: '无效的令牌' });
    } else if (error.name === 'TokenExpiredError') {
      res.status(401).json({ message: '令牌已过期' });
    } else {
      res.status(401).json({ message: '认证失败' });
    }
  }
};

module.exports = { protect };