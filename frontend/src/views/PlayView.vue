<template>
  <div class="play-view">
    <!-- 返回按钮 -->
    <button @click="$router.back()" class="back-btn">← 返回</button>
    
    <!-- 加载状态 -->
    <div v-if="loading" class="loading-overlay">
      <div class="loading-spinner"></div>
      <p>正在加载视频...</p>
    </div>
    
    <!-- 播放器区域 -->
    <div class="player-container">
      <div class="video-player">
        <!-- 视频播放器 -->
        <video 
          ref="videoPlayer" 
          :src="videoUrl" 
          controls 
          autoplay 
          class="video-element"
          @error="handleVideoError"
        >
          您的浏览器不支持HTML5视频播放。
        </video>
        
        <!-- 错误提示 -->
        <div v-if="videoError" class="video-error">
          <p>{{ videoError }}</p>
          <button @click="reloadVideo" class="retry-btn">重试</button>
        </div>
      </div>
      
      <!-- 视频信息 -->
      <div class="video-info">
        <h1>{{ item?.title || '视频播放' }}</h1>
        <div class="meta">
          <span class="rating" v-if="item?.rating">⭐ {{ item.rating }}</span>
          <span class="release-year" v-if="item?.releaseYear || item?.year">{{ item.releaseYear || item.year }}</span>
          <span class="type" v-if="item?.type">{{ item.type === 'series' ? '剧集' : '电影' }}</span>
        </div>
        <p class="description" v-if="item?.description || item?.overview">{{ item.description || item.overview }}</p>
      </div>
    </div>
    
    <!-- 相关推荐 -->
    <div v-if="relatedItems.length > 0" class="related-content">
      <h2>相关推荐</h2>
      <div class="related-grid">
        <div 
          v-for="related in relatedItems" 
          :key="related.id" 
          class="related-item"
          @click="playRelated(related)"
        >
          <img 
            :src="related.posterUrl || related.poster_path || `https://picsum.photos/seed/${related.id}/200/300`" 
            :alt="related.title" 
            class="related-poster"
          >
          <span class="related-title">{{ related.title }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { netflixAPI } from '../api/api.js'

const route = useRoute()
const router = useRouter()
const videoPlayer = ref(null)
const loading = ref(true)
const item = ref(null)
const relatedItems = ref([])
const videoUrl = ref('')
const videoError = ref('')

// 获取内容ID和类型
const contentId = ref(route.params.id)
const contentType = ref(route.query.type || 'movie')

// 监听路由参数变化
watch(() => route.params, (newParams) => {
  contentId.value = newParams.id
  contentType.value = route.query.type || 'movie'
  fetchContentAndVideo()
}, { immediate: false })

// 获取内容详情和视频URL
const fetchContentAndVideo = async () => {
  if (!contentId.value) return
  
  loading.value = true
  videoError.value = ''
  
  try {
    // 获取内容详情
    const contentData = await netflixAPI.getContentDetail(contentId.value, contentType.value)
    item.value = contentData
    
    // 使用从API获取的真实视频URL（腾讯COS/CDN存储）
    if (contentData.video_url) {
      videoUrl.value = contentData.video_url
    } else {
      // 如果数据库中没有视频URL，使用备用URL
      console.warn('未找到视频URL，使用备用URL')
      videoUrl.value = contentType.value === 'movie' 
        ? 'https://sample-videos.com/video321/mp4/720/big_buck_bunny_720p_1mb.mp4' 
        : 'https://sample-videos.com/video321/mp4/720/sintel_720p_1mb.mp4'
    }
    
    // 模拟相关推荐
    relatedItems.value = []
  } catch (error) {
    console.error('获取视频内容失败:', error)
    videoError.value = '无法加载视频内容，请稍后重试'
  } finally {
    loading.value = false
  }
}

// 处理视频错误
const handleVideoError = (event) => {
  console.error('视频播放错误:', event.target.error)
  videoError.value = '视频播放出错，请尝试刷新页面或选择其他内容'
  loading.value = false
}

// 重新加载视频
const reloadVideo = () => {
  fetchContentAndVideo()
}

// 播放相关视频
const playRelated = (relatedItem) => {
  // 跳转到相关视频的播放页面
  router.push({
    path: `/play/${relatedItem.id}`,
    query: { type: relatedItem.type || (relatedItem.is_series ? 'series' : 'movie') }
  })
}

// 组件挂载时获取数据
onMounted(() => {
  fetchContentAndVideo()
})
</script>

<style scoped>
.play-view {
  background-color: #000;
  min-height: 100vh;
  color: #fff;
  padding-top: 4rem;
}

.back-btn {
  position: fixed;
  top: 5rem;
  left: 2rem;
  z-index: 100;
  background-color: rgba(0, 0, 0, 0.7);
  color: #fff;
  border: none;
  border-radius: 4px;
  padding: 0.5rem 1rem;
  cursor: pointer;
  font-size: 1rem;
  transition: all 0.3s;
}

.back-btn:hover {
  background-color: rgba(255, 255, 255, 0.2);
}

.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.9);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  z-index: 999;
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

.player-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

.video-player {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background-color: #000;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 0 20px rgba(0, 0, 0, 0.5);
}

.video-element {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.video-error {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.8);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 2rem;
  text-align: center;
}

.retry-btn {
  margin-top: 1rem;
  background-color: #e50914;
  color: #fff;
  border: none;
  border-radius: 4px;
  padding: 0.8rem 1.5rem;
  font-weight: bold;
  cursor: pointer;
  transition: background-color 0.3s;
}

.retry-btn:hover {
  background-color: #f40612;
}

.video-info {
  margin-top: 2rem;
}

.video-info h1 {
  font-size: 2.5rem;
  margin-bottom: 1rem;
}

.meta {
  display: flex;
  gap: 1rem;
  margin-bottom: 1.5rem;
  font-size: 1.1rem;
  color: #b3b3b3;
}

.description {
  font-size: 1.2rem;
  line-height: 1.6;
  max-width: 800px;
  color: #e0e0e0;
}

.related-content {
  max-width: 1200px;
  margin: 3rem auto 2rem;
  padding: 0 2rem;
}

.related-content h2 {
  font-size: 1.8rem;
  margin-bottom: 1.5rem;
}

.related-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 1.5rem;
}

.related-item {
  cursor: pointer;
  transition: transform 0.3s;
}

.related-item:hover {
  transform: translateY(-5px);
}

.related-poster {
  width: 100%;
  border-radius: 8px;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.5);
  aspect-ratio: 2 / 3;
  object-fit: cover;
}

.related-title {
  display: block;
  margin-top: 0.5rem;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .player-container {
    padding: 1rem;
  }
  
  .video-info h1 {
    font-size: 2rem;
  }
  
  .related-grid {
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 1rem;
  }
}

@media (max-width: 480px) {
  .back-btn {
    top: 4.5rem;
    left: 1rem;
  }
  
  .video-info h1 {
    font-size: 1.8rem;
  }
  
  .description {
    font-size: 1rem;
  }
}
</style>