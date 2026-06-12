const loadingState = document.getElementById('loadingState');
const emptyState = document.getElementById('emptyState');
const submissionsList = document.getElementById('submissionsList');
const filterSelect = document.getElementById('filterSelect');
const statsEl = document.getElementById('stats');

let allData = [];

async function loadSubmissions() {
    loadingState.hidden = false;
    submissionsList.innerHTML = '';
    emptyState.hidden = true;

    const filter = filterSelect.value;

    try {
        const res = await fetch(`/api/submissions?filter=${filter}&limit=100`);
        const json = await res.json();

        if (!res.ok || !json.ok) {
            throw new Error(json.error || 'Failed to load');
        }

        allData = json.submissions || [];
        renderStats(json.stats);
        renderSubmissions(allData);
    } catch (err) {
        loadingState.innerHTML = `<p style="color:#ef4444">加载失败：${err.message}</p>`;
    }
}

function renderStats(stats) {
    if (!stats) return;
    statsEl.innerHTML = `
        <div class="stat-card">
            <div class="stat-val">${stats.total}</div>
            <div class="stat-label">总需求数</div>
        </div>
        <div class="stat-card red">
            <div class="stat-val">${stats.urgent}</div>
            <div class="stat-label">加急任务</div>
        </div>
    `;
}

function renderSubmissions(subs) {
    loadingState.hidden = true;

    if (subs.length === 0) {
        emptyState.hidden = false;
        return;
    }

    submissionsList.innerHTML = subs.map(sub => {
        const d = sub.data;
        const info = d.basicInfo;
        const hasRemarks = sub.remarks && sub.remarks.trim();

        return `<div class="sub-card ${sub.urgent ? 'urgent' : ''}">
            <div class="sub-card-head">
                <div class="sub-card-title">
                    <span class="sub-product">${info['型号'] || '未知产品'}</span>
                    <span class="tag tag-type">${sub.taskType}</span>
                    ${sub.urgent ? '<span class="tag tag-urgent">加急</span>' : ''}
                </div>
                <div class="sub-meta">
                    ${sub.createdAt ? new Date(sub.createdAt).toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                </div>
            </div>
            <div class="sub-body">
                ${info['交表时间'] ? `<span class="sub-chip">交表 ${info['交表时间']}</span>` : ''}
                ${info['图片数量'] ? `<span class="sub-chip">${info['图片数量']}</span>` : ''}
                ${info['整体要求'] ? `<span class="sub-chip">${info['整体要求'].slice(0, 30)}${info['整体要求'].length > 30 ? '…' : ''}</span>` : ''}
            </div>
            ${hasRemarks ? `<div class="sub-remarks">${esc(sub.remarks)}</div>` : ''}
            ${d.images.length > 0 ? `
                <span class="sub-toggle" onclick="toggleImages(this)">查看图片需求 ↓</span>
                <div class="sub-images" hidden>
                    ${d.images.slice(0, 5).map(img => `
                        <div class="sub-img-row">
                            <span class="sub-img-num">#${img.序号}</span>
                            <span>${esc((img.图片要求 || '').slice(0, 60))}${(img.图片要求 || '').length > 60 ? '…' : ''}</span>
                        </div>
                    `).join('')}
                    ${d.images.length > 5 ? `<div style="font-size:0.8rem;color:#9ca3af;padding:4px 0">... 还有 ${d.images.length - 5} 张</div>` : ''}
                </div>
            ` : ''}
        </div>`;
    }).join('');
}

function toggleImages(el) {
    const imagesDiv = el.nextElementSibling;
    const hidden = imagesDiv.hidden;
    imagesDiv.hidden = !hidden;
    el.textContent = hidden ? '收起 ↑' : '查看图片需求 ↓';
}

function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

filterSelect.addEventListener('change', loadSubmissions);

loadSubmissions();
