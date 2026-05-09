# 🐾 流浪猫狗救援中心 - 后端 API

## 📋 项目概述

这是一个为流浪猫狗救援中心前端应用构建的 **Node.js + Express** 后端服务，提供完整的用户认证、动物管理、领养申请管理功能。

## 🚀 快速开始

### 前置要求

- Node.js >= 14.0
- MySQL >= 5.7
- npm 或 yarn

### 第一步：安装依赖

```bash
npm install
```

### 第二步：配置环境变量

复制 `.env.example` 为 `.env`：

```bash
cp .env.example .env
```

编辑 `.env` 文件，填入你的数据库信息：

```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=你的MySQL密码
DB_NAME=animal_rescue
DB_PORT=3306
PORT=5000
JWT_SECRET=你的密钥
```

### 第三步：初始化数据库

```bash
npm run init-db
```

这会自动创建数据库、表和默认管理员账户。

### 第四步：启动服务器

```bash
# 开发模式（推荐）
npm run dev

# 生产模式
npm start
```

✅ 服务器将运行在 `http://localhost:5000`

## 🔑 默认账户

- **用户名**: `admin`
- **密码**: `admin`
- **角色**: 管理员

⚠️ **重要**：生产环境请立即修改默认密码！

## 📚 API 文档

### 1. 用户模块 `/api/users`

#### 用户注册

**请求**
```http
POST /api/users/register
Content-Type: application/json

{
  "username": "testuser",
  "email": "test@example.com",
  "password": "123456",
  "confirmPassword": "123456",
  "real_name": "测试用户"
}
```

**响应**
```json
{
  "code": 201,
  "message": "注册成功",
  "data": {
    "id": 2,
    "username": "testuser",
    "email": "test@example.com",
    "real_name": "测试用户"
  }
}
```

#### 用户登录

**请求**
```http
POST /api/users/login
Content-Type: application/json

{
  "username": "testuser",
  "password": "123456"
}
```

**响应**
```json
{
  "code": 200,
  "message": "登录成功",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": 2,
      "username": "testuser",
      "email": "test@example.com",
      "real_name": "测试用户",
      "role": "user"
    }
  }
}
```

**后续请求需要在请求头中添加 Token**
```
Authorization: Bearer <token>
```

#### 获取个人信息

**请求**
```http
GET /api/users/profile
Authorization: Bearer <token>
```

**响应**
```json
{
  "code": 200,
  "message": "获取成功",
  "data": {
    "id": 2,
    "username": "testuser",
    "email": "test@example.com",
    "real_name": "测试用户",
    "phone": "",
    "role": "user",
    "status": "active",
    "created_at": "2025-10-20T12:00:00Z"
  }
}
```

#### 更新个人信息

**请求**
```http
PUT /api/users/profile
Authorization: Bearer <token>
Content-Type: application/json

{
  "real_name": "新的真实姓名",
  "phone": "13800138000"
}
```

#### 获取用户列表（仅管理员）

**请求**
```http
GET /api/users/list?page=1&limit=10
Authorization: Bearer <admin_token>
```

#### 禁用/启用用户（仅管理员）

**请求**
```http
PUT /api/users/:id/status
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "status": "disabled"  // 或 "active"
}
```

---

### 2. 动物管理模块 `/api/animals`

#### 获取动物列表

**请求**
```http
GET /api/animals/list?type=猫咪&status=待领养&page=1&limit=10
```

**查询参数**
- `type` - 动物类型：`猫咪` 或 `狗狗`
- `status` - 领养状态：`待领养`、`审核中`、`已领养`
- `page` - 页码（默认 1）
- `limit` - 每页数量（默认 10）

**响应**
```json
{
  "code": 200,
  "message": "获取成功",
  "data": {
    "list": [
      {
        "id": 1,
        "name": "小白",
        "type": "猫咪",
        "breed": "中华田园猫",
        "age": "青年",
        "gender": "母",
        "health_status": "良好",
        "adoption_status": "待领养",
        "story": "...",
        "created_at": "2025-10-15T12:00:00Z"
      }
    ],
    "total": 42,
    "page": 1,
    "limit": 10
  }
}
```

#### 获取动物详情

**请求**
```http
GET /api/animals/:id
```

#### 添加新动物（仅管理员）

**请求**
```http
POST /api/animals/add
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "name": "新动物",
  "type": "猫咪",
  "breed": "品种",
  "age": "青年",
  "gender": "母",
  "size": "小型",
  "health_status": "良好",
  "adoption_status": "待领养",
  "story": "救助故事",
  "adoption_requirements": "领养要求",
  "rescue_date": "2025-10-20"
}
```

#### 编辑动物信息（仅管理员）

**请求**
```http
PUT /api/animals/:id
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "name": "更新后的名称",
  "adoption_status": "已领养",
  ...
}
```

#### 删除动物（仅管理员）

**请求**
```http
DELETE /api/animals/:id
Authorization: Bearer <admin_token>
```

#### 获取动物统计（仅管理员）

**请求**
```http
GET /api/animals/stats/overview
Authorization: Bearer <admin_token>
```

**响应**
```json
{
  "code": 200,
  "message": "获取成功",
  "data": {
    "total": 42,
    "available": 38,
    "adopted": 4
  }
}
```

---

### 3. 领养申请模块 `/api/adoptions`

#### 提交领养申请

**请求**
```http
POST /api/adoptions/apply
Authorization: Bearer <token>
Content-Type: application/json

{
  "animal_id": 1,
  "applicant_name": "张三",
  "phone": "13800138000",
  "email": "zhangsan@example.com",
  "address": "XX市XX区XX路123号",
  "house_type": "自有住房",
  "pet_experience": "有经验",
  "reason": "我很喜欢这只猫"
}
```

**响应**
```json
{
  "code": 201,
  "message": "申请提交成功",
  "data": {
    "id": 1,
    "animal_id": 1,
    "status": "待审核"
  }
}
```

#### 获取我的申请

**请求**
```http
GET /api/adoptions/my-applications?page=1&limit=10
Authorization: Bearer <token>
```

#### 获取所有申请（仅管理员）

**请求**
```http
GET /api/adoptions/list?status=待审核&page=1&limit=10
Authorization: Bearer <admin_token>
```

**查询参数**
- `status` - 申请状态：`待审核`、`已通过`、`已拒绝`

#### 获取申请详情

**请求**
```http
GET /api/adoptions/:id
Authorization: Bearer <token>
```

#### 审核申请（仅管理员）

**请求**
```http
PUT /api/adoptions/:id/review
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "status": "已通过",  // 或 "已拒绝"
  "review_comment": "审核通过，恭喜您成为新主人！"
}
```

#### 获取申请统计（仅管理员）

**请求**
```http
GET /api/adoptions/stats/overview
Authorization: Bearer <admin_token>
```

**响应**
```json
{
  "code": 200,
  "message": "获取成功",
  "data": {
    "pending": 12,
    "approved": 38,
    "rejected": 2
  }
}
```

---

## 🔐 认证说明

### JWT Token

登录成功后，服务器会返回一个 JWT Token。此后的所有需要认证的请求都需要在请求头中添加：

```
Authorization: Bearer <token>
```

### 权限管理

- **user** - 普通用户，可以提交领养申请、查看动物
- **admin** - 管理员，可以管理动物、审核申请、管理用户
- **volunteer** - 志愿者

---

## 🗄️ 数据库表结构

### users 表

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | INT | 用户 ID |
| username | VARCHAR | 用户名（唯一） |
| email | VARCHAR | 邮箱（唯一） |
| password | VARCHAR | 密码（加密） |
| real_name | VARCHAR | 真实姓名 |
| phone | VARCHAR | 电话号码 |
| role | ENUM | 角色：user, admin, volunteer |
| status | ENUM | 状态：active, disabled |
| created_at | TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | 更新时间 |

### animals 表

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | INT | 动物 ID |
| name | VARCHAR | 动物名称 |
| type | ENUM | 类型：猫咪, 狗狗 |
| breed | VARCHAR | 品种 |
| age | ENUM | 年龄：幼年, 青年, 成年, 老年 |
| gender | ENUM | 性别：公, 母 |
| health_status | ENUM | 健康状况 |
| adoption_status | ENUM | 领养状态：待领养, 审核中, 已领养 |
| story | LONGTEXT | 救助故事 |
| rescue_date | DATE | 救助日期 |
| created_at | TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | 更新时间 |

### adoption_applications 表

| 字段名 | 类型 | 说明 |
|--------|------|------|
| id | INT | 申请 ID |
| animal_id | INT | 动物 ID |
| user_id | INT | 用户 ID |
| applicant_name | VARCHAR | 申请人姓名 |
| phone | VARCHAR | 电话号码 |
| address | TEXT | 居住地址 |
| house_type | ENUM | 住房类型 |
| pet_experience | ENUM | 养宠经验 |
| reason | TEXT | 申请原因 |
| status | ENUM | 状态：待审核, 已通过, 已拒绝 |
| review_comment | TEXT | 审核意见 |
| reviewed_by | INT | 审核人 ID |
| created_at | TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | 更新时间 |

---

## 🧪 使用 curl 测试

```bash
# 注册用户
curl -X POST http://localhost:5000/api/users/register \
  -H "Content-Type: application/json" \
  -d '{"username":"test","email":"test@example.com","password":"123456","confirmPassword":"123456"}'

# 登录
curl -X POST http://localhost:5000/api/users/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}'

# 获取动物列表
curl http://localhost:5000/api/animals/list

# 获取个人信息（需要 token）
curl -H "Authorization: Bearer <your_token>" \
  http://localhost:5000/api/users/profile
```

---

## 🐛 常见问题

### Q: 启动时报"数据库连接失败"

A: 检查以下几点：
1. MySQL 服务是否已启动
2. `.env` 中的数据库配置是否正确
3. MySQL 用户名和密码是否正确

### Q: "Token 无效或已过期"

A: 重新登录获取新的 Token

### Q: 如何修改默认管理员密码

A: 使用默认账户登录后，调用更新接口修改密码

---

## 📦 项目结构

```
backend/
├── config/
│   ├── database.js          # 数据库连接配置
│   └── initDatabase.js      # 数据库初始化脚本
├── middleware/
│   └── auth.js              # JWT 认证中间件
├── routes/
│   ├── users.js             # 用户管理路由
│   ├── animals.js           # 动物管理路由
│   └── adoptions.js         # 领养申请管理路由
├── server.js                # 主服务器文件
├── package.json             # 项目依赖
├── .env.example             # 环境变量示例
├── .gitignore               # Git 忽略文件
└── README.md                # 项目文档
```

---

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

---

## 📄 许可证

ISC
