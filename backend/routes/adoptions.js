const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// 提交领养申请
router.post('/apply', authMiddleware, async (req, res) => {
  try {
    const {
      animal_id, applicant_name, phone, email, address,
      house_type, pet_experience, reason
    } = req.body;

    // 验证必填字段
    if (!animal_id || !applicant_name || !phone || !address || !house_type || !pet_experience) {
      return res.status(400).json({
        code: 400,
        message: '必填字段不完整',
        data: null
      });
    }

    const connection = await pool.getConnection();
    
    try {
      // 检查动物是否存在
      const [animals] = await connection.query(
        'SELECT adoption_status FROM animals WHERE id = ?',
        [animal_id]
      );

      if (animals.length === 0) {
        return res.status(404).json({
          code: 404,
          message: '动物不存在',
          data: null
        });
      }

      // 检查是否已有待审核的申请
      const [existingApplication] = await connection.query(
        'SELECT id FROM adoption_applications WHERE animal_id = ? AND user_id = ? AND status = ?',
        [animal_id, req.user.id, '待审核']
      );

      if (existingApplication.length > 0) {
        return res.status(400).json({
          code: 400,
          message: '您已为该动物提交过申请，请等待审核',
          data: null
        });
      }

      // 插入申请
      const [result] = await connection.query(
        `INSERT INTO adoption_applications 
         (animal_id, user_id, applicant_name, phone, email, address, house_type, pet_experience, reason)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          animal_id, req.user.id, applicant_name, phone, email || '',
          address, house_type, pet_experience, reason || ''
        ]
      );

      res.status(201).json({
        code: 201,
        message: '申请提交成功',
        data: {
          id: result.insertId,
          animal_id,
          status: '待审核'
        }
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('提交申请错误：', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误',
      data: null
    });
  }
});

// 获取我的申请
router.get('/my-applications', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const connection = await pool.getConnection();
    
    try {
      const [applications] = await connection.query(
        `SELECT a.*, animal.name as animal_name, animal.type 
         FROM adoption_applications a 
         JOIN animals animal ON a.animal_id = animal.id
         WHERE a.user_id = ? 
         ORDER BY a.created_at DESC 
         LIMIT ? OFFSET ?`,
        [req.user.id, parseInt(limit), offset]
      );

      const [countResult] = await connection.query(
        'SELECT COUNT(*) as total FROM adoption_applications WHERE user_id = ?',
        [req.user.id]
      );

      res.json({
        code: 200,
        message: '获取成功',
        data: {
          list: applications,
          total: countResult[0].total,
          page: parseInt(page),
          limit: parseInt(limit)
        }
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('获取申请错误：', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误',
      data: null
    });
  }
});

// 获取所有申请（管理员）
router.get('/list', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let query = `SELECT a.*, animal.name as animal_name, animal.type, user.real_name as user_name 
                 FROM adoption_applications a 
                 JOIN animals animal ON a.animal_id = animal.id
                 JOIN users user ON a.user_id = user.id
                 WHERE 1=1`;
    const params = [];

    if (status) {
      query += ' AND a.status = ?';
      params.push(status);
    }

    query += ' ORDER BY a.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const connection = await pool.getConnection();
    
    try {
      const [applications] = await connection.query(query, params);

      // 获取总数
      let countQuery = 'SELECT COUNT(*) as total FROM adoption_applications WHERE 1=1';
      const countParams = [];
      if (status) {
        countQuery += ' AND status = ?';
        countParams.push(status);
      }

      const [countResult] = await connection.query(countQuery, countParams);

      res.json({
        code: 200,
        message: '获取成功',
        data: {
          list: applications,
          total: countResult[0].total,
          page: parseInt(page),
          limit: parseInt(limit)
        }
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('获取申请列表错误：', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误',
      data: null
    });
  }
});

// 获取申请详情
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await pool.getConnection();
    
    try {
      const [applications] = await connection.query(
        `SELECT a.*, animal.name as animal_name, animal.type 
         FROM adoption_applications a 
         JOIN animals animal ON a.animal_id = animal.id
         WHERE a.id = ?`,
        [id]
      );

      if (applications.length === 0) {
        return res.status(404).json({
          code: 404,
          message: '申请不存在',
          data: null
        });
      }

      const application = applications[0];

      // 检查权限：用户只能查看自己的申请，管理员可以查看所有
      if (req.user.role !== 'admin' && application.user_id !== req.user.id) {
        return res.status(403).json({
          code: 403,
          message: '禁止访问',
          data: null
        });
      }

      res.json({
        code: 200,
        message: '获取成功',
        data: application
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('获取申请详情错误：', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误',
      data: null
    });
  }
});

// 审核申请（管理员）
router.put('/:id/review', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, review_comment } = req.body;

    if (!['已通过', '已拒绝'].includes(status)) {
      return res.status(400).json({
        code: 400,
        message: '审核状态无效',
        data: null
      });
    }

    const connection = await pool.getConnection();
    
    try {
      // 获取申请信息
      const [applications] = await connection.query(
        'SELECT animal_id FROM adoption_applications WHERE id = ?',
        [id]
      );

      if (applications.length === 0) {
        return res.status(404).json({
          code: 404,
          message: '申请不存在',
          data: null
        });
      }

      const animal_id = applications[0].animal_id;

      // 如果审核通过，将动物状态更新为已领养
      if (status === '已通过') {
        await connection.query(
          'UPDATE animals SET adoption_status = ? WHERE id = ?',
          ['已领养', animal_id]
        );
      }

      // 更新申请状态
      await connection.query(
        'UPDATE adoption_applications SET status = ?, review_comment = ?, reviewed_by = ?, reviewed_at = NOW() WHERE id = ?',
        [status, review_comment || '', req.user.id, id]
      );

      res.json({
        code: 200,
        message: '审核成功',
        data: null
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('审核申请错误：', error);
    res.status(500).json({
      code: 500,
      message: '服务器错误',
      data: null
    });
  }
});

// 获取申请统计（管理员）
router.get('/stats/overview', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const connection = await pool.getConnection();
    
    try {
      // 待审核
      const [pendingResult] = await connection.query(
        'SELECT COUNT(*) as total FROM adoption_applications WHERE status = ?',
        ['待审核']
      );
      
      // 已通过
      const [approvedResult] = await connection.query(
        'SELECT COUNT(*) as total FROM adoption_applications WHERE status = ?',
        ['已通过']
      );
      
      // 已拒绝
      const [rejectedResult] = await connection.query(
        'SELECT COUNT(*) as total FROM adoption_applications WHERE status = ?',
        ['已拒绝']
      );

      res.json({
        code: 200,
        message: '获取成功',
        data: {
          pending: pendingResult[0].total,
          approved: approvedResult[0].total,
          rejected: rejectedResult[0].total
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
