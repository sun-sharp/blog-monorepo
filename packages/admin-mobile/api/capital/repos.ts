import { capitalRequest } from '../../utils/request';

const basic = '/repos';

// ---------- 仓库列表 ----------
export function getRepos(): Promise<any> {
  return capitalRequest({ url: basic, method: 'GET' });
}

// ---------- 目录树 ----------
export function getTree(repoId: string, data: { path: string }): Promise<any> {
  return capitalRequest({
    url: `${basic}/${repoId}/tree`,
    method: 'GET',
    data,
  });
}

// ---------- 读文件 ----------
export function getFile(repoId: string, data: { path: string }): Promise<any> {
  return capitalRequest({
    url: `${basic}/${repoId}/file`,
    method: 'GET',
    data,
  });
}

// ---------- 写文件（新建 / 保存共用） ----------
export function writeFile(repoId: string, data: { path: string; content: string }): Promise<any> {
  return capitalRequest({
    url: `${basic}/${repoId}/file`,
    method: 'PUT',
    data,
  });
}

// ---------- 删除文件 ----------
export function removeFile(repoId: string, data: { path: string }): Promise<any> {
  return capitalRequest({
    url: `${basic}/${repoId}/file`,
    method: 'DELETE',
    data,
  });
}

// ---------- 删除目录 ----------
export function removeDir(repoId: string, data: { path: string }): Promise<any> {
  return capitalRequest({
    url: `${basic}/${repoId}/dir`,
    method: 'DELETE',
    data,
  });
}

// ---------- 新建目录 ----------
export function mkdir(repoId: string, data: { path: string }): Promise<any> {
  return capitalRequest({
    url: `${basic}/${repoId}/dir`,
    method: 'POST',
    data,
  });
}

// ---------- 整个仓库提交并推送 ----------
export function commitPush(repoId: string, data: { message: string }): Promise<any> {
  return capitalRequest({
    url: `${basic}/${repoId}/commit-push`,
    method: 'POST',
    data,
  });
}

// ---------- 打标签 ----------
export function addTag(repoId: string, data: { tag: string; message?: string }): Promise<any> {
  return capitalRequest({
    url: `${basic}/${repoId}/tag`,
    method: 'POST',
    data,
  });
}

// ---------- 推送指定标签 ----------
export function pushTag(repoId: string, data: { tag: string }): Promise<any> {
  return capitalRequest({
    url: `${basic}/${repoId}/tag/push`,
    method: 'POST',
    data,
  });
}

// ---------- 分支列表 ----------
export function getBranches(repoId: string): Promise<any> {
  return capitalRequest({
    url: `${basic}/${repoId}/branches`,
    method: 'GET',
  });
}

// ---------- 切换分支 ----------
export function checkout(repoId: string, data: { branch: string }): Promise<any> {
  return capitalRequest({
    url: `${basic}/${repoId}/checkout`,
    method: 'POST',
    data,
  });
}

// ---------- 拉取远端 ----------
export function pull(repoId: string): Promise<any> {
  return capitalRequest({
    url: `${basic}/${repoId}/pull`,
    method: 'POST',
    timeout: 60 * 1000,
  });
}

// ---------- 仓库状态（含变更文件） ----------
export function getStatus(repoId: string): Promise<any> {
  return capitalRequest({
    url: `${basic}/${repoId}/status`,
    method: 'GET',
  });
}

// ---------- 还原单个文件 ----------
export function discardFile(repoId: string, data: { path: string }): Promise<any> {
  return capitalRequest({
    url: `${basic}/${repoId}/change?path=${encodeURIComponent(data.path)}`,
    method: 'DELETE',
  });
}

// ---------- 全部还原 ----------
export function discardAll(repoId: string): Promise<any> {
  return capitalRequest({
    url: `${basic}/${repoId}/changes`,
    method: 'DELETE',
  });
}

// ---------- 启动构建 ----------
export function startBuild(repoId: string, type: string): Promise<any> {
  return capitalRequest({
    url: `${basic}/${repoId}/build/${type}`,
    method: 'POST',
    timeout: 60 * 60 * 1000,
  });
}

// ---------- 部署（node-server） ----------
export function deployBuild(repoId: string, type: string, data: { env: 'dev' | 'prod' }): Promise<any> {
  return capitalRequest({
    url: `${basic}/${repoId}/build/${type}/deploy`,
    method: 'POST',
    data,
    timeout: 60 * 60 * 1000,
  });
}

// ---------- 查询任务进度 ----------
export function getBuildTask(repoId: string, taskId: string): Promise<any> {
  return capitalRequest({
    url: `${basic}/${repoId}/build-task/${taskId}`,
    method: 'GET',
  });
}

// ---------- admin-mobile H5 打包 ----------
export function startAdminMobileBuild(repoId: string): Promise<any> {
  return capitalRequest({
    url: `${basic}/${repoId}/build/admin-mobile`,
    method: 'POST',
    timeout: 15 * 60 * 1000, // 15 分钟
  });
}
