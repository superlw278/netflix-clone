const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// 加载环境变量
dotenv.config();

// 导入数据库配置
const { testConnection, promisePool } = require('./config/db');
const { initializeDatabase } = require('./config/initDB');

// 导入控制器
const { registerUser, loginUser, getUserProfile } = require('./controllers/userController');
const { getHomeData, getMovieDetails, getAllMovies, getAllSeries, searchMovies } = require('./controllers/movieController');
const { uploadMovieVideo, updateMovieVideoUrl } = require('./controllers/videoController');

// 导入中间件
const { protect } = require('./middleware/authMiddleware');

const app = express();
const PORT = process.env.PORT || 5000;

// 基本中间件
app.use(cors());
app.use(express.json());

// 健康检查端点
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Netflix克隆后端服务运行正常' });
});

// MCP连接测试端点
app.get('/api/mcp-status', (req, res) => {
  res.json({
    status: 'connected',
    database: 'MySQL',
    mcp_enabled: process.env.MCP_ENABLED === 'true',
    connection_string: process.env.MCP_CONNECTION_STRING
  });
});

// 用户认证路由
app.post('/api/auth/register', registerUser);
app.post('/api/auth/login', loginUser);
app.get('/api/auth/profile', protect, getUserProfile);

// 电影相关路由
app.get('/api/home', getHomeData);
app.get('/api/movies', getAllMovies);
app.get('/api/series', getAllSeries);
app.get('/api/movies/:id', getMovieDetails);
app.get('/api/search', searchMovies);

// 视频管理路由（需要认证）
app.post('/api/movies/:movieId/video', protect, uploadMovieVideo);
app.put('/api/movies/:movieId/video-url', protect, updateMovieVideoUrl);

// 用户列表路由（需要认证）
app.post('/api/mylist/:movieId', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const { movieId } = req.params;
    
    // 检查电影是否存在
    const [movies] = await promisePool.query('SELECT * FROM movies WHERE id = ?', [movieId]);
    if (movies.length === 0) {
      return res.status(404).json({ message: '电影不存在' });
    }
    
    // 添加到用户列表
    await promisePool.query(
      'INSERT IGNORE INTO user_lists (user_id, movie_id) VALUES (?, ?)',
      [userId, movieId]
    );
    
    res.json({ message: '已添加到我的列表' });
  } catch (error) {
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
});

app.get('/api/mylist', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const [results] = await promisePool.query(
      `SELECT m.* FROM movies m
       JOIN user_lists ul ON m.id = ul.movie_id
       WHERE ul.user_id = ?`,
      [userId]
    );
    
    res.json(results);
  } catch (error) {
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
});

// 从用户列表中移除电影（需要认证）
app.delete('/api/mylist/:movieId', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const { movieId } = req.params;
    
    // 从用户列表中删除
    const [result] = await promisePool.query(
      'DELETE FROM user_lists WHERE user_id = ? AND movie_id = ?',
      [userId, movieId]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: '电影不在您的列表中' });
    }
    
    res.json({ message: '已从列表中移除' });
  } catch (error) {
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
});

// 启动服务器
async function startServer() {
  try {
    // 测试数据库连接
    await testConnection();
    
    // 初始化数据库表结构
    await initializeDatabase();
    
    // 启动Express服务器
    app.listen(PORT, () => {
      console.log(`\n========================================`);
      console.log(`服务器运行在 http://localhost:${PORT}`);
      console.log(`MCP状态: ${process.env.MCP_ENABLED === 'true' ? '已启用' : '未启用'}`);
      console.log(`数据库: MySQL (${process.env.DB_NAME})`);
      console.log(`========================================`);
    });
  } catch (error) {
    console.error('启动服务器失败:', error);
    process.exit(1);
  }
}

// 启动服务器
startServer();