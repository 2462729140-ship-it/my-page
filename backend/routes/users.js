const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// 用户注册
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, confirmPassword, real_name } = req.body;

    // 验证必填字段
    if (!username || !email || !password) {
      return res.status(400).json({
        code: 400,
        message: '用户名、邮箱和密码为必填项',
        data: null
      });
    }

    // 验证密码
    if (password !== confirmPassword) {
      return res.status(400).json({
        code: 400,
        message: '两次输入的密码不一致',
        data: null
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        code: 400,
        message: '密码长度不能少于 6 位',
        data: null
      });
    }

    const connection = await pool.getConnection();
    
    try {
      // 检查用户名和邮箱是否已存在
      const [existingUser] = await connection.query(
        'SELECT id FROM users WHERE username = ? OR email = ?',
        [username, email]
      );

      if (existingUser.length > 0) {
        return res.status(400).json({
          code: 400,
          message: '用户名或邮箱已被注册',
          data: null
        });
      }

      // 加密密码
      const hashedPassword = await bcrypt.hash(password, 10);

      // 插入新用户
      const [result] = await connection.query(
        'INSERT INTO users (username, email, password, real_name, role) VALUES (?, ?, ?, ?, ?)',
        [username, email, hashedPassword, real_name || '', 'user']
      );

      res.status(201).json({
        code: 201,
        message: '注册成功',
        data: {
          id: result.insertId,
          username,
          email,
          real_name
        }
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('注册错误：', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误',
      data: null
    });
  }
});

// 用户登录
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        code: 400,
        message: '用户名和密码为必填项',
        data: null
      });
    }

    const connection = await pool.getConnection();
    
    try {
      const [users] = await connection.query(
        'SELECT id, username, email, real_name, role, status FROM users WHERE username = ?',
        [username]
      );

      if (users.length === 0) {
        return res.status(401).json({
          code: 401,
          message: '用户名或密码错误',
          data: null
        });
      }

      const user = users[0];

      // 检查账户状态
      if (user.status === 'disabled') {
        return res.status(403).json({
          code: 403,
          message: '账户已被禁用',
          data: null
        });
      }

      // 获取密码进行验证
      const [userWithPassword] = await connection.query(
        'SELECT password FROM users WHERE id = ?',
        [user.id]
      );

      const isPasswordValid = await bcrypt.compare(password, userWithPassword[0].password);

      if (!isPasswordValid) {
        return res.status(401).json({
          code: 401,
          message: '用户名或密码错误',
          data: null
        });
      }

      // 生成 JWT
      const token = jwt.sign(
        {
          id: user.id,
          username: user.username,
          role: user.role
        },
        process.env.JWT_SECRET || 'your_jwt_secret',
        { expiresIn: process.env.JWT_EXPIRE || '7d' }
      );

      res.json({
        code: 200,
        message: '登录成功',
        data: {
          token,
          user: {
            id: user.id,
            username: user.username,
            email: user.email,
            real_name: user.real_name,
            role: user.role
          }
        }
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('登录错误：', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误',
      data: null
    });
  }
});

// 获取个人信息
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const connection = await pool.getConnection();
    
    try {
      const [users] = await connection.query(
        'SELECT id, username, email, real_name, phone, role, status, created_at FROM users WHERE id = ?',
        [req.user.id]
      );

      if (users.length === 0) {
        return res.status(404).json({
          code: 404,
          message: '用户不存在',
          data: null
        });
      }

      res.json({
        code: 200,
        message: '获取成功',
        data: users[0]
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('获取个人信息错误：', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误',
      data: null
    });
  }
});

// 更新个人信息
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { real_name, phone } = req.body;
    const connection = await pool.getConnection();
    
    try {
      await connection.query(
        'UPDATE users SET real_name = ?, phone = ? WHERE id = ?',
        [real_name || '', phone || '', req.user.id]
      );

      res.json({
        code: 200,
        message: '更新成功',
        data: null
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('更新个人信息错误：', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误',
      data: null
    });
  }
});

// 获取用户列表（管理员）
router.get('/list', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const connection = await pool.getConnection();
    
    try {
      const [users] = await connection.query(
        'SELECT id, username, email, real_name, role, status, created_at FROM users LIMIT ? OFFSET ?',
        [parseInt(limit), offset]
      );

      const [countResult] = await connection.query('SELECT COUNT(*) as total FROM users');

      res.json({
        code: 200,
        message: '获取成功',
        data: {
          list: users,
          total: countResult[0].total,
          page: parseInt(page),
          limit: parseInt(limit)
        }
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('获取用户列表错误：', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误',
      data: null
    });
  }
});

// 禁用/启用用户（管理员）
router.put('/:id/status', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    const userId = req.params.id;

    if (!['active', 'disabled'].includes(status)) {
      return res.status(400).json({
        code: 400,
        message: '状态无效',
        data: null
      });
    }

    const connection = await pool.getConnection();
    
    try {
      await connection.query(
        'UPDATE users SET status = ? WHERE id = ?',
        [status, userId]
      );

      res.json({
        code: 200,
        message: '更新成功',
        data: null
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('更新用户状态错误：', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误',
      data: null
    });
  }
});

module.exports = router;
