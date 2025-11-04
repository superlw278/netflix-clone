<template>
  <div class="auth-container">
    <div class="auth-box">
      <h2>注册 Netflix</h2>
      <form @submit.prevent="handleRegister" class="auth-form">
        <div class="form-group">
          <label for="username">用户名</label>
          <input 
            type="text" 
            id="username" 
            v-model="registerForm.username" 
            required 
            placeholder="请设置用户名"
            minlength="3"
          >
        </div>
        <div class="form-group">
          <label for="email">电子邮箱</label>
          <input 
            type="email" 
            id="email" 
            v-model="registerForm.email" 
            required 
            placeholder="请输入您的邮箱"
          >
        </div>
        <div class="form-group">
          <label for="password">密码</label>
          <input 
            type="password" 
            id="password" 
            v-model="registerForm.password" 
            required 
            placeholder="请设置密码（至少6位）"
            minlength="6"
          >
        </div>
        <button type="submit" class="submit-btn" :disabled="loading">
          {{ loading ? '注册中...' : '注册' }}
        </button>
        <div v-if="error" class="error-message">
          {{ error }}
        </div>
      </form>
      <div class="auth-footer">
        <p>已有账号？ <router-link to="/login">立即登录</router-link></p>
      </div>
    </div>
  </div>
</template>

<script>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { netflixAPI } from '../api/api';

export default {
  name: 'RegisterView',
  setup() {
    const router = useRouter();
    const loading = ref(false);
    const error = ref('');
    const registerForm = ref({
      username: '',
      email: '',
      password: ''
    });

    const handleRegister = async () => {
      error.value = '';
      loading.value = true;
      
      try {
        // 调用注册API
        const result = await netflixAPI.register(registerForm.value);
        
        // 根据API返回格式保存认证信息
        const token = result.token || result.authToken;
        const user = result.user || result;
        
        if (!token) {
          throw new Error('注册失败：未返回认证令牌');
        }
        
        // 保存认证信息到本地存储
        localStorage.setItem('authToken', token);
        localStorage.setItem('user', JSON.stringify(user));
        
        // 注册成功后跳转到首页
        router.push('/');
      } catch (err) {
        error.value = err.message || err.response?.data?.message || '注册失败，请稍后重试';
        console.error('注册错误:', err);
      } finally {
        loading.value = false;
      }
    };

    return {
      registerForm,
      loading,
      error,
      handleRegister
    };
  }
};
</script>

<style scoped>
/* 样式与登录页面保持一致 */
.auth-container {
  min-height: 100vh;
  background: linear-gradient(rgba(0, 0, 0, 0.7), rgba(0, 0, 0, 0.9)), url('https://picsum.photos/id/2/1920/1080');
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