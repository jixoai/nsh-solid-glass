# demo-distribution 增量

## ADDED Requirements

### Requirement: GitHub Pages 在线 Demo

仓库 MUST 在 `gh-pages` 分支发布 `nsh package --target web` 的静态站（根目录含 `index.html`、`CNAME` = `nsh-solid-glass.jixoai.com`、`.nojekyll`），并启用 GitHub Pages 指向该分支与自定义域名。

#### Scenario: 在线访问

- **WHEN** 访问 `http://nsh-solid-glass.jixoai.com/`（或 HTTPS）
- **THEN** 返回 200 并加载 Solid Glass 应用（非空白页），可切换页面/主题

### Requirement: Releases 原生体验包

仓库 MUST 在 tag `sg-v1.1.1` 创建 GitHub Release，附带 `nsh-solid-glass-web.zip`、`nsh-solid-glass-macos-arm64.zip`、`SHA256SUMS.txt`，正文说明安装/运行与平台边界（macOS ad-hoc Gatekeeper、Windows/Linux 需对应宿主构建）。

#### Scenario: 下载可用

- **WHEN** 从 Release 下载资产并校验 SHA256
- **THEN** 校验通过；macOS zip 解压得到可启动的 `.app`；web zip 解压后含静态站文件

### Requirement: README 与可重复发布

README MUST 提供 Live demo 与 Releases 入口、当前 pin tag `sg-v1.1.1` 与打包命令；仓库 MUST 提供 `scripts/publish-pages.sh` 可重复构建并发布 Pages（支持 `--dry-run`）。

#### Scenario: 可重复发布

- **WHEN** 运行 `scripts/publish-pages.sh --dry-run`
- **THEN** 构建 web 站点并准备 gh-pages 内容但不推送；`bash -n` 通过
