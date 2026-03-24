# GitHub + Vercel 部署说明

本文用于把当前项目部署为可公开访问的线上静态站点。

适用范围:
- 当前仓库根目录是项目仓库
- 真正需要部署的前端应用位于 `web/`
- 前端技术栈为 `Vite + React`
- 当前数据存储在浏览器 `localStorage`

补充说明:
- 线上部署后,页面可从任何设备访问
- 业务数据不会自动跨设备同步
- 若需要在设备间转移数据,继续使用应用内的“导出备份 / 导入备份”

## 一、部署前确认

先在本地确认前端可以正常构建:

```bash
cd /Users/dylan/Downloads/学习执行器/web
npm install
npm run build
```

当前项目的生产构建产物目录为 `web/dist`。

## 二、推送到 GitHub

### 方式 A: 网页创建仓库 + Git 命令推送

1. 打开 GitHub,创建一个新仓库
2. 仓库名建议使用英文,例如 `single-track-executor`
3. 创建时不要勾选 README、`.gitignore`、License 初始化
4. 复制仓库地址,格式通常为:

```text
https://github.com/<你的用户名>/single-track-executor.git
```

5. 在本地仓库根目录执行:

```bash
cd /Users/dylan/Downloads/学习执行器
git remote add origin https://github.com/<你的用户名>/single-track-executor.git
git remote -v
git add .
git commit -m "chore: prepare deploy"
git push -u origin main
```

如果后续只是更新线上版本,常规流程就是:

```bash
cd /Users/dylan/Downloads/学习执行器
git add .
git commit -m "feat: update app"
git push
```

### 方式 B: 使用 GitHub CLI

若本机已安装并登录 `gh`,也可以直接执行:

```bash
cd /Users/dylan/Downloads/学习执行器
gh repo create single-track-executor --source=. --private --remote=origin --push
```

若你希望仓库公开,把 `--private` 改为 `--public`。

## 三、在 Vercel 导入 GitHub 仓库

1. 打开 Vercel 控制台
2. 点击 `Add New...` -> `Project`
3. 选择 GitHub 并授权
4. 找到刚刚推送的仓库,点击 `Import`

导入后,重点检查以下配置:

- `Root Directory`: `web`
- `Framework Preset`: `Vite`
- `Build Command`: `npm run build`
- `Output Directory`: `dist`

通常在选中 `web` 作为根目录后,Vercel 会自动识别 `Vite` 并填好构建配置;如果没有自动识别,就按上面的值手动填写。

然后点击 `Deploy`。

## 四、首次部署成功后的结果

部署成功后,Vercel 会给你一个默认域名,通常类似:

```text
https://single-track-executor.vercel.app
```

此时你就已经有了一个可公开访问的线上版本。

## 五、后续更新流程

以后每次改完代码并推送到 GitHub:

```bash
cd /Users/dylan/Downloads/学习执行器
git add .
git commit -m "feat: some update"
git push
```

Vercel 会自动触发新部署。

常见行为:
- 推送到生产分支后,会更新正式站点
- 推送其他分支或提交 PR 时,通常会生成一个预览地址

## 六、这个项目在 Vercel 上的注意事项

### 1. 这是静态站点,不需要后端

当前项目的数据保存在浏览器本地,因此不需要数据库或服务端 API 才能跑起来。

### 2. 数据不会自动跨设备同步

因为状态保存在浏览器 `localStorage`,所以:
- 同一网址在不同设备上可访问
- 但不同设备不会自动共享同一份数据
- 若要换设备延续使用,请先导出备份,再在另一台设备导入备份

### 3. 浏览器清理缓存可能导致本地数据丢失

如果浏览器清除了站点数据,`localStorage` 中的数据也可能被移除。建议定期导出备份文件。

## 七、建议的实际操作顺序

建议按这个顺序完成:

1. 先确认本地 `npm run build` 通过
2. 整理你希望推到远程的改动
3. 创建 GitHub 仓库并首次推送
4. 在 Vercel 导入仓库
5. 把 `Root Directory` 明确设为 `web`
6. 完成首次部署
7. 打开线上地址,验证首页、进展记录、设置页是否正常
8. 在设置页导出一份备份,保存到 iCloud Drive

## 八、上线后自检清单

部署完成后至少检查以下内容:

1. 首页是否正常展示当前核心任务
2. 设置页是否能新增任务、阶段和执行事项
3. 进展记录是否能新增、编辑、删除
4. 导出备份是否能成功下载 JSON 文件
5. 导入备份是否能恢复状态

## 九、若部署失败,优先检查这几项

### 构建失败

优先检查:
- 是否在 `web/` 目录安装了依赖
- `npm run build` 是否能在本地通过
- Vercel 的 `Root Directory` 是否错误地留在仓库根目录

### 打开页面空白或资源 404

优先检查:
- `Root Directory` 是否为 `web`
- `Output Directory` 是否为 `dist`
- 是否确实部署了最新一次推送

### 数据不见了

优先检查:
- 是否换了浏览器或设备
- 是否清理过站点数据
- 是否可以通过之前导出的 JSON 备份恢复

## 十、当前项目的推荐结论

对这个 MVP 来说,当前最合适的线上方案是:

- 代码托管: GitHub
- 站点部署: Vercel
- 数据转移: 应用内导出备份 + iCloud Drive 保存 JSON

这个组合的优点是:
- 免费
- 上线快
- 不需要后端
- 后续改动只需要 `git push`
