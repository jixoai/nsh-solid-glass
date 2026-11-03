#!/usr/bin/env node
/**
 * E2E 报告生成器：steps.json → report.html（纯静态单文件，图片同目录相对引用）
 *
 * 纪律（Owner 2026-10-16 指令）：E2E 报告一律**脚本生成**，禁止手写 HTML——
 * 手写报告会漂移成「叙事」而不是「证据」，且无法随重跑复现。本脚本是该纪律在
 * 本仓库的落地（对外契约：只认 steps.json 的 schema，报告排版由本文件唯一负责）。
 *
 * 用法：
 *   node scripts/e2e-report-gen.mjs <证据目录>
 *   node scripts/e2e-report-gen.mjs <证据目录> <输出.html>
 *
 * steps.json schema：
 * {
 *   "title": "页面主标题",
 *   "brand": "左上角品牌行（可选，默认 FDE2E™ Center · 端到端交付报告）",
 *   "subtitle": "副标题（可选）",
 *   "meta": "一行元信息（日期 · change · 断言数 · 环境）",
 *   "thesis": "交付主张（绿色高亮块）",
 *   "env": [["键", "值"], ...],            // 环境表（可选）
 *   "sections": [
 *     { "title": "1 · 小节标题", "note": "小节说明（可选）",
 *       "steps": [{
 *         "id": "S1",                        // 步骤编号（可选，自动补）
 *         "intent": "做了什么（必需）",
 *         "expect": "预期（可选）",
 *         "command": "发下去的命令 JSON（可选，等宽块）",
 *         "reply": "执行器回执 JSON（可选，等宽块）",
 *         "assertion": "断言结论（必需）",
 *         "ok": true,                        // 断言通过与否（必需）
 *         "image": "img/s1.webp",            // 截图相对路径（可选）
 *         "imageMeta": "1280×800 · webp"     // 截图元信息（可选）
 *       }]
 *     }
 *   ],
 *   "summary": { "pass": 12, "fail": 0 }     // 汇总（可选，缺省按步骤统计）
 * }
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';

const dir = process.argv[2];
if (!dir) {
  console.error('用法：node scripts/e2e-report-gen.mjs <证据目录> [输出.html]');
  process.exit(2);
}
const srcPath = join(resolve(dir), 'steps.json');
let data;
try {
  data = JSON.parse(readFileSync(srcPath, 'utf8'));
} catch (e) {
  console.error(`读取 ${srcPath} 失败：${e instanceof Error ? e.message : e}`);
  process.exit(1);
}

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const sections = Array.isArray(data.sections) ? data.sections : [];
let autoId = 0;
const allSteps = sections.flatMap((s) => s.steps ?? []);
const passCount = data.summary?.pass ?? allSteps.filter((s) => s.ok === true).length;
const failCount = data.summary?.fail ?? allSteps.filter((s) => s.ok !== true).length;

const renderStep = (s) => {
  autoId += 1;
  const id = s.id ?? `S${autoId}`;
  const ok = s.ok === true;
  const parts = [];
  parts.push(`<figure class="step ${ok ? 'ok' : 'bad'}">`);
  parts.push(`<figcaption><span class="sid">${esc(id)}</span> <span class="pill ${ok ? 'pill-ok' : 'pill-bad'}">${ok ? 'PASS' : 'FAIL'}</span> ${esc(s.intent)}</figcaption>`);
  if (s.expect) parts.push(`<div class="expect"><b>预期</b> ${esc(s.expect)}</div>`);
  if (s.command) parts.push(`<div class="codeblock"><div class="pretitle">命令</div><pre>${esc(pretty(s.command))}</pre></div>`);
  if (s.reply) parts.push(`<div class="codeblock"><div class="pretitle">回执</div><pre>${esc(pretty(s.reply))}</pre></div>`);
  parts.push(`<div class="assert ${ok ? 'assert-ok' : 'assert-bad'}"><b>断言</b> ${esc(s.assertion)}</div>`);
  if (s.image) {
    parts.push(`<img src="${esc(s.image)}" alt="${esc(id)} 截图" loading="lazy">`);
    if (s.imageMeta) parts.push(`<div class="imgmeta">${esc(s.imageMeta)}</div>`);
  }
  parts.push('</figure>');
  return parts.join('\n');
};

function pretty(v) {
  if (typeof v !== 'string') return JSON.stringify(v, null, 2);
  try { return JSON.stringify(JSON.parse(v), null, 2); } catch { return v; }
}

const envRows = (data.env ?? []).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('');

const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(data.title ?? 'E2E 报告')}</title><style>
:root{--ink:#1a2233;--sub:#5a6478;--brand:#059669;--ok:#059669;--bad:#dc2626;--line:#e3e8f0;--bg:#f6f8fb}
*{box-sizing:border-box}body{font:15px/1.75 -apple-system,'PingFang SC',sans-serif;color:var(--ink);background:var(--bg);margin:0;padding:0 0 80px}
header,section{max-width:960px;margin:0 auto;padding:0 24px}header{padding-top:48px}
.brand{color:var(--brand);font-weight:800;font-size:13px}h1{font-size:26px;margin:.2em 0 .3em}
h2{font-size:20px;margin:2.2em 0 .6em;padding-bottom:.3em;border-bottom:2px solid var(--line)}
.meta,.note{color:var(--sub);font-size:13px}.thesis{background:#ecfdf5;border-left:4px solid var(--brand);padding:12px 16px;border-radius:8px;font-size:14px}
figure{margin:28px 0;background:#fff;border:1px solid var(--line);border-radius:12px;padding:14px 14px 10px;box-shadow:0 1px 4px rgba(20,30,60,.06)}
figure.bad{border-color:#fecaca;background:#fff7f7}
figcaption{font-size:14px;margin-bottom:10px;font-weight:600}
.sid{display:inline-block;min-width:2.4em;color:var(--sub);font:600 12px/1 ui-monospace,monospace}
.pill{display:inline-block;padding:2px 8px;border-radius:999px;font:700 11px/1.5 ui-monospace,monospace;vertical-align:1px}
.pill-ok{background:#d1fae5;color:#065f46}.pill-bad{background:#fee2e2;color:#991b1b}
.expect{font-size:13px;color:var(--sub);margin:6px 0}
.assert{font-size:13px;margin:10px 0;padding:8px 12px;border-radius:8px}
.assert-ok{background:#ecfdf5;color:#065f46}.assert-bad{background:#fee2e2;color:#991b1b}
figure img{width:100%;border:1px solid var(--line);border-radius:8px;display:block;margin-top:10px}
.imgmeta{color:var(--sub);font-size:11px;margin-top:6px;font-family:ui-monospace,monospace}
.codeblock{background:#0f172a;color:#d7e0f4;border-radius:10px;margin:10px 0;overflow:hidden}
.pretitle{padding:8px 14px;font:600 12px/1 ui-monospace,monospace;color:#7dd3fc;background:#111c36;border-bottom:1px solid #1e2b4d}
.codeblock pre{margin:0;padding:14px;overflow-x:auto;font:12px/1.7 ui-monospace,monospace;white-space:pre-wrap;word-break:break-all}
table{width:100%;border-collapse:collapse;margin:14px 0;background:#fff;border:1px solid var(--line);border-radius:8px;overflow:hidden;font-size:13px}
th,td{padding:8px 12px;border-bottom:1px solid var(--line);text-align:left}th{background:#f1f5f9;font-weight:600;width:34%}
.summary{display:flex;gap:14px;margin:18px 0}
.summary div{flex:1;background:#fff;border:1px solid var(--line);border-radius:10px;padding:12px 16px}
.summary b{display:block;font-size:24px;line-height:1.2}.summary span{color:var(--sub);font-size:12px}
footer{text-align:center;color:var(--sub);font-size:12px;margin-top:60px}
</style></head><body>
<header>
<div class="brand">${esc(data.brand ?? 'FDE2E™ Center · 端到端交付报告')}</div>
<h1>${esc(data.title ?? '')}</h1>
${data.subtitle ? `<div class="meta">${esc(data.subtitle)}</div>` : ''}
${data.meta ? `<div class="meta">${esc(data.meta)}</div>` : ''}
${data.thesis ? `<div class="thesis">${esc(data.thesis)}</div>` : ''}
<div class="summary"><div><b>${passCount}</b><span>断言 PASS</span></div><div><b>${failCount}</b><span>断言 FAIL</span></div><div><b>${allSteps.length}</b><span>步骤</span></div></div>
${envRows ? `<table><tbody>${envRows}</tbody></table>` : ''}
</header>
${sections.map((s) => `<section><h2>${esc(s.title ?? '')}</h2>${s.note ? `<p class="note">${esc(s.note)}</p>` : ''}${(s.steps ?? []).map(renderStep).join('\n')}</section>`).join('\n')}
<footer>本报告由 scripts/e2e-report-gen.mjs 从 steps.json 生成（Owner 纪律：E2E 报告脚本生成，禁手写 HTML）。</footer>
</body></html>`;

const outPath = process.argv[3] ? resolve(process.argv[3]) : join(resolve(dir), 'report.html');
writeFileSync(outPath, html);
console.log(`✓ 报告已生成：${outPath}（${allSteps.length} 步骤，PASS ${passCount} / FAIL ${failCount}）`);
process.exit(failCount === 0 ? 0 : 1);
