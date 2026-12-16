# truethy

本项目仅提供 HTTP 接口转发与代理，用于解决浏览器跨域访问限制。所有请求实时透传至目标服务器，平台不缓存、不记录、不存储任何请求内容、参数及用户数据。

如经本服务转发的内容违反相关法律法规，服务提供方愿承担相应法律责任。

## 本地运行

安装依赖:

```sh
npm install
```

部分接口的密钥由服务端补, 需要配置环境变量. 复制环境变量模板, 并在 `.env.local` 中填写自己的值:

```sh
cp .env.example .env.local
```

按需填写, 用到哪个接口就填对应的变量:

| 变量名                  | 用于                           | 说明                                                                   |
| ----------------------- | ------------------------------ | ---------------------------------------------------------------------- |
| `BAIDU_PAN_APP_KEY`     | `/pan-auth-url`, `/pan-token`  | 百度网盘 OAuth 应用的 App Key                                          |
| `BAIDU_PAN_SECRET_KEY`  | `/pan-token`                   | 百度网盘 OAuth 应用的 Secret Key                                       |
| `GOOGLE_SEARCH_API_KEY` | `/api/google-search`           | Google Custom Search JSON API 的 API Key                               |
| `GOOGLE_SEARCH_CX`      | `/api/google-search`           | Programmable Search Engine ID                                          |
| `BAIDU_SEARCH_API_KEY`  | `/api/baidu-search`            | 百度千帆搜索 API Key (Bearer token)                                    |
| `QIANFAN_API_KEY`       | `/qianfan/*`                   | 百度千帆模型 API Key (Bearer token), 调用方没在请求头带 key 时才会用到 |
| `TOKENHUB_API_KEY`      | `/tokenhub/*`                  | TokenHub 模型 API Key (`sk-...`), 调用方没在请求头带 key 时才会用到  |

`.env.local` 已被 Git 忽略, 不要提交真实凭据. 部署到 Vercel 时, 在项目设置中配置相同的环境变量.

启动本地服务:

```sh
npm start
```

用 Vercel 本地开发环境启动:

```sh
npm run dev
```

## 接口

| 路径前缀              | 目标域名                           | 说明                 |
| --------------------- | ---------------------------------- | -------------------- |
| `/fanyi/`             | `https://fanyi.baidu.com`          | 百度翻译             |
| `/youdao/`            | `https://dict.youdao.com`          | 有道词典发音         |
| `/baidupan/`          | `https://pan.baidu.com`            | 百度网盘开放平台     |
| `/baiduopen/`         | `https://openapi.baidu.com`        | 百度开放平台         |
| `/baiduupload/`       | `https://d.pcs.baidu.com`          | 百度网盘上传         |
| `/aip/`               | `https://aip.baidubce.com`         | 百度智能云语音合成   |
| `/bdaitts/`           | `https://tsn.baidu.com`            | 百度语音合成         |
| `/doubaotts/`         | `https://openspeech.bytedance.com` | 豆包语音合成         |
| `/tinify/`            | `https://api.tinify.com`           | TinyPNG 图片压缩     |
| `/tokenhub/`          | `https://tokenhub.tencentmaas.com` | TokenHub 按量版      |
| `/tokenplan/`         | `https://tokenhub.tencentmaas.com` | TokenHub 个人版      |
| `/wikipedia/`         | `https://zh.wikipedia.org`         | 维基百科             |
| `/eastmoney/`         | `https://push2.eastmoney.com`      | 东方财富行情         |
| `/eastmoneysearch/`   | `https://searchapi.eastmoney.com`  | 东方财富名称/代码搜索 |

## 签名代理

| 路径            | 方法 | 目标域名                               | 说明                                                                       |
| --------------- | ---- | -------------------------------------- | -------------------------------------------------------------------------- |
| `/api/tokenhub` | POST | `https://tokenhub.tencentcloudapi.com` | TokenHub 腾讯云 API 签名代理，接收 `{ action, params, secretId, secretKey }` |
| `/tokenhub/*` | ALL | `https://tokenhub.tencentmaas.com` | TokenHub 模型 API 代理 (OpenAI 协议), 请求头带 `Authorization: Bearer <key>` 时用调用方的 key, 没带则由服务端补, 响应流式透传 |
| `/api/google-search` | POST | `https://customsearch.googleapis.com` | Google Custom Search 代理，接收 `{ q, num?, ... }`，密钥由服务端补 |
| `/api/baidu-search` | POST | `https://qianfan.baidubce.com` | 百度千帆搜索代理，body 按百度文档构造，Bearer token 由服务端补 |
| `/qianfan/*` | ALL | `https://qianfan.baidubce.com/v2` | 百度千帆模型 API 代理，如 `/qianfan/models`、`/qianfan/chat/completions`，请求头带 `Authorization: Bearer <key>` 时用调用方的 key, 没带则由服务端补, 响应流式透传 |
