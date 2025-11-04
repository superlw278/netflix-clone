import axios from 'axios';

// 创建axios实例
const api = axios.create({
  baseURL: 'http://localhost:5001/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// 请求拦截器 - 添加JWT令牌
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 响应拦截器 - 处理响应和错误
api.interceptors.response.use(
  (response) => {
    // 直接返回响应数据，简化使用
    return response.data;
  },
  (error) => {
    // 处理401未授权错误（令牌过期或无效）
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      // 重定向到登录页
      if (window && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// 导出API方法
export const netflixAPI = {
  // 首页数据
  getHomeData: () => api.get('/home'),
  
  // 用户认证
  register: (userData) => api.post('/auth/register', userData),
  login: (credentials) => api.post('/auth/login', credentials),
  getUserProfile: () => api.get('/auth/profile'),
  
  // 电影相关
  getMovies: () => api.get('/movies'),
  getSeries: () => api.get('/series'),
  
  // 内容详情（支持电影和剧集）
  getContentDetail: async (id, type = 'movie') => {
    // 直接调用后端提供的电影详情路由，根据后端代码，所有内容都通过movies表存储
    // 注意：由于响应拦截器已经返回了response.data，这里直接返回即可
    const result = await api.get(`/movies/${id}`);
    return result;
  },
  
  // 获取趋势内容
  getTrending: () => api.get('/trending'),
  
  // 用户列表
  addToMyList: (content) => {
    // 确保发送的是内容ID而不是整个对象
    const contentId = typeof content === 'object' ? content.id || content._id : content;
    return api.post(`/mylist/${contentId}`, {});
  },
  
  removeFromMyList: (contentId) => {
    // 确保contentId是数字或字符串
    const id = typeof contentId === 'object' ? (contentId.contentId || contentId.id || contentId._id) : contentId;
    return api.delete(`/mylist/${id}`);
  },
  
  getMyList: () => api.get('/mylist')
};

export default api;