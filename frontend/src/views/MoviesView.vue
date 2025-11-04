<template>
  <div class="movies-view">
    <h1>电影</h1>
    <!-- 加载状态 - 仅在请求超过500ms时显示 -->
    <div v-if="showLoading" class="loading">
      <div class="loading-spinner"></div>
      <p>正在加载电影列表...</p>
    </div>
    <div v-else-if="error" class="error">
      <p>{{ error }}</p>
      <button @click="fetchMovies" class="retry-btn">重试</button>
    </div>
    <div v-else class="movies-grid">
      <div 
        v-for="movie in movies" 
        :key="movie.id" 
        class="movie-card"
      >
        <div class="movie-poster-container" @click="goToDetail(movie.id, 'movie')">
          <img 
            :src="movie.poster_path || movie.poster_url || movie.posterUrl || `https://picsum.photos/seed/${movie.id}movie/400/600`" 
            :alt="movie.title" 
            class="movie-poster"
          >
          <div class="movie-overlay">
            <button class="play-btn" @click.stop="playMovie(movie)">▶ 播放</button>
            <button class="info-btn">ℹ️ 详情</button>
            <button class="add-btn" @click.stop="addToMyList(movie)">+ 我的列表</button>
          </div>
        </div>
        <div class="movie-info">
          <h3>{{ movie.title }}</h3>
          <div class="movie-meta">
            <span v-if="movie.year || movie.release_year || movie.releaseYear">{{ movie.year || movie.release_year || movie.releaseYear }}</span>
            <span v-if="movie.rating">⭐ {{ movie.rating }}</span>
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
  name: 'MoviesView',
  setup() {
    const router = useRouter()
    const movies = ref([])
    const loading = ref(false)
    const showLoading = ref(false)
    const error = ref(null)

    // 计算用户是否已登录
    const isAuthenticated = computed(() => {
      return !!localStorage.getItem('authToken')
    })

    // 跳转到详情页
    const goToDetail = (id, type) => {
      router.push(`/detail/${id}?type=${type}`)
    }

    // 播放电影
    const playMovie = (movie) => {
      if (movie && movie.id) {
        router.push({
          path: `/play/${movie.id}`,
          query: { type: 'movie' }
        })
      }
    }

    // 添加到我的列表
    const addToMyList = async (movie) => {
      if (!isAuthenticated.value) {
        router.push('/login')
        return
      }

      try {
        await netflixAPI.addToMyList(movie.id)
        alert('已添加到我的列表!')
      } catch (err) {
        console.error('添加到我的列表错误:', err)
        alert(err.response?.data?.message || '添加失败，请重试')
      }
    }

    // 格式化电影数据，添加默认图片URL
    const formatMovieData = (movie) => ({
      ...movie,
      id: movie.id || movie._id,
      title: movie.title || movie.name || '未知标题',
      description: movie.description || movie.overview || '暂无描述',
      rating: movie.rating || 'N/A',
      releaseYear: movie.releaseYear || movie.year || movie.release_date,
      posterUrl: movie.posterUrl || movie.poster_url || movie.poster_path || 
                `https://picsum.photos/seed/${movie.id || Math.random()}/400/600`
    })

    // 从API获取电影数据
    const fetchMovies = async () => {
      loading.value = true
      error.value = null
      
      // 延迟显示加载状态，避免页面闪烁
      const loadingTimeout = setTimeout(() => {
        showLoading.value = true
      }, 500) // 只有在请求超过500ms时才显示加载动画
      
      try {
        // 现在api.js直接返回数据
        const data = await netflixAPI.getMovies()
        
        // 确保数据是数组并进行格式化
        if (Array.isArray(data)) {
          movies.value = data.map(formatMovieData)
        } else if (data && data.movies) {
          // 处理可能的不同数据格式
          movies.value = data.movies.map(formatMovieData)
        } else if (data && data.data) {
          // 兼容其他可能的响应格式
          movies.value = Array.isArray(data.data) ? 
            data.data.map(formatMovieData) : []
        } else {
          console.warn('电影数据格式不正确，使用空数组')
          movies.value = []
        }
        
        console.log('成功获取电影数据:', movies.value)
      } catch (err) {
        console.error('获取电影数据错误:', err)
        // 提供更详细的错误信息
        const errorMsg = err.response?.data?.message || 
                         err.message || 
                         '获取电影数据失败，请稍后重试'
        error.value = errorMsg
        
        // API调用失败时，保持movies数组为空，仅显示错误信息
        movies.value = []
      } finally {
        // 清除超时并重置加载状态
        clearTimeout(loadingTimeout)
        loading.value = false
        showLoading.value = false
      }
    }

    onMounted(() => {
      fetchMovies()
    })

    return {
      movies,
      loading,
      showLoading,
      error,
      isAuthenticated,
      goToDetail,
      addToMyList,
      fetchMovies
    }
  }
}
</script>

<style scoped>
.movies-view {
  padding: 2rem;
  min-height: 100vh;
  background-color: #000;
  color: #fff;
}

.movies-view h1 {
  font-size: 2rem;
  margin-bottom: 2rem;
}

.movies-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 2rem;
}

.movie-card {
  background: #111;
  border-radius: 8px;
  overflow: hidden;
  transition: transform 0.3s;
}

.movie-card:hover {
  transform: translateY(-5px);
}

.movie-poster-container {
  position: relative;
  overflow: hidden;
  cursor: pointer;
}

.movie-poster {
  width: 100%;
  height: auto;
  transition: transform 0.5s;
}

.movie-poster-container:hover .movie-poster {
  transform: scale(1.1);
}

.movie-overlay {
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

.movie-poster-container:hover .movie-overlay {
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

.movie-info {
  padding: 1rem;
}

.movie-info h3 {
  margin: 0 0 0.5rem 0;
  font-size: 1.2rem;
}

.movie-meta {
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