const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 健康检查
app.get('/health', (req, res) => {
  res.json({ code: 200, message: 'OK', data: null });
});

// 路由
const usersRouter = require('./routes/users');
const animalsRouter = require('./routes/animals');
const adoptionsRouter = require('./routes/adoptions');

app.use('/api/users', usersRouter);
app.use('/api/animals', animalsRouter);
app.use('/api/adoptions', adoptionsRouter);

// 404 处理
app.use((req, res) => {
  res.status(404).json({
    code: 404,
    message: '接口不存在',
    data: null
  });
});

// 错误处理
app.use((err, req, res, next) => {
  console.error('服务器错误：', err);
  res.status(500).json({
    code: 500,
    message: '服务器内部错误',
    data: null
  });
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`\n🚀 服务器正在运行在 http://localhost:${PORT}`);
  console.log('📝 API 文档：http://localhost:${PORT}/api/*');
  console.log('🔍 健康检查：http://localhost:${PORT}/health');
  console.log(`\n💡 提示：确保 MySQL 数据库已启动！\n`);
});
