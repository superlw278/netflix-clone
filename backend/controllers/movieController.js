const { promisePool } = require('../config/db');

// 获取首页数据
const getHomeData = async (req, res) => {
  try {
    // 获取热门电影
    const [trendingMovies] = await promisePool.query(
      'SELECT * FROM movies WHERE is_movie = true ORDER BY rating DESC LIMIT 10'
    );
    
    // 获取热门剧集
    const [trendingSeries] = await promisePool.query(
      'SELECT * FROM movies WHERE is_series = true ORDER BY rating DESC LIMIT 10'
    );
    
    // 获取一部作为英雄横幅的电影
    const [heroMovies] = await promisePool.query(
      'SELECT * FROM movies ORDER BY rating DESC LIMIT 1'
    );
    
    res.json({
      heroMovie: heroMovies[0] || null,
      trendingMovies,
      trendingSeries
    });
  } catch (error) {
    console.error('获取首页数据失败:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 获取电影详情
const getMovieDetails = async (req, res) => {
  try {
    const { id } = req.params;
    
    // 获取电影信息
    const [movies] = await promisePool.query(
      'SELECT * FROM movies WHERE id = ?',
      [id]
    );
    
    if (movies.length === 0) {
      return res.status(404).json({ message: '电影不存在' });
    }
    
    const movie = movies[0];
    
    // 获取电影类型
    const [genresResult] = await promisePool.query(
      `SELECT g.name FROM genres g
       JOIN movie_genres mg ON g.id = mg.genre_id
       WHERE mg.movie_id = ?`,
      [id]
    );
    
    const genres = genresResult.map(genre => genre.name);
    
    // 返回包含video_url和genres的完整电影信息
    res.json({
      ...movie,
      genres
    });
  } catch (error) {
    console.error('获取电影详情失败:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 获取所有电影
const getAllMovies = async (req, res) => {
  try {
    const [movies] = await promisePool.query(
      'SELECT * FROM movies WHERE is_movie = true ORDER BY release_year DESC'
    );
    
    res.json(movies);
  } catch (error) {
    console.error('获取电影列表失败:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 获取所有剧集
const getAllSeries = async (req, res) => {
  try {
    const [series] = await promisePool.query(
      'SELECT * FROM movies WHERE is_series = true ORDER BY release_year DESC'
    );
    
    res.json(series);
  } catch (error) {
    console.error('获取剧集列表失败:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

// 简单的中文转拼音首字母函数（后端备用）
function getPinyinFirstLetterSimple(text) {
  if (!text || typeof text !== 'string') return '';
  
  // 基本的拼音首字母映射（覆盖常用汉字）
  const pinyinMap = {
    'a': ['啊', '阿', '埃', '哀', '癌', '蔼', '矮', '艾', '碍', '爱', '隘', '安', '氨', '胺', '鞍', '俺', '按', '暗', '岸'],
    'b': ['八', '巴', '拔', '跋', '把', '靶', '坝', '霸', '罢', '爸', '白', '柏', '百', '摆', '佰', '败', '拜', '稗', '斑', '班'],
    'c': ['擦', '猜', '裁', '材', '才', '财', '睬', '踩', '采', '彩', '菜', '蔡', '餐', '参', '蚕', '残', '惭', '惨', '灿', '苍'],
    'd': ['大', '呆', '歹', '傣', '戴', '带', '殆', '代', '贷', '袋', '待', '逮', '怠', '耽', '担', '丹', '单', '郸', '掸', '胆'],
    'e': ['阿', '埃', '俄', '额', '讹', '娥', '峨', '鹅', '蛾', '额', '恶', '厄', '扼', '遏', '鄂', '饿', '恩', '儿', '而', '尔'],
    'f': ['发', '罚', '伐', '阀', '筏', '法', '珐', '藩', '帆', '番', '翻', '樊', '矾', '钒', '繁', '凡', '烦', '反', '返', '范'],
    'g': ['嘎', '该', '改', '概', '钙', '盖', '溉', '干', '甘', '杆', '柑', '竿', '肝', '赶', '感', '秆', '敢', '赣', '冈', '刚'],
    'h': ['哈', '骸', '孩', '海', '氦', '亥', '害', '骇', '酣', '憨', '邯', '韩', '含', '涵', '寒', '函', '喊', '罕', '翰', '撼'],
    'j': ['击', '圾', '基', '机', '畸', '稽', '积', '箕', '肌', '饥', '迹', '激', '讥', '鸡', '姬', '绩', '缉', '吉', '极', '棘'],
    'k': ['喀', '咖', '卡', '咯', '开', '揩', '楷', '凯', '慨', '刊', '堪', '勘', '坎', '砍', '看', '康', '慷', '糠', '扛', '抗'],
    'l': ['垃', '拉', '喇', '蜡', '腊', '辣', '来', '赖', '蓝', '婪', '栏', '拦', '篮', '阑', '兰', '澜', '谰', '揽', '览', '懒'],
    'm': ['妈', '麻', '玛', '码', '蚂', '马', '骂', '嘛', '吗', '埋', '买', '麦', '卖', '迈', '脉', '瞒', '馒', '蛮', '满', '蔓'],
    'n': ['那', '哪', '娜', '纳', '钠', '乃', '奶', '耐', '奈', '南', '男', '难', '囊', '挠', '脑', '恼', '闹', '淖', '呢', '馁'],
    'o': ['哦', '欧', '鸥', '殴', '藕', '呕', '偶', '沤'],
    'p': ['趴', '爬', '帕', '怕', '琶', '拍', '排', '牌', '徘', '湃', '派', '攀', '潘', '盘', '磐', '盼', '畔', '判', '叛', '乓'],
    'q': ['期', '欺', '栖', '戚', '妻', '七', '凄', '漆', '其', '棋', '奇', '歧', '崎', '脐', '齐', '旗', '祈', '祁', '骑', '起'],
    'r': ['然', '燃', '冉', '染', '瓤', '壤', '攘', '嚷', '让', '饶', '扰', '绕', '惹', '热', '人', '仁', '壬', '忍', '韧', '任'],
    's': ['撒', '洒', '萨', '腮', '鳃', '塞', '赛', '三', '叁', '伞', '散', '桑', '丧', '搔', '骚', '扫', '嫂', '瑟', '色', '涩'],
    't': ['塌', '他', '她', '它', '塔', '獭', '挞', '蹋', '胎', '苔', '抬', '台', '泰', '酞', '太', '态', '汰', '坍', '贪', '摊'],
    'w': ['挖', '哇', '蛙', '洼', '娃', '瓦', '袜', '歪', '外', '豌', '弯', '湾', '玩', '顽', '丸', '烷', '完', '碗', '挽', '晚'],
    'x': ['夕', '西', '吸', '锡', '牺', '析', '息', '希', '昔', '溪', '汐', '犀', '檄', '袭', '席', '习', '媳', '喜', '铣', '洗'],
    'y': ['压', '押', '鸦', '鸭', '牙', '蚜', '崖', '涯', '衙', '雅', '哑', '亚', '讶', '焉', '咽', '阉', '烟', '淹', '盐', '严'],
    'z': ['杂', '砸', '灾', '哉', '栽', '宰', '载', '再', '在', '咱', '攒', '暂', '赞', '赃', '脏', '葬', '遭', '糟', '凿', '藻']
  };
  
  // 将输入文本转换为小写
  const lowerText = text.toLowerCase();
  
  // 检查是否已经是英文或数字，如果是则直接返回
  if (/^[a-z0-9]+$/.test(lowerText)) {
    return lowerText;
  }
  
  // 转换为拼音首字母
  let result = '';
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    let found = false;
    
    // 遍历拼音映射表
    for (const [letter, chars] of Object.entries(pinyinMap)) {
      if (chars.includes(char)) {
        result += letter;
        found = true;
        break;
      }
    }
    
    // 如果不是汉字，直接添加
    if (!found) {
      result += char.toLowerCase();
    }
  }
  
  return result;
}

// 搜索电影 - 支持拼音搜索
const searchMovies = async (req, res) => {
  try {
    const { q, pinyin_first_letter, full_pinyin, exact_match = 'false' } = req.query;
    
    if (!q) {
      return res.json([]);
    }
    
    const searchTerm = q.trim();
    
    // 构建基础查询 - 移除不存在的thumbnail字段
    let query = 'SELECT id, title, description, release_year as year, is_movie, is_series, rating FROM movies WHERE ';
    const params = [];
    
    // 精确匹配模式
    if (exact_match === 'true') {
      query += 'title = ?';
      params.push(searchTerm);
    } else {
      // 标准搜索模式 - 优先匹配标题
      query += '(title LIKE ? OR title LIKE ? OR title LIKE ?)';
      params.push(`${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}`);
      
      // 如果前端提供了拼音首字母，添加拼音匹配条件
      if (pinyin_first_letter) {
        // 注意：这里我们返回所有可能匹配的结果，让前端进行更精确的过滤
        // 实际项目中，可以考虑在数据库中添加拼音字段以提高性能
        console.log(`使用拼音首字母搜索: ${pinyin_first_letter}`);
      }
      
      // 如果前端提供了完整拼音
      if (full_pinyin) {
        console.log(`使用完整拼音搜索: ${full_pinyin}`);
      }
    }
    
    // 添加排序条件，优先显示评分高的内容
    query += ' ORDER BY rating DESC LIMIT 100';
    
    console.log('执行搜索查询:', query);
    const [results] = await promisePool.query(query, params);
    
    // 后端额外处理：为每个结果添加拼音首字母信息，辅助前端排序
    const resultsWithPinyin = results.map(item => ({
      ...item,
      // 添加拼音首字母信息，方便前端进行更精确的排序
      title_pinyin_first_letter: getPinyinFirstLetterSimple(item.title)
    }));
    
    res.json(resultsWithPinyin);
  } catch (error) {
    console.error('搜索失败:', error);
    res.status(500).json({ message: '服务器错误', error: error.message });
  }
};

module.exports = {
  getHomeData,
  getMovieDetails,
  getAllMovies,
  getAllSeries,
  searchMovies
};