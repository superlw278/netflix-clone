const axios = require('axios');

// 测试脚本 - 验证用户注册、登录和获取用户资料功能
async function testAuth() {
  console.log('=== 开始测试用户认证功能 ===\n');
  
  try {
    // 1. 测试用户注册
    console.log('1. 测试用户注册...');
    const registerResponse = await axios.post('http://localhost:5001/api/auth/register', {
      username: 'testuser3',
      email: 'test3@example.com',
      password: 'test123456'
    });
    
    console.log('✅ 注册成功!');
    console.log('注册响应:', registerResponse.data);
    console.log('---------------------------------------');
    
    // 2. 测试用户登录
    console.log('\n2. 测试用户登录...');
    const loginResponse = await axios.post('http://localhost:5001/api/auth/login', {
      email: 'test3@example.com',
      password: 'test123456'
    });
    
    console.log('✅ 登录成功!');
    console.log('登录响应:', loginResponse.data);
    
    const token = loginResponse.data.token;
    console.log('获取到的令牌:', token.substring(0, 50) + '...');
    console.log('---------------------------------------');
    
    // 3. 测试获取用户资料（需要认证）
    console.log('\n3. 测试获取用户资料...');
    const profileResponse = await axios.get('http://localhost:5001/api/auth/profile', {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    
    console.log('✅ 获取用户资料成功!');
    console.log('用户资料:', profileResponse.data);
    console.log('---------------------------------------');
    
    // 4. 测试添加到我的列表（需要认证）
    console.log('\n4. 测试添加到我的列表...');
    const addToListResponse = await axios.post('http://localhost:5001/api/mylist/1', {}, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    
    console.log('✅ 添加到我的列表成功!');
    console.log('响应:', addToListResponse.data);
    console.log('---------------------------------------');
    
    // 5. 测试获取我的列表（需要认证）
    console.log('\n5. 测试获取我的列表...');
    const myListResponse = await axios.get('http://localhost:5001/api/mylist', {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    
    console.log('✅ 获取我的列表成功!');
    console.log('我的列表:', myListResponse.data);
    
    console.log('\n=== 用户认证功能测试全部通过! ===');
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
    if (error.response) {
      console.error('错误响应:', error.response.data);
    }
  }
}

// 运行测试
testAuth();