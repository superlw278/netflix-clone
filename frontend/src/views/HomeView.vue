<template>
  <div class="home">
    <!-- 加载状态 - 仅在请求超过500ms时显示 -->
    <div v-if="showLoading" class="loading">
      <div class="loading-spinner"></div>
      <p>正在加载内容...</p>
    </div>
    
    <template v-else>
      <!-- 滚动横幅区域 -->
      <div v-if="heroMovies.length > 0" class="hero-carousel">
        <div 
          class="hero-slider" 
          :style="{ transform: `translateX(-${currentSlide * 100}%)` }"
        >
          <div 
            v-for="movie in heroMovies" 
            :key="movie.id"
            class="hero-slide"
            :style="{ backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.8)), url(${movie.backdropUrl})` }"
          >
            <div class="hero-content">
              <h1>{{ movie.title || '精选内容' }}</h1>
              <p>{{ movie.description || '探索精彩电影和剧集' }}</p>
              <div class="hero-buttons">
                <button class="play-btn" @click="playMovie(heroMovies[currentSlide])">▶️ 播放</button>
                <button class="info-btn" @click="showMovieInfo(heroMovies[currentSlide])">ℹ️ 更多信息</button>
              </div>
              <div class="hero-meta">
                <span class="rating">⭐ {{ movie.rating || 'N/A' }}</span>
                <span class="release-year">{{ movie.releaseYear || 'N/A' }}</span>
                <span class="type">{{ movie.is_series ? '剧集' : '电影' }}</span>
                <span class="views">{{ movie.views || '0' }} 次观看</span>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 横幅导航按钮 -->
        <button class="carousel-btn prev" @click="prevSlide">&lt;</button>
        <button class="carousel-btn next" @click="nextSlide">&gt;</button>
        
        <!-- 横幅指示器 -->
        <div class="carousel-indicators">
          <button 
            v-for="(movie, index) in heroMovies" 
            :key="movie.id"
            class="indicator" 
            :class="{ active: index === currentSlide }"
            @click="goToSlide(index)"
          ></button>
        </div>
      </div>

      <!-- 电影行 -->
      <div class="movie-rows">
        <MovieRow title="热门电影" :movies="trendingMovies" />
        <MovieRow title="推荐电影" :movies="recommendedMovies" />
        <MovieRow title="热门剧集" :movies="trendingSeries" />
      </div>
    </template>
  </div>
</template>

<script>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import MovieRow from '../components/MovieRow.vue'
import { netflixAPI } from '../api/api.js'

export default {
  name: 'HomeView',
  components: {
    MovieRow
  },
  setup() {
    const router = useRouter() // 初始化Vue Router实例
    const heroMovies = ref([]) // 多个横幅电影
    const currentSlide = ref(0) // 当前显示的横幅索引
    const trendingMovies = ref([])
    const recommendedMovies = ref([])
    const trendingSeries = ref([])
    const loading = ref(true)
    const showLoading = ref(false) // 仅在请求超过500ms时显示
    const error = ref(null)
    let loadingTimer = null
    let slideInterval = null // 自动滚动定时器

    // 在前端生成图片URL，不依赖后端
    function getPosterUrl(id) {
      // 使用更简单的seed格式，避免URL过长或特殊字符问题
      const safeId = typeof id === 'string' ? id.replace(/[^a-zA-Z0-9]/g, '') : String(id || Math.random());
      return `https://picsum.photos/seed/${safeId}poster/400/600`
    }

    function getBackdropUrl(id) {
      const safeId = typeof id === 'string' ? id.replace(/[^a-zA-Z0-9]/g, '') : String(id || Math.random());
      return `https://picsum.photos/seed/${safeId}backdrop/1920/1080`
    }
    
    // 根据评分排序内容
    function sortByPopularity(movies) {
      return [...movies].sort((a, b) => {
        // 按评分降序排序
        const ratingA = parseFloat(a.rating || 0)
        const ratingB = parseFloat(b.rating || 0)
        return ratingB - ratingA
      })
    }
    
    // 不再需要模拟观看次数，直接使用评分排序

    // 为电影数据添加图片URL
    function addImagesToMovies(movies) {
      return movies.map(movie => ({
        ...movie,
        posterUrl: getPosterUrl(movie.id),
        backdropUrl: getBackdropUrl(movie.id),
        // 添加所有可能需要的图片字段以确保兼容性
        imageUrl: getPosterUrl(movie.id),
        poster_path: getPosterUrl(movie.id),
        backdrop_path: getBackdropUrl(movie.id)
      }))
    }
    
    // 下一个横幅
    function nextSlide() {
      currentSlide.value = (currentSlide.value + 1) % heroMovies.value.length
      resetSlideTimer()
    }
    
    // 上一个横幅
    function prevSlide() {
      currentSlide.value = (currentSlide.value - 1 + heroMovies.value.length) % heroMovies.value.length
      resetSlideTimer()
    }
    
    // 跳转到指定横幅
    function goToSlide(index) {
      currentSlide.value = index
      resetSlideTimer()
    }
    
    // 重置自动滚动计时器
    function resetSlideTimer() {
      if (slideInterval) {
        clearInterval(slideInterval)
      }
      slideInterval = setInterval(nextSlide, 8000) // 每8秒自动切换
    }
    
    // 开始自动滚动
    function startSlideTimer() {
      resetSlideTimer()
    }
    
    // 停止自动滚动
    function stopSlideTimer() {
      if (slideInterval) {
        clearInterval(slideInterval)
        slideInterval = null
      }
    }
    
    // 播放电影
    function playMovie(movie) {
      if (movie && movie.id) {
        console.log('播放电影:', movie.title)
        // 跳转到播放页面
        router.push({
          path: `/play/${movie.id}`,
          query: { type: movie.is_series ? 'series' : 'movie' }
        })
      }
    }
    
    // 显示电影信息 - 跳转到详情页面
    function showMovieInfo(movie) {
      if (movie && movie.id) {
        console.log('跳转到详情页:', movie.title)
        // 跳转到详情页面，与MoviesView组件中使用的路由保持一致
        router.push(`/detail/${movie.id}?type=${movie.is_series ? 'series' : 'movie'}`)
      }
    }

    // 使用API获取数据
    onMounted(async () => {
      loading.value = true
      
      // 设置计时器，只有在500ms后仍在加载时才显示加载状态
      loadingTimer = setTimeout(() => {
        if (loading.value) {
          showLoading.value = true
        }
      }, 500)
      
      try {
        console.log('正在从API获取首页数据...')
        // 调用API获取首页数据
        const response = await netflixAPI.getHomeData()
        console.log('API响应:', response)
        
        // 检查响应数据结构
        if (!response || typeof response !== 'object') {
          throw new Error('API返回的数据结构无效')
        }
        
        // 处理电影数据，添加必要的图片URL
        if (response.trendingMovies && Array.isArray(response.trendingMovies) && response.trendingMovies.length > 0) {
          trendingMovies.value = addImagesToMovies(response.trendingMovies)
        } else {
          // 如果没有数据，使用一些占位符电影确保UI能正常显示
          trendingMovies.value = addImagesToMovies([
            { id: 1001, title: '热门电影 1', rating: '8.5', releaseYear: '2023', description: '精彩的电影内容', is_movie: true },
            { id: 1002, title: '热门电影 2', rating: '7.8', releaseYear: '2023', description: '热门推荐电影', is_movie: true },
            { id: 1003, title: '热门电影 3', rating: '9.1', releaseYear: '2023', description: '高评分电影', is_movie: true },
            { id: 1004, title: '热门电影 4', rating: '8.7', releaseYear: '2023', description: '年度必看电影', is_movie: true },
            { id: 1005, title: '热门电影 5', rating: '9.0', releaseYear: '2023', description: '获奖佳片', is_movie: true }
          ])
          console.warn('未获取到热门电影数据，使用占位符内容')
        }
        
        if (response.trendingSeries && Array.isArray(response.trendingSeries) && response.trendingSeries.length > 0) {
          trendingSeries.value = addImagesToMovies(response.trendingSeries)
        } else {
          // 如果没有数据，使用一些占位符剧集确保UI能正常显示
          trendingSeries.value = addImagesToMovies([
            { id: 2001, title: '热门剧集 1', rating: '9.3', releaseYear: '2023', description: '精彩的剧集内容', is_series: true },
            { id: 2002, title: '热门剧集 2', rating: '8.7', releaseYear: '2023', description: '热门推荐剧集', is_series: true },
            { id: 2003, title: '热门剧集 3', rating: '8.9', releaseYear: '2023', description: '高评分剧集', is_series: true },
            { id: 2004, title: '热门剧集 4', rating: '9.5', releaseYear: '2023', description: '现象级热门剧集', is_series: true },
            { id: 2005, title: '热门剧集 5', rating: '8.8', releaseYear: '2023', description: '广受好评的新剧', is_series: true }
          ])
          console.warn('未获取到热门剧集数据，使用占位符内容')
        }
        
        // 从热门电影中选取一些作为推荐电影，确保推荐行不会空白
        if (trendingMovies.value.length > 0) {
          // 从热门电影中选取3部作为推荐
          recommendedMovies.value = trendingMovies.value.slice(0, 3).map(movie => ({
            ...movie,
            // 可以添加一个标记表示这是推荐内容
            isRecommended: true
          }))
        } else {
          // 如果热门电影也为空，使用一些占位符推荐电影
          recommendedMovies.value = addImagesToMovies([
            { id: 3001, title: '推荐电影 1', rating: '8.8', releaseYear: '2023', description: '精选推荐电影', is_movie: true },
            { id: 3002, title: '推荐电影 2', rating: '8.3', releaseYear: '2023', description: '编辑推荐', is_movie: true },
            { id: 3003, title: '推荐电影 3', rating: '9.0', releaseYear: '2023', description: '必看佳片', is_movie: true }
          ])
        }
        
        // 创建横幅电影列表 - 合并所有电影和剧集并根据热度排序
        const allContent = [
          ...trendingMovies.value,
          ...trendingSeries.value
        ]
        
        // 直接根据评分排序内容
        const sortedContent = sortByPopularity(allContent)
        
        // 选择前5个最热的内容作为横幅（确保有足够的内容进行滚动）
        heroMovies.value = sortedContent.slice(0, 5)
        
        console.log('横幅电影列表（按热度排序）:', heroMovies.value.map(m => ({ title: m.title, rating: m.rating })))
        
        if (heroMovies.value.length === 0) {
          console.warn('没有可用的电影数据用于横幅')
        }
      } catch (err) {
        console.error('获取或处理数据时出错:', err)
        error.value = '加载数据失败，请刷新页面重试'
        
        // 即使出错也显示电影行区域，避免页面空白
        trendingMovies.value = []
        recommendedMovies.value = []
        trendingSeries.value = []
      } finally {
        // 清除计时器并重置加载状态
        clearTimeout(loadingTimer)
        loading.value = false
        showLoading.value = false
      }
    })
    
    // 监听横幅电影列表变化，当有数据时开始自动滚动
    watch(() => heroMovies.value.length, (newLength) => {
      if (newLength > 0) {
        startSlideTimer()
      }
    })
    
    // 组件卸载时清理计时器
    onUnmounted(() => {
      clearTimeout(loadingTimer)
      stopSlideTimer()
    })

    return {
      heroMovies,
      currentSlide,
      trendingMovies,
      recommendedMovies,
      trendingSeries,
      showLoading,
      prevSlide,
      nextSlide,
      goToSlide,
      playMovie,
      showMovieInfo
    }
  }
}
</script>

<style scoped>
.home {
  margin-top: -4rem;
  background-color: #141414;
  min-height: 100vh;
}

.hero-carousel {
  position: relative;
  height: 70vh; /* 降低横幅高度，使其更协调 */
  overflow: hidden;
  margin-bottom: 2rem;
  box-shadow: 0 10px 50px rgba(0, 0, 0, 0.5); /* 添加阴影效果 */
}

.hero-slider {
  display: flex;
  height: 100%;
  transition: transform 0.5s ease-in-out;
}

.hero-slide {
  flex: 0 0 100%;
  height: 100%;
  background-size: cover;
  background-position: center;
  display: flex;
  align-items: flex-end;
  padding: 2rem;
  position: relative;
  padding-bottom: 5rem;
}

/* 添加渐变遮罩，使横幅到底部的过渡更平滑 */
.hero-slide::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 50%;
  background: linear-gradient(transparent, rgba(0, 0, 0, 0.9));
  pointer-events: none;
}

/* 横幅导航按钮 */
.carousel-btn {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  background-color: rgba(0, 0, 0, 0.5);
  color: white;
  border: none;
  width: 50px;
  height: 50px;
  font-size: 2rem;
  cursor: pointer;
  z-index: 10;
  transition: background-color 0.3s;
}

.carousel-btn:hover {
  background-color: rgba(0, 0, 0, 0.8);
}

.carousel-btn.prev {
  left: 10px;
}

.carousel-btn.next {
  right: 10px;
}

/* 横幅指示器 */
.carousel-indicators {
  position: absolute;
  bottom: 30px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 10px;
  z-index: 10;
}

.indicator {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: none;
  background-color: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  transition: all 0.3s;
}

.indicator.active {
  background-color: white;
  width: 30px;
  border-radius: 6px;
}

/* 横幅元数据 */
.hero-meta {
  display: flex;
  gap: 15px;
  margin-top: 1rem;
  flex-wrap: wrap;
}

.hero-meta span {
  background-color: rgba(0, 0, 0, 0.7);
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 0.9rem;
}

.hero-content {
  max-width: 60%;
  padding-left: 2rem;
}

.hero-content h1 {
  font-size: 3.5rem;
  margin-bottom: 1rem;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.8);
}

.hero-content p {
  font-size: 1.2rem;
  margin-bottom: 1.5rem;
  line-height: 1.6;
  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
  max-height: 120px;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
}

.hero-buttons {
  display: flex;
  gap: 1rem;
}

.play-btn, .info-btn {
  padding: 0.8rem 2rem;
  border: none;
  border-radius: 4px;
  font-weight: bold;
  cursor: pointer;
  transition: background-color 0.3s;
}

.play-btn {
  background-color: var(--text-color);
  color: var(--secondary-color);
}

.play-btn:hover {
  background-color: rgba(255, 255, 255, 0.8);
}

.info-btn {
  background-color: rgba(109, 109, 110, 0.7);
  color: var(--text-color);
}

.info-btn:hover {
  background-color: rgba(109, 109, 110, 0.5);
}

.movie-rows {
  margin-top: 2rem; /* 完全移除重叠，确保标题不与横幅重叠 */
  padding: 0 2rem;
  position: relative;
  z-index: 20; /* 确保在横幅之上 */
}

.loading {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100vh;
  background-color: #000;
  color: #b3b3b3;
}

.loading-spinner {
  width: 50px;
  height: 50px;
  border: 5px solid rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  border-top-color: #e50914;
  animation: spin 1s ease-in-out infinite;
  margin-bottom: 1rem;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.loading p {
  font-size: 1.5rem;
}
</style>