// 百度千帆模型 API 代理, Bearer token 从环境变量读取, 不下发浏览器. 上游响应流式透传, 支持 chat/completions 的 SSE
import { Readable } from 'node:stream';

const Endpoint = 'https://qianfan.baidubce.com/v2';

export const QianfanProxy = {
    url: '/qianfan/(.*)',
    method: 'all',
    middleware: async ctx => {
        const key = process.env.QIANFAN_API_KEY;
        if (!key) {
            ctx.status = 500;
            ctx.body = { code: 1, message: '服务端未配置千帆密钥', data: null };
            return;
        }
        // 客户端中途断开时同步中断上游请求, 避免继续消耗 token
        const controller = new AbortController();
        ctx.res.on('close', () => {
            if (!ctx.res.writableFinished) {
                controller.abort();
            }
        });
        const { 0: path } = ctx.params;
        const hasBody = !['GET', 'HEAD'].includes(ctx.method);
        try {
            const response = await fetch(`${Endpoint}/${path}${ctx.querystring ? `?${ctx.querystring}` : ''}`, {
                method: ctx.method,
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${key}`
                },
                body: hasBody ? JSON.stringify(ctx.request.body || {}) : undefined,
                signal: controller.signal
            });
            ctx.status = response.status;
            ctx.type = response.headers.get('content-type') || 'application/json';
            ctx.set('Cache-Control', 'no-cache');
            ctx.body = Readable.fromWeb(response.body);
        } catch (e) {
            if (controller.signal.aborted) {
                return;
            }
            ctx.status = 502;
            ctx.body = { code: 1, message: e.message || '千帆请求失败', data: null };
        }
    }
};
