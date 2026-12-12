/* Independent read-only application checks. Uses actual atlas.json when present,
 * otherwise real baseline/assessments plus explicit research fixtures.
 * --write only writes qa/review-results.json. This is not browser verification. */
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const assert = require('assert/strict');
const root = path.resolve(__dirname, '..');
const baseline = JSON.parse(fs.readFileSync(path.join(root, 'research/baseline.json'), 'utf8'));
const assessments = JSON.parse(fs.readFileSync(path.join(root, 'research/assessments.json'), 'utf8'));
const labels = new Map(assessments.map(d => [d.id, d]));
const actualFile = path.join(root, 'atlas.json');
const fixture = {
  meta: { checkedAt: '2026-12-13', repository: 'https://github.com/wulinjun007/sidework-atlas/tree/main/evolution' },
  directions: baseline.map(d => ({ ...d, ...labels.get(d.id), skills: ['测试能力'], skillPath: ['测试练习'], repoKeys: ['fixture/tool'], resourceKeys: ['fixture-reference'] })),
  repos: [{ key: 'fixture/tool', url: 'https://github.com/fixture/tool', license: 'MIT', checkedAt: '2026-12-13', description: '测试工具' }],
  resources: [{ id: 'fixture-reference', title: '测试参考', url: 'https://example.com/reference', publisher: 'Fixture', kind: '规范', checkedAt: '2026-12-13', summary: '测试参考' }],
  benchmarks: []
};
const data = fs.existsSync(actualFile) ? JSON.parse(fs.readFileSync(actualFile, 'utf8')) : fixture;
const usingActual = fs.existsSync(actualFile);
const source = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

function environment({ failStorage = false, hash = '#/explore', initial = {}, dataset = data } = {}) {
  const nodes = new Map();
  const docEvents = {}, winEvents = {}, store = new Map(Object.entries(initial));
  function node(id) {
    if (!nodes.has(id)) nodes.set(id, { id, innerHTML: '', textContent: '', value: '', hidden: false, attrs: {}, classList: { add() {}, remove() {}, toggle() {} }, setAttribute(k, v) { this.attrs[k] = v; }, focus() {}, scrollIntoView() {}, append() {} });
    return nodes.get(id);
  }
  const fixed = new Set(['main', 'navigation', 'saved-nav', 'site-footer', 'compare-tray', 'toast']);
  const doc = {
    getElementById(id) {
      if (fixed.has(id) || node('main').innerHTML.includes(`id="${id}"`)) return node(id);
      return null;
    },
    querySelector(selector) { return selector === '.clear-search' && node('main').innerHTML.includes('clear-search') ? node('clear-search') : null; },
    querySelectorAll() { return []; },
    addEventListener(type, callback) { docEvents[type] = callback; },
    createElement() { return { click() {}, remove() {} }; },
    body: { append() {} }
  };
  const context = {
    document: doc, location: { hash, reload() {} }, console, URL, Blob,
    localStorage: { getItem(k) { if (failStorage) throw new Error('storage blocked'); return store.get(k) || null; }, setItem(k, v) { if (failStorage) throw new Error('storage blocked'); store.set(k, v); } },
    matchMedia() { return { matches: true }; },
    setTimeout() { return 1; }, clearTimeout() {}
  };
  context.window = { ATLAS: dataset, scrollTo() {}, addEventListener(type, callback) { winEvents[type] = callback; } };
  vm.createContext(context);
  vm.runInContext(source, context);
  function click(button) { docEvents.click({ target: { closest() { return { dataset: {}, ...button }; } }, preventDefault() {} }); }
  function route(hashValue) { context.location.hash = hashValue; winEvents.hashchange(); }
  function input(value) { node('search-input').value = value; docEvents.input({ target: node('search-input') }); }
  function change(id, value) { const target = node(id); target.value = value; docEvents.change({ target }); }
  return { nodes, node, click, route, input, change, store, context };
}

const checks = [];
function check(name, fn) { fn(); checks.push({ name, status: 'passed' }); }
if (usingActual) {
  check('Actual data: all 24 direction fields and capability paths are complete', () => {
    assert.equal(data.directions.length, 24);
    assert.equal(new Set(data.directions.map(d => d.id)).size, 24);
    const strings = ['name', 'group', 'growth', 'fit', 'leverage', 'horizon', 'growthReason', 'growthNote', 'buyer_offer', 'scaling', 'gate', 'firstExperiment', 'successSignal', 'risk', 'decisionRule'];
    const arrays = ['skills', 'skillPath', 'repoKeys', 'resourceKeys', 'variants'];
    for (const d of data.directions) {
      assert.equal(d.name, baseline.find(x => x.id === d.id).name);
      for (const k of strings) assert.ok(typeof d[k] === 'string' && d[k].trim(), `${d.id}: ${k}`);
      for (const k of arrays) assert.ok(Array.isArray(d[k]) && d[k].length && d[k].every(v => typeof v === 'string' && v.trim()), `${d.id}: ${k}`);
      for (const [k, value] of Object.entries(labels.get(d.id))) assert.equal(d[k], value, `${d.id}: ${k} differs from assessment`);
    }
  });
  check('Actual data: every repository and reference association resolves exactly', () => {
    const repos = new Set(data.repos.map(r => r.key));
    const refs = new Set(data.resources.map(r => r.id));
    assert.equal(repos.size, data.repos.length);
    assert.equal(refs.size, data.resources.length);
    for (const d of data.directions) {
      for (const key of d.repoKeys) assert.ok(repos.has(key), `${d.id}: ${key}`);
      for (const key of d.resourceKeys) assert.ok(refs.has(key), `${d.id}: ${key}`);
    }
  });
  check('Actual data: six benchmark groups each retain 20 entries and query metadata', () => {
    assert.equal(data.benchmarks.length, 6);
    for (const b of data.benchmarks) {
      assert.equal(b.repos.length, 20);
      assert.ok(b.query && b.date && b.url);
      assert.ok(b.repos.every(r => r.key && /^https:\/\//.test(r.url)));
    }
  });
  check('Actual data: data.js matches atlas.json and excludes specific private source fields', () => {
    const boot = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(root, 'data.js'), 'utf8'), boot);
    assert.equal(JSON.stringify(boot.window.ATLAS), JSON.stringify(data));
    const text = JSON.stringify(data);
    assert.doesNotMatch(text, /\/Users\/|"source_evidence"|"source_id"|"success_probability"|"monthly_net"|我的24种|24GB/);
  });
}
check('Initial catalogue renders 24 directions', () => {
  const e = environment();
  assert.equal((e.node('results-grid').innerHTML.match(/data-direction=/g) || []).length, 24);
});
check('Query, group and fit intersect; no-result state and reset work', () => {
  const e = environment();
  e.click({ dataset: { group: '数字产品' } });
  e.change('fit-select', '优先验证');
  e.input('模板');
  assert.match(e.node('results-grid').innerHTML, /data-direction="O03"/);
  assert.equal((e.node('results-grid').innerHTML.match(/data-direction=/g) || []).length, 1);
  e.input('UNMATCHED__不存在关键词');
  assert.match(e.node('results-grid').innerHTML, /没有找到匹配内容/);
  e.click({ dataset: { action: 'reset-filters' } });
  assert.equal((e.node('results-grid').innerHTML.match(/data-direction=/g) || []).length, 24);
});
check('All 24 detail routes and invalid direction render without exception', () => {
  const e = environment();
  for (const d of data.directions) {
    e.route(`#/direction/${d.id}`);
    assert.ok(e.node('main').innerHTML.includes(d.name));
    assert.match(e.node('main').innerHTML, /id="d-skills"/);
  }
  e.route('#/direction/O99');
  assert.match(e.node('main').innerHTML, /这个方向暂时不存在/);
});
check('Compare limits to 3, removes entries, persists and reloads', () => {
  const e = environment();
  for (const id of ['O01', 'O02', 'O03', 'O04']) e.click({ dataset: { compare: id } });
  assert.deepEqual(JSON.parse(e.store.get('sidepath-compare-v1')), ['O01', 'O02', 'O03']);
  e.click({ dataset: { compare: 'O02' } });
  assert.deepEqual(JSON.parse(e.store.get('sidepath-compare-v1')), ['O01', 'O03']);
  const restored = environment({ hash: '#/compare', initial: Object.fromEntries(e.store) });
  assert.match(restored.node('main').innerHTML, /已选 2 \/ 3/);
});
check('Save toggles, persists, reloads, and saved-only list works', () => {
  const e = environment();
  e.click({ dataset: { save: 'O01' } });
  assert.deepEqual(JSON.parse(e.store.get('sidepath-saved-v1')), ['O01']);
  const restored = environment({ initial: Object.fromEntries(e.store) });
  restored.click({ id: 'saved-nav' });
  assert.equal((restored.node('results-grid').innerHTML.match(/data-direction=/g) || []).length, 1);
  restored.click({ dataset: { save: 'O01' } });
  assert.match(restored.node('results-grid').innerHTML, /还没有收藏的方向/);
});
check('Malformed saved state and invalid IDs do not crash', () => {
  const e = environment({ initial: { 'sidepath-saved-v1': '{bad json', 'sidepath-compare-v1': '["O99"]' } });
  e.route('#/compare');
  assert.match(e.node('main').innerHTML, /已选 0 \/ 3/);
});

const resolvedFindings = [];
check('R01: blocked storage shows temporary-state message, without false persistence success', () => {
  const e = environment({ failStorage: true });
  e.click({ dataset: { save: 'O01' } });
  assert.match(e.node('toast').textContent, /仅在本次页面保留/);
  assert.doesNotMatch(e.node('toast').textContent, /已收藏，保存在当前浏览器/);
  assert.equal(e.store.size, 0);
  const saveToast = e.node('toast').textContent;
  e.click({ dataset: { compare: 'O01' } });
  e.route('#/compare');
  assert.match(e.node('main').innerHTML, /当前浏览器无法持久保存/);
  resolvedFindings.push({ finding: 'R01', status: 'passed', evidence: saveToast, actualStorageEntries: e.store.size });
});
check('R02: global references has footer access and is not hidden by the narrow-screen selector', () => {
  const e = environment();
  const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  assert.match(e.node('site-footer').innerHTML, /href="#\/references">全球参考<\/a>/);
  assert.doesNotMatch(css, /\[data-nav=["']references["']\][^{]*\{[^}]*display\s*:\s*none/);
  resolvedFindings.push({ finding: 'R02', status: 'passed', evidence: 'Footer route exists; CSS no longer hides references navigation', browserLayoutTested: false });
});
check('R03: library counts exclude saved marker; saved navigation from a library opens saved-only catalogue', () => {
  const e = environment();
  e.click({ dataset: { save: 'O01' } });
  e.click({ id: 'saved-nav' });
  e.route('#/tools');
  assert.doesNotMatch(e.node('results-count').textContent, /仅显示收藏/);
  assert.equal((e.node('results-grid').innerHTML.match(/data-repo=/g) || []).length, data.repos.length);
  const countBefore = e.node('results-count').textContent;
  e.route('#/references');
  assert.doesNotMatch(e.node('results-count').textContent, /仅显示收藏/);
  e.click({ id: 'saved-nav' });
  e.route(e.context.location.hash);
  assert.equal((e.node('results-grid').innerHTML.match(/data-direction=/g) || []).length, 1);
  assert.match(e.node('results-grid').innerHTML, /data-direction="O01"/);
  resolvedFindings.push({ finding: 'R03', status: 'passed', evidence: countBefore, renderedRepos: data.repos.length, catalogueAfterClickSavedFromLibrary: 1 });
});
check('R04: section rules preserve container inline gutters', () => {
  const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  const rules = [...css.matchAll(/\.section\s*\{([^}]*)\}/g)].map(m => m[1]);
  assert.ok(rules.length > 0);
  assert.ok(rules.some(rule => /padding-top\s*:\s*72px/.test(rule)));
  assert.ok(rules.every(rule => !/(?:^|;)\s*padding\s*:/.test(rule)));
  resolvedFindings.push({ finding: 'R04', status: 'passed', evidence: 'Section rules only set top padding; container inline padding is preserved', browserLayoutTested: false });
});
check('R05: missing research data has a direct GitHub recovery link', () => {
  const bad = environment({ dataset: {} });
  assert.match(bad.node('main').innerHTML, /href="https:\/\/github\.com\/wulinjun007\/sidework-atlas\/tree\/main\/evolution"/);
  assert.doesNotMatch(bad.node('main').innerHTML, /从页脚进入 GitHub/);
  resolvedFindings.push({ finding: 'R05', status: 'passed', evidence: 'Data error state links directly to the public GitHub repository' });
});
const pendingEditorial = [];
if (usingActual) {
  for (const r of data.resources) {
    if (/主进程|待核验/.test(r.summary || '')) pendingEditorial.push({ type: 'resource-summary', id: r.id, text: r.summary });
  }
  for (const d of data.directions) {
    if (/原稿.*未核验/.test(d.costs || '')) pendingEditorial.push({ type: 'source-costs-wording', id: d.id, text: d.costs });
  }
}
const output = JSON.stringify({ checkedAt: new Date().toISOString(), dataMode: usingActual ? 'actual atlas.json' : 'real baseline and assessments; synthetic research fields', dataInventory: { directions: data.directions.length, repos: data.repos.length, referenceRecords: data.resources.length, uniqueReferenceURLs: new Set(data.resources.map(r => r.url)).size, benchmarkGroups: data.benchmarks.length }, checks, resolvedFindings, pendingEditorial, browserTested: false }, null, 2);
if (process.argv.includes('--write')) fs.writeFileSync(path.join(root, 'qa/review-results.json'), output + '\n');
console.log(output);
