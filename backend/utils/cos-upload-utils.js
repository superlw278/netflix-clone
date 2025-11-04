// 腾讯云COS上传工具示例
// 注意：使用前需要安装腾讯云SDK: npm install cos-nodejs-sdk-v5

const COS = require('cos-nodejs-sdk-v5');
const fs = require('fs');
const path = require('path');

// 配置信息（生产环境中应从环境变量或配置文件读取）
const cosConfig = {
  SecretId: 'your-secret-id', // 腾讯云API密钥ID
  SecretKey: 'your-secret-key', // 腾讯云API密钥Key
  Bucket: 'your-bucket-name', // 存储桶名称
  Region: 'ap-chengdu' // 存储桶地域
};

// 创建COS实例
const cos = new COS({
  SecretId: cosConfig.SecretId,
  SecretKey: cosConfig.SecretKey
});

/**
 * 上传视频文件到腾讯云COS
 * @param {string} localFilePath - 本地文件路径
 * @param {string} remoteFileName - 远程文件名称（包含路径）
 * @returns {Promise<string>} - 返回上传后的文件URL
 */
async function uploadVideoToCOS(localFilePath, remoteFileName) {
  try {
    // 确保远程文件路径以video/开头
    const remotePath = remoteFileName.startsWith('video/') 
      ? remoteFileName 
      : `video/${remoteFileName}`;
    
    // 上传文件
    const result = await cos.putObject({
      Bucket: cosConfig.Bucket,
      Region: cosConfig.Region,
      Key: remotePath,
      StorageClass: 'STANDARD', // 标准存储
      Body: fs.createReadStream(localFilePath),
      // 设置自定义头信息，用于指定内容类型
      Headers: {
        'Content-Type': 'video/mp4' // 根据实际视频格式设置
      }
    });
    
    // 生成CDN访问URL
    // 假设您已经配置了CDN加速，如果没有可以使用COS的直接访问URL
    const cdnDomain = 'https://your-cdn-domain.com'; // 替换为您的CDN域名
    const fileUrl = `${cdnDomain}/${remotePath}`;
    
    console.log('视频上传成功:', fileUrl);
    return fileUrl;
  } catch (error) {
    console.error('视频上传失败:', error);
    throw new Error(`视频上传失败: ${error.message}`);
  }
}

/**
 * 生成预签名URL用于前端直接上传
 * @param {string} fileName - 文件名称
 * @param {number} expires - URL过期时间（秒）
 * @returns {Promise<string>} - 返回预签名URL
 */
async function generatePresignedUrl(fileName, expires = 3600) {
  try {
    const remotePath = `video/${fileName}`;
    
    // 获取预签名URL
    const url = await cos.getObjectUrl({
      Bucket: cosConfig.Bucket,
      Region: cosConfig.Region,
      Key: remotePath,
      Method: 'PUT',
      Expires: expires
    });
    
    return url;
  } catch (error) {
    console.error('生成预签名URL失败:', error);
    throw error;
  }
}

/**
 * 删除COS上的视频文件
 * @param {string} remoteFileName - 远程文件名称
 * @returns {Promise<void>}
 */
async function deleteVideoFromCOS(remoteFileName) {
  try {
    const remotePath = remoteFileName.startsWith('video/') 
      ? remoteFileName 
      : `video/${remoteFileName}`;
    
    await cos.deleteObject({
      Bucket: cosConfig.Bucket,
      Region: cosConfig.Region,
      Key: remotePath
    });
    
    console.log('视频删除成功:', remotePath);
  } catch (error) {
    console.error('视频删除失败:', error);
    throw error;
  }
}

module.exports = {
  uploadVideoToCOS,
  generatePresignedUrl,
  deleteVideoFromCOS,
  // 导出配置以便其他模块使用
  cosConfig
};