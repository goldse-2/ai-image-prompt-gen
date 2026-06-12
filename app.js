let parsedData = null;

const uploadZone   = document.getElementById('uploadZone');
const fileInput    = document.getElementById('fileInput');
const uploadEmpty  = document.getElementById('uploadEmpty');
const uploadFilled = document.getElementById('uploadFilled');
const fileNameEl   = document.getElementById('fileName');
const clearFile    = document.getElementById('clearFile');
const taskType     = document.getElementById('taskType');
const remarks      = document.getElementById('remarks');
const urgentCheck  = document.getElementById('urgentCheck');
const urgentRow    = document.getElementById('urgentRow');
const urgentDesc   = document.getElementById('urgentDesc');
const submitBtn    = document.getElementById('submitBtn');
const statusEl     = document.getElementById('status');
const previewEmpty   = document.getElementById('previewEmpty');
const previewContent = document.getElementById('previewContent');

uploadZone.addEventListener('click', () => fileInput.click());
uploadZone.addEventListener('dragover', e => { e.preventDefault(); uploadZone.classList.add('drag'); });
uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('drag'));
uploadZone.addEventListener('drop', e => {
    e.preventDefault();
    uploadZone.classList.remove('drag');
    const f = e.dataTransfer.files[0];
    if (f) loadFile(f);
});
fileInput.addEventListener('change', e => { if (e.target.files[0]) loadFile(e.target.files[0]); });
clearFile.addEventListener('click', e => { e.stopPropagation(); resetFile(); });
taskType.addEventListener('change', updateSubmitState);

urgentCheck.addEventListener('change', () => {
    const on = urgentCheck.checked;
    urgentRow.classList.toggle('active', on);
    urgentDesc.textContent = on ? '开启' : '关闭';
    submitBtn.classList.toggle('urgent', on);
    submitBtn.textContent = on ? '🔴 加急提交到钉钉' : '提交到钉钉';
});

function loadFile(file) {
    if (!file.name.match(/\.(xlsx|xls)$/i)) { alert('请上传 Excel 文件（.xlsx 或 .xls）'); return; }
    const reader = new FileReader();
    reader.onload = e => {
        try {
            const wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
            parsedData = parseWorkbook(wb, file.name);
            fileNameEl.textContent = file.name;
            uploadEmpty.hidden = true;
            uploadFilled.hidden = false;
            renderPreview();
            updateSubmitState();
        } catch (err) { alert('解析失败：' + err.message); }
    };
    reader.readAsArrayBuffer(file);
}

function resetFile() {
    parsedData = null;
    fileInput.value = '';
    uploadEmpty.hidden = false;
    uploadFilled.hidden = true;
    previewEmpty.hidden = false;
    previewContent.hidden = true;
    updateSubmitState();
}

function updateSubmitState() {
    submitBtn.disabled = !(parsedData && taskType.value);
}

function parseWorkbook(wb, fileN) {
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
    const data = { fileName: fileN, submitTime: new Date().toLocaleString('zh-CN'), basicInfo: {}, images: [] };
    let inImages = false;
    let section = '主图';

    for (const row of rows) {
        const c0 = s(row[0]), c1 = s(row[1]), c2 = s(row[2]), c3 = s(row[3]), c4 = s(row[4]);
        if      (c0 === '型号')           data.basicInfo['型号']    = c1;
        else if (c0 === '交表时间')        data.basicInfo['交表时间'] = fmtDate(row[3] || row[1]);
        else if (c0 === '变体数及图片套数') data.basicInfo['整体要求'] = c1;
        else if (c0 === '补充描述')        data.basicInfo['补充描述'] = c1 || row.slice(1).map(s).filter(Boolean).join(' ');
        else if (c0 === '图片序号')        inImages = true;
        else if (/^(A\+要求|高级A\+|高A\+要求|A\+图片|品牌故事)/.test(c0)) { section = 'A+'; inImages = false; }
        else if (/^主图/.test(c0) && !inImages) { section = '主图'; }
        else if (inImages && /^\d+$/.test(c0)) {
            data.images.push({ 序号: c0, 区域: section, 图片要求: c2, 参考链接: c3, 文案: c4 });
        }
    }
    data.basicInfo['图片数量'] = data.images.length + ' 张';
    return data;
}

function s(v) { return String(v ?? '').trim(); }
function fmtDate(v) {
    if (!v) return '';
    if (typeof v === 'number') {
        try { const d = XLSX.SSF.parse_date_code(v); return `${d.y}-${pad(d.m)}-${pad(d.d)}`; } catch { return String(v); }
    }
    return String(v);
}
function pad(n) { return String(n).padStart(2, '0'); }

function renderPreview() {
    if (!parsedData) return;
    document.getElementById('previewBadge').textContent = parsedData.basicInfo['型号'] || '';
    document.getElementById('previewBasic').innerHTML = Object.entries(parsedData.basicInfo)
        .map(([k, v]) => v ? `<span class="chip"><span class="chip-key">${k}</span><span class="chip-val">${v}</span></span>` : '')
        .join('');

    const imagesEl = document.getElementById('previewImages');
    if (!parsedData.images.length) {
        imagesEl.innerHTML = '<p style="color:#9ca3af;font-size:0.85rem;padding:4px 0">未检测到图片需求行</p>';
    } else {
        imagesEl.innerHTML = `<h4>图片需求（${parsedData.images.length} 张）</h4>` +
            parsedData.images.map(img => {
                const size = (img.图片要求.match(/(\d{3,4}[*×x]\d{3,4})/i) || [])[1] || '';
                return `<div class="img-row">
                    <div class="img-row-head">
                        <span class="img-num">第 ${img.序号} 张</span>
                        ${img.区域 !== '主图' ? `<span class="img-section">${img.区域}</span>` : ''}
                        ${size ? `<span class="img-size">${size}</span>` : ''}
                    </div>
                    ${imgLine('要求', img.图片要求)}
                    ${imgLine('文案', img.文案)}
                    ${img.参考链接 ? `<div class="img-line"><span class="img-label">链接</span><span style="color:#6366f1;word-break:break-all">${img.参考链接.slice(0,80)}${img.参考链接.length > 80 ? '…' : ''}</span></div>` : ''}
                </div>`;
            }).join('');
    }
    previewEmpty.hidden = true;
    previewContent.hidden = false;
}

function imgLine(label, val) {
    if (!val) return '';
    return `<div class="img-line"><span class="img-label">${label}</span><span>${esc(val)}</span></div>`;
}
function esc(str) { return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

submitBtn.addEventListener('click', async () => {
    if (!parsedData || !taskType.value) return;
    setStatus('发送中...', 'busy');
    submitBtn.disabled = true;

    try {
        const res = await fetch('/api/notify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                taskType: taskType.value,
                remarks: remarks.value.trim(),
                urgent: urgentCheck.checked,
                data: parsedData
            })
        });
        const json = await res.json();
        if (res.ok && json.ok) {
            setStatus('已发送到钉钉！', 'ok');
            setTimeout(resetAll, 3000);
        } else {
            setStatus('发送失败：' + (json.error || res.status), 'err');
            submitBtn.disabled = false;
        }
    } catch (err) {
        setStatus('网络错误：' + err.message, 'err');
        submitBtn.disabled = false;
    }
});

function setStatus(msg, cls) {
    statusEl.textContent = msg;
    statusEl.className = 'status ' + cls;
}

function resetAll() {
    resetFile();
    taskType.value = '';
    remarks.value = '';
    urgentCheck.checked = false;
    urgentRow.classList.remove('active');
    urgentDesc.textContent = '关闭';
    submitBtn.classList.remove('urgent');
    submitBtn.textContent = '提交到钉钉';
    statusEl.className = 'status';
    statusEl.textContent = '';
}
