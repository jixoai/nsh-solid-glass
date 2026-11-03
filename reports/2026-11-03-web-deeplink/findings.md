# Web 深链（`?page=` / `#`）在 nsh web 构建下不可用 — 结论与证据

日期：2026-11-03 · 运行时：nsh `main` @ `4e95ae5`（源码自建 `~/.nsh`）· 对象：alpha 部署
`https://alpha-nsh-solid-glass.fde2e.com/`

## 结论

1. **URL 深链不生效**：alpha 上 `?page=progressive-blur` 与 `#progressive-blur` 均回落到
   overview。应用端已写好 URL 感知回退链（`src/pages/registry.ts` 的 `initial()`），失败原因
   是 **web 运行时未向应用沙箱暴露 `location`**（`globalThis.location` 在应用里为 undefined）。
2. **构建期 env 对 web 产物零影响**：`NSH_SG_PAGE=progressive-blur nsh package --target web`
   产出的 `index.html` 与 alpha 现部署**逐字节相同**（`diff` → IDENTICAL），app/runtime/wasm
   内容寻址哈希也一致。即「按页烘焙一个 alpha 子域」的路子在 web 上不成立。

## 证据

1. alpha 的 `app.91d0766c03.js` 编译产物含完整回退链：
   `pi=(()=>{try{let e=globalThis.location,t=e?.hash?.replace(/^#/,""),n=e?.search??"",r=/[?&]page=([^&]+)/.exec(n),i=r?decodeURIComponent(r[1]):"";return b.env?.NSH_SG_PAGE||i||t||"overview"}catch{return"overview"}})()`
2. alpha 实测（headless Chrome 真开页面截图）：`?page=progressive-blur`、`#progressive-blur`
   都渲染 overview（`/tmp/alpha-pb.png`、`/tmp/alpha-hash.png`）。
3. 本地烘焙包 vs alpha 部署：`diff <(curl alpha/index.html) .nsh/out/.../index.html` → IDENTICAL。
4. 沙箱标准模块表 `crates/nsh-platform-web/web/browser/standard.js` 只注入
   path / buffer / crypto / zlib / url / console，**无 location**；facade 各文件与 alpha
   部署 sha256 全同（同包不同伺服环境行为一致）。

## 影响与建议

- demo 在 web 上经**应用内侧栏导航**（工作正常）；报告/文档给 web 链接时不得假设 `?page=` 可用。
- Center 重写若要 web 深链：需在 web facade/runtime 补 `location` 暴露（小改；补上后现有
  registry 回退链即生效）。归入 nsh 能力缺口清单（与 Overview「Verdict」表的
  “deep links … need their own nsh capability audit”一致）。

## 附注（本地静态伺服实测，未深究）

用 `python3 -m http.server` 伺服 `.nsh/out/` 产物时，页面报
“This app could not be loaded. could not load the browser facade”（facade 模块图加载中途
中断；请求日志全部 200）。同一产物由 openresty（alpha）伺服完全正常。本地静态预览请用真实
HTTP/1.1 服务器（nginx/caddy），或直接看 alpha。
