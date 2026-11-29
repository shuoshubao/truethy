// 百度千帆搜索, API Key 从环境变量读取, 不下发浏览器
const Endpoint = 'https://qianfan.baidubce.com/v2/ai_search/web_search';

export const BaiduSearch = {
    url: '/api/baidu-search',
    method: 'post',
    middleware: async ctx => {
        const started = Date.now();
        const key = process.env.BAIDU_SEARCH_API_KEY;
        if (!key) {
            ctx.status = 500;
            ctx.body = { code: 1, message: '服务端未配置百度搜索密钥', time: Date.now() - started, data: null };
            return;
        }
        try {
            const response = await fetch(Endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
                body: JSON.stringify(ctx.request.body || {})
            });
            const result = await response.json();
            if (!response.ok || result.code) {
                ctx.status = 400;
                ctx.body = {
                    code: 1,
                    message: `${result.code || response.status}: ${result.message || '搜索失败'}`,
                    time: Date.now() - started,
                    data: null
                };
                return;
            }
            ctx.body = { code: 0, message: '', time: Date.now() - started, data: result };
        } catch (e) {
            ctx.status = 502;
            ctx.body = { code: 1, message: e.message || '搜索请求失败', time: Date.now() - started, data: null };
        }
    }
};
