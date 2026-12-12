'use strict';
const data = window.ATLAS;
const $ = id => document.getElementById(id);
const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sourceById = new Map(data.sources.map(source => [source.id, source]));
const modeById = new Map(data.modes.map(mode => [mode.id, mode]));
const icons = {
 ads:'<rect x="3" y="5" width="26" height="22" rx="4"/><path d="m10 16 4 4 8-9M7 10h4"/>',
 share:'<circle cx="16" cy="16" r="12"/><path d="M16 4v12l8 9M16 16H4"/>',
 bag:'<path d="M6 10h20l2 18H4Z"/><path d="M11 12V9a5 5 0 0 1 10 0v3"/>',
 box:'<path d="m4 9 12-6 12 6v15l-12 6-12-6Zm0 0 12 6 12-6M16 15v15M10 6l12 6"/>',
 live:'<rect x="3" y="7" width="20" height="20" rx="5"/><path d="m23 13 6-4v16l-6-4M10 14l6 3-6 3Z"/>',
 book:'<path d="M16 8C11 4 6 5 3 6v21c4-1 9-1 13 2 4-3 9-3 13-2V6c-3-1-8-2-13 2v21"/>',
 service:'<path d="M20 4a8 8 0 0 0-9 10L3 23a4 4 0 0 0 6 6l9-9a8 8 0 0 0 10-9l-6 5-5-5Z"/>',
 members:'<circle cx="12" cy="11" r="5"/><path d="M2 28v-3a10 10 0 0 1 20 0v3M23 7a5 5 0 0 1 0 10M26 20a8 8 0 0 1 4 7"/>',
 tool:'<rect x="3" y="5" width="26" height="23" rx="5"/><path d="M3 12h26m-19 6-3 3 3 3m12-6 3 3-3 3m-4-7-3 8"/>',
 network:'<rect x="12" y="2" width="9" height="8" rx="2"/><rect x="2" y="22" width="9" height="8" rx="2"/><rect x="22" y="22" width="9" height="8" rx="2"/><path d="M16 10v6H6v6m10-6h10v6"/>'
};
const dialog = $('detail-dialog');
let previousFocus;
let activePlatform = '全部';

function sourceLinks(ids) {
 return ids.map(id => sourceById.get(id)).filter(Boolean).map(source => `<a href="${escapeHTML(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(source.title)} <span>（${escapeHTML(source.date)}）</span></a>`).join('');
}
function openDialog(context, html) {
 if (!dialog.open) previousFocus = document.activeElement;
 $('dialog-context').textContent = context;
 $('dialog-content').innerHTML = html;
 document.body.classList.add('modal-open');
 if (!dialog.open) dialog.showModal();
 dialog.scrollTop = 0;
 $('close-dialog').focus();
}
function closeDialog() { dialog.close(); }
dialog.addEventListener('close', () => {
 document.body.classList.remove('modal-open');
 if (previousFocus && previousFocus.isConnected) previousFocus.focus();
});
$('close-dialog').addEventListener('click', closeDialog);
dialog.addEventListener('click', event => {
 if (event.target !== dialog) return;
 const rect = dialog.getBoundingClientRect();
 if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeDialog();
});
function showCase(id) {
 const item = data.cases.find(c => c.id === id);
 if (!item) return;
 const fields = Object.entries(item.fields).map(([label, value]) => `<section class="dialog-field ${label.includes('证据') || label.includes('边界') || label.includes('拆解') ? 'wide' : ''}"><h3>${escapeHTML(label)}</h3><p>${escapeHTML(value)}</p></section>`).join('');
 const extra = id === 'xianyu' ? '<div class="dialog-unknown"><strong>历史原图入口，当前直访受限：</strong><a href="https://www.liezhe.com/wp-content/uploads/jt-case-xianyu-2022-770jian.jpg" target="_blank" rel="noopener noreferrer">交易主页截图原链接</a> · <a href="https://www.liezhe.com/wp-content/uploads/jt-case-xianyu-2016-diyibi.jpg" target="_blank" rel="noopener noreferrer">商品截图原链接</a><p>本网站依据本轮可读原文与图片说明展开分析，未重新逐像素核验原图。没有当前在售商品或实时卖家主页。</p></div>' : '';
 openDialog(`${item.platform} · ${item.name}`, `<p class="eyebrow">${escapeHTML(item.modes.map(m => modeById.get(m).name).join(' / '))}</p><h2 id="detail-title">${escapeHTML(item.title)}</h2><p class="dialog-lead">${escapeHTML(item.summary)}</p><div class="dialog-status">证据状态：${escapeHTML(item.state)}</div><div class="dialog-fields">${fields}</div>${extra}<div class="dialog-sources"><h3>原始材料与证据来源</h3>${sourceLinks(item.refs)}</div><p class="dialog-unknown">本页的“机制”解释属于研究分析；收入、成本和成功原因未获独立审计或因果验证。历史价格不代表当前报价。资料复核：${data.updated}。</p>`);
}
function showMode(id) {
 const mode = modeById.get(id);
 if (!mode) return;
 const related = data.cases.filter(c => c.modes.includes(id));
 const examples = related.map(c => `<button type="button" class="detail-button" data-case="${c.id}">${escapeHTML(c.name)}</button>`).join(' ');
 openDialog('赚钱方式', `<p class="eyebrow">付款、成交与交付</p><h2 id="detail-title">${escapeHTML(mode.name)}</h2><p class="dialog-lead">${escapeHTML(mode.short)}</p><div class="dialog-fields">${[['谁付款',mode.payer],['卖什么',mode.product],['如何成交和交付',mode.path],['现金与时间成本',mode.cost],['需要留意的条件',mode.risk]].map(([title,text])=>`<section class="dialog-field ${title.includes('条件')?'wide':''}"><h3>${title}</h3><p>${escapeHTML(text)}</p></section>`).join('')}</div><div class="dialog-sources"><h3>用真实案例理解</h3>${examples || '<p>本轮没有足够的具名经营案例，仅保留机制与规则，不将代码或报价当作盈利证明。</p>'}</div><div class="dialog-sources"><h3>资料入口</h3>${sourceLinks(mode.refs)}</div>`);
 $('dialog-content').querySelectorAll('[data-case]').forEach(button => button.addEventListener('click', () => showCase(button.dataset.case)));
}
$('mode-grid').innerHTML = data.modes.map(mode => `<button type="button" class="mode-card" data-mode="${mode.id}" aria-label="了解${mode.name}"><span class="mode-icon"><svg viewBox="0 0 34 34" aria-hidden="true">${icons[mode.icon]}</svg></span><h3>${mode.name}</h3><p>${mode.short}</p><span class="plus" aria-hidden="true">+</span></button>`).join('');
$('mode-grid').querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => showMode(button.dataset.mode)));
$('mode-filter').insertAdjacentHTML('beforeend', data.modes.map(mode => `<option value="${mode.id}">${mode.name}</option>`).join(''));
const platforms = ['全部','小红书','哔哩哔哩','知乎','微信公众号','快手','闲鱼','海外'];
$('platform-filters').innerHTML = platforms.map(platform => `<button class="filter-chip" type="button" aria-pressed="${platform==='全部'}" data-platform="${platform}">${platform}</button>`).join('');
function renderCases() {
 const keyword = $('case-search').value.trim().toLocaleLowerCase();
 const mode = $('mode-filter').value;
 const shown = data.cases.filter(item => (activePlatform === '全部' || item.platform === activePlatform) && (mode === 'all' || item.modes.includes(mode)) && (!keyword || JSON.stringify(item).toLocaleLowerCase().includes(keyword)));
 $('case-count').textContent = `${shown.length} 个案例${shown.length !== data.cases.length ? `，共 ${data.cases.length} 个` : ' · 中国平台与海外'}（目的性选择，非总体样本）`;
 $('empty-state').hidden = shown.length > 0;
 $('case-grid').innerHTML = shown.map(item => `<article class="case-card"><div class="case-visual" style="--tone:${item.tone}"><span class="case-platform">${escapeHTML(item.platform)}</span><span class="case-monogram">${escapeHTML(item.mono)}</span></div><div class="case-info"><span class="case-state ${item.kind}">${escapeHTML(item.state)}</span><h3>${escapeHTML(item.name)}</h3><p>${escapeHTML(item.summary)}</p><div class="case-footer"><span class="case-mode">${escapeHTML(item.modes.slice(0,2).map(m=>modeById.get(m).name).join(' / '))}</span><button class="detail-button" type="button" data-case="${item.id}" aria-label="查看${escapeHTML(item.name)}经营拆解">查看拆解</button></div></div></article>`).join('');
 $('case-grid').querySelectorAll('[data-case]').forEach(button=>button.addEventListener('click',()=>showCase(button.dataset.case)));
}
function resetFilters() {
 activePlatform='全部'; $('case-search').value=''; $('mode-filter').value='all';
 document.querySelectorAll('[data-platform]').forEach(button=>button.setAttribute('aria-pressed',button.dataset.platform===activePlatform));
 renderCases();
}
$('platform-filters').addEventListener('click', event => {
 const button = event.target.closest('[data-platform]'); if (!button) return;
 activePlatform=button.dataset.platform;
 document.querySelectorAll('[data-platform]').forEach(item=>item.setAttribute('aria-pressed',item===button));
 renderCases();
});
$('case-search').addEventListener('input',renderCases);
$('mode-filter').addEventListener('change',renderCases);
$('reset-filters').addEventListener('click',resetFilters);
document.querySelectorAll('[data-search]').forEach(link=>link.addEventListener('click',()=>{resetFilters();$('case-search').value=link.dataset.search;renderCases();}));
renderCases();
$('platform-coverage').innerHTML=data.coverage.map(item=>`<div class="coverage-item"><b>${escapeHTML(item.platform)}</b><p>${escapeHTML(item.text)}</p></div>`).join('');

function calculateEconomics(income, cost, hours, wage) {
 if (![income,cost,hours,wage].every(Number.isFinite) || income<0 || cost<0 || hours<=0 || wage<0) return null;
 const cash=income-cost;
 return {cash,hourly:cash/hours,afterTime:cash-hours*wage};
}
function updateEconomics() {
 const fields=['income','cost','hours','wage'].map(name=>$(`calc-${name}`));
 const result=fields.every(input=>input.value.trim() !== '') ? calculateEconomics(...fields.map(input=>Number(input.value))) : null;
 if(!result){$('calc-result').innerHTML='<p>请输入有效数字；总工时须大于0，其余数值不得为负。</p>';return;}
 $('calc-result').innerHTML=[['现金贡献',result.cash],['每小时贡献',result.hourly],['扣期望时薪后',result.afterTime]].map(([label,value])=>`<div><small>${label}</small><strong class="${value>=0?'positive':'negative'}">¥${value.toLocaleString('zh-CN',{maximumFractionDigits:1})}</strong></div>`).join('');
}
$('unit-form').addEventListener('submit',event=>event.preventDefault());
$('unit-form').addEventListener('input',updateEconomics);updateEconomics();

const featuredNames=['TryGhost/Ghost','knadh/listmonk','writefreely/writefreely','mayeaux/nodetube','Notifuse/notifuse','zudochkin/awesome-newsletters'];
const featureCopy={
 'TryGhost/Ghost':['Ghost','内容、会员、订阅和邮件发布。适合研究自有读者关系；托管、支付与持续内容仍有成本。','G'],
 'knadh/listmonk':['listmonk','自托管的邮件列表与简报管理。需要服务器、数据库和发送服务，不能把再触达理解成免费。','l'],
 'writefreely/writefreely':['WriteFreely','围绕写作的简洁发布与社区。可以借鉴阅读体验；软件存在不等于已有付费生意。','W'],
 'mayeaux/nodetube':['NodeTube','视频、音频、直播及会员能力。保留未来平台化可能，README明确提示直接收款实施困难。','N'],
 'Notifuse/notifuse':['Notifuse','邮件编辑、自动化与多发送渠道。v40起采用BSL 1.1，部分功能需许可；旧版AGPL。按具体版本核对使用条件。','n'],
 'zudochkin/awesome-newsletters':['Awesome Newsletters','发现不同领域的真实邮件刊物。用来观察定位与内容；订阅人数、收入和成本需要另外核验。','✉']
};
$('featured-projects').innerHTML=featuredNames.map(name=>{const project=data.benchmark.top20.find(p=>p.name===name);if(!project)return '';const [title,desc,icon]=featureCopy[name];return `<article class="project-card"><div class="project-icon" aria-hidden="true">${icon}</div><h3>${title}</h3><p>${desc}</p><div class="project-bottom"><a href="${project.url}" target="_blank" rel="noopener noreferrer">查看 GitHub</a><small>${project.stars.toLocaleString('en-US')} Stars</small></div></article>`;}).join('');
$('benchmark-method').textContent='2026-12-13：五个主题各按Stars降序取前20，合并去重得100个候选，再排序取前20。同Star按仓库名排序。主题标签由维护者选择，publishing也会命中软件包发布工具；低相关项目如实保留。此为本次范围内的候选池，不是全球经营质量榜。';
$('query-links').innerHTML=data.benchmark.queries.map(query=>`<a href="${query.search_url.replaceAll('&','&amp;')}" target="_blank" rel="noopener noreferrer">${escapeHTML(query.query)}（命中${query.total_count.toLocaleString('en-US')}）</a>`).join('');
$('project-table-body').innerHTML=data.benchmark.top20.map((project,index)=>`<tr><td>${index+1}</td><td><a href="${project.url}" target="_blank" rel="noopener noreferrer">${project.name}</a></td><td>${project.stars.toLocaleString('en-US')}</td><td>${escapeHTML(project.applicability || project.description)} ${escapeHTML(project.limits || '')}</td></tr>`).join('');
$('source-list').innerHTML=data.sources.map(source=>`<article class="source-item"><div><b><a href="${escapeHTML(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(source.title)}</a></b><span class="source-meta">${escapeHTML(source.date)} · ${escapeHTML(source.type)}</span></div><p>${escapeHTML(source.note)}</p></article>`).join('');
function makePrompt(platform){return `请只研究【${platform}】一个平台，调查自媒体及直接相关互联网副业。我的目的是了解实际经营：具体有哪些生意，头部和普通人怎么做，受挫者卡在哪里，以及成功和失败的比例有没有可信数据。

先给经营方式总表：广告商单、平台分成、内容带货、直播、自营实物/数字商品、知识付费、服务、会员、工具、撮合与平台。逐项说明谁付款、买什么、为何付款、在哪里成交、实际交付与主要成本。平台不支持或受限的方式，附规则来源。

使用公开网页及当前浏览器中可正常读取的登录页面，优先账号主页、至少3条具体内容、商品页、真实合作与经营者复盘。记录检索日期、关键词、排序和去重方式。遇到登录、验证码、App专属、删除或付费限制时列明URL与缺失信息；不能假装已读。

建立不少于30个具名候选，挑12个证据充分的案例深拆，包含头部、普通和有明确受挫/退出证据的人；不够则报告实际数量，不凑数。目的性选择的头部与失败样本，只用于经营机制对照，不能计算全平台成功率。

每个案例给：主体/主页原链接、受众/付款方、定位/信任来源、内容生产、具体内容与商品/合作、价格/交付、获客到付款路径、真实收入证据、现金成本、全部工时、阶段、可学动作与难复制的已有条件。匿名和化名采访独立标记，不能伪装实名账号。闲鱼保留实际商品和主页拆解。

对成功率和失败率，先找同平台、同业务、同入场期的进入者追踪数据，交代分母、招募、成功定义、观察期、退出者和失访、成本与工时。资料不够就写“全平台成功率/失败率未知”。不能用低粉、停更、收入低、非全职或没查到，自动判定失败。研究样本逐项报告有付款、持续收入、现金盈利、扣时间后收益、明确亏损、退出、未知的数量；说明重叠口径，保留未知。

在相同业务内比较需求、内容、商品、信任、获客、价格、交付、成本、团队和已有资源。区分本人解释、可观察差异和分析推断，相关不写成因果；保留同一经营者有成功产品也有失败产品的情况。

不以粉丝、播放、收藏、想要数、GMV算净利；不以报价当收入，不以MRR当现金利润，不以卖课收入证明所教业务或学员已经盈利。历史与现时数据分开。

先展示研究范围和可观察验收标准，再直接完成：赚钱方式总表、账号/证据/结果对照、案例深拆、成败原因对照、比例可确认程度、来源及缺口。重要事实附URL与日期，标事实、自述、旁证、推断、未知。先给清楚结论，后给案例和原始证据。`}
function refreshPrompt(){ $('prompt-text').value=makePrompt($('prompt-platform').value);$('prompt-length').textContent=`${$('prompt-text').value.length} 字`; }
$('prompt-platform').addEventListener('change',refreshPrompt);refreshPrompt();
$('prompt-text').addEventListener('input',()=>{$('prompt-length').textContent=`${$('prompt-text').value.length} 字`;});
$('copy-prompt').addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText($('prompt-text').value);$('copy-feedback').textContent='已复制，可粘贴到新的研究对话。';}
 catch(error){$('prompt-text').focus();$('prompt-text').select();$('copy-feedback').textContent='浏览器未允许自动复制。指令已全选，请按 ⌘C 或 Ctrl+C。';}
});
