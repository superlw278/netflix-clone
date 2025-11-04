<template>
  <div class="mylist-view">
    <h1>我的列表</h1>
    
    <div v-if="!isAuthenticated" class="auth-required">
      <p>请先登录查看您的列表</p>
      <router-link to="/login" class="login-btn">立即登录</router-link>
    </div>
    
    <!-- 加载状态 - 仅在请求超过500ms时显示 -->
    <div v-else-if="showLoading" class="loading">
      <div class="loading-spinner"></div>
      <p>正在获取您的列表...</p>
    </div>
    
    <!-- 错误状态 -->
    <div v-else-if="error" class="error">
      <p>{{ error }}</p>
      <button class="retry-btn" @click="fetchMyList">重试</button>
      <router-link to="/" class="browse-btn" style="margin-left: 10px;">返回首页</router-link>
    </div>
    
    <!-- 空列表状态 -->
    <div v-else-if="myList.length === 0" class="empty-list">
      <p>您的列表目前还是空的</p>
      <p class="empty-subtitle">浏览内容并添加到您的列表中</p>
      <router-link to="/" class="browse-btn">浏览电影和剧集</router-link>
    </div>
    
    <!-- 内容列表 -->
    <div v-else class="movies-grid">
      <p class="list-count">您的列表中有 {{ myList.length }} 个项目</p>
      <div v-for="item in myList" :key="item.id || item._id" class="movie-card">
        <div class="movie-poster-container">
          <img :src="item.poster_path || item.poster_url || item.posterUrl" :alt="item.title" class="movie-poster">
          <div class="movie-overlay">
            <button class="play-btn" @click.stop="playItem(item)">▶ 播放</button>
            <button class="remove-btn" @click.stop="removeFromList(item.id || item._id)" title="从列表中移除">移除</button>
            <button class="detail-btn" @click="goToDetail(item.id || item._id)">详情</button>
          </div>
        </div>
        <div class="movie-info">
          <h3>{{ item.title }}</h3>
          <div class="movie-meta">
            <span v-if="item.year || item.release_year || item.releaseYear">{{ item.year || item.release_year || item.releaseYear }}</span>
            <span v-if="item.rating">⭐ {{ item.rating }}</span>
            <span class="content-type">{{ item.type === 'series' ? '剧集' : '电影' }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { netflixAPI } from '../api/api'

export default {
  name: 'MyListView',
  setup() {
    const router = useRouter()
    const myList = ref([])
    const loading = ref(false)
    const showLoading = ref(false)
    const error = ref(null)

    // 计算用户是否已登录
    const isAuthenticated = computed(() => {
      return !!localStorage.getItem('authToken')
    })

    // 格式化电影数据，添加默认图片URL
    const formatMovieData = (movie) => ({
      ...movie,
      id: movie.id || movie._id,
      title: movie.title || movie.name || '未知标题',
      description: movie.description || movie.overview || '暂无描述',
      posterUrl: movie.posterUrl || movie.poster_url || movie.poster_path || 
                `https://picsum.photos/seed/${movie.id || Math.random()}/400/600`
    })

    const removeFromList = async (id) => {
      try {
        // 调用API从列表中移除 - 直接传递ID
        await netflixAPI.removeFromMyList(id)
        
        // 立即更新本地列表，无需刷新页面
        myList.value = myList.value.filter(item => 
          item.id !== id && item._id !== id
        )
      } catch (err) {
        error.value = err.response?.data?.message || '移除失败'
        console.error('移除电影错误:', err)
        
        // 即使API调用失败，也尝试在本地移除以提供即时反馈
        setTimeout(() => {
          myList.value = myList.value.filter(item => 
            item.id !== id && item._id !== id
          )
        }, 500)
      }
    }

    // 播放项目
    const playItem = (item) => {
      if (item && (item.id || item._id)) {
        const contentType = item.type || (item.is_series ? 'series' : 'movie')
        router.push({
          path: `/play/${item.id || item._id}`,
          query: { type: contentType }
        })
      }
    }

    const goToDetail = (id) => {
      const item = myList.value.find(item => item.id === id)
      router.push({
        path: `/detail/${id}`,
        query: { type: item?.type || 'movie' }
      })
    }

    // 从API获取我的列表数据
    const fetchMyList = async () => {
      if (!isAuthenticated.value) return
      
      loading.value = true
      error.value = null
      
      // 延迟显示加载状态，避免页面闪烁
      const loadingTimeout = setTimeout(() => {
        showLoading.value = true
      }, 500) // 只有在请求超过500ms时才显示加载动画
      
      try {
        // 现在api.js直接返回response.data
        const data = await netflixAPI.getMyList()
        
        // 确保数据是数组并进行格式化
        if (Array.isArray(data)) {
          myList.value = data.map(formatMovieData)
        } else if (data && data.movies) {
          // 处理可能的不同数据格式
          myList.value = data.movies.map(formatMovieData)
        } else if (data && data.data) {
          // 兼容其他可能的响应格式
          myList.value = Array.isArray(data.data) ? 
            data.data.map(formatMovieData) : []
        } else {
          console.warn('我的列表数据格式不正确，使用空数组')
          myList.value = []
        }
        console.log('成功获取我的列表:', myList.value)
      } catch (err) {
        // 提供更详细的错误信息
        const errorMsg = err.response?.data?.message || 
                         err.message || 
                         '加载我的列表时出错'
        error.value = errorMsg
        console.error('获取我的列表错误:', err)
        
        // API调用失败时，保持myList数组为空，仅显示错误信息
        myList.value = []
      } finally {
        // 清除超时并重置加载状态
        clearTimeout(loadingTimeout)
        loading.value = false
        showLoading.value = false
      }
    }

    onMounted(() => {
      if (isAuthenticated.value) {
        fetchMyList()
      }
    })

    return {
      myList,
      loading,
      showLoading,
      error,
      isAuthenticated,
      goToDetail,
      removeFromList,
      fetchMyList
    }
  }
}
</script>

<style scoped>
.mylist-view {
  padding: 2rem;
  max-width: 1400px;
  margin: 0 auto;
  min-height: 100vh;
  color: white;
}

h1 {
  color: white;
  margin-bottom: 2rem;
  font-size: 2.5rem;
  font-weight: 700;
}

/* 加载状态 */
.loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 60vh;
  text-align: center;
  padding: 2rem;
}

/* 加载动画样式 */
.loading-spinner {
  width: 50px;
  height: 50px;
  border: 4px solid rgba(255, 255, 255, 0.3);
  border-top: 4px solid white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 1.5rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.loading p {
  font-size: 1.2rem;
  color: rgba(255, 255, 255, 0.8);
}

/* 错误状态 */
.error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 60vh;
  text-align: center;
  color: #e50914;
  padding: 2rem;
}

.error p {
  font-size: 1.2rem;
  margin-bottom: 2rem;
  max-width: 500px;
  line-height: 1.5;
}

.retry-btn {
  background-color: #e50914;
  color: white;
  border: none;
  padding: 12px 24px;
  font-size: 1rem;
  font-weight: bold;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.3s;
  margin: 0.5rem;
}

.retry-btn:hover {
  background-color: #f40612;
}

.browse-btn {
  background-color: rgba(109, 109, 110, 0.7);
  color: white;
  border: none;
  padding: 12px 24px;
  font-size: 1rem;
  font-weight: bold;
  border-radius: 4px;
  cursor: pointer;
  text-decoration: none;
  display: inline-block;
  transition: background-color 0.3s;
  margin: 0.5rem;
}

.browse-btn:hover {
  background-color: rgba(109, 109, 110, 0.9);
}

/* 空列表状态 */
.empty-list {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 60vh;
  text-align: center;
  color: white;
  padding: 2rem;
}

.empty-list p {
  font-size: 1.5rem;
  margin-bottom: 1rem;
  color: #ccc;
}

.empty-subtitle {
  font-size: 1rem !important;
  color: rgba(255, 255, 255, 0.7);
  margin-bottom: 2rem !important;
}

.empty-list .browse-btn {
  background-color: #e50914;
  color: white;
  border: none;
  padding: 15px 30px;
  font-size: 1.1rem;
  font-weight: bold;
  border-radius: 4px;
  cursor: pointer;
  text-decoration: none;
  display: inline-block;
  transition: background-color 0.3s, transform 0.2s;
  margin: 0;
}

.empty-list .browse-btn:hover {
  background-color: #f40612;
  transform: scale(1.05);
}

/* 列表容器样式 */
.list-container {
  margin-top: 1.5rem;
}

.list-count {
  font-size: 1.1rem;
  color: rgba(255, 255, 255, 0.7);
  margin-bottom: 1.5rem;
}

/* 内容网格 */
.movies-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 25px;
  margin-top: 30px;
}

/* 电影卡片 */
.movie-card {
  background-color: #111;
  border-radius: 8px;
  overflow: hidden;
  transition: transform 0.3s, box-shadow 0.3s;
  position: relative;
}

.movie-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
}

/* 海报容器 */
.movie-poster-container {
  position: relative;
  overflow: hidden;
  padding-top: 150%; /* 2:3 比例 */
}

.movie-poster {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s;
}

.movie-card:hover .movie-poster {
  transform: scale(1.1);
}

/* 叠加层 */
.movie-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(to top, rgba(0,0,0,0.8), transparent 50%);
  opacity: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  gap: 10px;
  padding: 20px;
  transition: opacity 0.3s;
}

.movie-card:hover .movie-overlay {
  opacity: 1;
}

/* 移除按钮样式 */
.remove-btn {
  position: absolute;
  top: 10px;
  right: 10px;
  background-color: rgba(255, 0, 0, 0.9);
  color: white;
  border: none;
  border-radius: 50%;
  width: 35px;
  height: 35px;
  font-size: 1.2rem;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0;
  transition: all 0.3s;
  z-index: 10;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.3);
}

.movie-card:hover .remove-btn {
  opacity: 1;
}

.remove-btn:hover {
  background-color: rgba(255, 0, 0, 1);
  transform: scale(1.1);
}

/* 按钮样式 */
.play-btn {
  border: none;
  padding: 10px 20px;
  font-size: 0.9rem;
  font-weight: bold;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.3s;
  width: 100%;
  background-color: white;
  color: #111;
  margin-bottom: 8px;
}

.play-btn:hover {
  background-color: #e50914;
  color: white;
  transform: translateY(-2px);
}

.detail-btn {
  border: none;
  padding: 10px 20px;
  font-size: 0.9rem;
  font-weight: bold;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.3s;
  width: 100%;
  background-color: rgba(255, 255, 255, 0.2);
  color: white;
  border: 1px solid white;
}

.detail-btn:hover {
  background-color: white;
  color: #111;
  transform: translateY(-2px);
}

/* 电影信息 */
.movie-info {
  padding: 15px;
}

.movie-info h3 {
  color: white;
  font-size: 1.1rem;
  margin: 0 0 10px 0;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.movie-meta {
  display: flex;
  gap: 10px;
  font-size: 0.85rem;
  color: #b3b3b3;
}

.content-type {
  background-color: rgba(255, 255, 255, 0.1);
  padding: 2px 8px;
  border-radius: 3px;
  font-size: 0.75rem;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .movies-grid {
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 15px;
  }
  
  h1 {
    font-size: 2rem;
  }
  
  .movie-poster-container {
    padding-top: 160%;
  }
  
  .remove-btn {
    width: 30px;
    height: 30px;
    font-size: 1rem;
  }
}

@media (max-width: 480px) {
  .mylist-view {
    padding: 1.5rem;
  }
  
  .movies-grid {
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
    gap: 10px;
  }
  
  h1 {
    font-size: 1.8rem;
  }
}
</style>