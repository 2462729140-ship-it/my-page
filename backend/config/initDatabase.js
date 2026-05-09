const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  port: process.env.DB_PORT || 3306,
};

const DB_NAME = process.env.DB_NAME || 'animal_rescue';

async function initDatabase() {
  let connection;
  try {
    // 连接到 MySQL（不指定数据库）
    connection = await mysql.createConnection(dbConfig);
    console.log('✅ 已连接到 MySQL 服务器');

    // 创建数据库
    console.log(`📝 正在创建数据库 ${DB_NAME}...`);
    await connection.query(`CREATE DATABASE IF NOT EXISTS ${DB_NAME}`);
    console.log(`✅ 数据库 ${DB_NAME} 创建成功`);

    // 切换到新数据库
    await connection.query(`USE ${DB_NAME}`);

    // 创建 users 表
    console.log('📝 正在创建 users 表...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        real_name VARCHAR(100),
        phone VARCHAR(20),
        role ENUM('user', 'admin', 'volunteer') DEFAULT 'user',
        status ENUM('active', 'disabled') DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_username (username),
        INDEX idx_email (email)
      )
    `);
    console.log('✅ users 表创建成功');

    // 创建 animals 表
    console.log('📝 正在创建 animals 表...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS animals (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        type ENUM('猫咪', '狗狗') NOT NULL,
        breed VARCHAR(100),
        age ENUM('幼年', '青年', '成年', '老年') NOT NULL,
        gender ENUM('公', '母') NOT NULL,
        size ENUM('小型', '中型', '大型'),
        health_status ENUM('非常健康', '良好', '一般', '需特殊照顾') DEFAULT '良好',
        adoption_status ENUM('待领养', '审核中', '已领养') DEFAULT '待领养',
        story LONGTEXT,
        adoption_requirements TEXT,
        image_url VARCHAR(255),
        rescue_date DATE,
        created_by INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_type (type),
        INDEX idx_status (adoption_status),
        FOREIGN KEY (created_by) REFERENCES users(id)
      )
    `);
    console.log('✅ animals 表创建成功');

    // 创建 adoption_applications 表
    console.log('📝 正在创建 adoption_applications 表...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS adoption_applications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        animal_id INT NOT NULL,
        user_id INT NOT NULL,
        applicant_name VARCHAR(100) NOT NULL,
        phone VARCHAR(20) NOT NULL,
        email VARCHAR(100),
        address TEXT NOT NULL,
        house_type ENUM('自有住房', '租房', '宿舍') NOT NULL,
        pet_experience ENUM('无经验', '有经验', '丰富经验') NOT NULL,
        reason TEXT,
        status ENUM('待审核', '已通过', '已拒绝') DEFAULT '待审核',
        review_comment TEXT,
        reviewed_by INT,
        reviewed_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_animal_id (animal_id),
        INDEX idx_user_id (user_id),
        INDEX idx_status (status),
        FOREIGN KEY (animal_id) REFERENCES animals(id),
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (reviewed_by) REFERENCES users(id)
      )
    `);
    console.log('✅ adoption_applications 表创建成功');

    // 创建 donations 表
    console.log('📝 正在创建 donations 表...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS donations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        donor_name VARCHAR(100),
        amount DECIMAL(10, 2) NOT NULL,
        donation_type ENUM('现金', '物资') DEFAULT '现金',
        payment_method VARCHAR(50),
        status ENUM('待确认', '已完成') DEFAULT '已完成',
        remark TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_user_id (user_id),
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);
    console.log('✅ donations 表创建成功');

    // 创建 volunteers 表
    console.log('📝 正在创建 volunteers 表...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS volunteers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        volunteer_name VARCHAR(100) NOT NULL,
        phone VARCHAR(20) NOT NULL,
        available_time VARCHAR(100),
        experience TEXT,
        status ENUM('申请中', '已通过', '已拒绝') DEFAULT '申请中',
        activity_count INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_user_id (user_id),
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);
    console.log('✅ volunteers 表创建成功');

    // 插入默认管理员账户
    console.log('📝 正在插入默认管理员账户...');
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash('admin', 10);
    
    await connection.query(
      `INSERT IGNORE INTO users (username, email, password, real_name, role) 
       VALUES (?, ?, ?, ?, ?)`,
      ['admin', 'admin@example.com', hashedPassword, '系统管理员', 'admin']
    );
    console.log('✅ 默认管理员账户创建成功');

    // 插入示例数据
    console.log('📝 正在插入示例动物数据...');
    const sampleAnimals = [
      ['小白', '猫咪', '中华田园猫', '青年', '母', '小型', '良好', '待领养', '小白被主人遗弃在小区门口...', '需要有稳定的住所', null, '2025-10-15', 1],
      ['旺财', '狗狗', '混种犬', '成年', '公', '中型', '非常健康', '待领养', '旺财是我们在寒冬的街头发现的...', '需要有养狗经验', null, '2025-10-14', 1],
      ['小花', '猫咪', '三花猫', '幼年', '母', '小型', '良好', '审核中', '小花是在公园的草丛里被发现的...', '需要有养猫经验', null, '2025-10-13', 1],
      ['乐乐', '狗狗', '金毛寻回犬', '成年', '母', '大型', '非常健康', '待领养', '乐乐是从非法繁殖场救助出来的...', '需要有稳定的住所', null, '2025-10-11', 1]
    ];

    for (const animal of sampleAnimals) {
      await connection.query(
        `INSERT INTO animals (name, type, breed, age, gender, size, health_status, adoption_status, story, adoption_requirements, image_url, rescue_date, created_by) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        animal
      );
    }
    console.log('✅ 示例数据插入成功');

    console.log('\n🎉 数据库初始化完成！');
    console.log('📋 数据库名:', DB_NAME);
    console.log('👤 默认管理员账户: admin / admin');
    console.log('⚠️  提醒：请立即修改默认密码！\n');

  } catch (error) {
    console.error('❌ 初始化失败：', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

initDatabase();
