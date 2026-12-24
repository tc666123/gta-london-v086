# GTA London 上线核验

公开发行仓库为 [tc666123/gta-london-v086](https://github.com/tc666123/gta-london-v086/tree/public-batches) 的 public-batches 分支。GitHub Pages 由 Publish game 工作流发布 dist。正式游戏地址为 [Vercel](https://gta-london-v086.vercel.app/)。旧匿名临时地址已过期。

Vercel 当前关联另一份仓库副本。直接推送 public-batches 只会触发 Pages。每次发布要用已登录、已链接正式项目的 Vercel CLI 从同一 Git 提交导出 dist、vercel.json 和 .vercelignore，在干净的部署目录执行生产发布。不可把本机 .env、认证信息、原始素材、开发目录或私有部署日志打包。避免在副本更新 main 覆盖正式发布。

检查两站的 build-info.json 和 living/version.json，再核对更新模块及二进制模型的内容。测试启动、交互和浏览器实际加载的资源。若任一站失败，单独说明。新网址不会让公开仓库变私有。
