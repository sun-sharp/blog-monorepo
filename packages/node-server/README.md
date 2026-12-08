# node-server

## 简介

运用 [nestjs](https://docs.nestjs.cn) 开发博客的接口

## 拉取代码

```bash
git init
git remote add origin git@github.com:sun-sharp/node-server.git
git pull origin main
# or
git clone git@github.com:sun-sharp/node-server.git
```

## 安装

```bash
node v24.14.0

# npm i，yarn如果安装报错
yarn

npm i -g @nestjs/cli

nest --help

# 创建当前目录下的CRUD
nest g res modules/blog/article-css

# 如果不需要 .spec.ts
nest g res modules/blog/article-css --no-spec

# ✔ What transport layer do you use? REST API
# ✔ Would you like to generate CRUD entry points? Yes
```

### nest 命令说明
```bash
# 在text/txt目录下生成nest项目
nest g application text/txt

# 生成class命名的ts文件
# CREATE src/text/txt/txt.ts (21 bytes)
# CREATE src/text/txt/txt.spec.ts (142 bytes)
nest g cl text/txt

# 生成 nest-cli.json 文件
nest g config


```

## 运行

### 先创建根目录下的.env文件

```bash
# 运行
npm run start
```

- 或者打开vscode 运行node_server

## 生产接口文档

```bash
npm run compodoc
```

## 部署

### 先运行打包
```bash
npm run build
```

### 放到服务器并配置

1. 创建目录
```bash
cd /www/wwwroot/nestApi

# 没有就创建目录
mkdir /www/wwwroot/nestApi

```
2. 将dist里的数据放到nestApi目录下
3. 在nestApi目录下运行 npm install 安装依赖
4. 放入或创建ecosystem.config.js配置
```js
module.exports = {
  apps: [
    {
      name: 'nest_dev', // 进程名称，用于 pm2 管理[reference:1]
      script: 'src_dev/main.js',  // 入口文件，NestJS 打包后是 main.js[reference:2]
      cwd: '/www/wwwroot/nestApi',  // 【重要】必须修改为你的项目绝对路径[reference:3]
      exec_mode: 'fork',  // 单进程模式
      instances: 1, // 只启动一个实例
      env: {
        PORT: 3002, // 指定该进程监听 3002 端口
        // 你可以在下面添加其他环境变量，如数据库连接字符串等
      },
    },
    {
      name: 'nest', // 进程名称，用于 pm2 管理[reference:1]
      script: 'src/main.js',  // 入口文件，NestJS 打包后是 main.js[reference:2]
      cwd: '/www/wwwroot/nestApi',  // 【重要】必须修改为你的项目绝对路径[reference:3]
      exec_mode: 'fork',  // 单进程模式
      instances: 1, // 只启动一个实例
      env: {
        PORT: 3000, // 指定该进程监听 3000 端口
        // 可以为这个实例配置不同的环境变量，如连接不同的数据库
      },
    },
  ],
};
```


### 部署并运行

```bash
npm install # 安装插件
pm2 list # 列出所有进程/应用

# 第一次运行
pm2 start ecosystem.config.js

# 如果没改配置文件里的 env，用这个（不停服，最安全）
pm2 reload ecosystem.config.js

# 如果改了 .env 或 ecosystem 里的环境变量，用这个（强制刷新变量）
pm2 restart ecosystem.config.js --update-env

# or
# npm install && pm2 list && pm2 reload ecosystem.config.js
npm run update_pm2

# 只是dev
npm run update_pm2:nest_dev

# 只是生产
npm run update_pm2:nest

# pm2 暂停
pm2 stop nest_dev
# pm2 删除
pm2 delete nest_dev

```

### Git 管理后台打包/部署
`repo.controller.ts` 中的 `/repos/:id/build/:type` 接口依赖 `build.service.ts`。它把长命令（`npm install` / `npm run build` / 大目录 cp）写到本地队列，由系统级 build-worker 独立执行；短命令（test / mkdir / mv / 单文件 cp）由 spawnSync 同步执行

*上线前必须完成下面所有前置，缺任何一项接口都会失败或卡死。*

#### 一、架构概览

```text
POST /repos/:id/build/:type
  ↓
build.service.ts
  ├─ execCommandSync  → spawnSync 执行短命令（test / mkdir / mv / cp 单文件）
  └─ execCommandBg    → 写脚本到 .build_tmp/queue/，等 worker 执行
         ↓
      build-worker.service（systemd 常驻）
         ├─ 每 5s 扫描 queue/
         ├─ mv 脚本到 running/
         └─ bash running/xxx.sh（完全脱离 PM2 cgroup）
                ↓
             脚本执行 npm install / npm run build / cp -r
                ↓
             写 log 文件 + exit 文件
         ↓
  build.service.ts 每 2s 轮询 log / exit，回填 task.logs
         ↓
  返回 { status, logs, error } 给前端（HTTP 阻塞到完成）
```

#### 二、固定路径常量
build.service.ts 顶部定义了以下常量，必须与服务器实际目录一致：
```ts
const BLOG_MONOREPO_PATH = '/www/wwwroot/project/blog-monorepo';
const NEST_API_PATH     = '/www/wwwroot/nestApi';
const ADMIN_WEB_TARGET  = '/www/wwwroot/yangruirui/manage';
const WEBSITE_TARGET    = '/www/wwwroot/yangruirui/home';

const BUILD_TMP  = '/www/wwwroot/project/blog-monorepo/.build_tmp';
const QUEUE_DIR  = `${BUILD_TMP}/queue`;
const TRASH_DIR  = `${BUILD_TMP}/trash`;
```
如果服务器上路径不同，必须同步修改这些常量。

#### 三、目录结构与权限
```text
/www/wwwroot/project/blog-monorepo/          # 主仓库
  ├── packages/
  │   ├── node-server/                       # 后端（产物输出到 dist/src/）
  │   ├── admin-web/                         # PC 管理端（产物输出到 manage/）
  │   ├── website/                           # 官网（产物输出到 home/）
  │   └── shared/                            # 共享包（必须先构建）
  └── .build_tmp/                            # 队列与临时文件（worker 自动创建）
      ├── queue/                             # 待执行脚本
      ├── running/                           # 执行中的脚本
      ├── trash/                             # 清空目录时的回收站
      ├── worker.log                         # worker 启动/调度日志
      └── *.log / *.exit                     # 每个任务的输出与退出码

/www/wwwroot/nestApi/                        # 后端部署目标
  ├── src/                                   # dist/src/ 会复制到这里
  ├── package.json
  └── ecosystem.config.js

/www/wwwroot/yangruirui/manage/              # admin-web 部署目标
/www/wwwroot/yangruirui/home/                # website 部署目标
```

权限检查：

```bash
ls -ld /www/wwwroot/project/blog-monorepo \
       /www/wwwroot/nestApi \
       /www/wwwroot/yangruirui/manage \
       /www/wwwroot/yangruirui/home
# 期望 owner 是 root，权限至少 755

chown -R root:root /www/wwwroot/project/blog-monorepo /www/wwwroot/nestApi
chown -R root:root /www/wwwroot/yangruirui
```

#### 四、安装 build-worker（必须）
NestJS 进程通过 spawn 启动的子命令会被 PM2 的 cgroup 清理机制杀掉，长任务无法在 PM2 进程内稳定执行。所以长命令都写到 `queue/`，由 systemd worker 独立执行。

##### 1. 创建 worker 脚本
```bash
sudo tee /usr/local/bin/build-worker.sh > /dev/null << 'EOF'
#!/bin/bash
export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
export HOME=/root
export LANG=en_US.UTF-8

BASE=/www/wwwroot/project/blog-monorepo/.build_tmp
QUEUE_DIR=$BASE/queue
RUNNING_DIR=$BASE/running
LOG=$BASE/worker.log

mkdir -p "$QUEUE_DIR" "$RUNNING_DIR"
echo "[worker] started at $(date)" >> "$LOG"

while true; do
  for script in "$QUEUE_DIR"/*.sh; do
    [ -f "$script" ] || continue
    name=$(basename "$script" .sh)
    running="$RUNNING_DIR/$name.sh"
    mv "$script" "$running" 2>/dev/null || continue
    echo "[worker] launching $name at $(date)" >> "$LOG"
    bash "$running" &
  done
  find "$RUNNING_DIR" -name "*.sh" -mmin +30 -exec rm -f {} \; 2>/dev/null
  sleep 5
done
EOF
sudo chmod 755 /usr/local/bin/build-worker.sh
```
##### 2. 创建 systemd 服务
```bash
sudo tee /etc/systemd/system/build-worker.service > /dev/null << 'EOF'
[Unit]
Description=Build Queue Worker
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/build-worker.sh
Restart=always
RestartSec=3
User=root
StandardOutput=append:/www/wwwroot/project/blog-monorepo/.build_tmp/service.log
StandardError=append:/www/wwwroot/project/blog-monorepo/.build_tmp/service.err.log

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable --now build-worker.service
sudo systemctl status build-worker.service --no-pager
```
3. 验证
```bash
systemctl is-active build-worker.service
# 期望：active

tail -5 /www/wwwroot/project/blog-monorepo/.build_tmp/worker.log
# 期望：[worker] started at ...
```

### 打包移动端uniapp的问题 （HBuilderX CLI）
HBuilderX CLI 运行需要 Node.js 环境

##### 下载 CLI
```bash
# 进入网站根目录（或其他你喜欢的目录）
cd /www/wwwroot/
# 创建并进入工具目录
mkdir hx-cli && cd hx-cli
# 下载正式版 CLI（示例链接，建议使用官方最新版）
wget -c https://download1.dcloud.net.cn/download/HBuilderX.5.34.2026102909.linux_x64.full.tar.gz
```

##### 解压
```bash
tar -zxvf HBuilderX.*.linux_x64.full.tar.gz
```

#### 安装运行依赖（关键步骤）
`./cli open` 命令需要一个图形化环境才能运行，即使是在 CLI 模式下。
在纯净的服务器上，通常会因为缺少库文件而报错 `-1 :open: 操作超时`
在宝塔终端执行以下命令安装必需的依赖库：
```bash
# 对于 CentOS / Alibaba Cloud Linux 等系统
yum install -y mesa-libGL harfbuzz

# 对于 Ubuntu / Debian 等系统
apt-get update && apt-get install -y mesa-libGL harfbuzz

# OpenCloudOS 9
dnf install -y mesa-libGL harfbuzz
```
安装完成后，再次尝试启动 CLI。

##### 手动离线安装 compile-typescript 插件
1. 下载插件压缩包
在浏览器中访问官方插件市场页面：[https://ext.dcloud.net.cn/plugin?name=compile-typescript](https://ext.dcloud.net.cn/plugin?name=compile-typescript)，找到并点击 “下载插件ZIP”，将压缩包保存到本地。

2. 上传并解压到指定目录
使用宝塔面板的文件管理功能，将下载的 ZIP 包上传到服务器的 HBuilderX 安装目录下的 plugins 文件夹中。
- 你的插件目录路径是：`/www/wwwroot/hx-cli/HBuilderX/plugins/`
- 重要：解压后，确保文件夹的名称就是 `compile-typescript`，不能带有任何版本号或后缀（例如 `compile-typescript-0.0.3` 是错误的）。

3. 安装插件依赖（关键）
compile-typescript 插件本身可能依赖 node_modules。解压完成后，进入该插件目录并安装依赖。
```bash
# 进入插件目录
cd /www/wwwroot/hx-cli/HBuilderX/plugins/compile-typescript

# 使用 HBuilderX 自带的 npm 安装依赖（推荐）
../npm/npm install

# 如果上述命令无效，可以尝试使用系统 npm
# npm install
```

4. 重启 CLI 服务
依赖安装完成后，需要重启 HBuilderX CLI 服务使插件生效。
```bash
# 先退出当前服务
./cli app quit

# 再重新启动
./cli open
```

#### 启动与打包
1. 启动 CLI 服务：
```bash
cd /www/wwwroot/hx-cli/HBuilderX
./cli open
```
使用 `ps -ef | grep HBuilderX` 确认进程已启动。

2. 登录账号（打包 H5 非必须，但建议登录以避免限制）：
```
./cli user login --username <你的DCloud账号> --password <你的密码>
```

3. 导入项目
```
./cli project open --path /www/wwwroot/project/blog-monorepo/packages/admin-mobile
``` 
建议使用绝对路径，可以减少路径错误

4. 执行 H5 打包
```
./cli publish --platform h5 --project /www/wwwroot/project/blog-monorepo/packages/admin-mobile
```
如果 cli 不在环境变量中，可以使用绝对路径：`/www/wwwroot/hx-cli/HBuilderX/cli publish h5 --project /www/wwwroot/project/blog-monorepo/packages/admin-mobile`。
打包产物默认位于项目目录下的 unpackage/dist/build/h5 中。

### 部署注意的问题

##### 关于 puppeteer 安装问题

1. 导出pdf在 CentOS 上会报错
2. 首先安装工具包以及安装chromium

```bash
sudo yum install epel-release

sudo yum install -y chromium
```

3. Puppeteer 导出的 pdf 会出现部分中文显示乱码

这并不是Puppeteer的问题，实际上是Linux字体库对中文支持不好的原因。
需要给服务器的Linux系统安装支持的中文字体库即可

```bash
# 查找文泉驿安装包
sudo yum search wqy

# 安装文泉驿字体
sudo yum install wqy-microhei-fonts.noarch -y
sudo yum install wqy-unibit-fonts.noarch -y
```

##### 关于数据备份功能（MongoDB Database Tools）

二进制备份/恢复依赖 `mongodump` 和 `mongorestore`，需安装 MongoDB Database Tools。

1. 下载地址：https://www.mongodb.com/try/download/database-tools
2. 解压后将 `bin` 目录路径配置到 `.env` 中的 `MONGODB_BIN_PATH`

```bash
# Windows 示例
MONGODB_BIN_PATH=C:\Program Files\MongoDB\Tools\100\bin

# Linux 示例
MONGODB_BIN_PATH=/usr/local/mongodb-database-tools/bin
```

留空则从系统 PATH 查找。Linux 也可直接安装到系统路径：

```bash
# CentOS
sudo yum install -y mongodb-database-tools
```
