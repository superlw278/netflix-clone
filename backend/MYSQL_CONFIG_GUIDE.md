# MySQL 数据库配置与 MCP 连接指南

## 1. 检查 MySQL 服务状态

您的 MySQL80 服务已经成功运行，这很好！

## 2. MySQL 数据库配置步骤

### 2.1 登录 MySQL 命令行

```bash
# 使用管理员权限打开命令提示符，然后运行
mysql -u root -p
```

当提示输入密码时，如果您是新安装的 MySQL，可以尝试以下几种常见情况：
- 如果安装时设置了密码，请输入您设置的密码
- 如果没有设置密码，尝试直接按回车
- 某些版本的 MySQL 可能默认为空密码

### 2.2 创建数据库和用户

成功登录后，执行以下 SQL 命令：

```sql
-- 创建数据库
CREATE DATABASE netflix_clone;

-- 创建用户（请替换您的密码）
CREATE USER 'netflix_user'@'localhost' IDENTIFIED BY 'test123';

-- 授予权限
GRANT ALL PRIVILEGES ON netflix_clone.* TO 'netflix_user'@'localhost';

-- 刷新权限
FLUSH PRIVILEGES;

-- 退出
EXIT;
```

## 3. 更新环境配置文件

编辑 `.env` 文件，使用刚刚创建的数据库凭据：

```
PORT=5000
NODE_ENV=development

# 数据库配置
DB_HOST=localhost
DB_USER=netflix_user
DB_PASSWORD=test123
DB_NAME=netflix_clone

# MCP 配置
MCP_ENABLED=true
MCP_CONNECTION_STRING=mysql://netflix_user:test123@localhost:3306/netflix_clone
```

请将 `your_secure_password` 替换为您在步骤 2.2 中设置的实际密码。

## 4. 重新启动后端服务

```bash
cd e:\新建文件夹 (3)\netflix-clone\backend
npm start
```

## 5. 测试 MCP 连接

服务启动后，打开浏览器访问：
- 健康检查：http://localhost:5000/api/health
- MCP 状态：http://localhost:5000/api/mcp-status

## 6. 常见问题排查

1. **MySQL 服务未运行**：
   ```bash
   net start MySQL80
   ```

2. **密码错误**：
   - 确保 `.env` 文件中的密码与您在 MySQL 中设置的密码完全一致
   - 注意大小写和特殊字符

3. **端口问题**：
   - MySQL 默认端口是 3306
   - 如果您修改了默认端口，请在配置中相应更新

4. **防火墙阻止**：
   - 确保 Windows 防火墙允许 MySQL 连接

## 7. MCP 连接成功后的功能

成功连接后，您可以使用以下 API 功能：

- **用户认证**：注册、登录、获取用户资料
- **电影数据**：获取电影列表、搜索电影、查看详情
- **用户列表**：添加到我的列表、查看我的列表
- **MCP 状态监控**：检查数据库连接状态

按照以上步骤操作，您应该能够成功配置 MySQL 数据库并实现与 Trae 的 MCP 连接！