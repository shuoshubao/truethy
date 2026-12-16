# truethy

## 项目简介

部署在 Vercel 的接口代理与转发服务，域名 https://truethy.vercel.app/ 。基于 Koa + Vercel Serverless Functions，为 `english-word`（网页版）、`english-mini`（小程序）、`dev-kit` 等前端项目提供跨域代理、百度网盘 OAuth、TokenHub 签名代理。首页 `GET /` 返回 hello world。

## 技术栈

- Node.js，ES Module（`package.json` 中 `"type": "module"`），用 `import` / `export`，不写 `require`
- Koa + `@koa/router` + `@koa/bodyparser` + `@koa/cors`
- 部署走 Vercel（`vercel.json`）：`index.js` 由 `@vercel/node` 托管，所有路径都转发给它
- 本地：`npm start` 起在 3000 端口；`npm run dev` 用 `vercel dev`

## 代码规范

编写或修改代码时严格遵守以下规则:

1. **语法**: 使用最新语法特性, 无需兼容旧版本运行时.
2. **命名**: 统一使用驼峰风格. 变量, 函数, 参数, 属性等用小驼峰 (`camelCase`), 常量用大驼峰 (`PascalCase`). 禁止 snake_case, kebab-case, 全大写下划线等其他风格.
3. **符号**: 所有标点使用英文半角符号, 禁止中文标点; 字符串内容和注释同样适用.

## 目录结构

```
index.js              Koa 入口，首页路由 + 加载 api/index.js 导出的所有路由
vercel.json           部署配置（单 build + 通配 route）
api/
  index.js            汇总导出所有接口处理器
  tokenhub.js         TokenHub TC3 签名代理 (/api/tokenhub) + 模型 API 代理 (/tokenhub/*, Bearer key 没传由服务端补)
  google-search.js    Google Custom Search 代理（服务端补 key/cx，结果原样返回）
  baidu-search.js     百度千帆搜索代理（服务端补 Bearer token，结果原样返回）
  qianfan.js          百度千帆模型 API 代理 (Bearer token 优先取请求头, 没传由服务端补, 响应流式透传, 支持 SSE)
  proxy/
    config.js         通用转发的域名映射表
    index.js          通用转发 + 百度 dlink 下载代理
    pan.js            百度网盘 OAuth（从环境变量读取密钥，不下发浏览器）
```

## 接口约定

每个接口模块导出形如 `{ url, method, middleware }` 的常量，由 `api/index.js` 汇总，`index.js` 遍历注册到 Koa Router。新增接口只需在 `api/` 下建模块并在 `api/index.js` 加一行导出。

- 通用转发路由 `/:target/(.*)`：`target` 必须在 `proxy/config.js` 的 `ProxyConfig` 里登记，未在表中登记的一律 404
- 具体路由（`/dl`、`/pan-*`、`/api/tokenhub`、`/api/google-search`、`/api/baidu-search`）在 `api/index.js` 里排在 `proxy/index.js` 之前，避免被通配路由抢占

### 接口一览

| 路径                  | 方法 | 说明                                                         |
| --------------------- | ---- | ------------------------------------------------------------ |
| `/`                   | GET  | 首页，返回 hello world                                       |
| `/api/tokenhub`       | POST | TokenHub 通用签名代理，`{ action, params, secretId, secretKey }`，返回 `{ code, message, time, data }`，`data` 为腾讯云 Response |
| `/tokenhub/(.*)`      | ALL  | TokenHub 模型 API 代理 (OpenAI 协议), 路径拼到 `https://tokenhub.tencentmaas.com/`, 如 `/tokenhub/v1/chat/completions`; 请求头带 `Authorization: Bearer <key>` 时用调用方的 key, 没带则由服务端补 `TOKENHUB_API_KEY`; 响应流式透传, 支持 SSE |
| `/api/google-search`  | POST | Google Custom Search，`{ q, num?, start?, gl?, hl? ... }`，key/cx 由服务端补，`data` 为 Google 原样响应 |
| `/api/baidu-search`   | POST | 百度千帆搜索，body 按百度文档构造（`messages` / `search_source` / `resource_type_filter` 等），Bearer token 由服务端补，`data` 为百度原样响应 |
| `/qianfan/(.*)`       | ALL  | 百度千帆模型 API 代理，路径拼到 `https://qianfan.baidubce.com/v2/` 后，如 `/qianfan/models`、`/qianfan/chat/completions`；请求头带 `Authorization: Bearer <key>` 时用调用方的 key, 没带则由服务端补; 状态码和响应体原样流式透传 |
| `/dl`                 | GET  | 跟随百度 dlink 的 302 下载文件（仅允许百度域名）             |
| `/pan-auth-url`       | GET  | 生成百度网盘授权 URL，client_id 由服务端补                   |
| `/pan-token`          | POST | 换取 / 刷新百度网盘 token，client_secret 由服务端补          |
| `/tinify/(.*)`        | ALL  | TinyPNG 图片压缩转发，如 `/shrink`、`/output/:id`            |
| `/:target/(.*)`       | ALL  | 通用域名转发，见 `proxy/config.js`                           |

## 注意事项

- 百度网盘 AppKey / SecretKey 通过 `BAIDU_PAN_APP_KEY` 和 `BAIDU_PAN_SECRET_KEY` 环境变量配置；本地可参考 `.env.example` 创建 `.env.local`。前端只持有用户自己的 access_token / refresh_token，不接触应用密钥。
- Google 搜索通过 `GOOGLE_SEARCH_API_KEY`（API Key）和 `GOOGLE_SEARCH_CX`（Programmable Search Engine ID）环境变量配置，免费额度 100 次/天。前端只传 `q` 等查询参数，密钥不下发浏览器。
- 百度搜索通过 `BAIDU_SEARCH_API_KEY` 环境变量配置，免费额度 1500 次/月（约 50 次/天），未开后付费时超额只报错不扣费。前端按百度文档构造 body，服务端只补 Bearer token，不解释业务参数。
- 千帆模型 API 的 key 优先取请求头 `Authorization: Bearer <key>` (调用方自带 key, 用完即丢, 不落盘), 没带时才回退到 `QIANFAN_API_KEY` 环境变量. 按 token 计费, 不带 key 的请求消耗的是服务端额度, `/qianfan/*` 是无鉴权的开放代理, 任何人拿到域名都能消耗额度; 只把域名给可信的前端项目使用, 不要对外公开. 客户端断开会同步中断上游请求. `vercel.json` 的 `Access-Control-Allow-Headers` 需显式列出 `Authorization`, 通配符 `*` 不覆盖它.
- `api/proxy/pan.js` 的路由导出放在 `proxy/index.js` 之前，避免 `/pan-*` 被通用通配路由 `/:target/(.*)` 抢占。
- TinyPNG 压缩结果从 201 响应的 `output.url` 取，下载 / resize / convert 走 `/tinify/output/:id`（output.url 有效期 8 小时）。
- `/api/tokenhub` 只做签名与转发，不解释业务参数：`action` / `params` 按腾讯云 API 文档填写，`data` 字段保持上游原样，翻页、时间范围、数据合并由调用方处理。SecretId / SecretKey 是腾讯云账号密钥 (用于查询用量等), 必须由调用方传入, 服务端不读环境变量、不落盘; 没传则返回 400。
- TokenHub 有两套 key, 不要混用: 腾讯云账号的 SecretId / SecretKey 用于 `/api/tokenhub` 的 TC3 签名 (查询用量等), 不给默认值; `sk-...` 形式的模型 API Key 用于 `/tokenhub/*` 的 OpenAI 协议模型调用, 优先取请求头 `Authorization: Bearer <key>`, 没带才回退 `TOKENHUB_API_KEY` 环境变量. 模型调用按 token 计费, 不带 key 的请求消耗的是服务端额度, `/tokenhub/*` 是无鉴权的开放代理, 只把域名给可信的前端项目使用. 客户端断开会同步中断上游请求.
- 部署到 Vercel 后接口自动生效；本地新增环境变量后需同步到 Vercel 的服务设置里。
- 新增通用转发目标只需在 `api/proxy/config.js` 的 `ProxyConfig` 里加一项，并在 `README.md` 的接口表补一行；路由无需改动。
