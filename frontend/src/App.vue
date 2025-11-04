<template>
  <div id="app">
    <nav>
      <div class="nav-container">
        <div class="logo">NETFLIX</div>
        <div class="nav-links">
          <router-link to="/">首页</router-link>
          <router-link to="/movies">电影</router-link>
          <router-link to="/series">剧集</router-link>
          <router-link to="/mylist">我的列表</router-link>
        </div>
        <!-- 用户认证区域 -->
        <div class="user-auth">
          <div v-if="isAuthenticated" class="user-profile">
            <span class="user-name">{{ user.username }}</span>
            <button class="logout-btn" @click="handleLogout">退出登录</button>
          </div>
          <div v-else class="auth-buttons">
            <router-link to="/login" class="auth-btn">登录</router-link>
            <router-link to="/register" class="auth-btn register">注册</router-link>
          </div>
        </div>
        <!-- 搜索框 -->
        <div class="search-container">
          <div class="search-box" :class="{ 'expanded': isSearchExpanded }">
            <input 
              type="text" 
              v-model="searchQuery" 
              placeholder="搜索电影、剧集..."
              class="search-input"
              @focus="expandSearch"
              @blur="collapseSearch"
              @keypress.enter="handleEnterKey"
            >
            <button class="search-btn" @click="handleEnterKey">
              🔍
            </button>
          </div>
          <!-- 搜索结果区域 -->
          <div v-if="searchResults.length > 0 && isSearchExpanded" class="search-results">
            <!-- 搜索结果提示 -->
            <div class="search-dropdown-header">
              <span>搜索结果:</span>
            </div>
            
            <div 
              v-for="result in searchResults" 
              :key="result.id || result.title"
              class="search-result-item"
              @click="navigateToDetail(result)"
              @mouseenter="(e) => { e.currentTarget.classList.add('hovered') }"
              @mouseleave="(e) => { e.currentTarget.classList.remove('hovered') }"
            >
              <img 
                :src="getSearchResultImage(result.id || result.title)" 
                :alt="result.title"
                class="search-result-image"
                @error="handleImageError"
              >
              <div class="search-result-info">
                <div class="search-result-title">{{ result.title }}</div>
                <div class="search-result-meta">{{ result.releaseYear || '未知年份' }} • {{ result.rating || '暂无评分' }} • {{ result.is_series || result.type === 'series' ? '剧集' : '电影' }}</div>
              </div>
              <div class="search-result-hover">
                <span>查看详情</span>
              </div>
            </div>
            
            <!-- 查看更多按钮 -->
            <div class="search-dropdown-footer">
              <button 
                class="view-more-btn"
                @click="navigateToSearchResults(searchQuery.value)"
              >
                查看全部结果
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
    <main>
      <router-view />
    </main>
    <footer>
      <div class="footer-content">
        <p>Netflix 克隆版 &copy; 2024</p>
      </div>
    </footer>
  </div>
</template>

<script>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import netflixAPI, { debouncedSearchMovies } from './api/netflixAPI'

export default {
  name: 'App',
  setup() {
    const router = useRouter()
    // 搜索相关状态 - 默认展开搜索框
    const isSearchExpanded = ref(true)
    const searchQuery = ref('')
    const searchResults = ref([])
    
    // 搜索功能使用后端API

    // 计算用户是否已登录
    const isAuthenticated = computed(() => {
      return !!localStorage.getItem('authToken')
    })

    // 获取用户信息 - 安全地处理localStorage数据
    const user = computed(() => {
      try {
        const userStr = localStorage.getItem('user')
        // 确保userStr是字符串且不为空
        if (typeof userStr === 'string' && userStr.trim()) {
          return JSON.parse(userStr)
        }
        return {}
      } catch (error) {
        console.error('解析用户信息失败:', error)
        // 清除可能损坏的数据
        localStorage.removeItem('user')
        return {}
      }
    })

    // 修改搜索框交互逻辑，使其更直观
    const toggleSearch = () => {
      // 点击按钮时切换搜索框宽度，保持始终可见
      if (isSearchExpanded.value) {
        // 如果已经展开且有内容，则清空
        if (searchQuery.value.trim()) {
          searchQuery.value = ''
          searchResults.value = []
        } else {
          // 如果已经展开且无内容，则切换状态
          isSearchExpanded.value = false
        }
      } else {
        // 如果收起，则展开并聚焦
        isSearchExpanded.value = true
        nextTick(() => {
          const searchInput = document.querySelector('.search-input')
          if (searchInput) searchInput.focus()
        })
      }
    }

    const expandSearch = () => {
      isSearchExpanded.value = true
      performSearch()
    }

    // 收起搜索框
  const collapseSearch = () => {
    // 搜索框保持展开状态，但只在有搜索结果时显示下拉菜单
    // 注意：我们不再在失焦时自动收起，而是保持搜索框展开
    // 这样用户可以看到搜索提示文字
    // 只有在用户清空搜索内容时才收起搜索结果
    setTimeout(() => {
      // 检查是否有搜索查询，如果没有则清空结果
      if (!searchQuery.value.trim()) {
        searchResults.value = []
      }
    }, 200)
  }

    // 执行搜索 - 主要用于初始搜索或按钮点击搜索
  const performSearch = async (query = searchQuery.value) => {
    // 确保query是字符串类型
    const searchTerm = String(query || '')
    console.log('执行搜索:', searchTerm)
    
    // 每次搜索前先清空结果，确保状态正确重置
    searchResults.value = []
    
    if (!searchTerm.trim()) {
      console.log('搜索内容为空，清空结果')
      return
    }
    
    // 直接调用API，不使用防抖（用于非实时输入的场景）
    try {
      console.log('开始调用搜索API...')
      const response = await netflixAPI.searchMovies(searchTerm)
      
      console.log('搜索API返回数据:', response.data)
      
      // 确保返回的数据格式正确
      let results = Array.isArray(response.data) ? response.data.slice(0, 8) : []
      
      // 确保每个搜索结果都有必要的字段
      results = results.map(item => ({
        ...item,
        id: item.id || item._id,
        title: item.title || '未知标题',
        type: item.is_series || item.type === 'series' ? 'series' : 'movie',
        releaseYear: item.releaseYear || item.release_year || '未知年份',
        rating: item.rating || '暂无评分'
      }))
      
      // 更新搜索结果
      searchResults.value = results
      console.log('处理后的搜索结果:', searchResults.value)
    } catch (error) {
      console.error('搜索API调用失败:', error)
      searchResults.value = []
      
      // 显示用户友好的错误提示
      let errorMessage = '搜索失败，请稍后重试'
      if (error.message === '搜索关键词不能为空') {
        errorMessage = '请输入搜索关键词'
      } else if (error.message === '请求超时，请稍后重试') {
        errorMessage = '搜索超时，请检查网络连接后重试'
      }
      
      console.warn('用户提示:', errorMessage)
    }
  }
  
  // 处理回车事件 - 直接导航到搜索结果页面
  const handleEnterKey = () => {
    if (!searchQuery.value.trim()) return
    navigateToSearchResults(searchQuery.value)
  }
  
  // 跳转到搜索结果页面
  const navigateToSearchResults = (query = searchQuery.value) => {
    // 确保query是字符串类型
    const searchTerm = String(query || '')
    if (searchTerm.trim()) {
      router.push({
        path: '/search',
        query: { q: searchTerm.trim() }
      })
    }
  }

    // 导航到详情页
  const navigateToDetail = (item) => {
    // 确保item存在并有id属性
    if (!item || !item.id) {
      console.error('无效的项目数据:', item)
      return
    }
    
    router.push({
      path: `/detail/${item.id}`,
      query: { 
        type: item.is_series || item.type === 'series' ? 'series' : 'movie' 
      }
    })
    
    // 清空搜索
    searchQuery.value = ''
    searchResults.value = []
    isSearchExpanded.value = false
  }

    const getSearchResultImage = (id) => {
      // 使用安全的seed格式，避免URL问题
      const safeId = typeof id === 'string' ? id.replace(/[^a-zA-Z0-9]/g, '') : String(id || Math.random());
      return `https://picsum.photos/seed/${safeId}search/100/150`
    }
    
    // 处理图片加载错误
    const handleImageError = (event) => {
        // 确保event和event.target存在
        if (!event || !event.target) {
          console.error('无效的图片错误事件:', event)
          return
        }
        
        // 替换为默认图片
        event.target.src = 'https://picsum.photos/seed/default/100/150'
        // 添加错误样式类
        event.target.classList.add('image-error')
        // 防止递归错误
        event.target.onerror = null
      }

    // 处理退出登录
    const handleLogout = () => {
      localStorage.removeItem('authToken')
      localStorage.removeItem('user')
      window.location.reload()
    }

    // 监听搜索查询变化 - 使用防抖函数避免竞态条件
    watch(searchQuery, (newQuery) => {
      if (isSearchExpanded.value) {
        // 使用防抖函数进行搜索
        debouncedSearchMovies(newQuery).then(response => {
          console.log('防抖搜索返回数据:', response)
          // 确保返回的数据格式正确
          let results = Array.isArray(response.data) ? response.data.slice(0, 8) : []
          
          // 确保每个搜索结果都有必要的字段
          results = results.map(item => ({
            ...item,
            id: item.id || item._id,
            title: item.title || '未知标题',
            type: item.is_series || item.type === 'series' ? 'series' : 'movie',
            releaseYear: item.releaseYear || item.release_year || '未知年份',
            rating: item.rating || '暂无评分'
          }))
          
          // 更新搜索结果
          searchResults.value = results
          console.log('处理后的搜索结果:', searchResults.value)
        }).catch(error => {
          console.error('防抖搜索失败:', error)
          searchResults.value = []
        })
      }
    })

    // 检查登录状态
    onMounted(() => {
      const token = localStorage.getItem('authToken')
      if (token) {
        console.log('用户已登录')
      }
    })

    return {
      isSearchExpanded,
      searchQuery,
      searchResults,
      isAuthenticated,
      user,
      toggleSearch,
      expandSearch,
      collapseSearch,
      performSearch,
      handleEnterKey,
      navigateToSearchResults,
      navigateToDetail,
      getSearchResultImage,
      handleImageError,
      handleLogout
    }
  }
}
</script>

<style>
:root {
  --primary-color: #e50914;
  --secondary-color: #141414;
  --text-color: #ffffff;
  --text-secondary: #a8a8a8;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  background-color: var(--secondary-color);
  color: var(--text-color);
}

nav {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  background-color: rgba(0, 0, 0, 0.7);
  z-index: 100;
  transition: background-color 0.3s;
}

.nav-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 2rem;
}

.logo {
  font-size: 1.5rem;
  font-weight: bold;
  color: var(--primary-color);
}

.nav-links {
  display: flex;
  gap: 1.5rem;
}

.nav-links a {
  color: var(--text-color);
  text-decoration: none;
  font-size: 0.9rem;
  transition: color 0.3s;
}

.nav-links a:hover {
    color: var(--text-secondary);
  }

  /* 用户认证相关样式 */
.user-auth {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.auth-buttons {
  display: flex;
  gap: 0.5rem;
}

.auth-btn {
  background: #e50914;
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
  text-decoration: none;
  font-size: 0.9rem;
  transition: background 0.3s;
}

.auth-btn:hover {
  background: #f40612;
}

.auth-btn.register {
  background: rgba(0, 0, 0, 0.7);
  border: 1px solid white;
}

.auth-btn.register:hover {
  background: rgba(255, 255, 255, 0.1);
}

.user-profile {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.user-name {
  color: white;
  font-weight: bold;
}

.logout-btn {
  background: transparent;
  color: white;
  border: 1px solid #555;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.3s;
}

.logout-btn:hover {
  background: #e50914;
  border-color: #e50914;
}

/* 搜索相关样式 */
.search-container {
  position: relative;
}

  .search-box {
    display: flex;
    align-items: center;
    background-color: rgba(0, 0, 0, 0.8); /* 更不透明，使其更明显 */
    border: 1px solid var(--text-secondary);
    border-radius: 24px;
    overflow: hidden;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    width: 180px; /* 默认展开一些宽度，显示提示文字 */
    margin-left: 1rem;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
    min-height: 40px;
  }

  .search-box.expanded {
    width: 350px; /* 聚焦时更宽 */
    background-color: rgba(0, 0, 0, 0.95);
    border-color: var(--primary-color);
    box-shadow: 0 4px 16px rgba(229, 9, 20, 0.3);
    transform: translateY(-1px);
  }

  .search-input {
    flex: 1;
    background: transparent;
    border: none;
    outline: none;
    color: var(--text-color);
    padding: 10px 8px 10px 16px; /* 调整内边距 */
    font-size: 15px;
    opacity: 1; /* 默认显示输入框 */
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    width: auto; /* 默认显示输入框内容 */
    min-width: 100px;
  }

  /* 占位符样式 - 优化使其更明显 */
  .search-input::placeholder {
    color: var(--text-secondary);
    font-size: 14px;
    opacity: 0.9;
    letter-spacing: 0.5px;
    font-style: normal; /* 去除斜体，更清晰 */
  }

  .search-btn {
    background: transparent;
    border: none;
    color: var(--text-color);
    padding: 10px 12px;
    cursor: pointer;
    font-size: 16px;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); /* 更平滑的过渡 */
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    width: 40px;
    height: 40px;
  }

  .search-btn:hover {
    color: var(--primary-color);
    background-color: rgba(229, 9, 20, 0.1);
    transform: scale(1.05);
  }

  .search-box.expanded .search-btn {
    color: var(--primary-color);
  }

  /* 搜索结果样式 */
  .search-results {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    background-color: rgba(15, 15, 15, 0.95);
    border-radius: 0 0 8px 8px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
    overflow: hidden;
    z-index: 1000;
    max-height: 60vh;
    overflow-y: auto;
    transform: translateY(5px);
    opacity: 0;
    animation: fadeIn 0.3s ease-out forwards;
  }

  @keyframes fadeIn {
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  /* 搜索下拉菜单头部 */
  .search-dropdown-header {
    padding: 12px 16px;
    background-color: rgba(229, 9, 20, 0.9);
    color: var(--text-color);
    font-weight: 500;
    font-size: 14px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  }

  .search-result-item {
    display: flex;
    align-items: center;
    padding: 12px 16px;
    cursor: pointer;
    transition: background-color 0.2s ease, transform 0.2s ease;
    position: relative;
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  }

  .search-result-item:last-of-type {
    border-bottom: none;
  }

  .search-result-item:hover,
  .search-result-item.hovered {
    background-color: rgba(229, 9, 20, 0.2);
    transform: translateX(4px);
    border-left: 3px solid var(--primary-color); /* 左侧红色指示条 */
  }

  .search-result-image {
    width: 80px;
    height: 120px;
    border-radius: 4px;
    object-fit: cover;
    margin-right: 16px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
    transition: transform 0.3s ease;
  }

  .search-result-item:hover .search-result-image {
    transform: scale(1.05);
  }

  .search-result-item .image-error {
    filter: grayscale(70%);
  }

  .search-result-info {
    flex: 1;
  }

  .search-result-title {
    font-size: 16px;
    font-weight: 500;
    margin-bottom: 8px;
    color: var(--text-color);
    transition: color 0.2s ease;
  }

  .search-result-item:hover .search-result-title {
    color: var(--primary-color);
  }

  .search-result-meta {
    font-size: 14px;
    color: var(--text-secondary);
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  /* 添加评分样式 */
  .search-result-meta .rating {
    color: #ffd700;
    font-weight: 500;
  }

  .search-result-hover {
    position: absolute;
    right: 16px;
    padding: 8px 12px;
    background-color: var(--primary-color);
    color: var(--text-color);
    border-radius: 4px;
    font-size: 12px;
    font-weight: 500;
    opacity: 0;
    transform: translateX(10px);
    transition: all 0.3s ease;
  }

  .search-result-item:hover .search-result-hover,
  .search-result-item.hovered .search-result-hover {
    opacity: 1;
    transform: translateX(0);
  }

  /* 搜索下拉菜单底部 */
  .search-dropdown-footer {
    padding: 16px;
    text-align: center;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
  }

  .view-more-btn {
    background-color: transparent;
    color: var(--primary-color);
    border: 1px solid var(--primary-color);
    padding: 8px 24px;
    border-radius: 4px;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.3s ease;
  }

  .view-more-btn:hover {
    background-color: var(--primary-color);
    color: var(--text-color);
    transform: translateY(-2px);
  }

  /* 自定义滚动条 */
  .search-results::-webkit-scrollbar {
    width: 8px;
  }

  .search-results::-webkit-scrollbar-track {
    background: rgba(255, 255, 255, 0.05);
  }

  .search-results::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.2);
    border-radius: 4px;
  }

  .search-results::-webkit-scrollbar-thumb:hover {
    background: rgba(255, 255, 255, 0.3);
  }

main {
  margin-top: 4rem;
  padding: 1rem;
}

footer {
  text-align: center;
  padding: 2rem;
  color: var(--text-secondary);
}
</style>