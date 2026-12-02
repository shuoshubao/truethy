// 百度千帆模型 API 代理, Bearer token 优先取请求头 Authorization, 没传则用环境变量. 上游响应流式透传, 支持 chat/completions 的 SSE
import { Readable } from 'node:stream';

const Endpoint = 'https://qianfan.baidubce.com/v2';

export const QianfanProxy = {
    url: '/qianfan/(.*)',
    method: 'all',
    middleware: async ctx => {
        // 调用方通过 Authorization: Bearer <key> 传了自己的 key 时优先使用, 没传才回退到环境变量
        const userKey = ctx
            .get('Authorization')
            .replace(/^Bearer\s+/i, '')
            .trim();
        const key = userKey || process.env.QIANFAN_API_KEY;
        if (!key) {
            ctx.status = 500;
            ctx.body = { code: 1, message: '请求头未携带千帆密钥, 服务端也未配置', data: null };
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
