// 数据库种子脚本 - 用于向数据库中插入测试数据
const mysql = require('mysql2/promise');
require('dotenv').config();

async function seedDatabase() {
  try {
    // 创建数据库连接
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || 'password',
      database: process.env.DB_NAME || 'netflix_clone'
    });

    console.log('连接到数据库成功！');

    // 检查表是否存在，使用与initDB.js一致的表结构
    const [createTableResult] = await connection.execute(`
      CREATE TABLE IF NOT EXISTS movies (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        release_year VARCHAR(4),
        rating FLOAT,
        is_movie BOOLEAN DEFAULT true,
        is_series BOOLEAN DEFAULT false,
        poster_url VARCHAR(255),
        backdrop_url VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('表检查完成！');

    // 先清空表中的数据，避免重复
    await connection.execute('DELETE FROM movies');
    console.log('已清空现有数据！');

    // 插入一些测试数据
    const testMovies = [
      ['测试电影1', '这是一部测试电影的描述', '2023', 8.5, true, false, 'https://picsum.photos/seed/movie1/500/750', 'https://picsum.photos/seed/movie1back/1920/1080'],
      ['测试电影2', '这是另一部测试电影的描述', '2022', 7.9, true, false, 'https://picsum.photos/seed/movie2/500/750', 'https://picsum.photos/seed/movie2back/1920/1080'],
      ['测试剧集1', '这是一部测试剧集的描述', '2023', 9.2, false, true, 'https://picsum.photos/seed/series1/500/750', 'https://picsum.photos/seed/series1back/1920/1080'],
      ['测试剧集2', '这是另一部测试剧集的描述', '2024', 8.7, false, true, 'https://picsum.photos/seed/series2/500/750', 'https://picsum.photos/seed/series2back/1920/1080'],
      ['科幻电影', '一部精彩的科幻电影', '2023', 8.3, true, false, 'https://picsum.photos/seed/scifi/500/750', 'https://picsum.photos/seed/scifiback/1920/1080'],
      ['喜剧电影', '一部搞笑的喜剧电影', '2022', 7.8, true, false, 'https://picsum.photos/seed/comedy/500/750', 'https://picsum.photos/seed/comedyback/1920/1080'],
      ['动作剧集', '一部刺激的动作剧集', '2023', 8.9, false, true, 'https://picsum.photos/seed/action/500/750', 'https://picsum.photos/seed/actionback/1920/1080']
    ];

    // 逐个插入数据
    for (const movie of testMovies) {
      await connection.execute(
        'INSERT INTO movies (title, description, release_year, rating, is_movie, is_series, poster_url, backdrop_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        movie
      );
    }

    console.log('测试数据插入成功！');

    // 关闭连接
    await connection.end();
    console.log('数据库连接已关闭。');

  } catch (error) {
    console.error('数据库种子脚本执行失败:', error);
  }
}

// 执行脚本
seedDatabase();