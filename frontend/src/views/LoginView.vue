<template>
  <div class="auth-container">
    <div class="auth-box">
      <h2>登录 Netflix</h2>
      <form @submit.prevent="handleLogin" class="auth-form">
        <div class="form-group">
          <label for="email">电子邮箱</label>
          <input 
            type="email" 
            id="email" 
            v-model="loginForm.email" 
            required 
            placeholder="请输入您的邮箱"
          >
        </div>
        <div class="form-group">
          <label for="password">密码</label>
          <input 
            type="password" 
            id="password" 
            v-model="loginForm.password" 
            required 
            placeholder="请输入您的密码"
          >
        </div>
        <button type="submit" class="submit-btn" :disabled="loading">
          {{ loading ? '登录中...' : '登录' }}
        </button>
        <div v-if="error" class="error-message">
          {{ error }}
        </div>
      </form>
      <div class="auth-footer">
        <p>还没有账号？ <router-link to="/register">立即注册</router-link></p>
      </div>
    </div>
  </div>
</template>

<script>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { netflixAPI } from '../api/api.js'

export default {
  name: 'LoginView',
  setup() {
    const router = useRouter()
    const loading = ref(false)
    const error = ref('')
    const loginForm = ref({
      email: '',
      password: ''
    })

    const handleLogin = async () => {
      // 表单验证
      if (!loginForm.value.email.trim() || !loginForm.value.password.trim()) {
        error.value = '请输入电子邮箱和密码'
        return
      }

      loading.value = true
      error.value = ''

      try {
        // 调用登录API，处理可能的不同响应格式
        const result = await netflixAPI.login({
          email: loginForm.value.email.trim(),
          password: loginForm.value.password.trim()
        })
        
        console.log('登录响应:', result)
        
        // 从结果中提取token - 支持多种API响应格式
        const token = result.token || result.authToken || result.data?.token || result.data?.authToken
        // 从结果中提取用户信息 - 支持多种API响应格式
        const userData = result.user || result.data?.user || result
        
        // 验证token是否存在
        if (!token) {
          throw new Error('登录失败：未收到认证令牌')
        }
        
        // 安全地存储token和用户信息到localStorage
        try {
          localStorage.setItem('authToken', token)
          localStorage.setItem('user', JSON.stringify(userData))
          console.log('成功存储用户凭证')
        } catch (storageError) {
          console.error('存储凭证失败:', storageError)
          error.value = '保存登录状态失败，请检查浏览器存储权限'
          return
        }
        
        // 登录成功后跳转到首页
        router.push('/')
        // 可选：强制刷新以确保所有组件都能获取最新的认证状态
        setTimeout(() => {
          window.location.reload()
        }, 100)
      } catch (err) {
        // 优先使用err.message，然后是其他错误信息来源
        error.value = err.message || err.response?.data?.message || 
                     err.response?.data?.error || '登录失败，请检查您的邮箱和密码'
        console.error('登录错误:', err)
      } finally {
        loading.value = false
      }
    }

    return {
      loginForm,
      loading,
      error,
      handleLogin
    }
  }
};
</script>

<style scoped>
.auth-container {
  min-height: 100vh;
  background: linear-gradient(rgba(0, 0, 0, 0.7), rgba(0, 0, 0, 0.9)), url('https://picsum.photos/id/1/1920/1080');
  background-size: cover;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
}

.auth-box {
  background: rgba(0, 0, 0, 0.8);
  padding: 3rem;
  border-radius: 8px;
  width: 100%;
  max-width: 400px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
}

.auth-box h2 {
  color: #fff;
  margin-bottom: 2rem;
  font-size: 2rem;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.form-group label {
  color: #b3b3b3;
  font-size: 0.9rem;
}

.form-group input {
  background: #333;
  border: 1px solid #555;
  border-radius: 4px;
  padding: 1rem;
  color: #fff;
  font-size: 1rem;
}

.form-group input:focus {
  outline: none;
  border-color: #e50914;
}

.submit-btn {
  background: #e50914;
  color: #fff;
  border: none;
  border-radius: 4px;
  padding: 1rem;
  font-size: 1rem;
  font-weight: bold;
  cursor: pointer;
  margin-top: 1rem;
  transition: background 0.3s;
}

.submit-btn:hover:not(:disabled) {
  background: #f40612;
}

.submit-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.error-message {
  color: #e50914;
  font-size: 0.9rem;
  text-align: center;
  margin-top: 1rem;
}

.auth-footer {
  margin-top: 2rem;
  text-align: center;
}

.auth-footer p {
  color: #b3b3b3;
}

.auth-footer a {
  color: #fff;
  text-decoration: none;
  font-weight: bold;
}

.auth-footer a:hover {
  text-decoration: underline;
}
</style>