<template>
  <div class="detail-view">
    <!-- 返回按钮 -->
    <button @click="$router.back()" class="back-btn">← 返回</button>
    
    <!-- 加载状态 - 仅在请求超过500ms时显示 -->
    <div v-if="showLoading" class="loading">
      <p>加载中...</p>
    </div>
    
    <!-- 错误状态 -->
    <div v-else-if="error" class="error">
      <p>{{ error }}</p>
      <button @click="fetchContentDetail" class="retry-btn">重试</button>
    </div>
    
    <!-- 内容详情 -->
    <template v-else-if="item">
      <div class="backdrop" :style="{ backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.8), rgba(0, 0, 0, 1)), url(${item.backdropUrl || item.backdrop_url || item.backdrop_path || `https://picsum.photos/seed/${item.id}backdrop/1920/1080`})` }">
        <div class="detail-content">
          <img 
            class="poster" 
            :src="item.posterUrl || item.poster_url || item.poster_path || `https://picsum.photos/seed/${item.id}poster/400/600`" 
            :alt="item.title" 
          />
          <div class="info">
            <h1>{{ item.title }}</h1>
            <div class="meta">
              <span class="rating">⭐ {{ item.rating || '暂无评分' }}</span>
              <span class="release-year">{{ item.releaseYear || item.release_year || item.year || '未知' }}</span>
              <span class="duration">{{ item.duration || '' }}</span>
            </div>
            <p class="description">{{ item.description || item.overview || '暂无描述信息' }}</p>
            <div class="buttons">
              <button class="play-btn" @click="playMovie">▶️ 播放</button>
              <button class="add-btn" @click="toggleMyList">
                {{ inMyList ? '从我的列表移除' : '添加到我的列表' }}
              </button>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 相关内容 -->
      <div v-if="relatedItems.length > 0" class="related-content">
        <h2>相关内容</h2>
        <div class="related-grid">
          <div 
            v-for="related in relatedItems" 
            :key="related.id" 
            class="related-card"
            @click="goToRelated(related.id)"
          >
            <img 
              :src="related.posterUrl || related.poster_url || related.poster_path || `https://picsum.photos/seed/${typeof related.id === 'string' ? related.id.replace(/[^a-zA-Z0-9]/g, '') : String(related.id || Math.random())}poster/400/600`" 
              :alt="related.title" 
            />
          </div>
        </div>
      </div>
    </template>
    
    <!-- 未找到内容 -->
    <div v-else class="not-found">
      <p>未找到内容</p>
      <router-link to="/" class="home-link">返回首页</router-link>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { netflixAPI } from '../api/api.js'

// 路由和状态管理
const route = useRoute()
const router = useRouter()
const item = ref(null)
const relatedItems = ref([])
const loading = ref(false)
const showLoading = ref(false) // 仅在请求超过500ms时显示
const error = ref(null)
const inMyList = ref(false)
let loadingTimer = null

// 计算属性：检查用户是否已认证
const isAuthenticated = computed(() => {
  return localStorage.getItem('authToken') !== null
})

// 获取内容详情
const fetchContentDetail = async () => {
  const contentId = route.params.id
  if (!contentId) {
    error.value = '无效的内容ID'
    return
  }
  
  loading.value = true
  error.value = null
  
  // 设置计时器，只有在500ms后仍在加载时才显示加载状态
  loadingTimer = setTimeout(() => {
    if (loading.value) {
      showLoading.value = true
    }
  }, 500)
  
  try {
    // 从路由参数获取内容类型，如果没有提供则默认为movie
    const contentType = route.query.type || 'movie'
    
    // 获取内容详情，传递内容ID和类型
    // 注意：由于响应拦截器已经返回了response.data，这里直接赋值
    item.value = await netflixAPI.getContentDetail(contentId, contentType)
    
    // 标准化数据格式，确保必要的字段存在
    if (item.value) {
      // 确保有标题和描述字段
      item.value.title = item.value.title || item.value.name || '未知标题'
      item.value.description = item.value.description || item.value.overview || '暂无描述'
      
      // 处理图片URL，添加回退方案
      item.value.poster_url = item.value.posterUrl || item.value.poster_url || item.value.poster_path || 
                             `https://picsum.photos/seed/${contentId}poster/400/600`
      item.value.backdrop_url = item.value.backdropUrl || item.value.backdrop_url || item.value.backdrop_path || 
                               `https://picsum.photos/seed/${contentId}backdrop/1920/1080`
      
      // 添加一些额外的必要字段
      item.value.release_date = item.value.release_date || item.value.first_air_date || '未知日期'
      item.value.rating = item.value.rating || item.value.vote_average || 0
      item.value.duration = item.value.duration || item.value.runtime || '未知时长'
    } else {
      // 如果API返回null或undefined，设置简单的占位数据
      item.value = {
        id: contentId,
        title: `未知${contentType === 'movie' ? '电影' : '剧集'}`,
        description: '正在获取内容信息...',
        poster_url: `https://picsum.photos/seed/${typeof contentId === 'string' ? contentId.replace(/[^a-zA-Z0-9]/g, '') : String(contentId || Math.random())}poster/400/600`,
        backdrop_url: `https://picsum.photos/seed/${typeof contentId === 'string' ? contentId.replace(/[^a-zA-Z0-9]/g, '') : String(contentId || Math.random())}backdrop/1920/1080`,
        release_date: '未知日期',
        rating: 0,
        duration: '未知时长'
      }
    }
    
    // 获取相关内容
    try {
      const trendingData = await netflixAPI.getTrending()
      relatedItems.value = Array.isArray(trendingData) ? trendingData.slice(0, 8) : []
    } catch (trendingErr) {
      console.warn('获取趋势内容失败:', trendingErr)
      // API调用失败时，保持relatedItems数组为空
      relatedItems.value = []
    }
    
    // 如果用户已登录，检查内容是否在我的列表中
    if (isAuthenticated.value) {
      await checkIfInMyList(contentId)
    }
  } catch (err) {
    // 详细记录错误信息
    console.error('获取内容详情失败:', err.response?.data || err.message || err)
    
    // 提供更详细的错误信息
    if (err.response?.status === 404) {
      error.value = '找不到该内容，请检查ID是否正确'
    } else if (err.response?.status === 401) {
      error.value = '请先登录后再查看详情'
    } else {
      error.value = err.message || '获取内容详情失败，请稍后重试'
    }
    
    // 提供简单的默认数据，确保UI不会崩溃
    const contentType = route.query.type || 'movie'
    item.value = {
      id: contentId,
      title: `未知${contentType === 'movie' ? '电影' : '剧集'}`,
      description: '无法加载内容信息',
      poster_url: `https://picsum.photos/seed/${contentId}poster/400/600`,
      backdrop_url: `https://picsum.photos/seed/${contentId}backdrop/1920/1080`,
      release_date: '未知日期',
      rating: 0,
      duration: '未知时长',
      genres: []
    }
  } finally {
    // 清除计时器并重置加载状态
    clearTimeout(loadingTimer)
    loading.value = false
    showLoading.value = false
  }
}

// 检查内容是否在我的列表中
const checkIfInMyList = async (contentId) => {
  try {
    const myList = await netflixAPI.getMyList()
    // 处理可能的空列表或非数组响应
    const listItems = Array.isArray(myList) ? myList : []
    inMyList.value = listItems.some(item => item.id === contentId || item._id === contentId)
  } catch (err) {
    console.error('检查我的列表失败:', err)
    inMyList.value = false
  }
}

// 播放电影
const playMovie = () => {
  if (item.value && item.value.id) {
    const contentType = route.query.type || (item.value.is_series ? 'series' : 'movie')
    router.push({
      path: `/play/${item.value.id}`,
      query: { type: contentType }
    })
  }
}

// 切换我的列表
const toggleMyList = async () => {
  if (!isAuthenticated.value) {
    // 如果未登录，跳转到登录页面
    router.push('/login')
    return
  }
  
  if (!item.value) return
  
  try {
    if (inMyList.value) {
      // 从列表移除
      await netflixAPI.removeFromMyList(item.value.id || item.value._id)
      inMyList.value = false
    } else {
      // 添加到列表
      await netflixAPI.addToMyList(item.value.id || item.value._id)
      inMyList.value = true
    }
  } catch (err) {
    console.error('更新我的列表失败:', err)
    alert('操作失败，请稍后重试')
  }
}

// 跳转到相关内容
const goToRelated = (contentId) => {
  router.push(`/detail/${contentId}`)
}

// 页面加载时获取数据
onMounted(() => {
  fetchContentDetail()
})

// 组件卸载时清理计时器
onUnmounted(() => {
  clearTimeout(loadingTimer)
})
</script>

<style scoped>
.detail-view {
  color: white;
  min-height: 100vh;
  background-color: #111;
  position: relative;
}

/* 返回按钮 */
.back-btn {
  position: fixed;
  top: 20px;
  left: 20px;
  z-index: 100;
  background-color: rgba(0, 0, 0, 0.7);
  color: white;
  border: none;
  border-radius: 5px;
  padding: 10px 15px;
  font-size: 1rem;
  cursor: pointer;
  transition: all 0.3s ease;
}

.back-btn:hover {
  background-color: rgba(0, 0, 0, 0.9);
  transform: translateX(-5px);
}

/* 加载和错误状态 */
.loading,
.error,
.not-found {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  text-align: center;
  padding: 20px;
}

.loading p,
.error p,
.not-found p {
  font-size: 1.5rem;
  margin-bottom: 20px;
}

.retry-btn {
  padding: 10px 20px;
  background-color: #e50914;
  color: white;
  border: none;
  border-radius: 5px;
  font-size: 1rem;
  cursor: pointer;
  transition: background-color 0.3s ease;
}

.retry-btn:hover {
  background-color: #b20710;
}

.home-link {
  color: #e50914;
  text-decoration: none;
  font-size: 1.1rem;
  font-weight: bold;
  transition: color 0.3s ease;
}

.home-link:hover {
  color: #b20710;
  text-decoration: underline;
}

/* 背景和内容区域 */
.backdrop {
  background-size: cover;
  background-position: center;
  padding: 80px 20px 40px;
  min-height: 70vh;
  display: flex;
  align-items: center;
}

.detail-content {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  flex-wrap: wrap;
  gap: 30px;
}

.poster {
  max-width: 300px;
  border-radius: 8px;
  box-shadow: 0 0 20px rgba(0, 0, 0, 0.8);
  object-fit: cover;
}

.info {
  flex: 1;
  min-width: 300px;
}

.info h1 {
  font-size: 2.5rem;
  margin-bottom: 1rem;
}

.meta {
  display: flex;
  gap: 15px;
  margin-bottom: 1rem;
  font-size: 1.1rem;
  flex-wrap: wrap;
}

.description {
  font-size: 1.2rem;
  line-height: 1.6;
  margin-bottom: 2rem;
  max-width: 600px;
  color: #e0e0e0;
}

.buttons {
  display: flex;
  gap: 15px;
  flex-wrap: wrap;
}

.play-btn, .add-btn {
  padding: 10px 25px;
  border: none;
  border-radius: 5px;
  font-size: 1rem;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s ease;
  min-width: 120px;
}

.play-btn {
  background-color: white;
  color: #111;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
}

.play-btn:hover {
  background-color: #ccc;
  transform: scale(1.05);
}

.add-btn {
  background-color: rgba(255, 255, 255, 0.3);
  color: white;
}

.add-btn:hover {
  background-color: rgba(255, 255, 255, 0.4);
  transform: scale(1.05);
}

/* 相关内容 */
.related-content {
  padding: 40px 20px;
}

.related-content h2 {
  margin-bottom: 20px;
  font-size: 1.8rem;
}

.related-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 15px;
}

.related-card {
  cursor: pointer;
  transition: transform 0.3s ease;
  border-radius: 8px;
  overflow: hidden;
  position: relative;
}

.related-card:hover {
  transform: scale(1.05);
  box-shadow: 0 0 15px rgba(255, 255, 255, 0.2);
}

.related-card img {
  width: 100%;
  height: auto;
  border-radius: 8px;
  object-fit: cover;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .backdrop {
    padding-top: 60px;
  }
  
  .detail-content {
    flex-direction: column;
    align-items: center;
  }
  
  .poster {
    max-width: 200px;
  }
  
  .info {
    text-align: center;
  }
  
  .info h1 {
    font-size: 2rem;
  }
  
  .buttons {
    justify-content: center;
  }
  
  .meta {
    justify-content: center;
  }
  
  .related-grid {
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 10px;
  }
}

@media (max-width: 480px) {
  .back-btn {
    top: 10px;
    left: 10px;
    padding: 8px 12px;
    font-size: 0.9rem;
  }
  
  .detail-content {
    gap: 20px;
  }
  
  .poster {
    max-width: 150px;
  }
  
  .info h1 {
    font-size: 1.8rem;
  }
  
  .description {
    font-size: 1rem;
  }
  
  .play-btn, .add-btn {
    padding: 8px 20px;
    font-size: 0.9rem;
  }
}
</style>