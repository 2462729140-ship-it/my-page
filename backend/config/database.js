const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

// 创建连接池
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'animal_rescue',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelayMs: 0,
});

// 测试数据库连接
pool.getConnection()
  .then(connection => {
    console.log('✅ MySQL 数据库连接成功！');
    connection.release();
  })
  .catch(err => {
    console.error('❌ MySQL 数据库连接失败：', err.message);
    process.exit(1);
  });

module.exports = pool;
