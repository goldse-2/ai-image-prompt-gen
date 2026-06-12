export async function onRequestGet(context) {
    const { env, request } = context;

    if (!env.SUBMISSIONS) {
        return Response.json({ ok: false, error: 'KV not configured' }, { status: 500 });
    }

    const url = new URL(request.url);
    const filter = url.searchParams.get('filter') || 'all';
    const limit = parseInt(url.searchParams.get('limit') || '50', 10);

    try {
        const list = await env.SUBMISSIONS.list({ limit });
        const submissions = [];

        for (const key of list.keys) {
            const data = await env.SUBMISSIONS.get(key.name);
            if (data) {
                const sub = JSON.parse(data);
                if (filter === 'all' || (filter === 'urgent' && sub.urgent)) {
                    submissions.push(sub);
                }
            }
        }

        submissions.sort((a, b) => b.timestamp - a.timestamp);

        const stats = {
            total: submissions.length,
            urgent: submissions.filter(s => s.urgent).length
        };

        return Response.json({ ok: true, submissions, stats });
    } catch (err) {
        return Response.json({ ok: false, error: err.message }, { status: 500 });
    }
}
