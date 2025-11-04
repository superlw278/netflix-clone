// Netflix API 封装
const API_BASE_URL = 'http://localhost:5001/api';
const REQUEST_TIMEOUT = 10000; // 10秒超时

// 通用请求函数
async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('authToken') || ''}`
    }
  };
  
  // 合并默认选项和自定义选项，确保headers正确合并
  const mergedOptions = {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...options.headers
    }
  };
  
  try {
    // 添加请求超时处理
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
    
    const response = await fetch(url, {
      ...mergedOptions,
      signal: controller.signal
    });
    
    clearTimeout(timeoutId); // 清除超时定时器
    
    if (!response.ok) {
      // 处理不同类型的HTTP错误
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `HTTP错误! 状态码: ${response.status}`);
    }
    
    const data = await response.json();
    return { data };
  } catch (error) {
    // 区分不同类型的错误
    if (error.name === 'AbortError') {
      console.error('API 请求超时:', error);
      throw new Error('请求超时，请稍后重试');
    }
    console.error('API 请求失败:', error);
    throw error;
  }
}

// 导入专业拼音库
import pinyin from 'pinyin';

// 使用缓存优化性能
const pinyinCache = new Map();

// 使用专业拼音库实现的拼音首字母转换函数
function getPinyinFirstLetter(text) {
  if (!text || typeof text !== 'string') return '';
  
  // 检查缓存
  if (pinyinCache.has(text)) {
    return pinyinCache.get(text);
  }
  
  // 将输入文本转换为小写
  const lowerText = text.toLowerCase();
  
  // 检查是否已经是英文或数字，如果是则直接返回
  if (/^[a-z0-9]+$/.test(lowerText)) {
    pinyinCache.set(text, lowerText);
    return lowerText;
  }
  
  try {
    // 使用pinyin库转换为拼音首字母
    // 设置segment为true以提高分词准确性
    const result = pinyin(text, {
      style: pinyin.STYLE_FIRST_LETTER,
      segment: true,
      compact: false
    }).join('').toLowerCase();
    
    // 存入缓存
    pinyinCache.set(text, result);
    return result;
  } catch (error) {
    console.error('拼音转换失败:', error);
    // 失败时返回原文本的小写形式
    const fallback = text.toLowerCase();
    pinyinCache.set(text, fallback);
    return fallback;
  }
}

// 获取完整拼音（用于更精确的匹配）
function getFullPinyin(text) {
  if (!text || typeof text !== 'string') return '';
  
  try {
    return pinyin(text, {
      style: pinyin.STYLE_NORMAL,
      segment: true,
      compact: false
    }).join('').toLowerCase();
  } catch (error) {
    console.error('完整拼音转换失败:', error);
    return text.toLowerCase();
  }
}

// 防抖函数 - 返回Promise支持异步操作
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    return new Promise((resolve, reject) => {
      const later = async () => {
        clearTimeout(timeout);
        try {
          const result = await func(...args);
          resolve(result);
        } catch (error) {
          reject(error);
        }
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    });
  };
}

// 搜索电影和剧集 - 核心搜索逻辑
export async function searchMovies(query) {
  // 参数验证
  if (!query || typeof query !== 'string' || query.trim() === '') {
    throw new Error('搜索关键词不能为空');
  }
  
  const searchTerm = query.trim();
  
  try {
    // 获取拼音首字母和完整拼音
    const pinyinQuery = getPinyinFirstLetter(searchTerm);
    const fullPinyinQuery = getFullPinyin(searchTerm);
    
    // 构建查询参数，传递更丰富的信息给后端
    const queryParams = new URLSearchParams({
      q: searchTerm,
      pinyin_first_letter: pinyinQuery,
      full_pinyin: fullPinyinQuery,
      exact_match: 'false' // 允许后端知道这不是精确搜索
    });
    
    // 调用后端搜索API
    const result = await request(`/search?${queryParams.toString()}`);
    
    // 验证返回数据格式
    if (!result.data || !Array.isArray(result.data)) {
      console.warn('搜索API返回的数据格式不符合预期');
      return { data: [] }; // 返回空数组作为默认值
    }
    
    // 前端过滤和排序，增强用户体验
    const filteredResults = result.data.filter(item => {
      if (!item.title) return false;
      
      const titleLower = item.title.toLowerCase();
      const searchLower = searchTerm.toLowerCase();
      
      // 1. 检查标题是否包含搜索词
      if (titleLower.includes(searchLower)) {
        return true;
      }
      
      // 2. 检查标题的拼音首字母是否匹配
      const titlePinyin = getPinyinFirstLetter(item.title);
      const titleFullPinyin = getFullPinyin(item.title);
      
      // 精确匹配拼音首字母组合
      if (pinyinQuery.length > 0 && titlePinyin.includes(pinyinQuery)) {
        return true;
      }
      
      // 部分拼音匹配
      if (fullPinyinQuery.length > 1 && titleFullPinyin.includes(fullPinyinQuery)) {
        return true;
      }
      
      // 3. 分词拼音匹配 - 对搜索词分词后匹配
      if (searchTerm.length > 1) {
        const termWords = searchTerm.split(/\s+/);
        // 如果搜索词包含多个词，检查是否有词匹配
        if (termWords.some(word => {
          const wordPinyin = getPinyinFirstLetter(word);
          return titleLower.includes(word.toLowerCase()) || titlePinyin.includes(wordPinyin);
        })) {
          return true;
        }
      }
      
      return false;
    });
    
    // 智能排序：根据匹配质量排序结果
    filteredResults.sort((a, b) => {
      const aTitleLower = a.title.toLowerCase();
      const bTitleLower = b.title.toLowerCase();
      const searchLower = searchTerm.toLowerCase();
      const aTitlePinyin = getPinyinFirstLetter(a.title);
      const bTitlePinyin = getPinyinFirstLetter(b.title);
      
      // 计算匹配得分
      const scoreA = calculateMatchScore(aTitleLower, aTitlePinyin, searchLower, pinyinQuery, fullPinyinQuery);
      const scoreB = calculateMatchScore(bTitleLower, bTitlePinyin, searchLower, pinyinQuery, fullPinyinQuery);
      
      // 分数高的排在前面
      return scoreB - scoreA;
    });
    
    return { data: filteredResults };
  } catch (error) {
    console.error('搜索电影失败:', error);
    throw error;
  }
}

// 计算匹配得分的辅助函数
function calculateMatchScore(titleLower, titlePinyin, searchLower, pinyinQuery, fullPinyinQuery) {
  let score = 0;
  
  // 完全匹配
  if (titleLower === searchLower) score += 100;
  // 标题开头匹配
  else if (titleLower.startsWith(searchLower)) score += 80;
  // 标题包含搜索词
  else if (titleLower.includes(searchLower)) score += 60;
  // 拼音首字母完全匹配
  else if (titlePinyin === pinyinQuery) score += 50;
  // 拼音首字母开头匹配
  else if (titlePinyin.startsWith(pinyinQuery)) score += 40;
  // 拼音首字母部分匹配
  else if (titlePinyin.includes(pinyinQuery)) score += 30;
  // 完整拼音匹配
  else if (titlePinyin.includes(fullPinyinQuery)) score += 20;
  
  // 长度因子：匹配更短的标题得分更高
  const lengthFactor = Math.max(0.5, 1 - (titleLower.length * 0.01));
  
  return score * lengthFactor;
}

// 创建防抖版本的搜索函数
export const debouncedSearchMovies = debounce(searchMovies, 300);

// 导出API对象
const netflixAPI = {
  searchMovies
};

export default netflixAPI;