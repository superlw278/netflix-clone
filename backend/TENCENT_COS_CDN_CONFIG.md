# 腾讯云 COS 和 CDN 配置指南

本文档详细介绍如何配置腾讯云对象存储(COS)和内容分发网络(CDN)服务，以便在Netflix克隆项目中存储和提供视频内容。

## 一、前期准备

### 1. 注册腾讯云账号

如果您还没有腾讯云账号，请先前往[腾讯云官网](https://cloud.tencent.com/)注册并完成实名认证。

### 2. 创建API密钥

1. 登录[腾讯云控制台](https://console.cloud.tencent.com/)
2. 进入**访问管理** > **API密钥管理**
3. 点击**新建密钥**，创建一对API密钥（SecretId和SecretKey）
4. 记录这对密钥，稍后会用到

**注意：** API密钥具有较高权限，请妥善保管，不要泄露。

## 二、配置腾讯云COS

### 1. 创建存储桶

1. 进入**对象存储COS**控制台
2. 点击**创建存储桶**
3. 填写以下信息：
   - 存储桶名称：自定义，如`netflix-clone-videos`
   - 所属地域：选择离您目标用户较近的地域，如`成都`
   - 访问权限：选择**公有读私有写**（这样CDN才能读取视频文件）
   - 其他设置保持默认
4. 点击**确定**创建存储桶

### 2. 配置CORS

为了允许前端直接访问COS资源，需要配置CORS：

1. 在存储桶列表中，点击刚创建的存储桶
2. 进入**安全管理** > **跨域访问CORS设置**
3. 点击**添加规则**
4. 配置如下：
   - 来源：`*`（生产环境中应限制为您的域名）
   - 允许的HTTP方法：勾选`GET`、`POST`、`PUT`、`DELETE`
   - 允许的头部：`*`
   - 暴露的头部：`ETag`
   - 是否允许凭证：否
5. 点击**保存**

## 三、配置腾讯云CDN

### 1. 添加CDN加速域名

1. 进入**内容分发网络CDN**控制台
2. 点击**添加加速域名**
3. 填写以下信息：
   - 加速域名：自定义域名，如`videos.yourdomain.com`（需要先备案）
   - 源站类型：选择**对象存储COS**
   - 选择源站：选择刚才创建的COS存储桶
   - 其他设置保持默认
4. 点击**提交**

### 2. 配置CNAME

1. 添加加速域名成功后，获取系统分配的CNAME
2. 在您的域名解析服务商处，添加一条CNAME记录，将您的加速域名指向该CNAME
3. 等待DNS解析生效（通常需要几分钟到几小时）

## 四、项目配置

### 1. 更新环境变量

在后端项目的`.env`文件中添加COS相关配置：

```
# 腾讯云COS配置
COS_SECRET_ID=your-secret-id
COS_SECRET_KEY=your-secret-key
COS_BUCKET=your-bucket-name
COS_REGION=ap-chengdu
COS_CDN_DOMAIN=https://your-cdn-domain.com
```

### 2. 修改COS工具类

编辑`backend/utils/cos-upload-utils.js`文件，使用环境变量中的配置：

```javascript
const cosConfig = {
  SecretId: process.env.COS_SECRET_ID,
  SecretKey: process.env.COS_SECRET_KEY,
  Bucket: process.env.COS_BUCKET,
  Region: process.env.COS_REGION
};

// 生成CDN访问URL时使用环境变量
const cdnDomain = process.env.COS_CDN_DOMAIN;
```

## 五、视频上传与管理

### 1. 使用API上传视频

项目提供了两个API端点用于视频管理：

#### 上传视频文件

```
POST /api/movies/:movieId/video
```

**请求参数：**
- `:movieId`：电影ID
- FormData：包含名为`video`的文件字段

**示例请求（使用curl）：**

```bash
curl -X POST \
  -H "Authorization: Bearer your-auth-token" \
  -F "video=@/path/to/your/video.mp4" \
  http://localhost:5001/api/movies/1/video
```

#### 直接更新视频URL

如果您已经通过其他方式上传了视频到COS，可以直接更新数据库中的视频URL：

```
PUT /api/movies/:movieId/video-url
```

**请求体：**

```json
{
  "videoUrl": "https://your-cdn-domain.com/video/your-video-file.mp4"
}
```

### 2. 执行数据库迁移

运行以下SQL命令添加video_url字段：

```bash
cd e:\新建文件夹 (3)\netflix-clone\backend
mysql -u netflix_user -p netflix_clone < migrations/add_video_url_field.sql
```

## 六、常见问题排查

### 1. 视频上传失败

- 检查API密钥是否正确
- 确认存储桶权限设置为**公有读私有写**
- 检查文件大小是否超过限制（当前设置为100MB）
- 查看控制台错误日志获取详细信息

### 2. 视频无法播放

- 确认video_url是否正确
- 检查COS存储桶和CDN配置是否正确
- 验证视频文件格式是否受支持（推荐MP4格式）
- 查看浏览器控制台是否有跨域错误

### 3. CDN加速不生效

- 确认CNAME配置是否正确
- 等待DNS解析生效（可能需要一段时间）
- 清除本地DNS缓存和浏览器缓存后重试

## 七、成本优化建议

1. **合理选择存储类型**：根据视频访问频率选择不同的存储类型
2. **设置生命周期规则**：对于不常访问的视频，可以转移到低成本存储
3. **使用CDN缓存策略**：合理配置缓存时间，减少源站请求
4. **启用压缩**：在CDN控制台启用Gzip/Brotli压缩
5. **监控流量使用**：定期检查使用量，避免不必要的支出

## 八、安全建议

1. **使用临时密钥**：生产环境建议使用临时密钥而非永久密钥
2. **限制域名访问**：CORS配置中限制为特定域名而非通配符
3. **启用防盗链**：在CDN中配置防盗链，防止资源被盗用
4. **视频加密**：对于敏感内容，可以考虑使用HLS加密
5. **定期轮换密钥**：定期更新API密钥，提高安全性