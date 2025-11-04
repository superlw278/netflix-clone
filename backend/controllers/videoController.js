// 视频上传和管理控制器
const { promisePool } = require('../config/db');
const { uploadVideoToCOS } = require('../utils/cos-upload-utils');
const multer = require('multer');
const path = require('path');

// 配置multer用于文件上传
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // 设置临时存储目录
    const tempDir = path.join(__dirname, '../temp');
    // 确保目录存在
    require('fs').mkdirSync(tempDir, { recursive: true });
    cb(null, tempDir);
  },
  filename: function (req, file, cb) {
    // 生成唯一文件名
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

// 过滤只允许视频文件
const fileFilter = (req, file, cb) => {
  const allowedTypes = /\.(mp4|avi|mov|mkv|flv|wmv)$/i;
  if (allowedTypes.test(path.extname(file.originalname))) {
    cb(null, true);
  } else {
    cb(new Error('只允许上传视频文件!'), false);
  }
};

// 创建上传实例
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024 // 限制文件大小为100MB，可以根据需要调整
  }
});

/**
 * 上传视频并更新电影的video_url
 * @param {Object} req - Express请求对象
 * @param {Object} res - Express响应对象
 */
async function uploadMovieVideo(req, res) {
  try {
    // 使用multer中间件处理文件上传
    upload.single('video')(req, res, async (err) => {
      if (err) {
        return res.status(400).json({ message: err.message });
      }
      
      if (!req.file) {
        return res.status(400).json({ message: '未选择上传文件' });
      }
      
      const { movieId } = req.params;
      const localFilePath = req.file.path;
      
      // 验证电影是否存在
      const [movies] = await promisePool.query(
        'SELECT * FROM movies WHERE id = ?',
        [movieId]
      );
      
      if (movies.length === 0) {
        // 删除临时文件
        require('fs').unlinkSync(localFilePath);
        return res.status(404).json({ message: '电影不存在' });
      }
      
      const movie = movies[0];
      
      try {
        // 上传到腾讯云COS
        const fileName = `movie-${movieId}-${Date.now()}${path.extname(req.file.originalname)}`;
        const videoUrl = await uploadVideoToCOS(localFilePath, fileName);
        
        // 更新数据库中的video_url
        await promisePool.query(
          'UPDATE movies SET video_url = ? WHERE id = ?',
          [videoUrl, movieId]
        );
        
        // 删除临时文件
        require('fs').unlinkSync(localFilePath);
        
        res.json({
          message: '视频上传成功',
          videoUrl: videoUrl,
          movie: {
            ...movie,
            video_url: videoUrl
          }
        });
      } catch (uploadError) {
        // 删除临时文件
        require('fs').unlinkSync(localFilePath);
        throw uploadError;
      }
    });
  } catch (error) {
    console.error('视频上传失败:', error);
    res.status(500).json({ message: '视频上传失败', error: error.message });
  }
}

/**
 * 更新电影的视频URL（直接提供URL，不通过上传）
 * @param {Object} req - Express请求对象
 * @param {Object} res - Express响应对象
 */
async function updateMovieVideoUrl(req, res) {
  try {
    const { movieId } = req.params;
    const { videoUrl } = req.body;
    
    if (!videoUrl) {
      return res.status(400).json({ message: '视频URL不能为空' });
    }
    
    // 验证电影是否存在
    const [movies] = await promisePool.query(
      'SELECT * FROM movies WHERE id = ?',
      [movieId]
    );
    
    if (movies.length === 0) {
      return res.status(404).json({ message: '电影不存在' });
    }
    
    // 更新数据库中的video_url
    await promisePool.query(
      'UPDATE movies SET video_url = ? WHERE id = ?',
      [videoUrl, movieId]
    );
    
    res.json({
      message: '视频URL更新成功',
      videoUrl: videoUrl
    });
  } catch (error) {
    console.error('更新视频URL失败:', error);
    res.status(500).json({ message: '更新视频URL失败', error: error.message });
  }
}

module.exports = {
  uploadMovieVideo,
  updateMovieVideoUrl,
  // 导出upload中间件，便于在路由中使用
  uploadMiddleware: upload
};