<template>
  <div class="series-view">
    <h1>剧集</h1>
    <!-- 加载状态 - 仅在请求超过500ms时显示 -->
    <div v-if="showLoading" class="loading">
      <div class="loading-spinner"></div>
      <p>正在加载剧集列表...</p>
    </div>
    <div v-else-if="error" class="error">
      <p>{{ error }}</p>
      <button @click="fetchSeries" class="retry-btn">重试</button>
    </div>
    <div v-else class="series-grid">
      <div v-for="series in seriesList" :key="series.id" class="series-card">
        <div class="series-poster-container" @click="goToDetail(series.id, 'series')">
          <img 
            :src="series.poster_path || series.poster_url || series.posterUrl || `https://picsum.photos/seed/${series.id}series/400/600`" 
            :alt="series.title" 
            class="series-poster"
          >
          <div class="series-overlay">
            <button class="play-btn" @click.stop="playItem(series)">▶ 播放</button>
            <button class="info-btn">ℹ️ 详情</button>
            <button class="add-btn" @click.stop="addToMyList(series)">+ 我的列表</button>
          </div>
        </div>
        <div class="series-info">
          <h3>{{ series.title }}</h3>
          <div class="series-meta">
            <span v-if="series.year || series.release_year || series.releaseYear">{{ series.year || series.release_year || series.releaseYear }}</span>
            <span v-if="series.rating">⭐ {{ series.rating }}</span>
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
  name: 'SeriesView',
  setup() {
    const router = useRouter()
    const seriesList = ref([])
    const loading = ref(false)
    const showLoading = ref(false)
    const error = ref(null)

    // 计算用户是否已登录
    const isAuthenticated = computed(() => {
      return !!localStorage.getItem('authToken')
    })

    // 格式化剧集数据，添加默认图片URL
    const formatSeriesData = (seriesItem) => ({
      ...seriesItem,
      id: seriesItem.id || seriesItem._id,
      title: seriesItem.title || seriesItem.name || '未知标题',
      description: seriesItem.description || seriesItem.overview || '暂无描述',
      rating: seriesItem.rating || 'N/A',
      releaseYear: seriesItem.releaseYear || seriesItem.year || seriesItem.first_air_date,
      seasons: seriesItem.seasons || 0,
      posterUrl: seriesItem.posterUrl || seriesItem.poster_url || seriesItem.poster_path || 
                `https://picsum.photos/seed/${seriesItem.id || Math.random()}/400/600`
    })

    // 跳转到详情页
    const goToDetail = (id, type) => {
      router.push(`/detail/${id}?type=${type}`)
    }

    // 播放剧集
    const playItem = (series) => {
      if (series && series.id) {
        router.push({
          path: `/play/${series.id}`,
          query: { type: 'series' }
        })
      }
    }

    // 添加到我的列表
    const addToMyList = async (series) => {
      if (!isAuthenticated.value) {
        router.push('/login')
        return
      }

      try {
        await netflixAPI.addToMyList(series.id)
        alert('已添加到我的列表!')
      } catch (err) {
        console.error('添加到我的列表错误:', err)
        alert(err.response?.data?.message || '添加失败，请重试')
      }
    }

    // 从API获取剧集数据
    const fetchSeries = async () => {
      loading.value = true
      error.value = null
      
      // 延迟显示加载状态，避免页面闪烁
      const loadingTimeout = setTimeout(() => {
        showLoading.value = true
      }, 500) // 只有在请求超过500ms时才显示加载动画
      
      try {
        // 现在api.js直接返回数据
        const data = await netflixAPI.getSeries()
        
        // 确保数据是数组并进行格式化
        if (Array.isArray(data)) {
          seriesList.value = data.map(formatSeriesData)
        } else if (data && data.series) {
          // 处理可能的不同数据格式
          seriesList.value = data.series.map(formatSeriesData)
        } else if (data && data.data) {
          // 兼容旧的响应格式
          seriesList.value = Array.isArray(data.data) ? 
            data.data.map(formatSeriesData) : []
        } else {
          console.warn('剧集数据格式不正确，使用空数组')
          seriesList.value = []
        }
        
        console.log('成功获取剧集数据:', seriesList.value)
      } catch (err) {
        // 提供更详细的错误信息
        const errorMsg = err.response?.data?.message || 
                         err.message || 
                         '获取剧集数据失败，请稍后重试'
        error.value = errorMsg
        console.error('获取剧集数据错误:', err)
        
        // API调用失败时，保持seriesList数组为空，仅显示错误信息
        seriesList.value = []
      } finally {
        // 清除超时并重置加载状态
        clearTimeout(loadingTimeout)
        loading.value = false
        showLoading.value = false
      }
    }

    onMounted(() => {
      fetchSeries()
    })

    return {
      seriesList,
      loading,
      showLoading,
      error,
      isAuthenticated,
      goToDetail,
      addToMyList,
      fetchSeries,
      playItem
    }
  }
}
</script>

<style scoped>
.series-view {
  padding: 2rem;
  min-height: 100vh;
  background-color: #000;
  color: #fff;
}

.series-view h1 {
  font-size: 2rem;
  margin-bottom: 2rem;
}

.series-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 2rem;
}

.series-card {
  background: #111;
  border-radius: 8px;
  overflow: hidden;
  transition: transform 0.3s;
}

.series-card:hover {
  transform: translateY(-5px);
}

.series-poster-container {
  position: relative;
  overflow: hidden;
  cursor: pointer;
}

.series-poster {
  width: 100%;
  height: auto;
  transition: transform 0.5s;
}

.series-poster-container:hover .series-poster {
  transform: scale(1.1);
}

.series-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  opacity: 0;
  transition: opacity 0.3s;
  gap: 10px;
}

.series-poster-container:hover .series-overlay {
  opacity: 1;
}

.play-btn,
.info-btn,
.add-btn {
  background: #fff;
  color: #000;
  border: none;
  padding: 0.8rem 1.5rem;
  border-radius: 4px;
  cursor: pointer;
  font-weight: bold;
  width: 80%;
  transition: background 0.3s;
}

.play-btn:hover {
  background: #e50914;
  color: #fff;
}

.info-btn {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  border: 1px solid #fff;
}

.info-btn:hover {
  background: #fff;
  color: #000;
}

.add-btn {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  border: 1px solid #fff;
}

.add-btn:hover {
  background: #fff;
  color: #000;
}

.series-info {
  padding: 1rem;
}

.series-info h3 {
  margin: 0 0 0.5rem 0;
  font-size: 1.2rem;
}

.series-meta {
  display: flex;
  gap: 1rem;
  color: #b3b3b3;
  font-size: 0.9rem;
}

.loading,
.error {
  text-align: center;
  padding: 5rem 1rem;
  color: #b3b3b3;
}

.loading p,
.error p {
  font-size: 1.5rem;
  margin-bottom: 2rem;
}

.error button {
  background: #e50914;
  color: #fff;
  border: none;
  padding: 1rem 2rem;
  border-radius: 4px;
  cursor: pointer;
  font-weight: bold;
  transition: background 0.3s;
}

.error button:hover {
  background: #f40612;
}
</style>