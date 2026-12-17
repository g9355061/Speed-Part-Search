# AI 協作規則

<!-- github-handoff-workflow:start v2 2026-12-17 -->
## GitHub 雲端與 Mac 開發交接流程

適用於所有在這裡改程式的 AI 工具：Codex（Mac app／CLI／Codex Cloud，含 ChatGPT Dot 派出的程式任務）、Google Antigravity、Claude Code（含 Claude Duet 啟動的 session）。其他規則若要求「直接 push 到 main／預設分支」，或用別的方式上線正式站，一律以本段為準。

### 開始改程式前
- 先 `git fetch origin`，再確認目前的 branch 和 commit（`git status`、`git log -1 --oneline`）。
- 新任務：從最新的遠端預設分支（`origin/<預設分支>`）開一條獨立的工作分支。
- 接手已有的 PR 或指定的 branch：在那條工作分支上繼續，先同步它在 GitHub 上的最新 commit。
- Mac 上若有未提交的修改：保留，不要 stash、reset、checkout 掉或覆蓋。會影響本次任務時，先回報衝突，或另開一個 `git worktree` 來做。

### 完成時
- 執行這個專案適用的測試或檢查（例如 typecheck、test、build、`npm run check`）；沒有可跑的測試就說明原因。
- 只 commit 跟本次任務有關的改動。
- push 到工作分支，並建立或更新 PR。同一條工作分支沿用既有的 PR，不另開。
- 檢查都通過、PR 沒有衝突時，不用問 repo 擁有者，直接合併 PR（照這個 repo 慣用的合併方式），再確認 GitHub 上的預設分支已是合併後的 commit。
- 合併後就部署正式環境：會跟著預設分支自動部署的（例如 Railway）就等部署成功；要手動部署的，從合併後的預設分支部署。部署成功後打開正式站確認畫面。
- 平台沒有合併或部署的權限時（例如 Codex Cloud、Antigravity），在交接回報寫明 repo 擁有者 要按哪個按鈕。

### 先停下來問 repo 擁有者，不要自己合併或部署
- 測試、檢查或 build 沒過。
- 改動會動到正式資料庫結構、刪除資料，或要同步、覆蓋正式站資料（要先備份並經 repo 擁有者 同意）。
- PR 有衝突，或預設分支上有別人剛合併、跟本次改動相關的東西。
- repo 擁有者 當次說「先別部署」「驗證完再上」之類。

### 禁止
- 直接 push 到預設分支（main／master）；一律經由 PR 合併。
- force push（包含 `--force-with-lease`）。
- 開啟 GitHub 的 auto-merge 設定；檢查通過後直接合併即可。
- 用還沒合併的工作分支部署正式環境（例如 Railway production）。正式部署只來自合併後的預設分支。

### 交接回報
- 寫出：GitHub repo、PR 連結、工作分支、最新 commit SHA、測試結果、合併後預設分支的 commit、部署結果與正式站檢查結果。
- 平台需要 repo 擁有者 手動按按鈕時（例如 Codex Cloud 的「Create PR」或「Push」、Antigravity 的 Publish），寫出要按哪個按鈕，以及改動目前存在哪裡（雲端任務、Mac 上哪個資料夾、哪條分支）。
- 只有在 GitHub 上確認有該 commit（例如 `git ls-remote origin <分支>` 對得上，或 PR 頁面看得到）之後，才回報「已同步」或「已合併」。
<!-- github-handoff-workflow:end -->
