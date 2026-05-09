const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// 获取动物列表
router.get('/list', async (req, res) => {
  try {
    const { type, status, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM animals WHERE 1=1';
    const params = [];

    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }

    if (status) {
      query += ' AND adoption_status = ?';
      params.push(status);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const connection = await pool.getConnection();
    
    try {
      const [animals] = await connection.query(query, params);

      // 获取总数
      let countQuery = 'SELECT COUNT(*) as total FROM animals WHERE 1=1';
      const countParams = [];
      if (type) {
        countQuery += ' AND type = ?';
        countParams.push(type);
      }
      if (status) {
        countQuery += ' AND adoption_status = ?';
        countParams.push(status);
      }

      const [countResult] = await connection.query(countQuery, countParams);

      res.json({
        code: 200,
        message: '获取成功',
        data: {
          list: animals,
          total: countResult[0].total,
          page: parseInt(page),
          limit: parseInt(limit)
        }
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('获取动物列表错误：', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误',
      data: null
    });
  }
});

// 获取动物详情
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await pool.getConnection();
    
    try {
      const [animals] = await connection.query(
        'SELECT * FROM animals WHERE id = ?',
        [id]
      );

      if (animals.length === 0) {
        return res.status(404).json({
          code: 404,
          message: '动物不存在',
          data: null
        });
      }

      res.json({
        code: 200,
        message: '获取成功',
        data: animals[0]
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('获取动物详情错误：', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误',
      data: null
    });
  }
});

// 添加新动物（管理员）
router.post('/add', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const {
      name, type, breed, age, gender, size,
      health_status, adoption_status, story, adoption_requirements, rescue_date
    } = req.body;

    // 验证必填字段
    if (!name || !type || !age || !gender) {
      return res.status(400).json({
        code: 400,
        message: '动物名称、类型、年龄和性别为必填项',
        data: null
      });
    }

    const connection = await pool.getConnection();
    
    try {
      const [result] = await connection.query(
        `INSERT INTO animals 
         (name, type, breed, age, gender, size, health_status, adoption_status, story, adoption_requirements, rescue_date, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          name, type, breed || '', age, gender, size || '',
          health_status || '良好', adoption_status || '待领养',
          story || '', adoption_requirements || '', rescue_date || new Date().toISOString().split('T')[0],
          req.user.id
        ]
      );

      res.status(201).json({
        code: 201,
        message: '添加成功',
        data: {
          id: result.insertId,
          name
        }
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('添加动物错误：', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误',
      data: null
    });
  }
});

// 编辑动物信息（管理员）
router.put('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name, type, breed, age, gender, size,
      health_status, adoption_status, story, adoption_requirements
    } = req.body;

    const connection = await pool.getConnection();
    
    try {
      const [existingAnimal] = await connection.query(
        'SELECT id FROM animals WHERE id = ?',
        [id]
      );

      if (existingAnimal.length === 0) {
        return res.status(404).json({
          code: 404,
          message: '动物不存在',
          data: null
        });
      }

      await connection.query(
        `UPDATE animals SET 
         name = ?, type = ?, breed = ?, age = ?, gender = ?, size = ?,
         health_status = ?, adoption_status = ?, story = ?, adoption_requirements = ?
         WHERE id = ?`,
        [
          name || '', type || '', breed || '', age || '', gender || '', size || '',
          health_status || '', adoption_status || '', story || '', adoption_requirements || '',
          id
        ]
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
    console.error('编辑动物错误：', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误',
      data: null
    });
  }
});

// 删除动物（管理员）
router.delete('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await pool.getConnection();
    
    try {
      const [result] = await connection.query(
        'DELETE FROM animals WHERE id = ?',
        [id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          code: 404,
          message: '动物不存在',
          data: null
        });
      }

      res.json({
        code: 200,
        message: '删除成功',
        data: null
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('删除动物错误：', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误',
      data: null
    });
  }
});

// 获取动物统计（管理员）
router.get('/stats/overview', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const connection = await pool.getConnection();
    
    try {
      // 总动物数
      const [totalResult] = await connection.query('SELECT COUNT(*) as total FROM animals');
      
      // 待领养数
      const [availableResult] = await connection.query(
        'SELECT COUNT(*) as total FROM animals WHERE adoption_status = ?',
        ['待领养']
      );
      
      // 已领养数
      const [adoptedResult] = await connection.query(
        'SELECT COUNT(*) as total FROM animals WHERE adoption_status = ?',
        ['已领养']
      );

      res.json({
        code: 200,
        message: '获取成功',
        data: {
          total: totalResult[0].total,
          available: availableResult[0].total,
          adopted: adoptedResult[0].total
        }
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('获取统计错误：', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误',
      data: null
    });
  }
});

module.exports = router;
