<template>
  <div class="movie-row">
    <h2 class="row-title">{{ title }}</h2>
    <div class="row-container">
      <div class="movies-container">
        <div 
          v-for="movie in moviesWithSafeImages" 
          :key="movie.id || movie.title"
          class="movie-item"
          @click="goToDetail(movie.id)"
        >
          <!-- 使用安全的图片URL -->
          <img 
            :src="movie.safeImageUrl" 
            :alt="movie.title || '电影海报'" 
            class="movie-poster"
            @error="handleImageError($event)"
          >
          <div class="movie-info">
            <span class="movie-title">{{ movie.title || '未知标题' }}</span>
            <span v-if="movie.rating" class="movie-rating">★ {{ movie.rating }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';

// 接收props
const props = defineProps({
  title: {
    type: String,
    required: true
  },
  movies: {
    type: Array,
    required: true
  }
});

const router = useRouter();

// 生成安全的图片URL函数
function getSafeImageUrl(id, type = 'poster') {
  // 使用安全的seed格式，避免URL问题
  const safeId = typeof id === 'string' ? id.replace(/[^a-zA-Z0-9]/g, '') : String(id || Math.random());
  const baseUrl = 'https://picsum.photos';
  if (type === 'backdrop') {
    return `${baseUrl}/seed/${safeId}backdrop/400/180`;
  }
  return `${baseUrl}/seed/${safeId}poster/200/300`;
}

// 计算属性：为每部电影提供安全的图片URL
const moviesWithSafeImages = computed(() => {
  return props.movies.map(movie => ({
    ...movie,
    // 优先使用电影对象中的图片URL，如果没有则生成新的
    safeImageUrl: movie.posterUrl || movie.imageUrl || movie.poster_path || getSafeImageUrl(movie.id || Math.floor(Math.random() * 1000))
  }));
});

// 导航到电影详情页
function goToDetail(id) {
  if (id) {
    router.push({ name: 'detail', params: { id } });
  }
}

// 处理图片加载错误
function handleImageError(event) {
  // 使用完全不同的占位图片
  event.target.src = 'https://picsum.photos/seed/default/200/300';
  // 可以选择添加错误样式
  event.target.classList.add('image-error');
}
</script>

<style scoped>
.movie-row {
  margin-bottom: 2rem;
}

.movie-row h2 {
  font-size: 1.5rem;
  margin-bottom: 1rem;
  font-weight: bold;
  position: relative;
  z-index: 30;
}

.row-container {
  position: relative;
  overflow-x: hidden;
}

.movies-container {
  display: flex;
  gap: 1rem;
  transform: translateX(0);
  transition: transform 0.3s;
  padding-bottom: 1.5rem;
  padding-top: 0.5rem;
  padding-left: 1rem; /* 增加左侧内边距，避免第一个电影靠近边缘 */
}

.movies-container:hover {
  transform: translateX(-5px);
}

.movie-item {
  flex: 0 0 auto;
  width: 180px; /* 稍微减小卡片宽度 */
  cursor: pointer;
  transition: transform 0.3s, box-shadow 0.3s;
  position: relative;
  z-index: 20;
  border-radius: 4px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.movie-item img {
  width: 100%;
  height: auto;
  display: block;
  transition: filter 0.3s;
  border-radius: 4px 4px 0 0;
}

.movie-info {
  background-color: rgba(0, 0, 0, 0.9);
  padding: 0.8rem 0.6rem 0.6rem;
  color: white;
  opacity: 1; /* 始终显示 */
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  border-radius: 0 0 4px 4px;
}

.movie-item:hover {
  transform: scale(1.1); /* 减小缩放比例，避免文字溢出 */
  z-index: 30;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.8); /* 添加阴影效果 */
}

.movie-title {
  display: block;
  font-size: 0.85rem;
  margin-bottom: 0.25rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: normal;
}

.movie-rating {
  display: inline-block;
  background-color: rgba(229, 9, 20, 0.9);
  color: white;
  font-size: 0.75rem;
  padding: 0.1rem 0.3rem;
  border-radius: 4px;
  font-weight: normal;
  min-width: 40px;
  text-align: center;
}

/* 添加滚动条样式 */
.row-container::-webkit-scrollbar {
  height: 6px;
}

.row-container::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.1);
}

.row-container::-webkit-scrollbar-thumb {
  background: rgba(109, 109, 110, 0.5);
  border-radius: 3px;
}

.row-container::-webkit-scrollbar-thumb:hover {
  background: rgba(109, 109, 110, 0.8);
}
</style>