<template>
  <div class="search-results-view">
    <!-- 返回按钮 -->
    <button @click="$router.back()" class="back-btn">← 返回</button>
    
    <!-- 加载状态 -->
    <div v-if="loading" class="loading">
      <div class="loading-spinner"></div>
      <p>正在加载搜索结果...</p>
    </div>
    
    <!-- 错误状态 -->
    <div v-else-if="error" class="error">
      <p>{{ error }}</p>
      <button @click="searchAgain" class="retry-btn">重试</button>
    </div>
    
    <!-- 搜索结果 -->
    <div v-else class="results-container">
      <h1 class="search-title">
        "{{ searchQuery }}" 的搜索结果
        <span class="result-count">(共 {{ totalResults }} 个结果)</span>
      </h1>
      
      <!-- 没有结果的情况 -->
      <div v-if="paginatedResults.length === 0" class="no-results">
        <p>没有找到匹配 "{{ searchQuery }}" 的电影或剧集</p>
        <p class="suggestion">尝试使用不同的关键词或检查拼写</p>
      </div>
      
      <!-- 结果网格 -->
      <div v-else class="results-grid">
        <div 
          v-for="item in paginatedResults" 
          :key="item.id || item.title"
          class="result-item"
        >
          <div class="result-image-container" @click="goToDetail(item)">
            <img 
              :src="getSafeImageUrl(item)" 
              :alt="item.title"
              class="result-image"
              @error="handleImageError"
            >
            <div class="result-overlay">
              <button class="play-btn" @click.stop="playItem(item)">▶ 播放</button>
            </div>
          </div>
          <div class="result-info">
            <h3 class="result-title">{{ item.title }}</h3>
            <div class="result-meta">
              <span class="release-year">{{ item.releaseYear || '未知年份' }}</span>
              <span class="rating" v-if="item.rating">⭐ {{ item.rating }}</span>
              <span class="content-type">{{ item.is_series || item.type === 'series' ? '剧集' : '电影' }}</span>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 分页控件 -->
      <div v-if="totalPages > 1" class="pagination">
        <button 
          class="page-btn prev"
          :disabled="currentPage === 1"
          @click="goToPage(currentPage - 1)"
        >
          上一页
        </button>
        
        <div class="page-numbers">
          <button 
            v-for="page in visiblePages" 
            :key="page"
            class="page-btn"
            :class="{ active: page === currentPage }"
            @click="goToPage(page)"
          >
            {{ page }}
          </button>
        </div>
        
        <button 
          class="page-btn next"
          :disabled="currentPage === totalPages"
          @click="goToPage(currentPage + 1)"
        >
          下一页
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import netflixAPI from '../api/netflixAPI'

export default {
  name: 'SearchResultsView',
  setup() {
    const route = useRoute()
    const router = useRouter()
    const loading = ref(false)
    const error = ref(null)
    const allResults = ref([])
    const currentPage = ref(1)
    const itemsPerPage = 12 // 每页显示12个结果
    
    // 从路由参数获取搜索查询
    const searchQuery = computed(() => route.query.q || '')
    
    // 从API获取搜索数据的函数
    const fetchSearchResults = async () => {
      if (!searchQuery.value) {
        return
      }
      
      loading.value = true
      error.value = null
      
      try {
        // 调用后端搜索API
        const query = searchQuery.value.toLowerCase().trim()
        const response = await netflixAPI.searchMovies(query)
        allResults.value = response.data || []
        
        // 重置到第一页
        currentPage.value = 1
      } catch (err) {
        error.value = '搜索出错，请稍后重试'
        console.error('搜索错误:', err)
      } finally {
        loading.value = false
      }
    }
    
    // 计算总结果数
    const totalResults = computed(() => allResults.value.length)
    
    // 计算总页数
    const totalPages = computed(() => {
      return Math.ceil(totalResults.value / itemsPerPage)
    })
    
    // 计算当前页显示的结果
    const paginatedResults = computed(() => {
      const startIndex = (currentPage.value - 1) * itemsPerPage
      const endIndex = startIndex + itemsPerPage
      return allResults.value.slice(startIndex, endIndex)
    })
    
    // 计算可见的页码（最多显示9个页码）
    const visiblePages = computed(() => {
      const pages = []
      const total = totalPages.value
      let startPage = Math.max(1, currentPage.value - 4)
      let endPage = Math.min(total, startPage + 8)
      
      if (endPage - startPage < 8) {
        startPage = Math.max(1, endPage - 8)
      }
      
      for (let i = startPage; i <= endPage; i++) {
        pages.push(i)
      }
      
      return pages
    })
    
    // 跳转到指定页
    const goToPage = (page) => {
      if (page >= 1 && page <= totalPages.value) {
        currentPage.value = page
        // 滚动到页面顶部
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    }
    
    // 播放项目
    const playItem = (item) => {
      if (item && item.id) {
        router.push({
          path: `/play/${item.id}`,
          query: { type: item.is_series || item.type === 'series' ? 'series' : 'movie' }
        })
      }
    }

    // 跳转到详情页
    const goToDetail = (item) => {
      router.push({
        path: `/detail/${item.id}`,
        query: { type: item.is_series || item.type === 'series' ? 'series' : 'movie' }
      })
    }
    
    // 获取安全的图片URL
    const getSafeImageUrl = (item) => {
      // 使用安全的seed格式，避免URL问题
      const id = item.id || item.title;
      const safeId = typeof id === 'string' ? id.replace(/[^a-zA-Z0-9]/g, '') : String(id || Math.random());
      return `https://picsum.photos/seed/${safeId}/400/600`
    }
    
    // 处理图片加载错误
    const handleImageError = (event) => {
      event.target.src = 'https://picsum.photos/seed/default/400/600'
      event.target.classList.add('image-error')
    }
    
    // 再次搜索
    const searchAgain = () => {
      fetchSearchResults()
    }
    
    // 监听搜索查询变化
    onMounted(() => {
      fetchSearchResults()
    })
    
    return {
      searchQuery,
      loading,
      error,
      allResults,
      currentPage,
      totalResults,
      totalPages,
      paginatedResults,
      visiblePages,
      goToPage,
      playItem,
      goToDetail,
      getSafeImageUrl,
      handleImageError,
      searchAgain
    }
  }
}
</script>

<style scoped>
.search-results-view {
  min-height: 100vh;
  background-color: var(--secondary-color);
  color: var(--text-color);
  padding: 2rem;
}

.back-btn {
  background-color: rgba(0, 0, 0, 0.5);
  color: var(--text-color);
  border: 1px solid var(--text-secondary);
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 1rem;
  margin-bottom: 2rem;
  transition: all 0.3s ease;
}

.back-btn:hover {
  background-color: rgba(0, 0, 0, 0.8);
  border-color: var(--primary-color);
  transform: translateX(-2px);
}

.loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 60vh;
}

.loading-spinner {
  width: 50px;
  height: 50px;
  border: 5px solid rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  border-top-color: var(--primary-color);
  animation: spin 1s ease-in-out infinite;
  margin-bottom: 1rem;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.error {
  text-align: center;
  padding: 3rem;
  color: var(--text-secondary);
}

.retry-btn {
  background-color: var(--primary-color);
  color: var(--text-color);
  border: none;
  padding: 0.75rem 1.5rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 1rem;
  margin-top: 1rem;
  transition: background-color 0.3s ease;
}

.retry-btn:hover {
  background-color: #f40612;
}

.results-container {
  max-width: 1200px;
  margin: 0 auto;
}

.search-title {
  font-size: 2rem;
  margin-bottom: 1.5rem;
  font-weight: bold;
}

.result-count {
  font-size: 1.2rem;
  font-weight: normal;
  color: var(--text-secondary);
  margin-left: 0.5rem;
}

.no-results {
  text-align: center;
  padding: 4rem 2rem;
  color: var(--text-secondary);
}

.suggestion {
  margin-top: 1rem;
  font-size: 0.9rem;
}

.results-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 2rem;
  margin-bottom: 3rem;
}

.result-item {
  background-color: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
  display: flex;
  flex-direction: column;
}

.result-item:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 24px rgba(229, 9, 20, 0.2);
  background-color: rgba(255, 255, 255, 0.08);
}

.result-image-container {
  position: relative;
  padding-top: 150%; /* 2:3 宽高比 */
  overflow: hidden;
  cursor: pointer;
}

.result-image {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

/* 播放按钮覆盖层 */
.result-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s;
}

.result-image-container:hover .result-overlay {
  opacity: 1;
}

.play-btn {
  background-color: #e50914;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 4px;
  font-size: 14px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  gap: 8px;
}

.play-btn:hover {
  background-color: #f40612;
  transform: scale(1.05);
}

.result-item:hover .result-image {
  transform: scale(1.05);
}

.image-error {
  filter: grayscale(50%);
}

.result-info {
  padding: 1rem;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.result-title {
  font-size: 1.2rem;
  margin-bottom: 0.5rem;
  font-weight: bold;
  line-height: 1.3;
}

.result-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
  font-size: 0.9rem;
  color: var(--text-secondary);
  margin-top: auto;
}

.rating {
  color: #ffd700;
  font-weight: 500;
}

.content-type {
  background-color: var(--primary-color);
  color: var(--text-color);
  padding: 0.1rem 0.5rem;
  border-radius: 3px;
  font-size: 0.8rem;
  font-weight: 500;
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  margin-top: 2rem;
}

.page-btn {
  background-color: rgba(255, 255, 255, 0.1);
  color: var(--text-color);
  border: 1px solid var(--text-secondary);
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9rem;
  transition: all 0.3s ease;
  min-width: 40px;
}

.page-btn:hover:not(:disabled) {
  background-color: var(--primary-color);
  border-color: var(--primary-color);
}

.page-btn.active {
  background-color: var(--primary-color);
  border-color: var(--primary-color);
}

.page-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.page-numbers {
  display: flex;
  gap: 0.5rem;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .search-results-view {
    padding: 1rem;
  }
  
  .search-title {
    font-size: 1.5rem;
  }
  
  .results-grid {
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: 1rem;
  }
  
  .result-title {
    font-size: 1rem;
  }
  
  .pagination {
    flex-wrap: wrap;
  }
  
  .page-numbers {
    display: none;
  }
}
</style>