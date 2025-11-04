const mysql = require('mysql2');
const dotenv = require('dotenv');

dotenv.config();

// 创建数据库连接池
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'netflix_clone',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// 获取连接池的Promise版本，方便使用async/await
const promisePool = pool.promise();

// 测试数据库连接
async function testConnection() {
  try {
    const [rows] = await promisePool.query('SELECT 1 + 1 AS solution');
    console.log('数据库连接成功! 1 + 1 =', rows[0].solution);
  } catch (error) {
    console.error('数据库连接失败:', error.message);
    console.error('请检查.env文件中的数据库配置或确认MySQL服务是否运行');
  }
}

module.exports = {
  promisePool,
  testConnection
};