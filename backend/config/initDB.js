const { promisePool } = require('./db');

// 初始化数据库表结构
async function initializeDatabase() {
  try {
    console.log('开始初始化数据库表结构...');
    
    // 创建用户表
    await promisePool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) NOT NULL UNIQUE,
        email VARCHAR(100) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    
    // 创建电影表
    await promisePool.query(`
      CREATE TABLE IF NOT EXISTS movies (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        release_year INT,
        rating DECIMAL(3,1),
        poster_url VARCHAR(255),
        backdrop_url VARCHAR(255),
        is_movie BOOLEAN DEFAULT TRUE,
        is_series BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    
    // 创建用户列表表
    await promisePool.query(`
      CREATE TABLE IF NOT EXISTS user_lists (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        movie_id INT NOT NULL,
        added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE,
        UNIQUE KEY unique_user_movie (user_id, movie_id)
      )
    `);
    
    // 创建电影类型表
    await promisePool.query(`
      CREATE TABLE IF NOT EXISTS genres (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(50) NOT NULL UNIQUE
      )
    `);
    
    // 创建电影-类型关联表
    await promisePool.query(`
      CREATE TABLE IF NOT EXISTS movie_genres (
        movie_id INT NOT NULL,
        genre_id INT NOT NULL,
        PRIMARY KEY (movie_id, genre_id),
        FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE,
        FOREIGN KEY (genre_id) REFERENCES genres(id) ON DELETE CASCADE
      )
    `);
    
    // 插入一些初始数据（如果表是空的）
    await insertInitialGenres();
    await insertSampleMovies();
    
    console.log('数据库表结构初始化完成!');
  } catch (error) {
    console.error('数据库初始化失败:', error.message);
    throw error;
  }
}

// 插入初始电影类型
async function insertInitialGenres() {
  const genres = ['动作', '喜剧', '剧情', '科幻', '恐怖', '冒险', '爱情', '纪录片', '动画', '悬疑'];
  
  for (const genre of genres) {
    await promisePool.query(
      'INSERT IGNORE INTO genres (name) VALUES (?)',
      [genre]
    );
  }
}

// 插入示例电影数据
async function insertSampleMovies() {
  const [existingMovies] = await promisePool.query('SELECT COUNT(*) as count FROM movies');
  
  if (existingMovies[0].count === 0) {
    const sampleMovies = [
      {
        title: '奥本海默',
        description: '关于物理学家罗伯特·奥本海默领导曼哈顿计划研发原子弹的故事',
        release_year: 2023,
        rating: 9.2,
        poster_url: 'https://picsum.photos/seed/oppenheimer/400/600',
        backdrop_url: 'https://picsum.photos/seed/oppenheimerbackdrop/1920/1080',
        is_movie: true,
        is_series: false
      },
      {
        title: '芭比',
        description: '芭比娃娃从芭比乐园来到现实世界的冒险故事',
        release_year: 2023,
        rating: 7.5,
        poster_url: 'https://picsum.photos/seed/barbie/400/600',
        backdrop_url: 'https://picsum.photos/seed/barbiebackdrop/1920/1080',
        is_movie: true,
        is_series: false
      },
      {
        title: '碟中谍7',
        description: '特工伊森·亨特再次踏上危险任务',
        release_year: 2023,
        rating: 8.1,
        poster_url: 'https://picsum.photos/seed/missionimpossible/400/600',
        backdrop_url: 'https://picsum.photos/seed/missionimpossiblebackdrop/1920/1080',
        is_movie: true,
        is_series: false
      },
      {
        title: '怪奇物语 第4季',
        description: '霍金斯小镇的孩子们面对新的超自然威胁',
        release_year: 2022,
        rating: 9.5,
        poster_url: 'https://picsum.photos/seed/strangerthings/400/600',
        backdrop_url: 'https://picsum.photos/seed/strangerthingsbackdrop/1920/1080',
        is_movie: false,
        is_series: true
      },
      {
        title: '黑镜 第6季',
        description: '科技对人类生活影响的黑暗寓言',
        release_year: 2023,
        rating: 8.2,
        poster_url: 'https://picsum.photos/seed/blackmirror/400/600',
        backdrop_url: 'https://picsum.photos/seed/blackmirrorbackdrop/1920/1080',
        is_movie: false,
        is_series: true
      }
    ];
    
    for (const movie of sampleMovies) {
      const [result] = await promisePool.query(
        'INSERT INTO movies (title, description, release_year, rating, poster_url, backdrop_url, is_movie, is_series) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [movie.title, movie.description, movie.release_year, movie.rating, movie.poster_url, movie.backdrop_url, movie.is_movie, movie.is_series]
      );
      
      // 为每部电影随机分配2-3个类型
      const genreCount = Math.floor(Math.random() * 2) + 2;
      for (let i = 0; i < genreCount; i++) {
        const genreId = Math.floor(Math.random() * 10) + 1;
        await promisePool.query(
          'INSERT IGNORE INTO movie_genres (movie_id, genre_id) VALUES (?, ?)',
          [result.insertId, genreId]
        );
      }
    }
    
    console.log('示例电影数据插入完成!');
  }
}

module.exports = { initializeDatabase };