# AI 協作規則

<!-- github-handoff-workflow:start v3 2026-12-18 -->
## GitHub 簡化同步流程（本機開發為主）

適用於所有在這裡改程式的 AI 工具：Codex（Mac app／CLI／Codex Cloud）、Google Antigravity、Claude Code。

### 開始改程式前（先檢查雲端有沒有新版）
- 先執行 `git fetch origin` 並檢查本機與遠端預設分支（`origin/main` 或 `origin/master`）是否一致（`git status`、`git log -1 --oneline`）。
- 若雲端有更新的 commit：先同步下來（例如 `git pull --ff-only origin <預設分支>`）再開始改，避免覆蓋雲端改動；若有無法快轉的衝突或未提交改動會互相影響，先保留本機改動並回報 repo 擁有者確認。
- 本機開發直接留在預設分支（`main`／`master`）作業即可，**不需要每次都另開工作分支或 PR**。

### 完成時
- 執行這個專案適用的測試或檢查（例如 typecheck、test、build、`npm run check`）；沒有可跑的測試就說明原因。
- 只 commit 跟本次任務有關的改動，檢查通過後**直接 push 到預設分支（`main`／`master`）**，不需開 PR。
- 推送後確認正式站部署成功（例如 Railway 自動部署完成）並開啟正式站確認畫面。
- 只有在偶爾使用**雲端平台**（如 Codex Cloud 無法直推 `main`）或遇到**本機與雲端衝突**時，才改用工作分支／PR 交接。

### 先停下來問 repo 擁有者，不要自己 push 或部署
- 測試、檢查或 build 沒過。
- 改動會動到正式資料庫結構、刪除資料，或要同步、覆蓋正式站資料（要先備份並經 repo 擁有者同意）。
- 雲端有新改動且與本機改動衝突。
- repo 擁有者當次說「先別部署」「驗證完再上」之類。

### 禁止
- force push（包含 `--force-with-lease`）。
- 未先 `git fetch origin` 檢查雲端最新版就直接覆蓋遠端。

### 完成回報
- 簡潔說明：GitHub repo、最新 commit SHA（確認 `origin/<預設分支>` 已同步）、測試結果、部署與正式站確認結果。
<!-- github-handoff-workflow:end -->
