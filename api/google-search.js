// Google Custom Search JSON API, 密钥从环境变量读取, 不下发浏览器
const Endpoint = 'https://customsearch.googleapis.com/customsearch/v1';

export const GoogleSearch = {
    url: '/api/google-search',
    method: 'post',
    middleware: async ctx => {
        const started = Date.now();
        const key = process.env.GOOGLE_SEARCH_API_KEY;
        const cx = process.env.GOOGLE_SEARCH_CX;
        if (!key || !cx) {
            ctx.status = 500;
            ctx.body = { code: 1, message: '服务端未配置 Google 搜索密钥', time: Date.now() - started, data: null };
            return;
        }
        const { q, ...rest } = ctx.request.body || {};
        if (!q) {
            ctx.status = 400;
            ctx.body = { code: 1, message: '缺少搜索词 q', time: Date.now() - started, data: null };
            return;
        }
        const params = new URLSearchParams({ q, key, cx });
        Object.entries(rest).forEach(([name, value]) => {
            if (value !== undefined && value !== null) {
                params.set(name, String(value));
            }
        });
        try {
            const response = await fetch(`${Endpoint}?${params}`);
            const result = await response.json();
            if (result.error) {
                ctx.status = 400;
                ctx.body = {
                    code: 1,
                    message: `${result.error.code || 'Error'}: ${result.error.message || '搜索失败'}`,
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
