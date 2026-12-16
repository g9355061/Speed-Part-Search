# AI 協作規則

<!-- github-handoff-workflow:start v1 2026-12-16 -->
## GitHub 雲端與 Mac 開發交接流程

適用於所有在這裡改程式的 AI 工具：Codex（Mac app／CLI／Codex Cloud，含 ChatGPT Dot 派出的程式任務）、Google Antigravity、Claude Code（含 Claude Duet 啟動的 session）。其他規則若要求「直接 push 到 main／預設分支」或「改完直接部署正式站」，一律以本段為準。

### 開始改程式前
- 先 `git fetch origin`，再確認目前的 branch 和 commit（`git status`、`git log -1 --oneline`）。
- 新任務：從最新的遠端預設分支（`origin/<預設分支>`）開一條獨立的工作分支。
- 接手已有的 PR 或指定的 branch：在那條工作分支上繼續，先同步它在 GitHub 上的最新 commit。
- Mac 上若有未提交的修改：保留，不要 stash、reset、checkout 掉或覆蓋。會影響本次任務時，先回報衝突，或另開一個 `git worktree` 來做。

### 完成時
- 執行這個專案適用的測試或檢查（例如 typecheck、test、build、`npm run check`）；沒有可跑的測試就說明原因。
- 只 commit 跟本次任務有關的改動。
- 在平台和權限允許時，push 到工作分支，並建立或更新 PR。同一條工作分支沿用既有的 PR，不另開。

### 禁止
- 直接 push 到預設分支（main／master）。
- force push（包含 `--force-with-lease`）。
- 自動合併 PR，或開啟 auto-merge。
- 用還沒合併的工作分支部署正式環境（例如 Railway production）。正式部署只來自 repo 擁有者合併後的預設分支，讓擁有者先在 Mac 驗證、再決定何時合併。

### 交接回報
- 寫出：GitHub repo、PR 連結、工作分支、最新 commit SHA、測試結果。
- 平台需要 repo 擁有者手動按按鈕時（例如 Codex Cloud 的「Create PR」或「Push」、Antigravity 的 Publish），寫出要按哪個按鈕，以及改動目前存在哪裡（雲端任務、Mac 上哪個資料夾、哪條分支）。
- 只有在 GitHub 上確認有該 commit（例如 `git ls-remote origin <分支>` 對得上，或 PR 頁面看得到）之後，才回報「已同步」。
<!-- github-handoff-workflow:end -->
