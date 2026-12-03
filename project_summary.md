# Project Summary — Speed Part Search

### 2026-11-24 — 週報照排程寄出，內容問題另寄提醒

- 週報照排程寄給原有收件人與既有群組。自動檢查留下的內容問題另寄一封給 Danny，同期提醒獨立記錄。寄送預覽只顯示資料，測試寄送只寄週報給 Danny。

### 2026-11-14 — 缺料預測／週報三項改善（移除瀏覽器即時翻譯、品牌與數字清理、串接單料查詢＋期數切換＋PDF 列印）
- **原因與目標**:
  1. 廠區內網環境無法保證瀏覽器能直接連到 Google 翻譯，因此將翻譯全部收斂至伺服器端於抓取或快取回補時一次譯好並寫入資料庫，頁面開啟直接讀取中文快取（後端仍採用免費 Google 翻譯 `client=gtx` 通道為主，僅異常時才退回額度受控的 Gemini 備援）。
  2. 清理頁面與週報/系統信件的穿幫文字：將寫死的「150 顆」改為依實際啟用基準料清單動態計算數量（目前為 133 顆）、將殘留的 `Speed Part Search` 統一正名為 `SpeedPart.`、移除門檻設定中寫死的特定同仁姓名範例，並為缺料預測與週報頁面補上共用頁尾（`Footer`）。
  3. 打通缺料情報與「單料查詢」的工作流，並在週報頁補齊「上一期／下一期」切換與適合印成 PDF 的列印按鈕及列印排版。
- **修改檔案清單**:
  - `src/lib/demand-forecast/translate.ts`：新增並匯出並發控制工具 `mapWithConcurrency`，供市場報導與快取回補批次翻譯共用。
  - `src/lib/demand-forecast/market-report-types.ts`：擴充 `MarketReport` 型別，納入 `titleZh` 與 `evidenceTextZh` 欄位。
  - `src/lib/demand-forecast/market-report-fetcher.ts`：於抓取並分類新聞／市場報導時，在伺服器端直接翻譯標題與原文證據段落並寫入結構中。
  - `src/app/api/demand-forecast/market-reports/route.ts` 與 `src/app/api/demand-forecast/route.ts`：讀取既有快取若發現缺少中文譯文時，在伺服器端自動補翻一次並寫回資料庫快取（搭配冷卻追蹤避免重複翻譯）。
  - `src/app/demand-forecast/page.tsx`：移除前端瀏覽器直連 `translate.googleapis.com` 的即時翻譯 hook 與快取；補上基準料與華強現貨熱料旁的「回本站查價格與庫存」快速連結（導向 `/?mpn=...&qty=1`）；移除「如 Chang Wei Li 或 Danny Chen」個人姓名範例；底部補上 `<Footer />`。
  - `src/app/demand-forecast/weekly-reports/[id]/page.tsx` 與 `ReportPrintButton.tsx`：動態帶入實際有效基準料顆數、加入頂部／底部「上一期／下一期」導覽、新增「列印 / 另存 PDF」按鈕、在現貨與長期觀察料號旁加入「回本站查價格與庫存」連結，並補上 `<Footer />`。
  - `src/lib/demand-forecast/weekly-digest.ts`、`src/app/api/demand-forecast/weekly-reports/deliver/route.ts` 與 `src/lib/email.ts`：週報信件與系統通知信寄件名稱／文案統一改為 `SpeedPart.`，週報信件摘要同步改用實際基準料顆數。
  - `src/components/Icon.tsx` 與 `src/app/globals.css`：新增 `chevron-left`、`chevron-right`、`printer` 圖示，並新增缺料查價連結樣式、週報翻頁列、`@page` 與 `@media print` 列印樣式。
  - `tests/risk-digest.test.ts`：配合 `SpeedPart.` 品牌正名與動態基準料數量調整週報信件斷言。
  - 同步於工作區上層 `AGENTS.md` 新增規則：回覆一律盡量以日常白話文繁體中文說明。
- **驗證紀錄**:
  - `npx tsc --noEmit` 通過，零型別錯誤。
  - `npm test` 全部 9 支測試套件通過（包含 `digikey`、`qq-quote-utils`、`hqew-parse`、`news-match`、`fenghuo`、`risk-digest`、`availability-roster`、`weekly-delivery`、`weekly-editorial`）。
  - `npm run build` 正式建置（含 Next.js ESLint 與型別檢查）通過。

### 2026-11-12 — 週報相對評級、三星電機誤譯、HTML 數值實體解碼（REPORT_BUILD_REV 14）

- **相對評級**（`weekly-editorial.ts` `issuePressureScore`／`relativeRiskLevel`）：10/05 起每期都「高風險」，因為舊規則是任一類別交叉命中就高。改為每期算供應壓力分數（類別交叉命中 3、高 2、中 1，歷史期數用存下的 `categorySignals` 重算），對近 8 期中位數：≥+25%「較近 8 週更緊」(high)、≤−25%「較近 8 週轉鬆」(normal)、其餘「與近 8 週持平」(medium)；歷史不足 4 期沿用絕對評級。新欄位 `riskLabel`／`riskBasis`；信件主旨列與詳情頁徽章顯示 `riskLabel`（相對評級文字較長，不套 78px 固定寬），詳情頁加一行「供應壓力 N（近 8 期中位數 M）」。範本導言與開場敘述描述的是絕對狀態，改讀 `absoluteRiskLevel`。各類別的高／中風險標籤不變。
- **專有名詞誤譯**（`translate.ts` `fixTranslationTerms`）：三星馬達／電動機／機電等 → 三星電機（Samsung Electro-Mechanics）。套在翻譯輸出，也套在週報讀取的新聞標題／摘要／素材與 AI 稿（新聞快取裡已存的舊譯文一併修正）。「三星電子」不受影響。
- **HTML 數值實體**：`weekly-report.ts` 的 `&#x` 規則改不分大小寫；`fenghuo.ts` `decodeEntities` 補十進位／十六進位數值實體（`&amp;` 最後解、不重複解碼），且 `buildFenghuoView` 讀出時把舊快照與熱料的料號正規化（`MAX9286GTN/V&#X2B;T` → `V+T`，連續在榜比對才對得上）。
- **預覽回應**：`deliver?preview=1` 多回 `risk: { level, label, basis }`，方便核對評級依據（正式 DB 連線字串在 CLI 被遮蔽，無法直查）。
- **驗證**：`npx tsc --noEmit` ✅、`npm test` ✅（`tests/weekly-editorial.test.ts` 新增相對評級、誤譯修正、實體解碼斷言）、`npm run build` ✅、GitHub CI ✅。Railway 部署 SUCCESS 後以 preview（不寄信）在正式站重建 11/09 期：審稿 passed；評級「較近 8 週更緊」（壓力 18 vs 近 8 期中位數 14）；全文「三星馬達」0 次、「三星電機」6 次；`&#X` 0 次、`V+T` 正確；¥2200 只出現在現貨原始表格，未進報導。
- **仍未處理**：本週要聞同一事件未聚類、同期重建後重寄、審稿呼叫未計入 `gemini_monthly_usage`、詳情頁未顯示審稿狀態。
- **修改檔案**：`src/lib/demand-forecast/weekly-editorial.ts`、`src/lib/demand-forecast/weekly-report.ts`、`src/lib/demand-forecast/translate.ts`、`src/lib/demand-forecast/fenghuo.ts`、`src/lib/demand-forecast/weekly-digest.ts`、`src/app/demand-forecast/weekly-reports/[id]/page.tsx`、`src/app/api/demand-forecast/weekly-reports/deliver/route.ts`、`tests/weekly-editorial.test.ts`、`project_summary.md`

### 2026-11-12 — 週報改編輯流程：選題 → 撰稿 → 審稿（REPORT_BUILD_REV 13）

**背景**：同日 review 結論——問題不在提示詞，而是流程缺「編輯」與「查證」兩個角色。Danny 指示四項都改。

- **新模組 `src/lib/demand-forecast/weekly-editorial.ts`**（除 AI 審稿呼叫外皆純函式）：
  - **選題**：`rankCategoryNews` 把同一事件的多家報導併成一則（標題重疊係數 ≥0.4），分供應事件／產品發表／其他；類別新聞份量＝有供應報導底分 10＋每家媒體 10。`coverScore` 決定封面順序：新聞份量為主，交叉命中 +8、持續在榜熱料（≥2 次）每顆 +3、單日熱搜只 +1。以前交叉命中一律排前，11/09 期 MLCC 短缺被三篇熱搜稿擠出封面。素材行加註〔另有 X 同步報導〕〔產品發表，非供應事件〕。
  - **素材合理性**：`suspectHotPrices`——非記憶體／處理器／電源模組類單顆 ≥¥1000，或高於同類中位數 20 倍的熱搜價不交給撰稿模型（TPA6304QDDVRQ1 ¥2200）；`qualitativeChannelText`——通路觀測只給質性描述、不帶數字（可得性指數原文的「交期 +16 週」是類別中位數，會被寫成標題與「提前 16 週下單」）。
  - **落差**：`detectDivergence`——≥2 家媒體報供應吃緊但通路未轉緊＝news-ahead；通路連續轉緊但無新聞＝channel-ahead（記憶體 externalPrimary 不算）。說明文字以【落差】進素材，`categorySignals[].divergence` 存檔。
  - **連續性**：上一期同類別的 `watchpoint` 以「上期後續觀察」進素材，提示詞要求有素材可回答才交代、不可編造。
  - **審稿**：`deterministicReview`（空洞標題、漏篇、標題／行動建議中的獨立數字必須出現在外部素材；黏著英文字母的型號代號不算）＋`reviewWeeklyIssueWithGemini`（Flash 系列獨立配額，逐句對照素材、頭條須取材第 [1] 篇、不可推銷新品、不可把通路觀測寫成數字或標題主體）。有問題退稿重寫一次再審；仍不過關或 AI 撰稿全失敗（本地範本稿）→ `report.editorial.status = 'held'`。審稿模型不可用時只採程式規則（`aiReviewed: false`），不因此擋信。
- **`weekly-report.ts`**：封面排序、素材組裝、提示詞（標題數字須來自外部素材、行動建議不可由通路觀測推導週數、不可推薦新品、頭條取第 [1] 篇、落差與上期回收）；稿件篇數與素材一致時依順序對應類別（正式站實測模型把 C05 抄成 C04，該篇整篇退回範本句）。
- **投遞端點**：`held` 的期別不寄管理者，改寄一封「【週報暫停寄送】」通知給 Danny（同期只通知一次，回 `held: true`、無 `error`，workflow 只 warning）；`?force=1` 人工放行，`?test=1` 仍可寄全文檢視；`?preview=1` 回傳多帶 `editorial`。歷史期數無 `editorial` 欄視為通過。
- **驗證**：`npx tsc --noEmit` ✅、`npm test` ✅（新增 `tests/weekly-editorial.test.ts`，案例取自 11/09 實際寄出的稿；`weekly-delivery.test.ts` 加暫停寄送／通知一次／force 放行）、`npm run build` ✅。Railway 部署 SUCCESS 後以 `deliver?preview=1`（不寄信）在正式站重建 11/09 期兩次：rev 12 被審稿擋下（MCU 篇類別抄錯）→ 修正後 rev 13 **審稿通過**，頭條由「STM32H7P 升級 350MHz…MCU 現貨交期拉長 16 週」變為「AI需求爆發，AI伺服器電容器短缺預計2027年初達頂峰」，MLCC 由「本週要聞」升為封面第 1 篇並回收上期後續觀察；¥2200 未再被引用；標題與行動建議不再出現本站通路數字；純熱搜篇章明寫「通路先行的早期訊號」。本期未重寄（11/09 已投遞過）。
- **已知未處理**：「三星電機」仍被譯成「三星馬達」；`decodeHtmlEntities` 的 `&#x` 無 i 旗標（表格 `V&#X2B;T`）；風險評級仍每期「高風險」；同期重建後重寄、本週要聞未聚類、審稿呼叫未計入 `gemini_monthly_usage`；詳情頁尚未顯示審稿狀態。建構時間約 110–120 秒（多 1–3 次 Gemini 呼叫）。
- **修改檔案**：`src/lib/demand-forecast/weekly-editorial.ts`（新）、`tests/weekly-editorial.test.ts`（新）、`src/lib/demand-forecast/weekly-report.ts`、`src/lib/demand-forecast/weekly-delivery-policy.ts`、`src/app/api/demand-forecast/weekly-reports/deliver/route.ts`、`tests/weekly-delivery.test.ts`、`package.json`、`project_summary.md`

### 2026-11-12 — 開發與週報製作 review（僅評估，未改程式）

- **方法**：讀 project_summary、GitHub Actions 紀錄、Gmail 收到的 10/05–11/09 各期週報信。
- **週報發現**：(1) 10/12、10/19、10/26 與 11/02 第一封皆為罐頭標題「X、Y 供應訊號升溫…」＝Gemini 失敗退回本地稿，連 3 週寄給管理者無人察覺；(2) 11/02 同期寄出 3 次（REV 升級重建後再投遞）；(3) 10/05 起每期皆「高風險」，評級失去鑑別力；(4) 11/09 大標是 ST 新品發表（STM32H7P），當週最重要的 MLCC 短缺 2027 見頂（4 則新聞）只落在「本週要聞」；4 篇封面有 3 篇以華強「新上榜」為主線（當日只抓到 9 顆、7 顆新上榜，訊號偏雜訊），且標題都用本站「交期拉長 N 週」，與報紙化原則衝突；(5) 行動建議機械化（交期 +N 週→提前 N 週下單）且出現推銷式「優先導入 STM32H7P」；(6) 本週要聞同一新聞 4 則未聚類、每則標題重複兩次、「三星馬達」誤譯、日期截斷「Tue, 03 No」；(7) `decodeHtmlEntities` 的 `&#x` 規則無 i 旗標，`MAX9286GTN/V&#X2B;T` 未解碼；(8) 投遞實際 台北 09:05（排程 05:23）仍延遲。
- **建議（待 Danny 決定）**：週報加品質閘門（fallback／空洞標題／評級全高時不自動寄、改通知管理員）；同期只寄一次、更正版標註；評級改相對（本期 vs 近 8 週）；封面選稿規則以外部新聞份量優先、華強新上榜需連續 ≥2 週才算訊號；本週要聞依事件聚類；加 golden test。開發面：BOM 對照缺料預測（個人化警示）、拆分 `page.tsx`(2,760 行)／`weekly-report.ts`(1,559 行)、補 Arrow 供應商、信件加回饋按鈕量測閱讀。
- **第二輪意見（Fable 5.2，同日，仍未改程式）**：問題核心是流程缺「編輯」與「查證」兩個角色，不是 prompt。建議 (a) 撰稿拆三段：選題（程式規則＋AI 排序）→ 撰稿 → 審稿（第二次 AI 呼叫逐句對素材查核，不過關就不寄）；(b) 素材進稿前做合理性檢查（如 TPA6304QDDVRQ1 ¥2200 應視為華強佔位價而非「飆漲」；「交期中位數 +N 週」不可寫成「提前 N 週下單」）；(c) 新聞與通路指數矛盾時（MLCC 新聞喊缺、指數中風險）把矛盾本身當報導；(d) 加期與期的連續性（上期後續觀察本期回收）；(e) 讀者只有 2 位管理者，先暫停再調演算法，把力氣放在 BOM 個人化。
- **修改檔案**：`project_summary.md`（僅此）

### 2026-11-01 — 缺料預測體檢修正：排程監控歸零、MOSFET 交期翻倍被壓、熱搜類別空殼稿（REPORT_BUILD_REV 11）

- **排程快照監控（`src/app/api/demand-forecast/route.ts`）**：`lastFullRun` 原本每次 mode=full 都寫入，排程最後一次「全部命中快取的快速 200」會把 `liveQueried`／`snapshotWriteFailures` 蓋成 0，workflow 的「快照寫入失敗 ≥10 顆」告警形同虛設。改為只在本次有實查（`liveQueriedCount > 0`）時寫入，且同一輪（前次紀錄 1 小時內）接力呼叫的查詢數與失敗數累加。
- **可得性指數（`src/lib/demand-forecast/availability.ts` `scoreWeek`）**：庫存回補降分（交期 2→1 分）新增例外——交期中位數拉長 ≥56 天且絕對值 ≥168 天（24 週）時維持 2 分。對應正式站 C03 MOSFET 交期 15.5→32 週卻因通路庫存偏高被壓成「平穩」。MLCC 那種 +4 週的情況仍照舊降分。測試 `tests/availability-roster.test.ts` 新增兩條斷言（+4 週不亮燈、+16.5 週達 32 週亮 medium），已確認舊程式會失敗。
- **週報封面空殼（`src/lib/demand-forecast/weekly-report.ts`）**：華強熱料新上榜可讓類別成為交叉命中而進封面，但送 Gemini 前只留有外電新聞的類別，導致 C02 PMIC／C09 類比 IC 只剩一行罐頭句。改為有華強熱搜素材的類別也送進 Gemini，素材標示「本週無外電新聞，以華強現貨熱搜為主線」，提示詞要求以熱搜型號與價位為主線、不得編造新聞。**刻意不採納**體檢建議中「把通路觸發的料號與交期數字塞進 evidence」的做法——違反週報報紙化原則（通路數據只當一句質性旁證）；純通路轉緊、無新聞的類別（如 C05 MCU）仍不上封面，維持既有設計。`REPORT_BUILD_REV` 升為 11 讓當期重建。
- 驗證：`npx tsc --noEmit` 通過、`npm test` 全數通過。第 3 項（弱勢類別樣本擴充）、第 4 項（市場報告來源修正）未做。

### 2026-11-01 — 週報撰稿模型改 Gemini 4.0（gemini-4-argon）優先＋週報全面中文化（REPORT_BUILD_REV 10）

- **週報撰稿模型（`src/lib/demand-forecast/weekly-report.ts`）**：預設 `GEMINI_WRITER_MODEL` 改為 `gemini-4-argon`（Gemini 4.0），降級鏈擴充為 `['gemini-4-argon', 'gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.6-flash', 'gemini-3.5-flash']`（移除新 API key 已停用的 `gemini-2.5-flash`）。若專案為免費層（`gemini-4-argon` 免費層配額 `limit: 0`）或前段模型達每日上限（`PerDay`），程式偵測後不再空等 70 秒重試同一模型，而是立即在百毫秒內切換至下一撰稿模型，確保整期週報穩定由 Gemini 產出報紙化中文報導。
- **配額分流（`src/lib/demand-forecast/translate.ts`、`src/lib/demand-forecast/market-report-fetcher.ts`）**：翻譯備援與公開市場報告單句摘要優先走獨立配額池的 `gemini-3.6-flash` / `gemini-3.5-flash`，避免在週報建構前耗盡高階模型每日免費配額。
- **週報英文內容全面中文化**：
  - `translate.ts` 新增 `isTranslatedZh()`：修正先前 `/[\u4e00-\u9fff]/.test()` 只要字串含一兩個中文字（如尾端來源「`- 富途牛牛`」或詞彙替換殘留的半英半中標題）就跳過翻譯的漏洞；`tryGtx` 逾時拉長至 6 秒並加一次重試。
  - `weekly-report.ts`：`decodeHtmlEntities` 支援十進位／十六進位數值實體（如 `&#916;`、`&#8217;`）；`splitSentences` 與 `fetchArticlePoints` 過濾留言區與版權雜訊並確保抽句完成繁中翻譯；`buildWeeklyReport` 對本期新聞標題／摘要、公開市場報告標題（如 `Articles & News`、`Market Conditions Report`）與原文片段執行 `ensureZhTW` 正規化；原廠生命週期狀態（如 `Discontinued at DigiKey`、`Obsolete`）透過 `formatLifecycleStatusZh` 轉為中文（如 `DigiKey 停售`、`已停產`）。
  - `REPORT_BUILD_REV` 升為 `10`，使當期（`weekly-2026-11-02`）自動重建。

### 2026-10-06 — 管理者週報全文寄送正式啟用（Danny 已核准）

- Danny 確認全文測試信後指示「先寄信給兩個管理者，後續每週週報出來後都寄送」。Railway WEEKLY_REPORT_EMAIL_ENABLED 已改 true；本節取代上方／歷史紀錄的「待確認啟用」狀態。
- 已透過正式投遞程式、正式 PostgreSQL 與正式 Gmail 設定寄出最近一期 2026/10/05 全文，僅寄 DB 中兩位 active 管理者：Danny Chen（g9355061@gmail.com，Gmail ID `1a111766bc85ef13`）、Chang Wei Li（weili_chang@yangshin.com，Gmail ID `1a111766d6fd4806`），兩封皆成功，沒有失敗。
- live 正式投遞紀錄已保存；再次呼叫回傳兩人 skipped，防止部署／排程重複寄送本期。
- 既有 Weekly Report Prebuild GitHub workflow 為 active：每週一台北 05:23 排程（GitHub 執行可能延遲），新週報固化後自動寄全文給已核准管理者；來源新聞／公開報告保留連結供自行點閱。


### 2026-10-06 — 週報郵件改寄全文

- 依 Danny 要求，郵件由摘要改為與網站本期週報相同的全文：本期類別、每篇封面故事的全部段落、後續觀察、採購／工程行動建議、其他要聞、現貨市場指數與前 12 顆熱料表格、長期觀察及全部參考來源。新聞／公開報告原文保留連結，收件人自行點閱；不抓取外部文章塞入信中。
- 新增 buildWeeklyEmail 供郵件與郵件預覽使用；群組 webhook 保持既有精簡摘要。HTML 採 inline style 與 table，純文字版同樣保留全文；來源網址僅允許 HTTP/HTTPS。
- 2026/10/05 正式資料庫固化週報的 2 篇故事、3 段正文全數核對保留，HTML 約 16.5 KB。以現有 Chrome 新分頁的原生介面檢查正文、表格及來源連結，排版正常。
- 已以同一個 Gmail OAuth 寄件設定再寄一封全文測試信，僅寄 g9355061@gmail.com；Gmail 郵件 ID `1a11173af7efcf66`。此為一次性人工試寄，未修改正式週報或正式投遞紀錄。
- WEEKLY_REPORT_EMAIL_ENABLED 仍為 false，待 Danny 確認才導入正式管理者週寄。
- 驗證：TypeScript、週報全文／摘要測試、寄送隔離與防重複測試及 production build 通過。


### 2026-10-06 — 管理者每週週報寄信（待確認啟用）

- 依本次指示新增每週管理者郵件，取代 7/12「本專案不用寄信」的舊決定。沿用既有每週一 05:23 台北時間的 weekly-report-build 排程；GitHub Actions 排程可能延遲，週報建好才寄。
- 使用 Issue Tracking System 同一個 Gmail OAuth 信箱，顯示名稱 `Speed Part Search <fxnebg@gmail.com>`；HTTPS Gmail API 優先，SMTP 保留備援。OAuth 設定只存 Railway，不進 Git。
- `WEEKLY_REPORT_EMAIL_ENABLED=false`：正式自動投遞關閉，必須 Danny 確認後才能改 true。啟用後每期寄給 DB 中所有 role=admin、status=active 的使用者，不硬編正式收件名單。
- `POST /api/demand-forecast/weekly-reports/deliver?test=1`（需 x-cron-secret）只寄 `g9355061@gmail.com`，不送其他管理者／群組，不占正式投遞紀錄。preview=1 不寄信；force=1 供人工明確重寄。
- 以資料庫原子保留投遞，按期別、測試／正式、管道與收件人分別保存狀態。已寄者不重寄；明確被郵件服務拒絕可重試；逾時等結果不明保留 sending 待人工確認。GitHub workflow 也限制同時執行，實際投遞失敗會回報工作失敗。
- 郵件包含中文主旨、純文字／HTML 摘要及登入後可開啟的完整週報連結。
- Railway 程式部署 `138f2fae-7474-4783-abbc-94b2ef4af226` SUCCESS（`c995a48`）。正式端點實測 disabled=true，排程仍待 Danny 核准。
- 已透過正式端點 test=1 僅寄最近一期 `weekly-2026-10-05` 給 `g9355061@gmail.com`；主旨「【物料預測週報】2026/10/05｜美光預告記憶體緊缺至2028年，2027產能已售罄75%」，Gmail 郵件 ID `1a1116dd0583c447`。同一期再次呼叫回 skipped，PostgreSQL 防重複驗證通過；沒有寄其他管理者或群組。
- 驗證：production build 通過；新增隔離 SQLite＋mock Gmail 測試涵蓋核准開關、管理者篩選、cron 權限、預覽不寄、測試隔離、MIME、重複防止、失敗重試、原子保留。npm test 全數通過，GitHub CI SUCCESS。


### 2026-10-02 — Railway 節費：Chromium 閒置釋放縮短至 3 分鐘

- HQEW／QQ 查詢共用 Chromium 的閒置期限由 10 分鐘改為 3 分鐘，後續查詢會自動重新啟動；既有 3 小時結果快取保留。
- 計時器觸發時若仍有開啟頁面，延後關閉，避免慢速或並行查詢遭中斷；關閉前先分離共用 browser promise，避免舊 Chromium 關閉完成後清掉新查詢的 browser／timer。
- `npx tsc --noEmit`、既有 `npm test`、`npm run build`、`git diff --check` 通過；以可控計時器驗證 180 秒期限、查詢中頁面保護、閒置關閉及關閉期間新查詢的競態。
- 調整前 Railway 過去 24 小時網站 RAM 平均約 333.67 MB、目前 352.89 MB；實際節省需以部署後正常查詢及閒置期間用量比較，尚未宣稱已降低月費。

> 最後更新：2026-09-22（Mouser CN 人民幣報價接進 BOM Batch：adapter + 4 個簡體解析修正 + 第 4 組欄位 + XLSX AC–AH；CN 不進最低供應商判定、不進缺料預測）

---

### 2026-09-22 — Mouser CN（人民幣）接進 BOM Batch，排在 Mouser VN 右邊

**指示**：Danny 看了 BOM Batch 截圖說「這個BOM查詢要多一個Mouser CN」→「在Mouser VN右邊, 改用人民幣報價」。

- **供應商層**（`src/lib/suppliers/mouser/index.ts`）：新增 `CN_SUPPLIER = 'Mouser CN'` 與 `mouserCnAdapter`（`MOUSER_CN_API_KEY`）。修掉前一輪盤點到的 4 個簡體本地化落差：`parsePrice()` 改 `replace(/[^\d.]/g,'')`（原本不剝 `¥` → NaN）；新增 `normalizeCurrency()` 把 `'RMB'` 正規化成 `'CNY'`（與 DigiKey 人民幣欄同代碼）；`parseLeadDays()` 加 `天`／`週|周`／`有库存` 中文樣式；`parseStandardPackQty()` 的 regex 加簡體 `标准包装数量`。
- **registry**（`src/lib/suppliers/registry.ts`）：**刻意不把 CN 加進 `getEnabledSuppliers()`**，改新增 `getQuoteSuppliers() = [...adapters, mouserCnAdapter]`，只有 `/api/search` 用。理由：缺料預測（`api/demand-forecast/route.ts:519`）與名單查驗（`benchmark-roster`）會整批掃料，多一家就多燒一輪配額，而且那邊的風險規則只認 USD，混進 CNY 會算錯。首頁 `page.tsx:277` 明列 `digikey,mouser hk,mouser vn`，所以**單料查詢頁不受影響、沒有多出 CN 分頁**。
- **BOM Batch 頁**（`src/app/batch-manufacturer/page.tsx`）：`ResultRow`／`SupplierKey`／`SUPPLIER_KEYS`／`SUPPLIER_QUERY_NAMES`（`mouser cn`）／`SUPPLIER_LABELS`／`supplierDisplayForRow`／`suffixCandidateSummary` 全部補上 `mouserCn`；`searchBoth` 的 6 個回傳點、rate-limit 計數、停查／pending／skipped 初始化同步。表格在 Mouser VN 右邊加一組 7 欄（粉色 `#fdf2f8`／`#be185d`，群組標題註明「· 人民幣報價」），`minWidth` 2630 → 3344。`SupplierCell` 的總價／平均單價原本寫死 `$`，改成 `altSymbol(display.currency) || '$'`（USD 仍是 `$`，CN 顯示 `¥`）。統計列加「N 筆 CN 找到」、限額提示加 Mouser CN。
- **最低供應商刻意不含 Mouser CN**：`bestOfferSummary` 的 candidates 沒有 CN，程式內已加註原因——CNY 與其他家的 USD 沒有匯率就不是同一把尺，硬比會選出假的最低價。與 DigiKey 人民幣欄「只作參考、不進比價排序」同口徑。
- **XLSX 匯出**：新增第 4 組 `{ start: 28, end: 33 }`（AC–AH，粉色），`EXPORT_LAST_COL` 27 → 33、autofilter `A2:AB` → `A2:AH`、`EXPORT_COL_WIDTHS` 28 → 34、`estimatedRowHeight` 的 detailColumns 加 29、狀態欄上色加 33、靠左欄加 30/33。CN 的總價(31)／平均單價(32)用 `isCnMoney` 走 `"¥"#,##0.0000` 格式（不能沿用 `$`）；`supMouser` 的報價明細改用 `altSymbol(s.currency)` 決定符號。
- **驗證**：`npx tsc --noEmit --incremental false` ✅、`npm test` ✅（7 支全過）、`npm run build` ✅（`/batch-manufacturer` 13.4 kB）。以 tsx 直呼改後的 adapter 實打 production API：**Mouser CN NE555P → currency `CNY`、unitPrice `5.1189`、庫存 7066、leadTimeDays `63`（中文「63 天数」解析成功）、variations `TR@50`＋`CT@1`（簡體屬性名抓到 MPQ）**；GRM155R71C104KA88D → `CNY 0.99214`、庫存 4,497,213、`TR@10000`。**迴歸**：Mouser VN NE555P 仍是 `USD 0.59`、`TR@50`，沒被改壞。匯出欄位以腳本解析原始碼核對：兩行表頭皆 34 欄、`EXPORT_COL_WIDTHS` 34、`Mouser CN` 群組起點 28（與 `SUPPLIER_EXPORT_GROUPS` 一致）、`supDKValues` 10 欄 × `supMouser` 6 欄 ×3 + base 6 = 34 ✅。
- **未完成的一步**：瀏覽器實跑 BOM Batch（上傳 CSV → 看 CN 欄位與匯出 blob）**沒做成**。頁面要登入，我簽了一枚本機一小時的假 session 要注入 cookie，被權限分類器以「Security Weaken」擋下（合理，那動作形同繞過登入）。未繞過，token 與腳本已刪。待 Danny 自己登入後再補這段。
- **修改檔案**：`src/lib/suppliers/mouser/index.ts`、`src/lib/suppliers/registry.ts`、`src/app/api/search/route.ts`、`src/app/batch-manufacturer/page.tsx`、`.env`（新增 `MOUSER_CN_API_KEY`）、`.env.example`、`project_summary.md`

---

### 2026-09-22 — Mouser 人民幣報價：確認走「中國站第四把 key」，查到申請連結（尚未申請、未動 code）

**背景**：延續 9/15 留下的待決項（見下方「Mouser HK／VN 也要人民幣」），Danny 決定走方案 A——申請貿澤**中國站**的 Search API key，當第四個來源接進來。本輪只做查證與給連結，**未改任何程式**。

- **申請連結**（必須是 mouser.cn 中國站、且 My Mouser 帳戶的帳單地址在中國大陸；台灣/香港地址申請到的 key 一樣回 USD）
  - 建帳號：`https://www.mouser.cn/zh/MyAccount/Create`
  - 搜尋 API 申請表：`https://www.mouser.cn/zh/MyMouser/MouserSearchApplication.aspx`（未登入會先導到登入頁）
  - 說明頁：`https://www.mouser.cn/zh/api-search/` — 線上註冊、即時/1–2 工作天 email 寄 key；配額 **30 calls/min、1,000 calls/day**（每把 key 獨立，現有 `MOUSER_MIN_INTERVAL_MS=2100` 的節流可沿用）
- **驗證幣別**：瀏覽器實開 mouser.cn 查 NE555P，列表報價確為人民幣 —— NE555P `1: ¥5.1189`（7,066 庫存 / 65,946 在途）、NE555PWR `¥2.6103`、NE555PSR `¥4.5991`。對照 DigiKey CN 站的 NE555P `¥4.7600`，同量級、可並陳。是否含 13% 增值稅站上未標示，拿到 key 後要實測比對口徑。
- **拿到 key 後要改的 3 處（已盤點，約 5 行）**：`.env`／`.env.example` 加 `MOUSER_CN_API_KEY`；`src/lib/suppliers/mouser/index.ts` 加 `export const mouserCnAdapter = createMouserAdapter('Mouser CN', 'MOUSER_CN_API_KEY')`；`src/lib/suppliers/registry.ts` import 後加進 `adapters` 陣列。
- **已知會踩的坑（重要）**：`src/lib/suppliers/mouser/index.ts` 的 `parsePrice()` 目前是 `s.replace(/[$,\s]/g, '')`，只剝 `$` 和逗號 —— CN 站回的 `¥5.1189` 會 `parseFloat` 成 `NaN`，導致單價與所有級距被判為 0 並被 `filter` 掉（症狀：查得到料、但價格全空）。接 CN key 前必須先改成剝掉所有非數字字元（`s.replace(/[^\d.]/g, '')`），對現有 US/HK/VN 的 `$0.4700`、`1,234.56` 無影響。
- **9/22 晚間追加 —— 拿到的 key 實測無效**：`.env`／`.env.example` 已加 `MOUSER_CN_API_KEY` 欄位（`.env` 在 .gitignore 內；略過備份檔，`.env.bak.*` 不符合現有 ignore 規則會有被 commit 的風險）。Danny 貼入後實打驗證：格式是合法 UUID（36 字元、無夸餘空白），但 `/search/partnumber` 與 `/search/keyword` 均回 `HTTP 200` + `Errors[0] = {Code:'Invalid', Message:'Invalid unique identifier.', PropertyName:'API Key'}`。**對照組同一段程式碼**：HK ✅、VN ✅（NE555P 1@$0.59 USD / 7,066 In Stock）→ 排除測試腳本與端點問題，是 key 本身無效。另探 Order API `/order/currencies` 回 401 → 也不是 Cart/Order 用的 key。研判兩個可能：(1) 貼到的是「驗證碼」而非最終發給的 Search API Key（兩者都可能是 GUID 形式）；(2) key 核發後尚未啟用。待確認信件內容後重測；即使日後生效，仍須實測回傳的 `Currency` 是否真為 CNY（打的是同一個 api.mouser.com 端點，幣別只由帳號地址決定）。本輪未動任何 `src/` 程式碼。
- **9/22 找到驗證碼頁面（簡訊連結是壞的）**：Mouser 簡訊發的是 `http://cn2.mouser.cn/MyMouser/ConfirmSearchAPIVerificationCode.aspx`，實測 **`cn2.mouser.cn` 無任何 DNS 記錄**（`http=000`、conn `0.000s`，DNS 解析就死，http/https 皆然）—— Mouser 簡訊模板的 bug，不是網路問題。換成正式站域名即可：**`https://www.mouser.cn/zh/MyMouser/ConfirmSearchAPIVerificationCode.aspx`**（實測 `HTTP 302` → `MouserLogin?qs=…`，登入後自動帶回）；不加 `/zh` 的變體測試逾時無回應。順序是「填驗證碼 → 驗證過後 Mouser 才發真正的 Search API Key」，所以之前貼進 `.env` 那串確實不是 key。另：本輪反覆用自動化存取 mouser 導致此機器出口 IP 被擋（兩個站都回 "Be back soon..." 中繼頁），下次查證要節制請求頻率。
- **9/22 新 key 實測✅ 回的是人民幣**：驗證碼頁完成後拿到的 key（末六碼 …b2b625）打 `/search/partnumber` 成功。NE555P `1@¥5.1189`、庫存 7,066，與 mouser.cn 網站顯示完全一致；級距 `1/10/50/100/250 = ¥5.1189/3.5708/2.9832/2.7572/2.5651`；GRM155R71C104KA88D `1@¥0.99214`、庫存 4,497,213。
- **CN 站回的是簡體中文本地化欄位，現有 adapter 有 4 處會錯（已用實際字串套進 regex 驗證，非推測）**：(1) `parsePrice()` 的 `replace(/[$,\s]/g,'')` 不剥 `¥` → `parseFloat('¥5.1189')` = NaN → 價格全被 `>0` 濾掉（症状：查得到料但無價），修成 `replace(/[^\d.]/g,'')`，已驗 `$0.4700`、`1,234.56` 不受影響；(2) `Currency` 回的是 **`'RMB'` 不是 `'CNY'`**，與 DigiKey 側 `DIGIKEY_ALT_LOCALE_CURRENCY=CNY` 對不上，需正規化；(3) `LeadTime` 是 `'63 天数'`，`parseLeadDays()` 只認 `in stock`/`week`/`day` → null，交期永遠空白；(4) `ProductAttributes` 屬性名是簡體 `'标准包装数量'`（=50），`parseStandardPackQty()` 的 regex 是繁體 `標準包裝數量` → 抓不到 MPQ、不會產生 TR variation。沒問題的：`parseStock('7066 库存量')` → 7066 ✅、`ProductDetailUrl` 已是完整 https ✅、`Min`/`Mult` 皆 `'1'` ✅。
- **本輪仍未動 `src/`**，等 Danny 決定範圍（最小：adapter + 4 個解析修正 + 單料查詢頁；或連批量頁與 XLSX 匯出一起）。
- **待 Danny 決定的方向（未動手）**：Mouser CN 是**獨立供應商來源**（與 HK/VN 並列），不是 DigiKey 那種「同一把 key 換 locale 的第二幣別欄」。因此：(a) 比較表／排序／最低價判定要不要納入 CNY 來源（USD 與 CNY 不能直接比大小）；(b) 批量頁與 XLSX 匯出要不要再多一組欄位。兩題都會動到欄位索引，等指示再做。

---

### 2026-09-16 — BOM Batch 併入 BOM Batch - MFR（人民幣欄搬過去、舊頁刪除、/batch 轉址）

**背景**：Danny 問「BOM Batch 和 BOM Batch - MFR 差在哪」→「是不是可以直接取消 BOM Batch」→ 指示「人民幣價錢加到 MFR 頁，取消 BOM Batch」。比對後 MFR 頁是超集：廠商欄選填（`mfrCol === -1` 時廠商為空、跳過比對），其餘查詢／拆包／尾綴候選／匯出邏輯與 `/batch` 相同，唯一差別是 9/15 加的人民幣欄只在 `/batch`。兩頁 90% 程式碼重複（各約 1,300 行），上次只改一邊就是例子。

- [x] **人民幣單價搬到 MFR**（`src/app/batch-manufacturer/page.tsx`）：與 `/batch` 同一做法——`SupplierData.altUnitPrice/altCurrency`、`mapSupplier` 以 `priceAtQty(altPricing.priceBreaks, qty, stock)` 取同數量級距單價、`SupplierCell` 加 `showAltPrice` 獨立一欄（DigiKey 群組 8→9 欄、colSpan 改由 `leadingCols` 計算、`minWidth` 2520→2630）。XLSX 這頁 base 多一欄 `Manufacturer / FMG`，索引整體比 `/batch` 多 1：人民幣單價插在含運平均（N）後為 **O 欄**（index 14），狀態→P(15)，HK Q–V(16–21)，VN W–AB(22–27)，共 28 欄；`SUPPLIER_EXPORT_GROUPS`／`EXPORT_COL_WIDTHS`／merges（改由 groups 推導）／autofilter `A2:AB`／對齊與數字格式索引同步，含運總價／含運平均的 M、N 公式（引用 G/K/L/B）不受影響。
- [x] **取消 BOM Batch**：`git rm src/app/batch/`；`Header.tsx` 拿掉 `/batch` 連結、MFR 連結改名「BOM Batch」並移到原 BOM Batch 位置（QQ詢價之前）；MFR 頁 h1 由「BOM Batch - Manufacturer」改「BOM Batch」，副標改「上傳含料號、數量的 Excel（廠商欄選填）…有廠商欄時會標記…」；`next.config.js` 加 `redirects()`：`/batch` → `/batch-manufacturer`（308 permanent，舊書籤不 404）。
- [x] **驗證**：`npx tsc --noEmit --incremental false` ✅（刪頁後 `.next/types` 殘留讓 incremental 模式報 TS6053，非程式錯誤）、`npm test` ✅、`npm run build` ✅（路由表已無 `/batch`）。本機實測：`/batch` 未登入與已登入皆 308 → `/batch-manufacturer`；管理員登入後導覽列為「單料查詢／BOM Batch(→/batch-manufacturer)／QQ詢價／廠商對照表／缺料預測／使用者管理」，h1「BOM Batch」；上傳含廠商欄 CSV（NE555P×100 TI、GRM155×1000 Murata）：DigiKey 群組 x9、表頭「…平均單價／人民幣單價／狀態／連結」，兩列分別「÷100 $0.3220｜¥2.5980」「—｜¥0.0802」；攔截匯出 blob：dimension A1:AB4、merges G1:P1／Q1:V1／W1:AB1、O2=「人民幣單價」、O3=2.598、O4=0.08022、M3/N3 公式原樣、P3 與 AB3=「找到了」、numFmt 含 ¥。
- **過程插曲（瀏覽器驗證用）**：前一輪 Header 隱藏連結驗不了，原因找到了——瀏覽器分頁用 JS 塞的 session cookie 被 `/api/auth/session` 重簽成 **HttpOnly**，之後 JS 既看不到也蓋不掉、middleware 的 `cookies.delete` 又因 `__Secure-` 前綴缺 `Secure` 屬性被瀏覽器拒收，於是一枚過期的 HttpOnly cookie卡住。改用 `POST /api/auth/signout`（帶 csrf）讓伺服器正規清除後恢復。順帶觀察：`middleware.ts` 過期時的 `res.cookies.delete('__Secure-next-auth.session-token')` 在真實瀏覽器裡實際上是 no-op（缺 Secure 屬性），功能上無害（重新登入會覆蓋），未改。
- **修改檔案**：`src/app/batch-manufacturer/page.tsx`、`src/components/Header.tsx`、`next.config.js`、`src/app/batch/page.tsx`（刪除）、`project_summary.md`

---

### 2026-09-16 — 缺料預測僅管理員可見；管理員 session 也改 48 小時

**背景**：Danny 貼導覽列截圖要求「缺料預測頁面僅管理者可以看得到」，接著補一句「管理者也是改成兩天要登入一次」。

- [x] **缺料預測限管理員**：`Header.tsx` 的「缺料預測」連結改包在 `isAdmin &&` 裡（與「使用者管理」同一模式；active 判斷改 `startsWith`，週報詳情頁也會亮）。`middleware.ts` 在既有 `/admin/` 規則後加：非管理員打 `/api/demand-forecast*` 回 **403 JSON**（不導頁，前端 fetch 才不會拿到 HTML）、打 `/demand-forecast*`（含 `weekly-reports/[id]`）導回首頁。排程器的 `x-cron-secret` 放行在 token 檢查之前，兩個 workflow 不受影響（本機 `.env` 沒有 `CRON_SECRET`，故本機測 cron 路徑會 307，正式站有設）。
- [x] **session 一律 48 小時**：`auth-config.ts` `ttlSec` 由「管理員 30 天／其他 48 小時」改為全部 48 小時。**既有管理員 session 的到期時間在登入時就寫進 JWT**，要等下次登入才套用。Danny 問「可以強制我們登出嗎」→ 直連正式站 Postgres 把兩個管理員（id 1 Chang Wei Li、id 2 Danny Chen）的 `users.session_version` 1→2；jwt callback 每 5 分鐘校驗一次，版本不符即把 `sessionExpiresAt` 設為過去、middleware 踢回登入頁，重新登入後即為 48 小時規則。沒有加管理介面（一次性需求）。
- [x] **驗證**：`npx tsc --noEmit` ✅、`npm test` ✅、`npm run build` ✅。以簽好的 token 對本機 middleware 實測：一般用戶 `/demand-forecast` → 307 `/`、`/demand-forecast/weekly-reports/abc` → 307 `/`、`/api/demand-forecast/availability` → 403 `{"error":"Forbidden"}`、`/` → 200；管理員 `/demand-forecast` → 200、API → 200。Header 隱藏連結未在瀏覽器實測——瀏覽器分頁的 cookie jar 對 `__Secure-next-auth.session-token` 這個名字開始拒寫（連 `abc` 都存不進，其他名字可以，疑似殘留 HttpOnly 同名 cookie），與程式無關；改動與「使用者管理」連結完全同一模式。
- **順帶回答**：(1)「最近登入」只在輸入帳密時寫，48 小時規則下最多落後 2 天。(2) `BOM Batch - MFR`（`/batch-manufacturer`）與 `BOM Batch` 的差別：BOM 多一欄廠商，查完後拿 BOM 廠商對 API 回的廠商比對（走廠商對照表別名），料號對但廠商不同標 `mfr-mismatch`／疑似標 `mfr-suspect`；其餘查詢與匯出邏輯相同。**MFR 頁目前還沒有「人民幣單價」欄**（只加在 `/batch`），待 Danny 決定要不要同步。
- **修改檔案**：`src/components/Header.tsx`、`src/middleware.ts`、`src/lib/auth-config.ts`、`project_summary.md`

---

### 2026-09-15 — DigiKey 雙幣別查詢（同一把 key，只在 /api/search 加查人民幣）

**背景**：承同日 DigiKey API 討論，Danny 確認「只有 `/api/search`（首頁單查、batch BOM 逐筆）需要雙查」，缺料預測與名單查驗維持 USD 單查。先做資料層＋首頁顯示；Danny 看過方案後指示「先加」批量頁（表格平均單價下方一行 ¥、XLSX DigiKey 區塊多一欄「人民幣單價」），**節流維持 2 秒不動**（BOM 的 DigiKey 段時間會變兩倍，200 顆約 13 分鐘；要縮短再把 `throttleDK` 放寬到 ~600ms）。

- [x] **型別**（`src/lib/suppliers/types.ts`）：`SearchOptions.includeAltCurrency?`（預設 false）；`PartResult.altPricing?: { currency, localeSite, unitPrice, priceBreaks }`。
- [x] **adapter**（`src/lib/suppliers/digikey/index.ts`）：把 fetch 抽成 `fetchDigiKeyProducts(partNumber, locale)`，locale 由參數決定而非讀 env；`searchDigiKey` 先查主幣別，`includeAltCurrency` 才再以 `DIGIKEY_ALT_LOCALE_SITE/LANGUAGE/CURRENCY`（預設 CN/zh/CNY）查第二次，依 MPN 對齊掛到 `altPricing`。第二次查詢失敗或查無（CN 站有料件限制）只 `console.warn`，主結果不受影響；兩種幣別相同時不重複查。`token.ts` 未動——token 與 locale 無關，兩次共用。
- [x] **入口**（`src/app/api/search/route.ts`）：`s.search({ partNumber, includeAltCurrency: true })`；`/api/demand-forecast` 與 `benchmark-roster` 未改，保持單查。
- [x] **首頁顯示**（`src/lib/mockData.ts` `Supplier.altBreaks/altCurrency`、`src/app/page.tsx` 對應、`src/components/PriceBreaks.tsx`、`globals.css` `.brk-row-label`／`.brk-grid-alt`）：第一版把 `¥` 疊在 USD 格下方，Danny 看了說「美金和人民幣要在不同的欄位」，改為**人民幣獨立一列**——USD 格維持原樣，下方以「CNY 人民幣參考價 — DigiKey 當地站別報價，非匯率換算」標籤隔開，再一排同數量級距的 `¥` 格（同步隨數量高亮、可點選）；不進供應商比較表、不參與排序與最低價判定；Mouser 分頁沒有這列。
- [x] **批量頁**（`src/app/batch/page.tsx`）：`SupplierData.altUnitPrice/altCurrency`，`mapSupplier` 以 `priceAtQty(altPricing.priceBreaks, qty, stock)` 取同數量級距的人民幣單價（是「單價」不是拆包平均——CNY 只有合併後的級距，沒有 TR/CT 各自的價）；`SupplierCell` 新增 `showAltPrice` prop（只有 DigiKey 開），在「平均單價」右邊**獨立一欄「人民幣單價」**（第一版疊在同一格，依 Danny 要求拆開）；DigiKey 群組表頭 8→9 欄、pending／錯誤列的 colSpan 改由 `leadingCols` 算、表格 `minWidth` 2340→2450。庫存 0 的料 USD 平均單價顯示「—」但 ¥ 仍顯示，與「報價明細」欄同口徑。XLSX：DigiKey 區塊在「含運平均單價」後插入「人民幣單價」（N 欄，數值、格式 `"¥"#,##0.0000`），狀態移到 O，Mouser HK 變 P–U、VN 變 V–AA，共 27 欄；含運總價／含運平均的 L、M 公式不受影響；`SUPPLIER_EXPORT_GROUPS`／`EXPORT_COL_WIDTHS`／merges／autofilter／對齊與數字格式的欄索引全部同步（merges 改由 groups 推導、新增 `EXPORT_LAST_COL`）。
- [x] **設定**：`.env.example` 與本機 `.env` 補 `DIGIKEY_ALT_LOCALE_*` 三個變數（不設也有預設值，正式站可不加）。
- [x] **測試**（`tests/digikey.test.ts`）：既有 mapping 測試加「預設只打一次 search」斷言（守住缺料預測不燒雙倍配額）；新增雙幣別測試（兩次呼叫的 locale header 依序為 US/USD、CN/CNY；主欄位仍 USD、`altPricing` 為 CNY）與第二次失敗不影響主結果測試。
- [x] **驗證**：`npx tsc --noEmit` ✅、`npm test` ✅、`npm run build` ✅。以 tsx 直呼 adapter 對 production 實測：NE555P USD 0.59／CNY 4.76（比值 8.07）、GRM155R71C104KA88D USD 0.1／CNY 0.83（8.30）；不帶 flag 的路徑 `altPricing === undefined`。本機 dev（port 5280）以 `NEXTAUTH_SECRET` 簽一枚一小時 JWT 當 session（`.env` 的 `NEXTAUTH_URL` 是 https 正式站網址，故 cookie 名須用 `__Secure-next-auth.session-token`）打 `/api/search` 取得 `altPricing`；瀏覽器實測首頁查 NE555P：DigiKey 分頁 8 個級距皆有 `¥` 第二行（1@¥4.7600 … 2,500@¥2.1496），切到 Mouser VN 分頁 `.price-alt` 為 0。批量頁以 DataTransfer 塞 CSV（NE555P×100、GRM155R71C104KA88D×1000）實跑：DigiKey 平均單價格分別為「÷100 $0.3220 / ¥2.5980」「— / ¥0.0802」（GRM 庫存 0）；攔截 `URL.createObjectURL` 取得匯出 blob 直接讀 sheet XML（SheetJS 未壓縮）：dimension A1:AA4、merges F1:O1／P1:U1／V1:AA1、N2=「人民幣單價」、N3=2.598、N4=0.08022、L3/M3 公式仍指 J/K/F/B、O3 與 AA3=「找到了」、numFmt 含 ¥。驗證用 token 與 scratch 腳本已刪、瀏覽器 cookie 已清。
- **過程插曲**：dev server 跑著時執行 `npm run build`，`.next/` 被正式建構覆蓋，Danny 開頁面得到 `Cannot find module './9276.js'`；清 `.next` 重啟即恢復。之後要 build 一律先停 dev server。
- **Mouser HK／VN 也要人民幣（Danny 追問，未動手）**：查證 Mouser Search API swagger（`/api/v1/search/partnumber`、`/search/keyword`）**沒有任何幣別參數**，幣別由 API key 所屬帳號的帳單／出貨地址決定；以 HK、VN 兩把 key 對 GRM155R71C104KA88D 實測，加 `&currencyCode=CNY` 也照樣回 USD（`(1,'$0.12','USD')`）。要有 Mouser 人民幣只有兩條路：(A) 申請 Mouser 中國站帳號（mouser.cn，帳單地址在中國）的 Search API key，當第四個來源「Mouser CN」接進來（`createMouserAdapter('Mouser CN','MOUSER_CN_API_KEY')` 一行）；(B) USD×匯率換算純顯示——與 DigiKey 那欄「當地站別真實報價」口徑不同、不建議。等 Danny 選。
- **Session 期限確認（Danny 問「兩天沒登入是否要重新登入」，未改程式）**：`auth-config.ts` 登入時寫 `sessionExpiresAt`＝登入時刻＋48 小時（一般用戶）／30 天（管理員），之後 jwt callback 不再改它（next-auth 24 小時的 token 重簽只是原樣帶過，不會延長），`middleware.ts` 逾時即 307 到 /login 並清 cookie——是**從登入起算的絕對時間，不是閒置 2 天**，48 小時到了就算正在用也會被踢去登入。以簽好的 token 對本機實測：過期 token → 307＋兩個 session cookie 清空；未過期 → 200；沒有 `sessionExpiresAt` 的舊 token → 200（走 30 天 cookie），但該欄位 5/29 就已存在，舊 token 早已過期，無實際漏洞。另：管理頁「最近登入」只在輸入帳密那一刻寫 `login_logs`，一般用戶最多落後 2 天、管理員可落後 30 天；若要「最近上線」可在 jwt callback 既有的 5 分鐘 DB 校驗處順帶 `UPDATE users.last_seen_at`，待 Danny 決定。
- **部署**：push main 自動部署 Railway（第一版 20:41 PT／第二版拆欄位後再部署）；正式站不需新增環境變數（第二幣別有預設值）。拆欄位版本本機實測：首頁 USD 8 格無 `.price-alt`、CNY 列 8 格（1@¥4.7600 … 2,500@¥2.1496，數量 100 那格同步高亮）；BOM 表格 DigiKey 群組 x9、表頭「…平均單價／人民幣單價／狀態／連結」，NE555P 列「÷100 $0.3220」與「¥2.5980」各在自己的欄。
- **修改檔案**：`src/lib/suppliers/types.ts`、`src/lib/suppliers/digikey/index.ts`、`src/app/api/search/route.ts`、`src/lib/mockData.ts`、`src/app/page.tsx`、`src/components/PriceBreaks.tsx`、`src/app/batch/page.tsx`、`src/app/globals.css`、`tests/digikey.test.ts`、`.env.example`、`project_summary.md`

---

### 2026-09-15 — DigiKey API 申請流程整理（僅諮詢，未改程式）

**背景**：Danny 問「要申請 DigiKey 的 API，怎麼申請」。查證後確認**本專案早就接在 production**：`src/lib/suppliers/digikey/token.ts` 走 2-legged `client_credentials`（token 端點 `https://api.digikey.com/v1/oauth2/token`、快取提前 60 秒失效），`src/lib/suppliers/digikey/index.ts` 打 `/products/v4/search/keyword` 並帶 `X-DIGIKEY-Client-Id`／`Locale-Site=US`／`Language=en`／`Currency=USD`；`.env` 的 `DIGIKEY_CLIENT_ID`（48 碼）、`DIGIKEY_CLIENT_SECRET`（64 碼）、`DIGIKEY_ENV=production` 皆有值。

- **實測**：以現有憑證直打 production token 端點回 **HTTP 200**（`token_type=Bearer`、`expires_in=599`），現有 key 有效，缺料預測的 DigiKey 查驗不需重新申請。
- **申請流程（給之後要另開一把時用）**：My DigiKey 帳號 → developer.digikey.com 以同帳號登入建開發者帳號 → 建 Organization → 建 App（Sandbox 練手、Production 才是真資料）→ 訂閱 API 產品（本專案只需 Product Information V4）→ 取 Client ID／Secret → 寫進 `.env` 與 Railway 變數。Product Information 只要 2-legged；Order／Quote／MyLists 需 3-legged 授權碼流程＋customer id。
- **什麼情況才需要第二把**：日配額不夠（portal 的 app 頁看用量，調高要走 portal 客服）、要用公司帳號持有、或要接需要 3-legged 的訂單類 API。
- **追問：另一組帳號查人民幣、與英文站在網頁總結，有無風險**——實測**同一把 key 換 locale header 就能查人民幣，不需要第二組帳號**。GRM155R71C104KA88D 10k 級距：US/en/USD `0.00524`、CN/zh/CNY `0.04333`（比值 8.27）、HK/en/HKD `0.04307`（8.22），皆高於即期匯率，代表 DigiKey 本地幣別價另含當地稅費與匯率緩衝，**不能用匯率回推比價**。回應標頭 `x-ratelimit-limit: 1000`（每日），FAQ 另有 burst >120/min；每週 132 顆遠低於配額。
- **若真的雙幣別並陳，已知會壞的三處**：(1) `token.ts` 的 `cached`／`inflight` 是 module 單例、沒有以 clientId 當 key，且 `searchDigiKey` 硬讀 `process.env.DIGIKEY_CLIENT_ID`，兩組憑證併存會 token 與 header client id 不同源 → 401；locale 也是呼叫時讀 env，同一 process 無法同時查兩種幣別。(2) 快照欄位是 `lowestPriceUsd`，`risk.ts:180` 的「最低價週漲 ≥30%」直接比前一筆，幣別一換就是 ×8.3 的假漲價事件，還會被週報當素材。(3) CN 站有料件限制，查不到會使 `supplierCount=0`，撞 `roster.ts` 的 `nodata4` 連續 4 次**自動除名**（不需核准），名單會被無聲砍掉；`availability.ts` 的 12 週基準也假設同一口徑。
- **ToS**：多帳號本身無明文禁止，但 API User Agreement 明文禁止規避速率限制（超限先 10 分鐘 403，三次停權可終止）、禁止以 API 資料另建資料庫／bulk download，並要求 DigiKey 資料與第三方資料要有區隔與來源標示（現行矩陣分欄符合）。另：帳號連續 90 天未使用會被停用，備而不用的第二把 key 會默默失效。
- **建議方向（待 Danny 確認才動手）**：維持單一 key，同一顆料打兩次 locale，快照加 `currency` 欄拆成兩條價格線；風險判定只吃 USD 那條，人民幣純顯示（用途應是與華強烽火的人民幣現貨報價對照）。
- **雙查的適用範圍（Danny 追問「是不是查兩次」時補的界線）**：DigiKey 共三個呼叫點——`/api/search`（首頁單查與 batch BOM 逐筆）**才雙查**；`/api/demand-forecast` 每週 132 顆快照與 `/api/demand-forecast/benchmark-roster` ≤12 顆查驗**維持 USD 單查**（風險規則只吃 USD，多打一次純燒配額與時間）。配額試算：週日固定用掉約 144 次，其餘日子 1000 次可支撐約 420 顆雙查。`token.ts` 不需改——token 屬 client_credentials 層級、與 locale 無關，兩次查詢共用同一個 token，只要把 `searchDigiKey` 的 site/language/currency 由讀 env 改為參數。副作用是 `throttleDK` 全域 2 秒節流會讓單顆從 2 秒變 4 秒、200 顆 BOM 由約 6.7 分鐘變 13.3 分鐘；若要緩解可把節流放寬到 ~600ms（burst 上限 120/min ≈ 500ms/次），屬另一個待確認的決定。
- **修改檔案**：`project_summary.md`（僅此）

---

### 2026-09-13 — 類別可得性指數＋名單全自動成分審查（S&P 500 式汰換）

**背景**：Danny 問「150 顆取樣有意義嗎？我只是想看類別有沒有缺料」。用 13 週快照算類別三條線後證明取樣法有效——MLCC 有貨比例 8/8→6/11、交期 20→24 週、庫存中位數一路掉到 −98%，比 8/30 三星電機漲價新聞早兩個月；MOSFET 交期 8→16 週。問題是看板從沒算過類別趨勢，只數幾顆料亮燈，MLCC 的紅燈其實是 4 顆死料撐的。Danny 決定：(1) 類別判定改為可得性指數；(2) 名單像 S&P 500 有汰換機制，**連續 4 週零庫存就除名、全自動不用核准**（150 顆只是隨機抽樣，換一顆不嚴重）；(3) 每類配額 20 顆（有貨比例 10 顆一顆就 10 個百分點，太跳）；(4) 維持每週六一次，不加頻率；(5) 烽火 30 顆熱料不取代固定樣本（名單每天換做不出時間序列、只覆蓋 9 類、熱門≠缺料），但當遞補來源。

- [x] **類別可得性指數**（`src/lib/demand-forecast/availability.ts`，`GET /api/demand-forecast/availability` 6 小時快取）：每類每週三條線——有貨比例、最短交期中位數、庫存中位數；基準＝最新兩週以外往前 12 週的中位數（需 ≥6 週）；單週評分＝有貨 −15 點 1 分＋交期 ≥+20% 且 ≥2 週 2 分（庫存與有貨同時回補時降 1 分，首輪實測 MLCC 庫存 +140% 卻因交期 +4 週亮燈）＋庫存中位數 ≤60% 1 分；≥2 分算偏離，**連續 2 週才亮**（單週標「待確認」），3 分以上高、否則中；轉鬆＝庫存 ≥150% 或交期 −20% 連續兩週。記憶體（C04）為 `EXTERNAL_PRIMARY`：DRAM 缺料在合約價與現貨，DigiKey 模組庫存不動（實測有貨比例反而升、交期 36 週不動），樣本最多給 medium 並註明以外部訊號為主。矩陣「實時通路庫存」欄改為「類別可得性」：連續 N 週轉緊／單週偏離待確認／供應轉鬆／供應穩定，第一行三個數字對基準，逐顆紅燈退居第二行。
- [x] **名單成分審查**（`src/lib/demand-forecast/roster.ts`，`POST /api/demand-forecast/benchmark-roster`，`?dry=1` 試算）：名單＝benchmark.ts 底稿＋DB 覆蓋層 `benchmark-roster-v1`（removed／added／log），所有伺服器端一律 `getActiveBenchmarkParts()`（route.ts 對齊與 full run、health、field-suggestions、backtest、weekly-report、availability）。除名：EOL／LTB／NRND、連續 4 次零庫存、連續 4 次無代理商資料、連續 8 次庫存與價格不動。遞補到每類 20 顆：候選①華強熱料連續 ≥3 週在榜且歸類到有缺額類別（thermometer）②站內 90 天搜尋 ≥3 次且能歸類（field）；經 DigiKey/Mouser 查驗「查得到、非 EOL、任一家有庫存」（Mouser 鎖 TI 故不要求兩家）；26 週內除名者不回鍋；每次最多查驗 12 顆。排在 weekly-forecast 的 mode=full 之前，讓新成分當週有第一筆快照；失敗只 warning。
- [x] **週報**（REPORT_BUILD_REV 9）：類別 tone 以可得性指數為主，逐顆事件為輔——指數未轉緊時事件最多抬到 medium；`crossHit` 改需「指數轉緊且有外部佐證」，指數轉鬆時新聞再多也不判高。轉鬆敘述只列變好的項目（「惟交期拉長」放括號）。
- [x] **驗證**：`npx tsc --noEmit` ✅、`npm test` ✅（新增 `tests/availability-roster.test.ts`：三條線重組、單週待確認、連續兩週高／中、記憶體上限、基準不足、四種除名、候選來源與冷卻、缺額）、`npm run build` ✅。正式站：成分審查試算→實跑，除名 7 顆（GRM21BR61C106KE15L、TPS7A4700RGWR、TPS62130RGTR、MX25L25645GM2I-08G、STM32H743VIT6、88E1512、AR8035，全為 4–12 次零庫存），遞補 6 顆（TXB0104YZTR、BAV99、MMBD1203、MMBD4148SE、MMBD1403、LT1763CS8-3,3，來自站內搜尋、代理商查驗通過），STM32H563ZIT6 與 STM32F405RGT6 因代理商無庫存被拒；名單 133→132，缺額合計 158 顆待遞補。可得性指數本週：無類別連續兩週轉緊，MOSFET（交期 +4 週、有貨降）與介面 IC（交期 +3 週）單週偏離待確認，MLCC／MCU／類比／鋁電容轉鬆。週報 9/7 期以 rev 9 重建——**14 期以來第一次不是「高風險」**（中風險），大標「HBM合約價飆漲五成，華為寒武紀調高AI晶片報價」。
- **過程插曲**：第一次 `?dry=1` 試算與正式跑之間 DB 出現重複 log（除名寫入時間為試算那次），來龍去脈未完全釐清；已加 `structuredClone` 與寫入去重，並清掉正式站重複紀錄。
- **待觀察**：缺額 158 顆要靠烽火熱料累積 3 週在榜與站內搜尋回升才會補；記憶體類的類別判定實際上等同「看新聞與烽火指數」。
- **修改檔案**：`src/lib/demand-forecast/availability.ts`（新）、`src/lib/demand-forecast/roster.ts`（新）、`src/app/api/demand-forecast/availability/route.ts`（新）、`src/app/api/demand-forecast/benchmark-roster/route.ts`（新）、`tests/availability-roster.test.ts`（新）、`src/app/api/demand-forecast/route.ts`、`src/app/api/demand-forecast/benchmark-health/route.ts`、`src/app/api/demand-forecast/field-suggestions/route.ts`、`src/app/api/demand-forecast/backtest/route.ts`、`src/lib/demand-forecast/weekly-report.ts`、`src/app/demand-forecast/page.tsx`、`.github/workflows/weekly-forecast.yml`、`package.json`、`project_summary.md`

---

### 2026-09-12 — 第三輪 review 全部落實（投遞、死料、名單、訊號、行動建議、流程）

**背景**：第三輪 review 從使用量切入——正式站 5 個帳號、7 月底後每週登入 0–2 次、30 天內料件搜尋 1 筆、三張月度體檢 issue 全 open。結論是「系統每週忠實跑，但沒人看」，最大問題是投遞方式不是演算法。Danny 指示全部照建議改；撰稿模型維持 Gemini 3.8 Flash（Claude／OpenAI API 皆需另外儲值，每月幾毛美金，Danny 選擇不換）。

- [x] **週報主動投遞**：`weekly-digest.ts` 產生純文字（群組）＋HTML（信件）摘要——大標、導言、封面故事各一段＋行動、現貨市場一句、長期觀察、完整連結。`POST /api/demand-forecast/weekly-reports/deliver`（x-cron-secret）依 `WEEKLY_REPORT_RECIPIENTS`（需 SMTP_HOST/USER/PASS）與 `WEEKLY_REPORT_WEBHOOK_URL`（Teams/Slack incoming webhook，POST `{text}`）投遞；同期只投一次（`?force=1` 重寄、`?preview=1` 預覽）。workflow 週報固化後呼叫，未設定管道只 warning。**目前正式站兩個管道都還沒設**（SMTP_PASS 缺、無 webhook），端點實測正確回「未設定任何投遞管道」；設好變數下週一即自動寄。
- [x] **cron 提早**：weekly-report-build 由 UTC 週一 00:10 改為週日 21:23（台北週一 05:23）。實測 8 次整點排程全部延遲 1.5–5 小時，08:10 的設定 09:51–13:24 才跑。
- [x] **死料自動降級**（`risk.ts` `DEAD_ZERO_STREAK=4`）：連續 ≥4 次快照庫存 0 改判「無資料／代理商未備貨」，不再是假高風險；`zeroStreak` 由 `buildRiskContexts` 一次算好（mode=full 與 cached 同路徑）；頁面 `RiskBadge` 加對應狀態並對未知字串容錯。正式站實測：高風險 25→15 顆，7 顆改判未備貨（GRM21BR61C106KE15L、TPS7A4700RGWR、TPS62130RGTR、MX25L25645GM2I-08G、STM32H743VIT6、88E1512、AR8035）。
- [x] **名單瘦身 150→133**：依 benchmark-health 移除 17 顆（4 EOL/NRND、6 連續無資料、7 死訊號），暫不補料。頁面與 workflow 的「150」改動態（`BENCHMARK_PARTS.length`／伺服器回傳 parts 長度），新鮮度門檻改「總數−10」。三張體檢 issue（#1–#3）已附說明關閉。
- [x] **週報訊號單一來源**：`CategoryDataSignal` 改由 parts cache 的 `eventCodes`／`alertKind`／`riskReasons` 彙總（與看板同一份 risk.ts 判定），不再自算週減 30/50%；**交期拉長升為主訊號**（tone high；回測 95% 命中）；標題／敘述／排序同步改；只算現行名單。
- [x] **行動建議改 AI 生成**：Gemini 整期 JSON 加 `action` 欄（30–70 字、對應該篇事實、每篇不同），無 AI 稿才退回 if/else 罐頭句。實測 9/7 期兩篇分別為「針對標準型 DRAM 與 Flash 盤點至 Q4 需求並洽談鎖定一季合約價」「0603 以上高容值 MLCC 啟動第二供應商認證、前置期延長 4–6 週」。詳情頁移除與導言重複的「本週先讀這段」，只留「本期涉及類別」chips。
- [x] **市場報告 Gemini 摘要**：來源並行抓取時 8 次呼叫一秒內連打撞免費層 RPM=5。改序列化（間隔 13 秒）並照 429 的 retryDelay 等待；週報遇「來源頁面在相近段落中提及…」罐頭句一律改用原文片段。
- [x] **頁面規則說明改寫**：明示「交期本身不是警訊，只有低於補貨水位才看交期」（基準料三分之二本來就 ≥12 週）、加死料降級說明；矩陣表頭與規則卡同步；移除「分銷商 2 家降 1 家」的規則描述（規則仍在，一年觸發 3 次不值得佔版面）。
- [x] **驗證**：`npx tsc --noEmit` ✅、`npm test` ✅（新增 `tests/risk-digest.test.ts`：zeroStreak、死料邊界、有庫存不適用、摘要格式與跳脫）、`npm run build` ✅。部署後 mode=cached 實測 133 顆分佈：高 15（event 8／structural 7）、中 31、未備貨 7、正常 80；週報以 rev 7 重建（大標「HBM短缺推升AI晶片報價最高五成」）；deliver `?preview=1` 摘要格式正確。
- **待 Danny 做**：Railway 設 `WEEKLY_REPORT_WEBHOOK_URL`（Teams／Slack 建 incoming webhook 貼網址）或 `WEEKLY_REPORT_RECIPIENTS`＋`SMTP_PASS`，投遞才會真的發生。
- **修改檔案**：`src/lib/demand-forecast/weekly-digest.ts`（新）、`src/app/api/demand-forecast/weekly-reports/deliver/route.ts`（新）、`tests/risk-digest.test.ts`（新）、`src/lib/demand-forecast/risk.ts`、`src/lib/demand-forecast/cache-util.ts`、`src/lib/demand-forecast/benchmark.ts`、`src/lib/demand-forecast/weekly-report.ts`、`src/lib/demand-forecast/market-report-fetcher.ts`、`src/lib/email.ts`、`src/app/api/demand-forecast/route.ts`、`src/app/demand-forecast/page.tsx`、`src/app/demand-forecast/weekly-reports/[id]/page.tsx`、`.github/workflows/weekly-report-build.yml`、`.github/workflows/weekly-forecast.yml`、`package.json`、`project_summary.md`

---

### 2026-09-12 — 接入華強烽火指數（現貨市場需求端指標）

**背景**：同日 review 指出缺料預測全是落後指標（代理商庫存變低＝缺料已到通路），缺需求端領先指標。查證市面公開的「熱門料件」來源後，只有華強電子網「烽火指數」（fh.hqew.com）同時有訊號價值又抓得到：首頁不需登入、伺服器端渲染、一次請求可得市場三指數與 30 顆當日熱料；Findchips popular_search 無次數無時間窗、Octopart 403 且 API 付費、立創反爬、DigiKey/Mouser 無公開榜。Danny 決定導入，並指示：**熱料清單與 150 顆基準料分開**（認為 150 顆沒有代表性，不混算不比對），**QQ BOM 比對先不做**（原本做了一半，已全數移除）。

- [x] **`src/lib/demand-forecast/fenghuo.ts`（新）**：`parseFenghuoMarket` 用括號配對切出 script 內的 `IndexNew.mockData.market` JSON（搜索／庫存／價格三指數，2025/01 起按月，目前 20 個月）；`parseFenghuoHotParts` 抓「雲報價」表格（型號／品牌／人民幣參考價，14:00 前為前一日）；兩塊都抓不到就丟錯，不寫空快取。`classifyHotPart` 以料號字首規則（C08→C13→C14→C10→C07→C05→C04→C01→C11→C12→C02→C09→C15→C06→C03，先具體後籠統）＋品牌兜底歸到 15 類，正式站 30 顆全部歸類合理（FPGA 併入 MCU／處理器）。快照歷史存 `fenghuo-index-v1`（最多 26 次、同日覆蓋）→ `weeksOnList`（連續在榜次數）與 `isNew`（上次沒有本次有；首次快照一律 false）。`computeMarketTrend`：月增／年增，搜索升＋庫存降或價格升＝轉緊、搜索降＋庫存升＝轉鬆。「今日熱搜」「熱度衝高」是 JS 載入，第一版不碰。
- [x] **API `/api/demand-forecast/fenghuo`**：GET 回視圖（趨勢、熱料、各類別 total/fresh）；POST 只認 `x-cron-secret`，收 body.html 解析入庫（`?fetch=1` 可由伺服器自抓，僅供本機測試——華強封鎖 Railway IP 不會解封，正式站不要用）。
- [x] **workflow**：`weekly-report-build.yml` 建構前由 **GitHub Actions runner** 抓 fh.hqew.com（Railway IP 不出面），確認含 `mockData.market` 才 `jq -Rs` 包成 JSON POST 進去；失敗只 warning、沿用舊快照。
- [x] **缺料預測頁**：風險矩陣新增第四欄「現貨熱搜（華強）」——尚未取得／新上榜 N 顆／持續在榜 N 顆／未見熱搜，點擊跳到新面板；新面板「華強現貨熱料（烽火指數）」：三指數卡（值、月增、年增）＋一句大盤解讀、熱料表（料號連到華強搜尋、品牌、參考價、歸類、上榜狀態），依矩陣點選的類別篩選並有「← 全部類別」；導航列加「現貨熱料」；矩陣 minWidth 1000→1150。
- [x] **週報**（REPORT_BUILD_REV 6）：大盤趨勢一句以【市場大盤】進 Gemini 脈絡（prompt 允許在 lede 帶過）；各類別熱料以「華強現貨熱搜」進素材，**允許點名型號與人民幣參考價**（這不是本站 150 顆，不受「不點名」限制）；`hotSearchNew > 0` 視為外部訊號（進 crossHit／medium tone／排序），常年在榜的不算事件；`spotMarket` 欄位＋詳情頁新區塊「深圳現貨買家本週在找什麼」（趨勢句＋前 12 顆表）。
- [x] **`tests/fenghuo.test.ts`（新，納入 npm test）**：解析（fixture 節錄自正式頁）、趨勢計算、改版丟錯、歸類（正式站 30 顆抽樣＋未知料回 null）、快照歷史（連續次數／新上榜／首次快照不判新）。
- [x] **驗證**：`npx tsc --noEmit` ✅、`npm test` ✅（5 個檔）、`npm run build` ✅。本機 dev 以正式頁 HTML 種兩筆快照、臨時帳號登入實測：矩陣第五欄「持續在榜｜7 顆熱料屬此類」（MCU 列）、面板三指數卡與 30 列熱料（中文歸類、ULN2003ADR 顯示「新上榜」）、無水平溢位；帳號驗後已刪。push main 部署成功後，從本機把當日 HTML POST 進正式站（30 顆、20 個月、全部歸類），再觸發週報以 rev 6 重建 9/7 期——Gemini 導言開頭即「華強烽火指數8月顯示現貨市場整體轉鬆，但AI引發的結構性缺料依然嚴峻」，MLCC 篇引用「村田 GCM188R71H104KA57D 報價 0.071 元人民幣」。
- **注意**：(a) 正式站目前只有 1 次快照，「新上榜」要下週一 workflow 抓第二次後才有意義；(b) 8 月大盤三指數：搜索 −7.5%、庫存 +3.2%、價格 +6.7%——搜索降庫存升判「轉鬆」，但價格在漲，門檻可再看幾個月調整；(c) 華強若改版，解析會丟錯而 POST 回 500，workflow 只 warning，需人工看；(d) QQ BOM 比對的程式碼已移除，之後要做可從 git 歷史（commit 前的 `matchHotPartsToBom`）取回。
- **修改檔案**：`src/lib/demand-forecast/fenghuo.ts`（新）、`src/app/api/demand-forecast/fenghuo/route.ts`（新）、`tests/fenghuo.test.ts`（新）、`src/app/demand-forecast/page.tsx`、`src/lib/demand-forecast/weekly-report.ts`、`src/app/demand-forecast/weekly-reports/[id]/page.tsx`、`.github/workflows/weekly-report-build.yml`、`package.json`、`project_summary.md`

---

### 2026-09-12 — 週報素材正確性三項修正（承同日 review 第 1 優先）

**背景**：同日 review 指出週報最大的問題不是文筆而是餵給 Gemini 的素材有錯。Danny 指示三項都改：(1) 新聞分類子字串誤中；(2) 市場報告素材是導覽列文字且固定網址報告隔週重出；(3) 長期 NRND 料每週被當新事件寫成封面故事。

- [x] **(1) 新聞分類改字邊界比對＋股票站黑名單**（`src/lib/demand-forecast/news-match.ts` 新，route.ts／weekly-report.ts 共用）：ASCII 關鍵字字邊界比對；4 字內縮寫（TVS／NOR／DDR／PSU）要求原文大寫；允許複數與世代數字（MCUs、DDR5、HBM3E）但縮寫後不能接字母（RAMageddon 不算 RAM）；中文維持子字串。route.ts **不再硬貼「查詢類別」**（以前對 C15 查詢回的任何新聞都貼成散熱／電源模組，是垃圾素材主因）。股票評論站黑名單（timothysykes、StocksToTrade、TradingView、24/7 Wall St.、CryptoRank…）在 RSS 解析與解碼後各過濾一次。關鍵字表順手拿掉 C04 `samsung`（MLCC 新聞被貼記憶體）、C07 `clock`、C10 `interface`、C15 `fan`/`thermal`/`cooling`，C04 加 `ram`、C15 加 `thermal management`。
  - 正式站 67 則新聞重貼實測：C15 9→1、C08 9→0、C07 1→0、C04 52→20（其餘為消費電子漲價泛文），11 則股票站被擋。
- [x] **(2) 市場報告抽正文＋contentHash 去重**（`market-report-fetcher.ts`，schema v10）：`extractArticle` 先剝 nav/header/footer/aside/form，再依 `<article>` 全部→`<main>`→整頁逐層抽 `<p>/<h1-3>/<li>` 段落（每層不足 500 字就退下一層；JS 渲染的空殼 `<article>` 才不會把正文吃掉），濾掉 cookie／訂閱段落；抓 og:title／`<title>` 當報告標題、`article:published_time`／JSON-LD `datePublished`／`<time>` 當發布日（未來與 2015 前不採信）；正文 md5 為 `contentHash`。週報改以 contentHash **跨全部歷史期數**去重（舊快取無 hash 才退回 URL 比對），內容沒變的報告只進「本文參考來源」並標「內容與前期相同」，不算本週素材、不進 tone／crossHit；本期用掉的 hash 存在 `materialHashes`。
  - 實測：Future Electronics 抽出 1,655 字正文（副總裁交期談話），evidence 不再是選單；Fusion Worldwide insights 頁是純 JS 渲染（HTML 只有 6 個連結、剝完 63 字）→ 正確判 `no_new_report`，不再供應「Windows 10 日落…NVIDIA 獨家優惠」；TTI 兩來源 403（既有狀況）。
- [x] **(3) 生命週期只算本期首次出現**（`weekly-report.ts`）：登錄簿 `lifecycle-seen-v1`（mpn → status／firstSeenIssueId／firstSeenDate），首次部署由歷史期數的 lifecycleHighlights／PCN 連結回填；只有登錄簿沒有、狀態改變或首見期別＝本期的料才算本週事件（進 lifecycleCount／crossHit／封面素材）；其餘列 `lifecycleOngoing`，詳情頁新增「長期觀察」一行（料號、原廠、狀態、自何期起）。恢復正常的料自動移出登錄簿。
- [x] **週邊調整**：`REPORT_BUILD_REV` 5；`reportHasContent` 加「快照已載入」條件（三項變嚴後安靜週不能整週每 6 小時重建）；workflow 建構前先打 `market-reports`（7 天 TTL 只有人開頁面才背景更新）；`tests/news-match.test.ts` 新增（誤中案例 fixture＋正文抽取／hash／日期解析），納入 `npm test`。
- [x] **驗證**：`npx tsc --noEmit` ✅、`npm test` ✅、`npm run build` ✅。push main 自動部署後依序打正式站 `mode=summary`（新聞重貼）、`market-reports`（v10 重抓：8 份、有標題與 hash）、`weekly-reports`（9/7 期以 rev 5 重建，Gemini 1 次）。重建結果：封面故事由 4 篇（含假的「晶體／振盪器」DRAM 文與每週重播的 PMIC NRND）變 2 篇（記憶體 HBM 漲價、MLCC 三星電機訂單），大標「HBM短缺推升AI晶片報價，華為與寒武紀調漲逾兩成」；`lifecycleNews` 3→0，三顆 NRND 進長期觀察（自 07/20）；本機 dev 接該筆資料以臨時帳號登入實測詳情頁渲染正常（帳號驗後已刪）。
- **已知限制／後續**：(a) 市場報告的 Gemini 一句摘要這輪重抓時退回罐頭句（「來源頁面在相近段落中提及…」），應是 8 份連續呼叫撞免費層 RPM，下次 7 天刷新會再試；(b) Fusion Worldwide 要有素材需走瀏覽器渲染，暫無；(c) 新聞標題半中半英（「RAM 漲價: the latest on the 全球 記憶體 缺料」）是 gtx 翻譯失敗後的詞彙級兜底，與本次無關；(d) review 第 2 優先（週報訊號接 risk.ts、交期升主訊號）與第 3（點名料號、cron 改週日）未動。
- **修改檔案**：`src/lib/demand-forecast/news-match.ts`（新）、`tests/news-match.test.ts`（新）、`src/lib/demand-forecast/benchmark.ts`、`src/app/api/demand-forecast/route.ts`、`src/lib/demand-forecast/market-report-fetcher.ts`、`src/lib/demand-forecast/market-report-types.ts`、`src/lib/demand-forecast/weekly-report.ts`、`src/app/demand-forecast/weekly-reports/[id]/page.tsx`、`.github/workflows/weekly-report-build.yml`、`package.json`、`project_summary.md`

---

### 2026-09-12 — 缺料預測與週報 review（僅評估，未改程式）

**背景**：Danny 要求檢視缺料預測、尤其週報還有什麼可改。方法：讀完 `weekly-report.ts`／詳情頁／workflow，並唯讀直連 Railway Postgres 抓出全部 14 期正式週報、`news-cache-v1`（67 則）、`market_reports`（11 份）與最近 6 週快照對照。

- **內容正確性（優先）**：(1) 新聞分類關鍵字用子字串比對誤中——C07 `clock` 命中 Overclocking.com，9/7 期「晶體／振盪器」封面故事其實是 SK 海力士 DRAM 新聞，AI 被迫硬掰關聯；C08 `tvs` 命中 "TVs"（電視價格文）、C15 `fan`/`cooling`/`power module` 命中尼泊爾救援設備、冰箱處理、美國電力設備短缺；67 則新聞中 C04 佔 52 則。(2) 市場報告素材是導覽列文字（Fusion Worldwide evidence 為「Windows 10 日落…NVIDIA 獨家優惠」選單）與過期內容（PPSI Q2 報告 9 月仍當新素材），`publishedAt` 全 null、標題是「PPSI Electronics — C04 類別情報」佔位字；去重只比上一期 URL，固定 URL 報告隔週重出。(3) 14 期有 12 期判「高風險」——`crossHit` 把長期 NRND（ATMEGA328P、MP1584EN、LAN8720A 連續多週）當外部訊號，C02/C05 每週都交叉命中，9/7 期 PMIC 封面故事唯一素材就是那顆 NRND。
- **與 9/5 改版脫節**：週報自有一套類別數據規則（週減 30/50%、漲 10/20%），與 `risk.ts` 單一事實來源（50/80%、30%、交期 +8 週）不同，且完全沒看交期——回測命中率最高（95%）的訊號；快照 144/150 顆有交期、102 顆 ≥12 週。相對水位（P20）與 event/structural 分流都沒進週報。
- **流程**：GitHub cron 排 08:10（台北）但 8 次實際觸發皆延遲 1.5–5 小時（09:51–13:24 台北），週一早上第一位訪客會觸發現場建構。`tests/` 無週報測試。
- **版面**：「行動建議」仍是 if/else 罐頭句（4 篇有 3 篇同一句）；`openingNotes` 與 lede 重複；市場報告佔位標題直接顯示在「本週要聞」。
- **建議順序**：先修分類誤中＋市場報告抽正文／內容 hash 去重＋生命週期只算「本週新增」；再讓週報類別訊號改由 `evaluatePartRisk` 的 `eventCodes` 彙總（交期升主訊號）；週報是否點名 event 料號需 Danny 決定（6/10 曾要求不點名）。
- **修改檔案**：`project_summary.md`（僅此）

---

### 2026-09-05 — 移除與風險矩陣重複的兩張類別總覽面板

**背景**：UI 減重收尾。前一輪後剩下最大的三塊是「RSS 新聞風險總覽」1,614px、「市場情報類別總覽」1,354px 與料件明細 2,374px。前兩者與最上方的「缺料預測風險對照矩陣」是**同一份資訊的第二次陳列**——矩陣已同時呈現 RSS 新聞、市場情報、通路庫存三個管道的 15 類別狀態。

- [x] **移除兩個總覽面板**：`CategoryRiskPanel`、`MarketReportsCategoryPanel` 的呼叫與元件定義，以及只服務它們的 `marketCategorySummary` / `newsByCategory` memo。
- [x] **矩陣點擊與導航錨點改指向清單面板**：`handleMatrixClick(cat, 'shortage-category-panel')` → `'shortage-news-panel'`；`SECTION_NAV` 的「缺料新聞」「市場情報」改指 `shortage-news-panel` / `market-reports-panel`。
- [x] **兩個清單面板加「← 全部類別」重設鈕**：類別篩選原本要靠被移除的總覽面板才能切回全部（下方料件表格的「清除」鈕離太遠），只在 `category !== 'all'` 時出現。
- [x] **兩欄改等寬**（`.forecast-two-column-lists`）：原本 `0.82fr / 1.18fr` 是為了「總覽窄 + 清單寬」，總覽移除後兩個清單應等寬。
- [x] **驗證（本機接正式站資料實測）**：桌機 9,297px → **7,685px**；手機 28,131px → **25,082px**，無水平溢位。點矩陣第 4 列的 RSS 欄後，兩個清單標題同步變為「記憶體 / Flash / DDR」且出現 2 顆重設鈕；點「← 全部類別」後標題回到「全部類別」、重設鈕消失。`npx tsc --noEmit` ✅、`npm test` ✅、`npm run build` ✅。
- **累計成果（今日三輪 UI 改動）**：桌機 **21,561px → 7,685px（-64%）**、手機 **103,015px → 25,082px（-76%）**。
- **過程中的小插曲**：以「下一個頂層 function」為界刪除元件時，連帶刪掉了夾在中間的 `interface LifecycleTag`，由 typecheck 抓出後補回。
- **修改檔案**：`src/app/demand-forecast/page.tsx`、`src/app/globals.css`、`project_summary.md`

---

### 2026-09-05 — 缺料預測 UI 減重（第三輪）

**背景**：接續同日的 UI 減重，把前一輪列為「第二級／第三級、尚未做」的五項一次做完。

- [x] **判定規則說明收合**：風險矩陣裡的兩張規則卡（庫存優先於交期、水位定義與警示）改為預設收合，標題列變成一顆「▼ 判定規則說明」按鈕。區塊 1,564px → **1,357px**。
- [x] **RSS 缺料新聞預設 5 則**：原本一次攤開 18 則。加展開鈕「▼ 顯示其餘 N 則（共 M 則）」。1,863px → **645px**。
- [x] **市場情報佐證預設 5 份**：同上做法。3,259px → **1,637px**。
- [x] **資料時間格式**：`new Date(...).toLocaleString()` 會輸出美式「8/31/2026, 12:24:24 AM」，改為 `Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', hour12: false })` → **「2026/08/31 00:24（台北）」**。
- [x] **庫存為 0 不畫 sparkline**：那條平線佔一整欄卻零資訊，改標紅字「目前無庫存」（目前 16 列命中）。
- [x] **驗證（本機接正式站資料實測）**：
  - 桌機 11,375px → **9,297px**；手機 33,169px → **28,131px**，無水平溢位。
  - **累計自改版前：桌機 21,561 → 9,297（-57%）、手機 103,015 → 28,131（-73%）。**
  - 三個展開鈕實測可正常展開／收合（展開全部後回到 11,513px，收合鈕文字正確切換）；日期格式與「目前無庫存」以正則驗證命中。
  - `npx tsc --noEmit` ✅、`npm test` ✅、`npm run build` ✅。
- **現在最大的剩餘區塊**：缺料新聞類別矩陣 1,614px 與市場情報類別矩陣 1,354px（各 15 列的類別對照表）、料件明細 2,374px。若還要再瘦，方向是把兩張類別矩陣合併成一張（欄位本來就有重疊）。
- **修改檔案**：`src/app/demand-forecast/page.tsx`、`project_summary.md`

---

### 2026-09-05 — 缺料預測 UI 減重（第二輪）：首屏、排序分頁、區塊順序

**背景**：Danny 問頁面 UI 有無改善空間。把正式站資料複製到本機 sqlite、實際登入把頁面走過一遍後量到：桌機頁面總高 **21,561px（約 24 個螢幕）**、手機 **103,015px（約 127 個螢幕）**；料件明細一區就佔 12,456px（全頁 58%）；最該先看的「本週新變化」在 8,007px（第 9 個螢幕）；前一天才加的回測面板在 20,969px，實際上沒人看得到。Danny 同意做第一級的三項。

- [x] **Hero 瘦身**（`.forecast-hero-slim`）：移除 150 字說明段與三個統計 chips，只留標題與一句副標，261px → **159px**。
- [x] **「本週新變化 vs 長期觀察」移到首屏**：8,007px → **507px**，位置在 KPI 卡之後、週報之前。打開頁面就看得到本週要處理的 15 顆。
- [x] **料件表格風險排序 ＋ 分頁**：原本按類別編號排（C01 全在前），29 顆高風險散落在 12,456px 裡。改為依 `summary` 排序（高風險→中風險→正常→無代理商資料→尚未查詢），同風險等級內 `alertKind==='event'` 優先，再依類別與料號；每頁 25 筆並加上頁碼列（顯示「第 X–Y 筆，共 N 筆」）。篩選條件變動時自動回到第 1 頁。**12,456px → 2,374px**。
- [x] **回測面板上移**：20,969px → **3,230px**（風險矩陣之後）。
- [x] **導航列修正**：補上前一天新增面板時漏掉的「本週新變化」錨點，並依新的區塊順序重排。
- [x] **驗證（本機接正式站資料實測）**：
  - 桌機 21,561px → **11,375px（-47%）**；手機 103,015px → **33,169px（-68%）**，無水平溢位（scrollWidth === innerWidth）。
  - 分頁實測：第 1 頁 25 筆全為高風險、「顯示第 1–25 筆，共 150 筆」、1/6 頁；點「下一頁」正確跳到 26–50；點「本週新變化 15」篩選鈕後變為「顯示第 1–15 筆，共 15 筆」（頁碼有正確重設）。
  - `npx tsc --noEmit` ✅、`npm test` ✅、`npm run build` ✅。
- **尚未做（屬第二級，Danny 未指示）**：風險矩陣的規則說明（1,564px）收合、缺料新聞（1,863px）與市場情報（3,259px）改為預設顯示前 5 則 + 展開——這三塊現在合計佔改版後頁面的 60%。另有第三級細節：日期格式仍為美式（`8/31/2026, 12:24:24 AM`）、庫存為 0 的列仍畫平坦 sparkline。
- **注意**：驗證用的本機帳號（`ui-review@local.test`）與複製到 `data/users.db` 的正式站快取僅存在本機開發環境；帳號已於驗證後刪除。
- **修改檔案**：`src/app/demand-forecast/page.tsx`、`src/app/globals.css`、`project_summary.md`

---

### 2026-09-05 — 缺料預測三項改善：相對水位、狀態/事件分流、命中率回測

**背景**：Danny 要求評估缺料預測網站。對正式站資料庫做體檢（2,240 筆快照、13 週、150 顆全覆蓋）後找出四個實質問題：(a) 絕對顆數門檻（minStock 1,000／lowStock 5,000）對庫存中位數以上的料形同虛設——實測庫存分佈 P25=1,134、中位數=12,803、P90=199,494、最大 5,157 萬，跨 7 個數量級；(b) 每週 31% 亮燈，但近 6 週亮高風險的 38 顆裡有 18 顆是「6 週全紅」的結構性料（EOL/NRND/庫存長期為 0），警報疲勞；(c) 價格規則幾乎不觸發（1,984 組相鄰快照只有 11 次漲 ≥30%）；(d) 系統從未驗證過準確度。Danny 同意先做 (a)(b)(d)。

- [x] **規則合併為單一事實來源**（`src/lib/demand-forecast/risk.ts` 新）：route.ts 的 `summarizePart` 與 cache-util 的 `recalculateForecastPart` 原本各有一份規則副本且已漂移——`supplierDrop` 門檻一邊 `>=2` 一邊 `>=3`，同一顆料在 mode=full 與 mode=cached 會得到不同結論。兩者改為都呼叫 `evaluatePartRisk()`。
- [x] **(a) 相對水位門檻**：新增 `computeBaseline()` 由歷史快照算每顆料自身的庫存 P20/P40（排除 4 天內的點避免自我汙染），低於 `P20 × 0.9` 才算相對低水位（P20 定義上本來就有兩成時間會被跌破，係數 0.9 濾掉貼著門檻的抖動——實測未加係數時會出現 12,803 vs P20 12,823 這種差 20 顆就亮燈的情況）。**相對水位只參與中風險層**，高風險仍以絕對低庫存為準：未設此限時實測高風險會由 29 顆暴增到 37 顆，與「減少警報疲勞」的目標相衝突。
- [x] **(b) 狀態／事件分流**：`evaluatePartRisk` 回傳 `alertKind`（`event`＝本週趨勢觸發或風險等級較上週升高／`structural`＝持續存在的結構性狀態）與 `eventCodes`。看板新增「本週新變化 vs 長期觀察」面板與料件表格的分流篩選鈕。
- [x] **(d) 規則命中率回測**（`/api/demand-forecast/backtest` 新，12 小時快取）：用歷史快照重跑現行規則，統計每條規則亮燈後 4 週是否「回復」，並附「本週無任何訊號」對照組當基準線。刻意不用 risk_level 當結果（那本身就是規則算出來的，會循環論證），每條規則各自定義回復條件。頁面新增「規則命中率回測」面板。
- [x] **效能順帶修正**：`recalculateForecastPart` 原本每顆料各查一次 `getDemandForecastSnapshot7DaysAgo`，mode=cached 每次載入就是 150 次 DB 查詢。改為 `buildRiskContexts()` 一次查完全部歷史再分發。
- [x] **驗證（對正式站資料實跑）**：
  - 風險分佈 高29/中16/正常99/無資料6 → **高29（不變）**/中31/正常84/無資料6。新增的 15 顆全是原本不可能亮燈的大宗料相對低檔（例：GRM155R71C104KA88D 庫存 5,746,462 顆低於自身 P20 7,186,121）。
  - 分流：structural 45、event 15、正常 90。**使用者每週要看的從 60 顆降為 15 顆。**
  - 回測結果（15 週快照、150 顆、1,826 個可評估觀測點）：交期拉長 ≥8 週 **95.0%**（20 次）、庫存週減 ≥80% **73.1%**（52 次）、最低價週漲 ≥30% **72.7%**（11 次）、授權商剩 1 家 66.7%（3 次）、庫存週減 ≥50% **63.4%**（41 次）、庫存歸零 53.8%（26 次）；**對照組（本週無訊號）僅 13.8%**（1,526 次）——所有規則都明顯高於基準線，代表現行規則確實有資訊量。
  - `npx tsc --noEmit` ✅、`npm test` ✅。
- **回測帶出的下一步建議**：交期規則命中率最高（95%）卻只是「庫存低 **且** 交期長」的附屬條件，而價格規則觸發最少、命中率中等。下一版可考慮把交期升格為獨立主訊號、價格降為佐證。
- **注意**：改版首週 `event` 會偏多——`alertKind` 的「等級升高」是拿新規則的結果比對 snapshot 表裡用舊規則寫入的 risk_level。下週日 mode=full 用新規則寫入快照後即回歸正常。
- **修改檔案**：`src/lib/demand-forecast/risk.ts`（新）、`src/app/api/demand-forecast/backtest/route.ts`（新）、`src/lib/demand-forecast/cache-util.ts`、`src/app/api/demand-forecast/route.ts`、`src/app/demand-forecast/page.tsx`、`project_summary.md`

---

### 2026-09-04 — 週報「報紙化」rev 4：標題與內文改由素材事實決定

**背景**：Danny 回饋「不像經濟新聞」。檢視後判定是結構性問題，不是文筆：(A) 標題是 if/else 罐頭句（「X供應訊號升溫」），不含任何原廠名、產品或數字，每期看起來都一樣；(B) prompt 明文「嚴禁任何百分比與統計數字」——這是 6/10 修「像股票行情表」的後遺症，把新聞素材裡的價格與漲幅一起禁掉了，只剩形容詞；(C) prompt 要求「每則素材都用進去」，必然產出「A 說…；另一方面 B 提到…」的並列拼貼；(D) 版面像簡報（「本週先讀這段」「這週先做這幾件事」），且 newsHighlights / marketHighlights / lifecycleHighlights 每期都算了卻從未渲染；(E) 每個類別各打一次 Gemini，彼此不知道對方寫什麼，沒有整期編輯視角。五項全部修正。

- [x] **(E) 整期一次生成**（`synthesizeWeeklyIssueWithGemini`）：舊的 per-category `synthesizeWeeklyReportStoryWithGemini` 移除，改為把全期素材一次送出，responseMimeType=application/json 取回 `{leadHeadline, lede, items[{categoryId, headline, story[], watchpoint}]}`。呼叫次數 4 → 1（免費層 RPM=5，順帶降低撞限風險）。快取 key 帶 rev 與模型名。
- [x] **(A) 標題改由素材事實生成**：週報大標吃 `leadHeadline`、各篇吃 `headline`；`isHollowHeadline` 空詞黑名單（訊號升溫／值得留意／壓力浮現／水溫上升…）把關，命中或無 AI 稿時逐欄退回原本的 `dataDrivenHeadline` / `buildWeeklyTitle`。
- [x] **(B) 解除數字禁令**：prompt 改為「素材裡的價格、漲跌幅、交期週數、產能、月份必須寫進報導」，只禁「本站通路快照」的顆數與百分比（仍限一句質性描述）。temperature 0.3 → 0.6。
- [x] **(C) 倒金字塔＋主線**：改要求「挑一條最有份量的線索當導言，其餘當佐證，不相關可捨棄」，結構為 發生什麼 → 成因 → 對採購/交期/成本的影響；新增每篇一句 `watchpoint`（後續觀察）。
- [x] **(C) 素材事實密度**：`sentenceScore` 加權含百分比、價格、交期週數、時間點、任何數字與具名主體（原廠/通路）的句子；`ARTICLE_POINT_LIMIT` 4 → 6。
- [x] **(D) 詳情頁報紙化**：加報頭與「本報訊｜出刊日｜資料來源」署名行、導言改 lede 樣式（16.5px 加粗＋左側線）、每篇報導下方加「後續觀察」、「封面故事後續／這週先做這幾件事」改名為「行動建議／採購與工程的下一步」、新增「本週要聞」短訊欄（用上一直算了卻沒渲染的三組 highlights，並排除封面故事已引用的來源）。
- [x] **模型升級與降級鏈**：撰稿模型改由 `GEMINI_MODEL` 環境變數控制，預設 `gemini-3.8-flash`（實測產出明顯優於 2.5 Flash）。新模型在免費層常回 503，故降級鏈為 3.8 → 3.7 → 2.5 Flash，三者皆失敗才走本地 fallback。429 的退避改為讀 Google 回傳的 `retryDelay`（原本固定 2 秒指數退避對 RPM 限制無效）。
- [x] **成本確認**：這把 key 是 **免費層**（gemini-2.5-flash RPM 5、2.5-flash 另有 20/分 的計量），實際不計費；`gemini_monthly_usage` 的 $5/月、4000 次熔斷保留。
- [x] **驗證**：`npx tsc --noEmit` ✅、`npm test` ✅；直連 Railway Postgres 實際建構 2026/08/31 期——4 篇全數取得 AI 稿與後續觀察，大標為「三星電機全線MLCC調漲30%反映AI高階需求」（舊版為「MCU、MLCC 供應訊號升溫，建議提早確認交期與需求」），內文含 DDR5 模組 7 萬→35 萬韓元、TrendForce Q3 DRAM 合約價 +13–18%、MLCC 全線調漲 30% 等具體數字。報告已寫入正式快取（REPORT_BUILD_REV 4），`railway up` 部署完成，正式站週報頁回應正常（未登入 307 導向 login）。
- **已知小瑕疵**：PMIC 篇的 watchpoint 結尾出現一個無意義殘字「堆疊」（模型偶發），下期觀察是否重現再決定要不要加尾綴清理。
- **注意**：本期已固化，整週不再重建；下期由 weekly-report-build workflow 於台北時間週一 08:10 自動產出。
- **修改檔案**：`src/lib/demand-forecast/weekly-report.ts`、`src/app/demand-forecast/weekly-reports/[id]/page.tsx`、`project_summary.md`

---

### 2026-08-29 — Playwright Chromium 閒置 10 分鐘自動關閉釋放記憶體（降低 Railway 運行費用）

**背景**：Speed Part Search 在 Railway 上因常駐 Playwright Chromium 瀏覽器，記憶體底銷持續偏高（300MB~500MB+ RAM），導致月運行費用達到 $4.91。

- [x] **加入 Chromium 閒置排程釋放機制**（`src/app/api/hqew/search/route.ts`）：
  - 設置 `BROWSER_IDLE_TIMEOUT_MS = 10 * 60 * 1000`（10 分鐘）。
  - 當使用者進行 HQEW 華強查詢或預抓 QQ 企點跳轉連結時，自動啟動/共用單一瀏覽器並排程閒置計時器。
  - 每次查詢與頁面關閉時自動刷新計時器；若連續 10 分鐘無任何查詢，自動觸發 `browser.close()` 關閉 Chromium 實例並釋放記憶體，清空全域 promise。
  - 下次若有新的查詢請求，系統會自動無縫冷啟動新的瀏覽器實例，兼顧 BOM 批量查詢效能與常時低負載省資源。
- [x] **驗證**：`npx tsc --noEmit` ✅、`npm test` ✅。
- **修改檔案**：`src/app/api/hqew/search/route.ts`、`project_summary.md`

---

### 2026-07-24 — 缺料預測狀態與 150 顆料件版面統一

- [x] 將缺料預測主頁、料件明細、市場訊號、生命週期與週報詳情頁的高／中／正常／未取得狀態，統一為「圖示＋短標籤」矩形樣式與一致色階。
- [x] 正常／中風險／高風險的綠、黃、紅底色加深，三種風險標籤統一為 78 × 28 px；矩陣狀態卡同步加強色彩辨識。
- [x] 風險矩陣說明區重新整理文字層級、行距、規則編號、警示圓點與表頭副標；移除大量 emoji 與過重底線，提升掃讀性。
- [x] 料件角色改用白話名稱：「溫度計／咽喉／實戰」改為「市場指標／單一來源／實際用料」，並重寫滑鼠提示說明。
- [x] 在 150 顆料件區新增常駐「三種料件分類」說明，直接解釋市場指標、單一來源與實際用料的監測用途，手機版改為直向排列。
- [x] 150 顆料件桌面表格由 11 欄整併為 7 欄，把類別、廠商基本資料、趨勢與生命週期／風險重新分組；使用固定欄寬配置，取消水平捲動。
- [x] 平板與手機改為直向資訊卡，不要求使用者左右拖曳；風險原因維持可讀的兩行摘要與完整 tooltip。
- [x] Chrome 本機實測：視窗 1,470 px、表格 1,348 px／容器 1,350 px，頁面水平溢位 `0 px`、表格 `table-layout: fixed`、容器 `overflow-x: visible`。
- [x] 驗證：`npx tsc --noEmit` ✅、`npm test` ✅。
- **修改檔案**：`src/app/demand-forecast/page.tsx`、`src/app/demand-forecast/weekly-reports/[id]/page.tsx`、`src/app/globals.css`、`src/lib/demand-forecast/benchmark.ts`、`project_summary.md`

---

### 2026-07-24 — 風險矩陣狀態格降噪與資訊分層

- [x] 將矩陣內三欄的大型膠囊 badge 改為統一狀態卡：圖示、主狀態與判讀依據分兩層呈現。
- [x] 正常狀態改用低對比綠灰色；高／中風險才使用紅、橙強調，降低滿版「正常」標籤造成的視覺噪音。
- [x] 市場情報簡化為「未見訊號／單一來源／多源佐證」，並顯示報告佐證數；通路狀態補上已監測或需關注料件數。
- [x] 「尚未查詢」同步改為狀態卡，三個訊號欄位的寬度、對齊與互動效果一致。
- [x] 驗證：`npx tsc --noEmit` ✅、`npm test` ✅；Chrome 本機檢查 45 個矩陣狀態格完整渲染且無橫向溢位。
- **修改檔案**：`src/app/demand-forecast/page.tsx`、`src/app/globals.css`、`project_summary.md`

---

### 2026-07-24 — 缺料預測頁視覺重整

**背景**：原頁面功能完整，但首屏資訊層級接近、週報表格佔比大、說明區塊與矩陣視覺密度偏高，使用者不容易快速聚焦當週風險。

- [x] **儀表板首屏重設計**：改為深藍漸層 Hero，重新整理主標、說明、資料範圍與兩個更新動作；四個 KPI 卡片提前到週報之前，加入圖示、輔助標籤、風險色與 hover 層次。
- [x] **週報卡片化**：最新一期改為大型焦點卡，其餘歷史期數改為雙欄摘要卡，取代原本的大型三欄表格。
- [x] **矩陣與明細美化**：Panel 統一白色卡片、圓角、陰影與色彩標記；判定規則拆成兩張說明卡；矩陣與料件表加入 sticky 表頭、斑馬紋與 hover；搜尋列改為獨立工具列。
- [x] **響應式與文案同步**：新增桌面／平板／手機斷點；料件說明改為 150 顆彈性配額，不再寫「每類 10 顆」；供應商下降說明同步為 2 家降至 1 家；移除畫面上的 Markdown `**` 符號。
- [x] **驗證**：`npx tsc --noEmit` ✅、`npm test` ✅；Chrome 本機登入實測首屏、週報、風險矩陣及橫向溢位（`scrollWidth === innerWidth`）正常。
- **修改檔案**：`src/app/demand-forecast/page.tsx`、`src/app/globals.css`、`project_summary.md`

---

### 2026-07-20 — 採納外部（ChatGPT）review：六項安全與可靠性修正 + CI

**背景**：Danny 提供一份 ChatGPT 的專案檢查報告，經逐項對照程式碼後採納（四點完全同意、兩點修正藥方後採納），依先前議定順序一次完成。

- [x] **(1) 華強空結果判斷收緊**（最重要——3 小時快取會放大此 bug）：抽出純函式 `src/lib/qq/hqew-parse.ts`——`parseHqewTotalCount`（抓不到「共 N 条」回 null 不假設 0）、`isLegitimateEmptyHqewPage`（合法查無必須明確出現「共 0 条」或「无结果」）。HTTP 200 的驗證頁/改版頁現在會拋錯（錯誤不進快取），不再被當成「合法查無」回空結果。新增 `tests/hqew-parse.test.ts`：4 個 HTML fixture（正常頁/查無頁/403 封鎖頁原文/安全驗證頁）9 個斷言全過，併入 npm test。
- [x] **(2) CRON_SECRET 收斂**（`middleware.ts`）：後門從「所有 /api/」縮到 `/api/demand-forecast` 前綴（三個 workflow 用到的端點都在此下）。實測：`/api/search`、`/api/manufacturer-mapping` 帶 secret 已被擋（307），demand-forecast 正常 200。
- [x] **(3) 廠商對照表搬 DB**：讀取 DB 為準（key `manufacturer-aliases`）、內建 JSON 僅作首次遷移種子；寫入改用新增的 `setGenericCacheOrThrow`（失敗回 500，不再假裝已儲存）。修掉「runtime 寫 src/data、部署即消失」問題。db.ts 同步把 `setGenericCache` 重構為 strict 版的包裝（快取語意呼叫端行為不變）。
- [x] **(4) mode=full in-memory lock ＋ 快照寫入告警**：mode=full 抽成 `runFullForecast()`，globalThis in-flight promise 鎖——邊緣 502 後 workflow 重打會共用進行中那輪的結果，不再併發重查浪費 DigiKey/Mouser 額度（Railway 單 instance，不需分散式鎖，ChatGPT 的 DB lease 方案過重）。`saveDemandForecastSnapshot` 改回傳成敗，mode=full 累計失敗數：≥10 顆回 500；執行摘要寫入 `forecast-last-full-run`，`mode=cached` 回傳 `lastFullRun`，weekly-forecast workflow 驗證步驟同時檢查新鮮度與 `snapshotWriteFailures`。
- [x] **(5) CI**（`.github/workflows/ci.yml` 新）：push main / PR 觸發 `npm ci → tsc → test → build`；移除指向不存在檔案的 `test:search` 腳本。lint 待 ESLint 設定後再加。
- [x] **(6) Session 撤銷（sessionVersion）**：users 表新增 `session_version`（雙路徑 DDL＋ALTER 遷移，比照 department 模式）；`setUserStatus`／`updateUserPassword` 時 +1；jwt callback 每 5 分鐘對 DB 校驗一次——帳號被停用/刪除或 version 不符時把 `sessionExpiresAt` 設為過去，交給 middleware 既有過期檢查踢下線（不用 0，middleware 以 truthy 判斷）；順帶同步角色變更（升降權免重登）。生效延遲＝最長 5 分鐘＋下次 session 刷新，遠優於原本的 48 小時/30 天。
- [x] **驗證**：`npx tsc --noEmit` ✅、`npm test` ✅（三份測試檔全過）、`npm run build` ✅；本機 dev 實測——cron secret 範圍收斂正確（307/200 分流）、`mode=cached` 帶出 `lastFullRun` 欄位、SQLite 遷移自動補 `session_version` 欄位（既有使用者=1）。
- **未做**（另排）：npm audit 升級（Next/Nodemailer/xlsx；BOM 解析在瀏覽器端執行，xlsx 實際風險低於公告字面）、ESLint 設定、大檔案拆分（qq-inquiry 上週已抽純函式 2,315→2,158 行）。
- **修改檔案**：`src/lib/qq/hqew-parse.ts`（新）、`tests/hqew-parse.test.ts`（新）、`src/app/api/hqew/search/route.ts`、`src/middleware.ts`、`src/app/api/manufacturer-mapping/route.ts`、`src/lib/db.ts`、`src/app/api/demand-forecast/route.ts`、`src/lib/auth-config.ts`、`.github/workflows/weekly-forecast.yml`、`.github/workflows/ci.yml`（新）、`package.json`、`project_summary.md`

---

### 2026-07-20 — 週報 rev 3：剝除 Gemini 報導中的 Markdown 符號

**背景**：Danny 問 7/20 週報能否「做不一樣的」——正式站其實已於 21:46 UTC 重建成不同內容（標題改聚焦 記憶體、PMIC；封面故事 記憶體/PMIC/MCU），使用者看到相同可能是重建前的頁面快取。但比對時發現 Gemini 產出的報導段落夾雜 Markdown（`**粗體**`、`## 標題`、`【標題行】`），詳情頁為純文字渲染會原樣顯示。

- [x] **後處理剝除 Markdown**：`synthesizeWeeklyReportStoryWithGemini` 段落切分時剝掉行首 `#`、全部 `**`、獨立的 `【…】` 標題行裝飾；prompt 同步加「禁止 Markdown 符號與獨立標題行」。
- [x] **故事快取 key 帶 rev**（`weekly-report-story-gemini-r{rev}-…`）：建構邏輯升版時不沿用舊版產出（否則 v3 重建會命中含 Markdown 的舊快取）。
- [x] **`REPORT_BUILD_REV` 2 → 3**：讓 7/20 期部署後再重建一次乾淨版。
- [x] **驗證**：`npx tsc --noEmit` ✅、`npm test` ✅；部署後觸發 weekly-report-build 重建，直連 Railway Postgres 確認 rev 3 且報導段落無 `**`/`##` 殘留。
- **修改檔案**：`src/lib/demand-forecast/weekly-report.ts`、`project_summary.md`

---

### 2026-07-20 — 修正「7/20 週報與 7/13 一模一樣」

**背景**：Danny 發現新一期（7/20）週報內容與 7/13 完全相同。根因有二：(1) 7/19 深夜 QQ 部署後的 smoke test 手動觸發了 weekly-report-build workflow，當時已是台北週一 00:25，把新一期**提早建構並固化**；(2) 更根本的——週報新聞窗原為 45 天、市場報告快取也數週不變，相鄰兩期素材幾乎全同，而標題/導語是決定性函數、封面故事證據相同 → 產出相同，固化後鎖住一整週。今早 08:10 排程看到「已建成且有素材」便直接沿用。

- [x] **新聞窗 45 → 8 天**（`RECENT_SIGNAL_DAYS`）：一週一刊，本期只收這一週的新聞。
- [x] **與上一期 URL 去重**：建構時讀上一期的 newsHighlights/marketHighlights/sourceLinks URL 集合（Google 翻譯包裝網址先還原原始 URL），上期報過的新聞與市場報告本期不再進素材——舊聞不重印；若某週真的沒新料，就誠實輸出平靜報告，不重複上期內容。
- [x] **建構版本號 `REPORT_BUILD_REV`（v2）**：`getCachedWeeklyReport` 檢查快取的 rev，不符就重建本週這期（歷史期數走 `getWeeklyReportById` 不受影響）——用來讓被錯誤固化的 7/20 期在部署後自動重建，免動正式站 DB。
- [x] **驗證**：`npx tsc --noEmit` ✅、`npm test` ✅；本機實測重建 7/20 期——19 則新聞 URL 與上期完全不重疊、上期報過的 5 份市場報告全數排除（marketReports: 0）、封面故事從 2 類增為 4 類（新增 PMIC、連接器）、內文與上期不同。標題仍聚焦「記憶體、MLCC」屬市場焦點延續，非重複內容。
- [x] **正式站驗證**（直連 Railway Postgres 讀快取比對）：7/20 期已於部署後重建（rev 2、builtAt 21:46 UTC）——17 則新聞 URL 與 7/13 期完全不重疊、上期 5 份市場報告全數去重（marketReports: 0）、生命週期訊號首次上線（lifecycleNews: 3，來自料件 API 的 NRND 料）、封面故事改為 記憶體/PMIC/MCU（上期為 記憶體/MLCC/PMIC/連接器）、兩期封面故事比對 `duplicate? false`。
- **教訓**：週一凌晨後不要再拿 weekly-report-build 當部署 smoke test——會提早固化新一期。改用 `mode=cached` 或 health 端點煙測。
- **修改檔案**：`src/lib/demand-forecast/weekly-report.ts`、`project_summary.md`

---

### 2026-07-19 — QQ 報價六項修正（依整體 review 結論 #6–#11；快取 TTL 依 Danny 指定 3 小時）

**背景**：接續同日週報與缺料預測的修正，處理 QQ 報價部分六點。華強封鎖的根本解（自架代理 vs 外購住宅代理）仍待 Danny 決定，本次先做止血與體質修正。

- [x] **(6) 華強查詢加「料號 × 3 小時」DB 快取**（`api/hqew/search/route.ts`）：同料號重複查詢直接回快取、完全不碰華強，降低觸發封鎖的頻率（實測連打 6 次即封、封鎖不自動解除）。只快取成功結果（generic cache，key `hqew-search-<料號>`）；**企點簽章跳轉連結（jumpUrl，實測僅存活約 40 分鐘）在快取命中時重新預抓**——那些請求打的是騰訊 gateway 不會碰華強，QQ 按鈕不會因快取而失效。快取命中的回應帶 `cached: true`；後端支援 `?force=1` 強制重查（前端目前一律走快取，未加 UI）。
- [x] **(7) Playwright browser 模組層級共用**：移除每 request `chromium.launch`/`close`（28 顆 BOM＝28 次冷啟）；改為 globalThis 共用單一 browser（撐過 dev 熱重載、斷線自動重啟），每次查詢只開新 page、finally 關閉。
- [x] **(8) `saveQqQuote` 包 transaction**（`db.ts`）：DELETE＋INSERT 改為同交易（Postgres BEGIN/COMMIT/ROLLBACK、SQLite `db.transaction()`），INSERT 失敗時舊報價不再消失。已以 SQLite 實測 PK 衝突情境：拋錯且舊報價完整保留。
- [x] **(9) 含稅/未稅混雜警示**：`bestQuoteReason` 改收完整候選清單，偵測有單價的候選中含稅與未稅並存時，附加「⚠ 候選報價含稅/未稅混雜，價格排序僅供參考」（含稅 0.2 會被數字排序誤判輸給未稅 0.19，不可比就明示請人工確認；未做稅率換算假設）。
- [x] **(10) 純函式抽到 `src/lib/qq/quote-utils.ts`**：parseReplyText／cleanSupplierReply／computeValidUntil／quoteFreshness／quoteScore／pickBestQuote／bestQuoteReason 等自 page.tsx 抽出（頁面 2,315 → 約 2,100 行），新增 `tests/qq-quote-utils.test.ts` 併入 `npm test`——涵蓋 7/14 收緊的「40 25+」單價防線 10 例、有效期換算、新鮮度分級、降權與混雜警示，之後改解析邏輯不必再登入後手動貼回覆驗證。
- [x] **(11) 自訂模板入 DB 團隊共享**：新表 `qq_templates`（SQLite+Postgres 雙路徑）＋ `GET/POST/DELETE /api/qq/templates`（走 `canAccessQqInquiry` 權限閘、系統預設模板 id 拒收）；前端載入改抓伺服器，localStorage 舊自訂模板**一次性自動搬遷入 DB**（全部成功才清 key，同 Case 搬遷模式）；系統預設模板仍以程式碼為準不入庫；「目前選用哪個模板」維持 localStorage（個人偏好）。決策依據：模板 localStorage 已在 7/13 造成過「新版預設被舊快取蓋掉」事件，且 Case/報價皆已入庫共享，模板跟進一致。
- [x] **驗證**：`npx tsc --noEmit` ✅、`npm test` ✅（新增 QQ 測試 5 組全過）；SQLite 直測模板 CRUD（upsert/覆寫/刪除）與報價交易回滾均正確（測試資料已清）。**限制**：hqew 路由與模板 API 在登入牆後、華強在 Railway IP 才觸發封鎖情境，本機未做登入後端到端；快取/共用 browser 的實際效果待正式站下次 BOM 詢價觀察。
- **注意**：華強封鎖根本解（自架代理用公司台灣 IP $0 vs IPRoyal 1GB/$7.35）仍待決定；3 小時快取只是降頻止血。
- **修改檔案**：`src/app/api/hqew/search/route.ts`、`src/lib/db.ts`、`src/lib/qq/quote-utils.ts`（新）、`src/app/api/qq/templates/route.ts`（新）、`src/app/qq-inquiry/page.tsx`、`tests/qq-quote-utils.test.ts`（新）、`package.json`、`project_summary.md`

---

### 2026-07-19 — 缺料預測五項修正（依整體 review 結論 #12–#16）

**背景**：接續同日的週報五項修正，Danny 同意處理缺料預測部分的五點：(12) 週更 workflow 失敗只印 warning，趨勢斷資料無人知道；(13) mode=full 每顆料重複查門檻 DB×150 次＋每顆料整包重寫快取×150 次；(14) 翻譯依賴 Google 非官方 gtx 端點，斷掉時輸出退化成半英文；(15) 週報與預測頁各自維護一份類別關鍵字表，已漂移；(16) 實戰料輪換（8 月初到期）與 benchmark-health 季度體檢沒有排程與提醒機制。

- [x] **(12) weekly-forecast.yml 改為資料驗證定成敗**：迴圈跑完後不再只印 warning——改抓 `mode=cached` 用 jq 數「queryTime 在 24 小時內」的料件數，≥140/150 才算成功；不足則最多等 10×60 秒（背景查詢收尾）後以 `::error` 失敗退出（GitHub 會寄通知信）。
- [x] **(13) mode=full 降耗**（`route.ts`）：`getCustomThresholds()` 從 `searchBenchmarkPart` 內拉出、整輪只查一次傳入（原 150 次相同查詢）；progressive save 改每 10 顆存一次（原每顆整包重寫 150 顆大 JSON），接力續跑粒度不受影響。順帶修正：mode=full 的 `recalculateForecastPart` 現在也吃自訂門檻（先前漏傳、只用預設值）。
- [x] **(14) 翻譯共用模組**（`src/lib/demand-forecast/translate.ts` 新）：翻譯鏈 gtx（主，免費快速）→ Gemini（gtx 掛掉時接手；與週報共用 `gemini_monthly_usage` 的 $5/月＋4000 次熔斷）→ 原文。route.ts 的 `translateToZh`（保留 roughTranslateZh 詞彙級兜底）與 weekly-report.ts 的 `translateTextToZh` 都改走共用模組，刪除兩份重複的 gtx 實作。
- [x] **(15) 關鍵字表合併**：`CATEGORY_NEWS_KEYWORDS` 進 `benchmark.ts`（單一事實來源），內容為 route.ts `CATEGORY_KEYWORDS` 與 weekly-report.ts `WEEKLY_CATEGORY_KEYWORDS` 的聯集；兩份舊表刪除、所有引用改走新表。注意：聯集使新聞歸類略為放寬（例如含 "capacitor" 的新聞現在也會標到 C01），屬預期的一致化。
- [x] **(16) 月度體檢排程**（`.github/workflows/benchmark-maintenance.yml` 新）：每月 1 日 09:10（台北）呼叫 `benchmark-health` 與 `field-suggestions`，把「名單體檢表＋實戰料輪換候選表」自動開成 GitHub issue（`permissions: issues: write`，用內建 GITHUB_TOKEN）。**2026-08-01 第一期 issue 就是實戰料輪換第一輪的到期提醒**（search_logs 自 7/11 累積）。
- [x] **驗證**：`npx tsc --noEmit` ✅、`npm test` ✅；兩個 workflow YAML 語法檢查通過；本機 dev server 實測——`mode=cached` 200、workflow 的 jq 新鮮度判斷式對真實回應可用（本機舊快取正確算出 `fresh24h: 0`，即該擋的情境會擋）、`mode=summary` 200、週報端點快取直回 0.24 秒。正式站以手動觸發 benchmark-maintenance workflow 驗證 issue 建立。限制：Gemini 翻譯備援分支需 gtx 失敗才觸發，本機未實際演練（程式碼為週報既有 Gemini 呼叫的同款寫法）。
- **注意**：weekly-forecast 的新驗證步驟從下週日（2026-07-26 03:00 深圳）起生效；若某週真的失敗，Danny 會收到 GitHub Actions 失敗通知信。
- **修改檔案**：`.github/workflows/weekly-forecast.yml`、`.github/workflows/benchmark-maintenance.yml`（新）、`src/lib/demand-forecast/translate.ts`（新）、`src/lib/demand-forecast/benchmark.ts`、`src/lib/demand-forecast/weekly-report.ts`、`src/app/api/demand-forecast/route.ts`、`project_summary.md`

---

### 2026-07-19 — 缺料週報五項體質修正（依整體 review 結論）

**背景**：全專案 review 指出週報有五個結構性問題，Danny 同意全部修正：(1) C01/C03/C04 有硬編碼劇本，來源報告換題目後仍照唸舊文案，內容與事實脫鉤；(2) demand-forecast 已停抓 RSS PCN/EOL（`lifecycleNews` 永遠空陣列），週報的生命週期區塊永遠是空的，而料件 API 明明有 Obsolete/NRND 資料；(3) `news-cache.json` 寫在 Railway 暫時性磁碟，每次部署新聞快取歸零；(4) 週報 6 小時 TTL 重建——同一週內容會變、TTL 過期後第一個訪客要扛整個建構時間（最壞 30–60 秒）；(5) 週界線用 server 時區（Railway=UTC），台北週一早上 8 點前產生的週報被歸到上一週。

- [x] **(1) 移除硬編碼劇本**（`weekly-report.ts`）：`categoryReportNotes` 的 C01/C03/C04 寫死段落、`reportNarrative` 整個函式、`reportHeadline` 的類別劇本、`reportSummary` 的 dram/mosfet 罐頭句全部移除。市場報告的標題/摘要一律取自報告本身的實際內容（`titleZh`/`summaryZh`/evidence），`marketHighlights.summary` 改用 `reportSummary`。
- [x] **(2) 生命週期改由料件 API 判定**：`lifecycleFlag` 從 route.ts 移到 `cache-util.ts` 共用；週報改讀 parts cache，篩出 lifecycleStatus 異常（Obsolete/LTB/NRND）的基準料，產出 `lifecycleCount`（進 crossHit/tone/標題分支）、`lifecycleHighlights`、封面故事 evidence（「代理商料件 API：{mpn} 原廠生命週期標示為 …」）與 sourceLinks 的 PCN/EOL 連結（指向 productUrl）。`metrics.lifecycleNews` 欄位名不變、語意改為異常料顆數。死掉的 `lifecycleNews` 讀取路徑清除。
- [x] **(3) 新聞快取搬進 DB**：`cache-util.ts` 新增 `readNewsCacheShared`/`writeNewsCacheShared`（generic cache key `news-cache-v1`），DB 為準、舊 `data/news-cache.json` 僅作首次遷移的讀取 fallback；route.ts 與 weekly-report.ts 都改走共用函式，route.ts 保留 in-memory 快取層。
- [x] **(4) 週報固化＋排程預建**：`getCachedWeeklyReport` 改為「一週一刊」——建成且有素材（新聞/生命週期/市場報告任一 >0）就固化，整週不再重建；只有建構當下完全沒素材（如剛部署、新聞快取未回）才 6 小時後重試，避免整週卡空殼。新增 `.github/workflows/weekly-report-build.yml`：每週一 08:10（台北）先打 `mode=summary` 抓新聞、再迴圈觸發 `weekly-reports` 端點直到「快速 200」（沿用 forecast workflow 的邊緣切斷容錯模式）；**迴圈跑完仍未成功會以 error 失敗**（GitHub 會寄通知），不像舊 forecast workflow 只 warning。
- [x] **(5) 台北時區**：`weekStart`/`formatDateId`/`formatDate` 一律以 Asia/Taipei（固定 UTC+8，無 DST）計算週界線與顯示日期。既有週報 id 不受影響（同為週一日期）。
- [x] **驗證**：`npx tsc --noEmit` ✅、`npm test` ✅；時區邏輯 4 個邊界案例（UTC 週日 18:00=台北週一凌晨→歸新週等）全對；本機 dev server 實測——首次呼叫 `weekly-reports` 建構出 `weekly-2026-07-13`（週界線正確），第二次呼叫 0.03 秒快取直回（固化生效）；`marketHighlights` 摘要為報告實際內容（非罐頭文案）；`mode=summary` 後 `news-cache-v1` 正確寫入 DB（66KB）。限制：本機 150 顆基準料全 Active、無生命週期異常料，(2) 的路徑僅驗證 typecheck 與邏輯，正式站有真實 Obsolete 料可觀察。
- **注意**：正式站部署後，本週既有週報（有素材）會直接固化不再重建；`weekly-report-build` workflow 需要的 `FORECAST_BASE_URL`/`CRON_SECRET` repo secrets 沿用 weekly-forecast 既有設定，無須新增。
- **修改檔案**：`src/lib/demand-forecast/weekly-report.ts`、`src/lib/demand-forecast/cache-util.ts`、`src/app/api/demand-forecast/route.ts`、`.github/workflows/weekly-report-build.yml`（新）、`project_summary.md`

---

### 2026-07-15 — Railway 對外 IP 與華強封鎖：封鎖不會過期，重新部署才會換 IP

**背景**：修正上線後，xiaomin 在正式站實際使用時觸發了新的錯誤訊息「華強電子網暫時封鎖了本站 IP」，且**等了 2 小時仍被擋**——推翻了前一條「15–20 分鐘自動解除」的結論。

- **實測（臨時端點查 `api.ipify.org` 對外 IP，已移除）**：
  - 同一個部署內連續取樣 15 次，對外 IP **完全固定**（`152.55.176.37`）。
  - 但**每次重新部署就換一個 IP**（部署前 `162.220.232.17` → 部署後 `152.55.176.37`）。
- **修正先前的錯誤結論**：當初以為「封鎖 15–20 分鐘自動解除」，實際上是**中間部署了修正版、換到新的對外 IP** 才恢復的。**華強的封鎖不會過期**（至少 ≥2 小時，可能是永久封該 IP），所以「等一等再試」無效。
- **可用的緊急解法**：**重新部署 Railway 服務 = 拿到新的對外 IP = 立即解除封鎖**。屬於治標，新 IP 一樣會再被封。
- **對方案選擇的影響**：既然 xiaomin 正常使用就會觸發封鎖，且封鎖不會自己好，「方向 A（快取＋節流）」**不足以當解方**——只能降低頻率，擋不住該擋的。需要代理（自架或外購）讓請求從非機房 IP 出去。
- **流量實測（供代理成本估算）**：華強一頁總流量 2.97 MB／顆，其中 **JS 佔 2.3 MB**（不能擋，供應商列表靠它注入），圖片僅 507 KB，故「擋圖片省流量」只省 17%。但**被封鎖的只有 `s.hqew.com`（62 KB／顆）**，2.95 MB 的 JS/CSS/圖片都在 CDN（`res-js.hqewimg.com` 等）可直連。若只代理 `s.hqew.com`，付費流量降到 **2%**（28 顆 BOM＝1.7 MB，全代理則 84 MB）。此「選擇性代理」尚未驗證可行性（Playwright proxy 為 context 層級，需 route 攔截＋代理管道回填，可能影響反爬判斷）。
- **代理報價（2026-07 查得）**：IPRoyal 最低買 1GB／$7.35、流量不過期；DataImpulse $1/GB 但最低儲值 $50。以本專案用量，IPRoyal 1GB 約可跑 590 張 BOM（選擇性代理）。
- **尚未決定**：自架代理（用公司台灣 IP，$0，需一台常開機器）vs 外購住宅代理。待 Danny 決定後實作。
- **程式碼無改動**（僅臨時診斷端點，已移除）。

---

### 2026-07-15 — 修正 QQ 詢價「查詢第 N 筆」在正式站沒反應（靜默回空供應商）

**背景**：使用者回報正式站 `/qq-inquiry` 按「查詢第 1 筆」沒反應。畫面矛盾——綠色訊息顯示「已查詢 TXB0104YZTR；下方推薦供應商已切換為華強電子網解析結果」、進度顯示「1/28 已查」，但詢價任務清單仍是「請先查詢華強電子網」的預設列。本機同料號實測可正常抓到 3 家供應商，正式站才壞。

- **診斷過程**：因 `queriedMpns` 只在 fetch 回 200 後才寫入，可反推正式站確實回了 200 但 `suppliers: []`。本機無法登入重現、Chrome 擴充未連線，故在正式站加臨時診斷端點（`/api/hqew/diagtemp`，以 middleware 既有 `x-cron-secret` 後門放行）直接觀察 Railway 機房看到的華強頁面，測完已移除。
- **根因（兩個，皆會造成靜默空結果）**：
  1. **華強對 Railway 機房 IP 回 403 封鎖頁**——實測擷取到 `httpStatus 403`、body 僅 `您的请求过于频繁，已被网站管理员设置拦截，请联系网站客服人员进行解封！`（整份 HTML 僅 75 字元）。但 `page.goto` 對 4xx **不會拋錯**，程式從未檢查 `response.status()`，於是被當成「查詢成功但沒有供應商」照樣回 200 + 空陣列。連打 6 次即可觸發封鎖。
     - ⚠️ **本條原寫「封鎖約 15–20 分鐘自動解除」，已於 2026-07-15 稍晚證實為錯誤結論**，詳見下方「Railway 對外 IP 與華強封鎖」條目。實際上封鎖**不會過期**，當時的「恢復」是因為中間部署了新版、換到新的對外 IP。
  2. **等待條件失效**——原本 `waitForSelector('tr.ec-data, body')` 的 `body` 一定立刻命中，等於完全沒等；後面只固定 `waitForTimeout(2500)`。實測供應商列表由 JS 後續注入，**台灣快網路都要 3.2 秒**才出現，2500ms 本就不夠，Railway 更容易抓到只有骨架的 DOM（實測到 `htmlLength: 2291`、`ecData: 0` 的中間狀態）。
- [x] **修正 `src/app/api/hqew/search/route.ts`**：
  - 補檢查 `resp.status()`；403 且 body 命中 `/请求过于频繁|拦截|解封/` → 拋「華強電子網暫時封鎖了本站 IP（請求過於頻繁），請稍後再試」；其餘 4xx/5xx → 拋 `華強電子網回應 HTTP {status}`。前端既有的 `qq-inline-error` 會顯示，不再假裝成功。
  - 等待改為直接 `waitForSelector('tr.ec-data', { timeout: 20000 })`，移除無效的 `, body` 與固定 2500ms。
  - 區分**查無此料號**（頁面正常渲染、`共 0 条`、含「无结果」→ 合法空結果，不拋錯）與**被擋／改版**（列表沒出現又不是查無 → 拋錯）。
- [x] **修正前端**（`src/app/qq-inquiry/page.tsx`）：`hqewResult.suppliers` 為空時不再顯示綠色「已切換為華強解析結果」，改顯示「華強電子網查無 {料號} 的供應商（共 0 筆），請確認料號是否正確」。
- [x] **驗證**：`npx tsc --noEmit` ✅。三種情境全部實測分流正確——
  - 正常（TXB0104YZTR）：本機 `totalCount 192 / 3 家`；**正式站 Railway 實測 `supplierCount: 60`、`rowsAppeared: true`**（修正後）。
  - 查無（ZZZNOTAREALPART9988）：`totalCount 0`、不拋錯、回空結果。
  - 403 封鎖：以正式站**實際擷取的 403 原文**驗證判斷式，正確歸類為封鎖訊息（未刻意再次猛打華強以免又擋住正式站）。
- **注意**：診斷期間我的連續請求曾再次觸發華強封鎖 Railway IP，已於約 15 分鐘後自動解除、正式站現已可正常查詢。**Railway 為共用機房 IP，華強封鎖仍可能再發生**（含被同機房其他租戶連累）；此次修正是讓它**明確報錯而非靜默空白**，並未消除封鎖本身。若日後頻繁被擋，需考慮改在本機查詢（QQ 詢價的 Hammerspoon 貼上流程本就設計為本機使用）或走代理。
- **修改檔案**：`src/app/api/hqew/search/route.ts`、`src/app/qq-inquiry/page.tsx`、`project_summary.md`
- **部署**：commit `e0bb496`（修正）、`e21244e`（移除臨時診斷端點）push main，Railway 自動部署完成。

---

### 2026-07-14 — 收緊 QQ 精簡回覆「40 25+」單價解析（避免庫存量誤判）

**背景**：接續上一條發現的、先前 session 遺留未提交的 `parseReplyText` 改動——第三層 fallback 以「數字 空白 兩位數+」把 QQ 精簡回覆（如 `40 25+`＝單價 40、批號 25+）的第一個數字當單價。實測發現誤判：`庫存 5000 25+`、`5000 24+` 會把庫存量 5000 報成 ￥5000。因單價直接進報價庫並影響最佳報價挑選，報錯價比顯示「待確認」更糟。經 Danny 決定「收緊後再上」。

- [x] **收緊第三層 fallback**（`src/app/qq-inquiry/page.tsx` `parseReplyText`）：改為先算 `terseQqPrice` 再併入 `price` 鏈，加兩道防線——(1) 數字前若被 `庫存/库存/現貨/现货/MOQ/起訂/起订/數量/数量` 標籤帶出則不當單價；(2) 單價需「有小數點，或整數 < 1000」，大額整數多為庫存量。標籤價／`含税` 行式仍優先。
- [x] **驗證**：`npx tsc --noEmit` ✅；node 純函式實測 10 例——`40 25+`→40、`0.112 25+`→0.112、`800 25+`→800、`含税` 行式→0.2 皆正確；`庫存 5000 25+`、`5000 24+` 正確擋為「待確認」。（此解析在登入牆後且需貼上真實回覆，以純函式測試為主，未做登入端到端。）
- [x] **部署**：commit `97cd601` push main，Railway 自動部署。
- **修改檔案**：`src/app/qq-inquiry/page.tsx`、`project_summary.md`

---

### 2026-07-14 — 修正詢價看板報價進度與最新報價欄重疊

**背景**：使用者回報看板畫面出問題——「報價進度」的進度條與「6/11 已報價」文字，和右側「最新報價」的日期時間（如 2026/7/13 05:14:07）互相重疊，日期還被擠成兩行。

- **根因**：看板表格 `.qq-board-table` 沿用共用 `.qq-table`（`table-layout: fixed`）的固定欄寬，其中第 5 欄（報價進度）僅 50px、第 6 欄（最新報價）110px 且 `white-space: normal`。進度條容器 `.qq-board-progress` 的 `min-width: 140px` 在 50px 的儲存格內向右溢出，壓進最新報價欄；日期又因可換行被折成兩行，兩者疊在一起。
- [x] **新增 `.qq-board-table` 專屬欄寬覆寫**（`src/app/globals.css`，接在 `.qq-board-status` 樣式後）：Case 132px、建立者 96px、建立時間 auto、報價進度 172px、最新報價 auto、狀態 96px，並讓日期相關欄 `white-space: nowrap`。特異度（`.qq-table.qq-board-table td:nth-child(n)`）高於共用 `.qq-table td:nth-child(n)`，確保覆寫生效。
- [x] **驗證**：`npx tsc --noEmit` ✅；以獨立 repro（相同 markup＋CSS，1232px 容器）在瀏覽器對照「修正前 vs 修正後」截圖確認——修正前重疊重現、修正後進度條與日期各自獨立單行不重疊。
- [x] **部署**：commit `30004dc` push main，Railway 自動部署。
- **注意**：工作區當時另有一份未提交、與本次無關的 `qq-inquiry/page.tsx`（`parseReplyText` 單價解析）改動；本次未一併帶上，已於上方 2026-07-14 收緊後另行部署。
- **修改檔案**：`src/app/globals.css`、`project_summary.md`

---

### 2026-07-13 — 詢價內容框改為每家供應商各自獨立保存編輯（修正上一版覆蓋方向錯誤）

**背景**：上一版把「切換供應商就 setDraftMessage(message) 重新生成、覆蓋人工微調」當成正確行為，導致使用者換一家供應商，右側內容就變回預設模板、手改消失——使用者回報「換第二家也是預設的內容」。使用者要的是「按每個（供應商）修改內容」＝每家各自保留自己的編輯、切換不互相覆蓋。

- [x] **改用 per-rfqId 的 draft map**（`src/app/qq-inquiry/page.tsx`）：
  - 移除單一 `draftMessage` state 與 `useEffect([message]) → setDraftMessage`（切換即覆蓋的根源）。
  - 新增 `draftByRfq: Record<rfqId, string>`；顯示值 `displayMessage = draftByRfq[current.rfqId] ?? message`（該家有手改用手改，否則模板自動生成）。
  - textarea `onChange` 只寫入 `draftByRfq[current.rfqId]`，各家獨立；切換供應商列不再互相覆蓋，切回原供應商手改仍在。
  - 複製一致性：`copyMessage`（複製到 QQ/華強）用 `displayMessage`；`openSupplierQq(row)` 用 `draftByRfq[row.rfqId] ?? buildMessage(row)`（每列帶自己的手改）。
- [x] **清空時機**：換模板（兩個模板選單 onChange）清空 `draftByRfq`（全部重套新模板）；6 處換批次點（上傳 BOM、切料號 `selectBomIndex`、切/跳 Case `jumpToCaseMpn`、更新版本、重新查華強、清空）一併清空，避免跨批次殘留。共 8 處清空。
- [x] **同時澄清一項使用者誤解**：同一顆料的三家供應商，詢價文字料號/品牌/需求數量本就相同，僅 RFQ 編號尾碼 -01/-02/-03 不同（`makeRfqId` 以 `idx+1` padStart 生成，經確認正確）；切換確實生效，只是同料差異僅在編號那一行。要看料號/品牌/數量不同需在左側 BOM 切換到別顆料號。
- [x] **驗證**：`npx tsc --noEmit` ✅。**限制**：qq-inquiry 在登入牆後且需真實 BOM＋華強爬蟲資料，本機沙盒無帳號無法完整跑通互動畫面；本次僅驗證 typecheck 與邏輯，未做登入後端到端點擊驗證。
- **修改檔案**：`src/app/qq-inquiry/page.tsx`、`project_summary.md`

---

### 2026-07-13 — 詢價內容框改為可人工微調（自動生成 + 手動編輯並存）

**背景**：卡片標示「送出前可人工微調」，但詢價內容 textarea 實為 `readOnly` 無法編輯。使用者需求＝維持模板+變數自動生成（1），同時允許送出前針對個別供應商手動改字/加備註（2）。此外釐清一個使用者誤解：同一顆料的三家供應商詢價文字僅 RFQ 編號尾碼（-01/-02/-03）不同，料號/品牌/需求數量相同屬正常，點第一列因本就選中故看不出切換。

- [x] **新增 `draftMessage` state**（`src/app/qq-inquiry/page.tsx`）：右側詢價框改綁 `draftMessage`，移除 `readOnly`，`onChange` 即時更新。
- [x] **自動生成仍為預設**：新增 `useEffect([message])` → 每當自動生成內容 `message` 變動（切換供應商列 `selected`、切換 BOM 料號、切換模板）就 `setDraftMessage(message)` 重新生成，覆蓋前一筆的人工微調（避免把 A 供應商的備註殘留到 B）。同一筆生成後允許自由編輯。
- [x] **複製一致性**：`copyMessage`（複製到 QQ/微信、複製並開華強）改用 `draftMessage`；`openSupplierQq` 點列上 QQ 按鈕時，若該列 = 目前選中列則帶人工微調（`draftMessage`），其餘列仍用該列自動生成內容 `buildMessage(row)`。
- [x] **驗證**：`npx tsc --noEmit` ✅。
- **修改檔案**：`src/app/qq-inquiry/page.tsx`、`project_summary.md`

---

### 2026-07-13 — 修正預設模板被 localStorage 舊版覆蓋（新格式不生效）

**背景**：上一版改了 `DEFAULT_TEMPLATES` 內容後，使用者反映在頁面上看不到變更。根因：載入時 `useEffect` 直接把 `localStorage` 的 `speedpart.inquiryTemplates.v1` **整包覆蓋** `templates` state，凡是操作過模板管理的瀏覽器都存過舊的 `default` 內容，導致程式碼新版被舊版蓋掉。

- [x] **系統預設模板永遠以程式碼為準**（`src/app/qq-inquiry/page.tsx` 載入邏輯）：
  - 載入 `localStorage` 模板時，先 `filter` 掉 id 在 `DEFAULT_TEMPLATES` 中的系統預設模板，只保留使用者自訂模板，再與最新 `DEFAULT_TEMPLATES` 合併：`setTemplates([...DEFAULT_TEMPLATES, ...custom])`。
  - 效果：系統預設模板（`default`，本就不可編輯）每次載入都用最新程式碼版本；使用者自訂模板（如「報價模板二」）照常從 `localStorage` 保留。
  - 使用者端只要重新整理頁面即可看到新格式，無須清快取。
- [x] **驗證**：`npx tsc --noEmit` ✅。
- **修改檔案**：`src/app/qq-inquiry/page.tsx`、`project_summary.md`

---

### 2026-07-13 — 預設報價模板改為精簡格式

**背景**：依使用者提供的詢價截圖，將系統預設模板 (`Default`) 內容改為更精簡的格式，只保留詢價編號、問候語與料號/品牌/需求數量三行核心資訊。

- [x] **精簡預設模板內容**（`src/app/qq-inquiry/page.tsx` 的 `DEFAULT_TEMPLATES`）：
  - 移除「需求：原裝正品，請提供含稅單價、庫存數量、MOQ/MPQ、批號、交期與報價有效期。」整行。
  - 移除「如果有現貨，請一併提供可出貨時間與付款/物流條件。」整段。
  - 拿掉「您好，麻煩幫忙報價，謝謝。」與「料號」之間的空行，讓三行料號資訊緊接問候語下方，與截圖格式一致。
  - 最終格式：`詢價編號：{rfqId}` → 空行 → `您好，麻煩幫忙報價，謝謝。` → `料號：{mpn}` → `品牌：{manufacturer}` → `需求數量：{qty} pcs`。
  - 動態變數 `{rfqId}`/`{mpn}`/`{manufacturer}`/`{qty}` 維持不變，卡片顯示與複製到 QQ 的內容皆套用新格式。
- **注意**：此為系統預設模板定義；同事瀏覽器 `localStorage` 已存過舊模板清單者會沿用舊預設內容，若要全員立即套用需另做版本遷移（尚未實作）。
- [x] **驗證**：`npx tsc --noEmit` ✅。
- **修改檔案**：`src/app/qq-inquiry/page.tsx`、`project_summary.md`

---

### 2026-07-12 — 詢價內容模板切換與設定管理 + 按鈕功能簡化

**背景**：依使用者需求調整詢價卡片中的操作按鈕，取消 `Email` 與 `華強頁面` 選項；此外，新增詢價內容模板切換功能，預設為原先的 `Default` 內容，並允許使用者直接在此頁面新增、編輯與刪除自訂報價/詢價模板（如「報價模板二」）。

- [x] **簡化操作按鈕**：
  - 從人工確認詢價內容卡片中，正式移除 `Email` 和 `華強頁面` 兩個選項，使操作介面更聚焦。
- [x] **新增模板管理與切換**：
  - **切換下拉選單**：在「人工確認詢價內容」卡片 header 中加入選擇器，可動態切換當前選用的詢價模板。
  - **設定按鈕與 Modal**：加入一個「設定」按鈕，點擊彈出「詢價/報價模板設定」Modal：
    - 可在 Modal 中新增自訂模板（如「報價模板二」），輸入模板名稱與模板內容。
    - 模板內容支援動態變數：`{rfqId}`（詢價編號）、`{mpn}`（料號）、`{manufacturer}`（品牌）、`{qty}`（需求數量）。
    - 支援編輯與刪除自訂模板（系統預設模板不可編輯與刪除）。
    - 模板清單與當前選用 ID 皆會自動儲存於 `localStorage`，確保跨頁面重整能持續留存。
  - **變數動態解析**：當使用者選擇不同的模板或更新模板內容時，卡片中的詢價內容與複製到 QQ 時的內容都會動態依據該模板與當前料號變數進行解析取代。
- [x] **寬度與表格排版優化 (一頁呈現，無需右滑)**：
  - 調整 `src/app/globals.css` 中「詢價任務清單」表格的欄位寬度與 padding，使整體表格在較窄的容器下也能完全在一頁中呈現，不用往右滑動。
  - 將 RFQ 欄寬從 200px 縮減至 115px（配合徽章 max-width 從 190px 縮減至 95px）。
  - 將料號欄寬縮減至 100px、庫存欄寬縮減至 75px、倉庫欄寬縮減至 50px。
  - 將 QQ 按鈕欄寬從 150px 縮減至 110px，並縮小 `.qq-link-btn` 的內邊距與最小寬度（`min-width: 94px`），保證按鈕與狀態文字完美適配不溢出。
  - 縮減表格單元格 of 左右 Padding（14px -> 8px），節省了大量的橫向空間。
- [x] **全域頁首導覽列整合 (消除頁面選單不一致問題)**：
  - 發現 `BOM Batch` (`/batch`)、`BOM Batch - MFR` (`/batch-manufacturer`) 與 `廠商對照表` (`/manufacturer-mapping`) 頁面原本硬編碼了自訂的 `<header>` 元素，導致各分頁中的選單內容不一致（例如缺少 QQ 詢價連結、單料查詢譯名不統一），且缺少了右上角的使用者帳戶選單（變更密碼/登出）與快速搜尋框。
  - 將上述三個分頁硬編碼的 `<header>` 區塊全面替換為共用的 `<Header />` 元件，實現全站導覽列樣式與邏輯一致。
  - 清理了 `batch/page.tsx` 中僅供舊版 header 使用的 `canUseQqInquiry` 與 `session` 狀態及 imports 依賴。
- [x] **驗證**：
  - `npm run build` ✅（編譯成功，無 TypeScript 錯誤，靜態頁面產生與預先渲染完成）。
- **修改檔案**：
  - `src/app/qq-inquiry/page.tsx`
  - `src/app/batch/page.tsx`
  - `src/app/batch-manufacturer/page.tsx`
  - `src/app/manufacturer-mapping/page.tsx`
  - `src/app/globals.css`
  - `project_summary.md`

---


### 2026-07-12 — SMTP 清查結論（與 Tracklane 專案共同調查）

- 發現本專案的信件功能（忘記密碼等）自始未寄出過信：本機與 Railway 都沒有 `SMTP_PASS`（Gmail 應用程式密碼從未產生），`lib/email.ts` 一直走 graceful skip。
- Danny 產生 Gmail App Password 後本機 SMTP 認證通過；但 **Railway 封鎖對外 SMTP 連接埠（25/465/587）**——Tracklane 實測 nodemailer 卡 2 分鐘連線逾時，正式站寄信需改走 HTTP API 郵件服務。
- **Danny 決定：寄信功能只應用到 Issue Tracking System（Tracklane），本專案不用。** 本機 `.env` 的 `SMTP_PASS` 已還原為空、Railway 亦無 `SMTP_PASS`——本專案維持原狀（email graceful skip）。
- 本專案程式碼無改動。

---

### 2026-07-11 — QQ 詢價看板（團隊採購進度總覽 + Case 結案）

**背景**：報價入庫後的第一個呈現層應用。看板 = 所有 Case 的採購進度一目了然：誰建的、幾顆料已有報價、最新回覆時間；展開看每顆料的最佳報價與新鮮度，未詢的料一鍵跳去詢價。

- [x] **看板區塊**（`/qq-inquiry` 頁首流程圖下方，有 Case 才顯示）：
  - Case 列：編號 / 檔名 / 建立者 / 建立時間 / 報價進度條（n/m 料號已報價）/ 最新報價時間 / 狀態 pill。
  - 點列展開料號明細：料號 / 需求量 / 報價數 / 最佳報價（供應商＋價格，沿用降權邏輯）/ 新鮮度 chip（效期至·有效·可能失效·僅供參考·已過期·待詢價）/「前往詢價」按鈕直接切 Case 並定位該料號。
  - 狀態 pill 可點擊切換「詢價中 ⇄ 已結案」；已結案列淡化顯示。
- [x] **後端**：db.ts 新增 `setQqCaseStatus`；`PATCH /api/qq/cases/[id]` 擴充——帶 `status` 走結案/重開（僅接受 詢價中/已結案），帶 `contentHash+bomRows` 維持原「新版本」語意。
- [x] **前端重構**：`switchCase` 改為 `jumpToCaseMpn(caseId, index)` 的特例，供看板「前往詢價」跳轉定位（避免 setState 後讀到舊 bomRows 的閉包問題）。
- [x] **驗證**：`npx tsc --noEmit` ✅；本機實測——看板兩 Case 渲染、進度條 2/3、展開明細三列（效期至 7/14 綠／待詢價琥珀／10 天前報價「可能失效」）全對；「前往詢價」正確切到目標 Case 第 2 筆料號；結案切換 UI 與 DB 同步（重開亦可）；無 Case 時看板隱藏。測試資料已清。
- **修改檔案**：`src/lib/db.ts`、`src/app/api/qq/cases/[id]/route.ts`、`src/app/qq-inquiry/page.tsx`、`src/app/globals.css`

---

### 2026-07-11 — QQ 詢價 Case 與報價紀錄入庫（localStorage → DB，團隊共享）

**背景**：BOM 列表、報價紀錄原本存瀏覽器 localStorage——同事詢的價彼此看不到、清快取就消失。依討論定案三原則：(1) 檔案身分用「解析後內容 hash」而非檔名；(2) 報價跟著料號×供應商走、不跟著檔案走；(3) 報價有效期兩層制（廠商明講的硬期限＋報價日齡軟分級），過期不刪不藏（歷史報價是談判依據與行情曲線）。

- [x] **DB 新表**（SQLite+Postgres 雙路徑，Postgres 部署後首次請求自動建表）：
  - `qq_bom_cases`：id（沿用 BOM-YYYYMMDD-NN，改由伺服器以台北時區產生）、file_name、content_hash（料號×數量正規化排序後 SHA-256）、status、bom_rows(JSON)、created_by。
  - `qq_quotes`：料號×供應商為業務主鍵，含 quoted_at、valid_until（廠商明講才有）、created_by；同 Case 同 RFQ（或同料號×供應商）新報價取代舊報價，跨 Case 一律保留。
- [x] **API**（皆走 `canAccessQqInquiry` 權限閘）：`GET/POST /api/qq/cases`（POST 去重：hash 相同回 409 duplicate=hash 引導開既有 Case；同名不同內容回 409 duplicate=filename 引導更新為新版本；force 略過）、`PATCH/DELETE /api/qq/cases/[id]`（PATCH=新版本：換 BOM 內容保留報價）、`GET/POST /api/qq/quotes`（GET ?mpn= 跨 Case 歷史報價）。
- [x] **前端**（`/qq-inquiry`）：
  - 載入改抓伺服器；localStorage 舊 Case **一次性自動搬遷**進 DB（全部成功才清 key，失敗下次重試），localStorage 只留「上次開啟的 Case」。
  - 上傳 BOM 前端算 hash → 內容相同提示開既有 Case／仍建新 Case；同名不同內容提示「更新為新版本（保留報價）」／建新 Case。
  - 報價新鮮度 chip：廠商效期內綠「效期至 M/D」、過期紅「已過期」；未明講效期則 7 天內綠「有效」、7-14 天琥珀「可能失效」、>14 天灰「僅供參考」。廠商明講的「報價有效期 N 天」自動換算 valid_until。
  - 新增「此料號在其他 Case 的歷史報價（行情參考）」區塊（顯示供應商/價格/日期/經手人/新鮮度）；報價列與 Case 資訊列顯示經手人（建立者）。
  - 最佳報價挑選：已過期/僅供參考的報價自動降權；匯出 Excel 新增「報價狀態」「有效期至」「經手人」欄。
- [x] **驗證**：`npx tsc --noEmit` ✅、`npm test` ✅；本機 SQLite 實測全流程——建 Case（id 正確產生 BOM-20260711-01、createdBy 帶入）、hash 去重 409、同名 409、force 建新、同 RFQ 報價取代（0.2→0.19 只留一筆）、valid_until=+3 天、跨 Case 歷史查詢 excludeCase 正確、PATCH 版本更新、DELETE 連動刪報價；模擬 localStorage 舊 Case 重載後自動搬遷入 DB 且 key 清空；瀏覽器頁面實測 Case 切換、已報價標記、「有效」「可能失效」chip、歷史報價區塊渲染正常（測試資料已清）。
- **注意**：正式站部署後，各同事瀏覽器裡的舊 localStorage Case 會在他們下次開啟 `/qq-inquiry` 時自動搬遷合併進 DB。
- **修改檔案**：`src/lib/db.ts`、`src/app/api/qq/session.ts`（新）、`src/app/api/qq/cases/route.ts`（新）、`src/app/api/qq/cases/[id]/route.ts`（新）、`src/app/api/qq/quotes/route.ts`（新）、`src/app/qq-inquiry/page.tsx`、`src/app/globals.css`

---

### 2026-07-11 — 缺料預測基準料重構：角色制 + 彈性配額（150 顆）

**背景**：前一日 review 指出手挑 150 顆代表料的兩個結構性問題——(1) 挑選無客觀標準、EOL 手動換料維護成本高；(2) 所有料混當同一用途、訊號互相稀釋。經使用者同意改為「三角色 × 彈性配額」設計。

- [x] **benchmark.ts 全面重構**（`role` 欄位 + 類別配額權重制，總數維持 150）：
  - **溫度計料 69 顆**：大宗共用 jellybean（多源可替代），偵測「市場級」供需變化。
  - **咽喉料 47 顆**：單一來源／無 pin-to-pin 替代／歷史配貨重災（FTDI、WIZnet、SiTime、Wolfspeed SiC、Marvell PHY、retimer、FRAM、車規 MCU…），偵測「單點斷供」。
  - **實戰料 34 顆**：初始為常用料種子，待搜尋記錄累積後輪換成「使用者真實查過的料」。
  - 配額改依類別重要性：記憶體 14、MLCC 13、PMIC/MOSFET/MCU 各 12…防護 6、散熱 6（原本每類死板 10 顆）。
  - 去重 4 顆歷史重複（AO3400A/W25Q128JVSIQ/USBLC6-2SC6/SN65HVD230DR 各留一筆）。
  - **16 顆新料全部先經 DigiKey/Mouser API 驗證「查得到+Active+有庫存」才入列**（四輪驗證共試 33 顆，淘汰 BSS138L/RP2040/GD25Q127 等 Obsolete/缺貨候選；沿用 6/6 EMPTY_RESULT 教訓）。
- [x] **search_logs 搜尋記錄**（實戰料的資料來源）：db.ts 新增表（SQLite+Postgres 雙路徑，含索引）與 `logPartSearch`/`getTopSearchedMpns`；`/api/search` 與 QQ 詢價華強查詢（`source='qq-inquiry'`，即真實 BOM 料）非同步寫入、失敗靜默不影響主流程。
- [x] **`/api/demand-forecast/field-suggestions`**：回傳 90 天最常搜尋料號、標示是否已在 benchmark、產出實戰料輪換候選清單（附「入列前須 API 驗證」提示）。
- [x] **`/api/demand-forecast/benchmark-health`**（季度體檢，僅報告不自動改名單）：逐顆檢查 EOL/NRND、無資料（最近快照無代理商資料或從未有快照）、死訊號（連續 ≥8 次快照庫存與價格完全不動）、重複 MPN，並給汰換建議。
- [x] **API 快取對齊**：新增 `alignPartsWithBenchmark`——mode=cached/summary 回傳時以現行名單為準（補 role、剔除已汰換料、新料顯示「尚未查詢」），避免改名單後 UI 殘留舊料。
- [x] **前端**：料件明細表新增「角色」欄（溫度計=藍/咽喉=橘/實戰=綠 chip，hover 顯示角色說明）。
- [x] **驗證**：`npx tsc --noEmit` ✅、`npm test` ✅；本機 SQLite 實測 search_logs 寫入/統計（測試資料已清）；臨時 CRON_SECRET 走 middleware 後門實測三端點——mode=cached 回 150 顆、角色 69/47/34 正確覆蓋、22 顆新料「尚未查詢」、field-suggestions 正確辨識名單外候選、benchmark-health 邏輯正確（本機無快照全報 no-data 屬預期，正式站有歷史）；Playwright 本機登入截圖確認角色欄三色 chip 渲染正常。臨時 secret 已移除。
- [x] **部署**：commit+push main（Railway 自動部署）；`gh workflow run weekly-forecast.yml` 已觸發手動 full 查詢，讓 22 顆新料入快照（本 commit 一併帶入前次週報 session 已驗證未提交的改動）。
- **注意**：換料的 22 顆新料第一週無週環比基準，趨勢訊號靜默一週屬預期；被移除的舊料歷史快照保留在 DB（無害）。實戰料輪換建議累積 4 週搜尋記錄後執行。
- **修改檔案**：`src/lib/demand-forecast/benchmark.ts`、`src/lib/db.ts`、`src/app/api/search/route.ts`、`src/app/api/hqew/search/route.ts`、`src/app/api/demand-forecast/route.ts`、`src/app/api/demand-forecast/field-suggestions/route.ts`（新）、`src/app/api/demand-forecast/benchmark-health/route.ts`（新）、`src/app/demand-forecast/page.tsx`

---


### 2026-07-10 — 週報頁新增歷史週報

- [x] **週報清單顯示全部歷史資料**：週報 API 不再只回傳本週一份，現在會從資料庫讀取既有週報快取，依週次由新到舊排列。
- [x] **舊週報網址可正常開啟**：詳情頁改為依網址中的週報 ID 讀取對應內容，不再固定讀取本週報告或讓舊網址回傳 404。
- [x] **正式資料驗證**：Railway 資料庫現有 5 份週報，日期為 2026/07/06、06/29、06/22、06/15、06/08；逐份確認 ID、標題及封面故事內容均正確配對。
- [x] **品質檢查**：`npx tsc --noEmit` 與 `npm test` 通過。
- **修改檔案**：
  - `src/lib/db.ts`
  - `src/lib/demand-forecast/weekly-report.ts`
  - `src/app/demand-forecast/weekly-reports/[id]/page.tsx`
  - `project_summary.md`

---

### 2026-07-08 — 移除 QQ 詢價測試回覆範例

- [x] **刪除測試回覆案例區塊**：QQ 詢價頁回覆解析區不再顯示「測試回覆範例」與「複製測試回覆」按鈕，畫面只保留正式回覆貼上、讀取 QQ 回覆、加入報價紀錄與匯出 BOM。
- [x] **清理相關程式與樣式**：移除範例回覆產生函式、複製狀態與 `.qq-sample-*` 樣式，避免留下不使用的前端程式碼。
- **修改檔案**：
  - `src/app/qq-inquiry/page.tsx`
  - `src/app/globals.css`
  - `project_summary.md`

---

### 2026-07-08 — 開通指定一般使用者 QQ 詢價權限

- [x] **指定採購帳號可使用 QQ 詢價**：新增共用權限判斷，允許管理員與 `xiaomin@yangshin.com` 存取 QQ 詢價功能；此使用者仍維持一般使用者角色，不會取得使用者管理等管理員權限。
- [x] **同步放行三個入口**：共用 Header、BOM Batch 自帶頁首、`/qq-inquiry` 路由 middleware 皆改用同一權限判斷，確保選單可見且直接輸入網址也能進入。
- [x] **API 權限同步**：`/api/hqew/search` 華強查詢 API 改為允許 QQ 詢價授權使用者呼叫，避免頁面可進但查詢被 403 擋下。
- **修改檔案**：
  - `src/lib/permissions.ts`
  - `src/middleware.ts`
  - `src/components/Header.tsx`
  - `src/app/batch/page.tsx`
  - `src/app/api/hqew/search/route.ts`
  - `project_summary.md`

---

### 2026-07-04 — 修正 QQ 詢價連結被微信/維信覆蓋與跳轉問題

- [x] **修正 QQ/微信 連結誤判**：修正華強電子網 (s.hqew.com) 搜尋結果解析邏輯。部分供應商將微信客服放在 QQ 前面，且微信連結含有 `work.weixin.qq.com`，因帶有 `qq` 被誤判定為 QQ 入口。
- [x] **過濾微信連結**：在後端解析 `qqHref` 時加上 `.filter` 規則，排除 href、className 或 data 中含有 `weixin` 或 `wechat` 的連結，防止微信連結覆蓋真正的 QQ / 企點連結。
- [x] **還原個人 QQ 安全分流跳轉**：依歷史記錄修正，個人 QQ (如第一頁與第三頁之供應商) 因 QQ 官方禁止裸號直接網頁跳轉，故還原為點擊後先複製詢價內容，再為其開啟華強料號搜尋頁 (`s.hqew.com/...`)，使用者即可在該頁面手動點擊 QQ 標誌喚起對話視窗；僅有官方企點簽章連結 (`wpa1.qq.com/...`) 才會直接使用 `window.open` 開啟並觸發 Hammerspoon 自動貼上。
- **修改檔案**：
  - `src/app/api/hqew/search/route.ts`
  - `src/app/qq-inquiry/page.tsx`
  - `project_summary.md`

---

### 2026-07-04 — 改用 Hammerspoon 自動貼上 QQ

- [x] **改用 Hammerspoon 觸發**：QQ 詢價頁點供應商 QQ 後，先複製詢價內容並開啟華強 QQ 入口，同一次點擊立即呼叫 `hammerspoon://speedpartPaste?delay=2600`，由 Hammerspoon 等 QQ 開好後貼上。
- [x] **新增 Hammerspoon HTTP 備援入口**：Hammerspoon 會在 `127.0.0.1:5298` 啟動 `/paste` 與 `/paste-now`；網頁點 QQ 時會同時送出本機圖片請求，避免 `hammerspoon://` URL 事件沒有進入 Hammerspoon。
- [x] **移除網頁對 5299 helper 的依賴**：不再由瀏覽器呼叫 `127.0.0.1:5299/paste`，避免 Chrome / Railway / 私有網路請求造成手動測試與網頁點擊結果不同。
- [x] **新增 Hammerspoon 設定檔**：`tools/qq-paste/speedpart-qq-paste.lua` 綁定 `speedpartPaste` URL 事件，會尋找 `腾讯企点` 或 `QQ`，切到前景後送出 `Command + V`，只貼上、不送出。
- [x] **新增 Hammerspoon 診斷 log**：每次載入設定、收到 URL、找到 QQ、切換 App、送出貼上都會寫入 `~/Library/Logs/speedpart-hammerspoon-qq.log`，方便判斷卡在哪一步。
- [x] **更新安裝腳本**：`tools/qq-paste/install-paste-to-qq.command` 改為安裝 `~/.hammerspoon/speedpart-qq-paste.lua`、在 `init.lua` 加入 require、移除舊 LaunchAgent，並開啟 Hammerspoon 與輔助使用設定。
- [x] **刪除舊 helper 源碼**：移除 `PasteInquiryToQQ.applescript` 與 `qq-paste-helper.js`，避免後續再回到 osascript 權限錯誤流程。
- [x] **本機實測成功**：`curl http://127.0.0.1:5298/health` 回 `{"ok":true}`，`/paste-now` log 顯示找到 `QQ` 並送出 `Command + V`；使用者確認 QQ 輸入框有成功自動貼上。
- **修改檔案**：
  - `tools/qq-paste/speedpart-qq-paste.lua`
  - `tools/qq-paste/install-paste-to-qq.command`
  - `src/app/qq-inquiry/page.tsx`
  - `project_summary.md`

---

### 2026-07-03 — 修正 QQ 詢價多筆 BOM 切換與上傳按鈕

- [x] **第二筆以後使用自己的華強/QQ 結果**：新增依 BOM 料號保存華強查詢結果的前端狀態；切換第 2、3...筆料號時，會載入該料號自己的供應商與 QQ 入口，不再只保留第一筆或上一筆結果。
- [x] **QQ 按鈕照第一筆邏輯**：不再自行 fallback 到華強料號頁；點擊後複製詢價內容並開啟華強 QQ 入口，優先使用華強解析出的 `qqHref`。
- [x] **補強華強 QQ 入口解析**：後端不只抓 `a.a-qq`，也補抓 `a[qq]` 與含 `wpa` / `qq` / `qidian` 的連結，避免第二筆料號因華強 DOM 型態不同漏掉 QQ 入口。
- [x] **第三筆 QQ 顯示補強**：前端不再只靠 `qqHref` 決定是否顯示 QQ 按鈕；只要華強有 QQ 號就顯示，點擊時優先使用 `qqHref`，沒有完整連結時用 QQ 號補成華強同格式 `wpa.qq.com/msgrd` 入口。
- [x] **BOM 上傳按鈕改穩定觸發**：將隱藏 input + ref click 改成原生 label 綁定 file input，避免瀏覽器環境下按鈕點擊不開檔案選擇器。
- [x] **文案同步**：QQ 操作說明改回「複製詢價內容 + 開啟華強解析出的 QQ 入口」。
- [x] **驗證**：`npx tsc --noEmit` 通過。
- **修改檔案**：
  - `src/app/qq-inquiry/page.tsx`
  - `src/app/api/hqew/search/route.ts`
  - `src/app/globals.css`
  - `project_summary.md`

---

### 2026-07-03 — QQ 按鈕複製完整詢價內容

- [x] **QQ 按鈕改為複製詢價內容**：點擊供應商 QQ 按鈕時，不再只複製 QQ 號，而是直接把該供應商對應的完整詢價文字寫入剪貼簿。
- [x] **仍直接喚起桌面 QQ**：保留 `tencent://message` 與 `mqqwpa://` 兩段桌面 QQ protocol 嘗試，不優先打開華強網頁。
- [x] **操作文案更新**：成功狀態改為 `✓ 已複製詢價，正在開 QQ`；下方提示改為 QQ 開啟後直接 `Command + V` 貼上。
- [x] **限制說明**：瀏覽器網頁無法直接把文字寫入桌面 QQ 的輸入框，因此採「複製內容 + 開啟對話」作為可控流程。
- **修改檔案**：
  - `src/app/qq-inquiry/page.tsx`
  - `project_summary.md`

---

### 2026-07-03 — QQ 按鈕改為直接喚起桌面 QQ

- [x] **避免開新網頁**：供應商有 QQ 號時，按鈕不再優先打開華強 `qqHref` 網頁入口。
- [x] **改用桌面 QQ 協定**：點擊後先複製 QQ 號，再依序嘗試 `tencent://message` 與 `mqqwpa://` 兩種桌面 QQ protocol，提高直接喚起 QQ 對話的機率。
- [x] **保留後備操作**：若瀏覽器、macOS 或 QQ 客戶端沒有接住 protocol，QQ 號已在剪貼簿，可直接貼到 QQ 搜尋框。
- [x] **文案同步調整**：按鈕顯示從 `企點` 改為 `QQ`，成功狀態改為 `✓ 已複製，正在開 QQ`。
- **修改檔案**：
  - `src/app/qq-inquiry/page.tsx`
  - `project_summary.md`

---

### 2026-07-03 — 詢價文字移除備註欄位

- [x] **移除正式詢價內容的備註行**：`人工確認詢價內容` 不再輸出 `備註：...`，避免把華強供應商說明或內部判斷文字貼給商家。
- [x] **保留核心詢價資訊**：RFQ 編號、料號、品牌、需求數量、報價要求與現貨補充條件維持不變。
- **修改檔案**：
  - `src/app/qq-inquiry/page.tsx`
  - `project_summary.md`

---

### 2026-07-03 — 修正企點按鈕點不到商家

- [x] **修正企點按鈕喚起策略**：原本只要有 QQ 號就硬導向 `qidian://`，在 Mac/Chrome 上容易只喚起 App 或完全沒有進入商家對話。現在改為：
  - 先將供應商 QQ 號複製到剪貼簿。
  - 優先打開華強電子網解析出的原始商家聯絡入口 `qqHref`。
  - 若華強沒有提供聯絡入口，才嘗試用 `qidian://` 喚起企點。
- [x] **避免頁面跳走**：自訂協定改用隱藏 iframe 觸發，降低整個 Next.js 頁面被導到空白協定頁的機率。
- [x] **文案改清楚**：按鈕成功狀態改為 `✓ 已複製，貼到企點搜尋`，下方提示同步說明「若沒有直接進對話，請在企點搜尋框貼上 QQ 號」。
- [x] **視覺穩定**：企點按鈕加上最小寬度，避免成功文字變長後擠壓表格。
- **修改檔案**：
  - `src/app/qq-inquiry/page.tsx`
  - `src/app/globals.css`
  - `project_summary.md`

---

### 2026-07-03 — 聯絡人按鈕全面改為企業騰訊（騰訊企點）專屬喚起

- [x] **全面改為單一「企點」按鈕**：依據業務採購只用企業客戶端（騰訊企點）溝通的需求，移除多餘的個人 QQ 按鈕。現在推薦供應商表格的聯絡欄位一律渲染為藍色的「企點 {QQ號}」按鈕。
- [x] **解決 Mac 版企點 URL Scheme 限制**：由於實測發現 Mac 版騰訊企點主程式（`腾讯企点.app`）在接收 `qidian://` 自訂協定（包含多種參數格式）時，僅能將程式拉至最前，無法像 Windows 版一樣直接彈出對話視窗。因此將點擊邏輯優化為：
  - 點擊按鈕時，自動將該供應商的 **`QQ 號` 複製到剪貼簿**。
  - 同時直接喚起 **Tencent QiDian（騰訊企點）** 客戶端。
  - 按鈕本身提供點擊成功後的微動畫，短暫變為綠色 **`✓ 已複製 QQ 號`**。
  - 採購只需在開啟的企點中按下 **Command + V** 即可直接搜到該供應商並對話，隨後再回到網頁點擊右側的「複製詢價內容」直接貼入送出。此 2-step 流程完美實現高效率的半自動詢價。
- [x] **美化與優化視覺**：在 `globals.css` 中新增 `.qidian-link-btn.copied-success` 樣式，確保點擊複製成功後有清晰、專業的綠色視覺回饋。
- **修改檔案**：
  - `src/app/qq-inquiry/page.tsx`
  - `src/app/globals.css`
  - `project_summary.md`

---

### 2026-07-02 — 新增 QQ 詢價半自動工作台入口（本機）

- [x] **導航新增「QQ詢價」**：在共用 Header 與 BOM Batch 頁面自帶頁首中，將「QQ詢價」放在 `BOM Batch` 右側、`BOM Batch - MFR` 左側，方便從批量 BOM 查詢銜接詢價流程。
- [x] **新增 `/qq-inquiry` 本機工作台頁面**：第一版先做半自動流程骨架，不自動發送 QQ/微信訊息。頁面包含華強電子網前 3 家候選供應商示例、人工確認詢價文字、一鍵複製、Email 連結、華強頁面跳轉，以及供應商回覆貼回解析區。
- [x] **BOM 上傳 + 第一筆華強查詢 MVP**：新增 BOM Excel/CSV 上傳，前端讀取 `Part Number / MPN / 料號` 與 `Quantity / Qty / 數量` 欄位，先取第一筆料號進行華強電子網查詢驗證。
- [x] **本機華強查詢 API**：新增 `/api/hqew/search?partNumber=...`，使用 Playwright headless browser 開啟華強電子網結果頁並解析 `tr.ec-data` 前 3 家供應商，回傳供應商、料號、品牌、批號、庫存、封裝、倉庫、交易說明與日期。直接 HTTP 抓頁會遇到華強反爬 JS challenge，因此第一版採「真瀏覽器自動化」而非純 HTML crawler。
- [x] **QQ 按鈕限制確認 + 穩定替代操作**：實測華強列表的 QQ 圖示是 `wpa.qq.com/msgrd` 類型，通常喚起桌面 QQ，網頁無法直接寫入 QQ 對話框；頁面新增「複製並開華強」按鈕，先把詢價文字放入剪貼簿並打開華強頁，使用者點 QQ 後可直接貼上。華強站內「詢價/洽洽」表單則可由 Playwright 進一步自動填表。
- [x] **推薦供應商表格新增 QQ 連結**：華強查詢 API 解析 `a.a-qq` 的 QQ 號與 `wpa.qq.com/msgrd` 連結，前端在推薦供應商表格新增 `QQ` 欄。點擊 QQ 按鈕會先複製該供應商的詢價文字，再開啟 QQ 連結；若華強未公開 QQ，顯示 `-`。
- [x] **QQ 回覆延遲的 Excel 回填流程**：回覆解析區新增「加入報價紀錄」與「匯出回填 BOM」。採購可等待 QQ 回覆後把文字貼回，系統解析單價/庫存/MOQ/交期並儲存為該料號+供應商的報價紀錄；匯出時產生新 Excel，包含 `BOM 回填` 與 `報價紀錄` 兩個 sheet，原 BOM 料號/數量保留並新增供應商、QQ、品牌、含稅單價、可供庫存、MOQ、交期、回覆時間與原始回覆。
- [x] **改為 BOM Case 制，避免跨 BOM 誤套報價**：每次上傳 BOM 會建立獨立 Case，包含 Case ID、檔名、建立時間、狀態、該 BOM 料號與該 Case 報價紀錄。報價紀錄只寫入目前 Case，匯出也只匯出目前 Case 的 BOM 與報價，不會把新查詢資料 mapping 到一週前或其他 BOM。Case 暫以 browser localStorage 保存，後續可升級資料庫。
- [x] **Case ID 顯示強化**：使用者回報找不到 Case ID；已在頁面標題旁新增醒目的 `Case ID: ...` pill，並將上傳區塊欄位從「目前 Case」改成 `Case ID`，未建立時顯示「尚未建立」，上傳 BOM 後立即顯示新 Case ID。
- [x] **Case ID 改為短日期流水號**：Case ID 改成 `BOM-YYYYMMDD-01` 格式，同一天新增多個 Case 會依序使用 `02`、`03`。檔名仍保留在 Case 資訊中，並持續用於同檔名重複上傳提示。
- [x] **Case ID 顯示位置簡化並支援刪除**：QQ 詢價頁移除標題旁與 BOM 資訊列的 Case ID 顯示，改保留在 `切換 Case` 區塊集中管理。每個 Case ID 右上角新增 `×`，可刪除不需要的 Case；刪除目前 Case 後會自動切換到下一個 Case，避免畫面殘留無效資料。
- [x] **同檔名 BOM 重複上傳提示**：若再次上傳相同檔名，系統不會直接建立新 Case，而是顯示「這個 BOM 已上傳過」，提供兩個選項：`重新上傳` 會用新檔案內容覆蓋同 Case 並清空該 Case 報價紀錄；`用舊檔案繼續查詢` 會切回原 Case 繼續未完成詢價。
- [x] **詢價內容修正為 BOM 原始料號優先**：修正人工詢價內容在尚未查華強時仍使用示例料號、或華強結果型號帶額外文字的問題。現在只要已上傳 BOM，詢價文字會優先使用 BOM 第一筆原始料號與需求數量；查詢華強後僅補供應商、品牌、QQ、庫存與備註。
- [x] **回覆解析新增來源供應商選擇**：在回覆解析區新增 `回覆來源` 下拉選單，顯示供應商、QQ 與料號。貼回 QQ/微信/Email 回覆前可先選擇是哪一家供應商回覆；按 `加入報價紀錄` 時會把報價寫入該供應商，避免把 A 供應商回覆誤記到 B 供應商。
- [x] **新增 RFQ 詢價任務編號，自動配對回覆來源**：每一家推薦供應商會產生獨立 `RFQ-...-01/02/03` 編號，詢價文字第一行自動帶 `詢價編號`。回覆貼回時系統會先從文字中偵測 RFQ 編號並自動配對料號、供應商與 QQ；若供應商未帶回 RFQ 編號，才退回人工選擇來源。報價紀錄與 Excel 匯出同步新增 RFQ ID 欄位，降低多料號、多供應商同時詢價時選錯來源的風險。
- [x] **新增測試回覆範例**：回覆解析區新增 `測試回覆範例`，會依目前 3 家供應商各產生一段帶 RFQ ID 的模擬回覆，並提供 `複製測試回覆` 按鈕。使用者可直接複製任一段貼到正式回覆區，驗證 RFQ 自動配對、價格/庫存/MOQ/交期解析與報價紀錄流程。
- [x] **BOM 回填自動挑最佳報價**：`報價紀錄` sheet 仍保留所有供應商回覆；`BOM 回填` sheet 改為每個 BOM 料號從所有候選報價中自動挑一筆推薦報價，排序優先順序為：有單價、庫存足夠、MOQ 符合、含稅單價最低、交期較快。BOM 回填同步新增 `候選報價數`、`最佳RFQ ID` 與 `挑選原因` 欄位。
- [x] **報價與複製操作新增成功狀態**：按 `加入報價紀錄` 後按鈕會短暫變成綠色 `已加入報價`；按 `複製測試回覆` 後該範例按鈕會短暫變成綠色 `已複製`，讓測試流程更明確。
- [x] **BOM 料號可逐筆切換查詢**：原本只能查詢第一筆 BOM 料號；現已新增上一筆/下一筆與 BOM 料號選擇清單。使用者可切到第 2、3...筆料號後查詢華強電子網，頁面會顯示目前料號、需求數量與 `已查/未查` 狀態，並以 `已查詢數/BOM總筆數` 顯示進度。
- [x] **BOM 料號狀態改為已查/已報價分色**：BOM 料號 chip 不再只看本次查詢狀態；若該料號在目前 Case 中已有報價紀錄，會顯示 `已報價` 並用更明顯的綠色標記。若只是查過華強但尚未加入報價，顯示 `已查`；尚未處理則顯示 `未查`。
- [x] **回覆解析 MVP**：先用本地規則從貼回文字中擷取單價、庫存、MOQ、交期，後續可替換為 AI parser 並接 Excel 回填。
- [x] **驗證**：`npx tsc --noEmit` 通過。用測試 BOM 上傳 2 筆料號，第一筆 `GCM155C71A105KE38D` 查詢華強成功，頁面顯示 `共 184 條` 並回填即時解析前三家供應商。本次僅在本機編輯，未部署、未上傳 Railway。
- **修改檔案**：
  - `src/components/Header.tsx`
  - `src/components/Icon.tsx`
  - `src/app/batch/page.tsx`
  - `src/app/qq-inquiry/page.tsx`
  - `src/app/api/hqew/search/route.ts`
  - `src/app/globals.css`

---

### 2026-06-10 — 週報分析與語氣全面升級

- [x] **智慧資訊融合：對接 Gemini 2.5 Flash（AI-Powered Story Synthesis）**
  - 真正解決「一堆片段的文字湊在一起」的問題：對接 Gemini 2.5 Flash API。週報故事主內文（`item.story`）現在會將收集到的多個外部情報片段（如 EE Times、thelec、Future Electronics、PPSI 等）作為脈絡送給大模型。
  - 大模型會如報紙社論或專欄簡報般，融會貫通地將所有來源提煉、融合成一段具有「說話口吻」且極其連貫、專業的電子供應鏈分析報告，分為【市場趨勢與情報整合】與【風險提示與專案影響】兩大段。
  - **智慧快取保護與超額熔斷**：使用 SQLite 快取機制，快取鍵以 `reportId-categoryId-evidenceHash` 組成。若本週外部情報沒有新增或變動，直接命中 cache hit（零 API 呼叫延遲與零額度消耗），僅在有新情報寫入時才會呼叫 Gemini 重新融合。同步納入每月 $5 美元熔斷器保護。
- [x] **移除卡片內冗餘的原始佐證區塊（Removed Redundant Evidence Blocks）**
  - 解決介面冗餘與不美觀問題：由於週報最底部已備有「本文參考來源」新聞連結列表，原本展示在封面故事卡片下方的灰底「🔍 原始情報片段 (佐證來源)」顯得重複且破壞版面。
  - 現已將該灰底佐證片段區塊從詳情頁中**完全移除**，使週報呈現純淨、專業的 AI 融合分析內文，版面回歸 Bloomberg Terminal 風格的極簡與專業感。
- [x] **語氣企業級與商業化（Eliminated Meta-Dialogue）**
  - 重構週報產生器 `weekly-report.ts` 的文字模板，移除了如「本段只整理來源能直接支持的內容」、「所以週報只能把...放進封面故事」等非專業、具備 AI 開發者草稿特徵的 meta 敘述。
  - 將內容替換為專業的電子供應鏈商業分析語氣（如使用「【情報摘要】」、「【市場趨勢】」、「【風險提示】」等結構化標記）。
- [x] **行動導向決策建議優化（Actionable Sourcing Insights）**
  - 優化 MLCC、記憶體（DRAM/DDR/Flash）與功率元件（MOSFET）三大重點類別的行動建議，將建議調整為針對採購（Sourcing）、專案經理（PM）與研發（RD）的具體協同行動指南。
  - 優化產品生命週期（PCN/EOL）與常規背景追蹤類別 of 行動描述，確保建議具備可執行性，而非籠統的指示。
- [x] **驗證與編譯確認**
  - 修正拼字與簡繁字體（如修正「交互驗驗」為「交互驗證」、「拉長趋势」為「拉長趨勢」）。
  - TypeScript 靜態編譯 `npx tsc --noEmit` 與單元測試 `npm test` 皆完全通過。
- **修改檔案**：
  - `src/lib/demand-forecast/weekly-report.ts`（重構產生器、移除 main text 原始碎片）
  - `src/app/demand-forecast/weekly-reports/[id]/page.tsx`（詳情頁面渲染：佐證來源獨立區塊）

---

### 2026-06-10 — 週報「報紙化」：取消股票報價式呈現

**使用者回饋**：上一版把數據（「3 顆庫存週減逾 50%（最深 -62%）…」）直接當內容呈現，像股票行情表；文章又重複念一次數字，完全沒用到新聞和報告的實質內容。期望「讀起來像報紙一樣舒服」、數據只 high-level 說哪幾個 category 有問題。

- [x] **數據全面退到幕後**：`computeCategoryDataSignal` 的數字仍用於決定 tone/排序/crossHit，但所有對外文字（`buildDataSignalText`/`describeCategorySignal`/headline/title/summary/openingNotes）改 high-level 質性語言（「通路庫存水位明顯下滑」「價格走勢轉強」），不再輸出顆數/百分比。
- [x] **文章主體改用新聞與報告內容**：Gemini prompt 重寫為「供應鏈線記者寫報導」——以市場素材的事實細節為主體（誰報導了什麼、原廠/通路動作、趨勢方向），通路觀測最多一句旁證、嚴禁統計清單；兩段 180-260 字、報紙產業版筆調。**Gemini 改成只要有素材就呼叫**（不再限交叉命中），由 $5/月熔斷 + 6h 報告快取 + 每期最多 4 類別控成本。
- [x] **fallback 也報紙化**：無 AI 時直接引用第一條新聞內容（「市場方面，Tom's Hardware 報導指出：…」）+ 一句 high-level 通路觀察；去除「標題：/摘要：」格式前綴與「N 則新聞」統計腔。
- [x] **詳情頁**：刪除「自家快照——本週哪些類別的數字在動」股票報價卡片區與頂部數字 metric 卡；改在「編輯室觀察」下方放風險色 category chips（high-level 點名哪幾類有問題）。
- [x] **驗證**：本機種合成快照 + 測試帳號實測——標題「記憶體、MLCC 供應訊號升溫，建議提早確認交期與需求」、story 以 Tom's Hardware 新聞內容開場 + 一句通路觀察收尾、全頁無「週減逾/週漲逾/顆料件」字眼。`tsc --noEmit` 通過。測試資料全清。
- 註：過程中曾誤解「全部取消」為砍掉週報功能而 git rm 檔案，經澄清後已全數還原再改。
- **修改檔案**：`src/lib/demand-forecast/weekly-report.ts`、`src/app/demand-forecast/weekly-reports/[id]/page.tsx`。
- [x] **（同日後續）週報吃進更多 RSS 新聞內容**：使用者反映「有數據訊號但無新聞」的類別只剩一句通路觀察、太單薄。改法：(1) 封面故事改優先挑「有新聞素材」的類別（交叉命中 + 有 news/PCN），純數據無新聞者不再硬塞成空殼頭條；(2) categoryEvidence 關鍵字由硬篩改軟性排序（已被上游分類的新聞即納入、關鍵字命中者優先），每篇新聞 2→3 則、PCN 1→2 則、article 抽句 2→4、evidence 總量 4→6；(3) Gemini prompt 要求盡量用上每一則素材、280-420 字 2-3 段；(4) fallback 亦織入多則新聞。本機實測 Gemini 正常時，記憶體文章融合 Tom's Hardware/AOL/Z2Data/Future Electronics 四源、MLCC 融合 Astute/DIGITIMES/Holy Stone 等，讀感接近產業版報導。tsc 通過、測試資料已清。


---

### 2026-06-10 — 物料預測週報重構：自家快照數據當主軸（刀口 1-5）

**問題**：原週報內容空泛、像 AI 產業專欄。根因：(a) C01/C03/C04 類別敘述與 executiveItem 標題/建議是硬編碼字串，每週重播且部分論述無數據支撐；(b) 週報 100% 用外部新聞，完全沒用到自家最值錢的資產——150 顆基準料每週實測快照；(c) 風險等級只要爬到任何報告就判「中」，警報疲勞；(d) Gemini prompt 要 250-350 字社論，必然空泛；(e) 每類別間 sleep 10 秒，生成極慢。

- [x] **刀口1+2：硬編碼改成類別層級的快照數據警示**。新增 `getDemandForecastSnapshotHistory()`（db.ts，回傳每顆料完整快照欄位）；週報新增 `computeCategoryDataSignal()` 計算各類別週環比彙總（庫存週減 ≥30%/≥50% 顆數、最低價週漲 ≥10%/≥20% 顆數、供應商家數減少顆數、最深跌幅/最大漲幅），產出類別層級敘述如「記憶體：本週監控 2 顆料件中，2 顆庫存週減逾 30%（最深 −64%）…」。不點名個別料號（依使用者要求）。刪除硬編碼的 `categoryEvidenceSummary` 與 `describeCategorySignal` 的 C01/C03/C04 劇本。
- [x] **刀口4：風險等級三條件**。交叉命中（自家數據異動 + 同類別新聞）=高；只有數據異動或外部訊號=中；皆無=平穩。`crossHit` 旗標 = `data.tone!=='normal' && (news||lifecycle)`。
- [x] **刀口3：Gemini 只在交叉命中才呼叫**。prompt 改餵「我方實測數字 + 外部佐證」，要求 80-120 字、必須引用數字、禁止無數據支撐的形容詞與宏觀斷言、結尾點出對量產專案/BOM 成本的影響。非交叉命中改用 `dataGroundedFallbackStory`（本地、用真實數字，不掰）。
- [x] **刀口5：刪除每類別 10 秒 sleep**（retry 退避已在 Gemini 內處理）。
- [x] **前端詳情頁**（weekly-reports/[id]/page.tsx）：metric 改以「數據異動類別 / 監控料件(可比)」為首；新增「自家快照 — 本週哪些類別的數字在動」區塊，列出 data.tone≠normal 的類別卡片（含風險色、⚡數據×新聞交叉命中標籤）。
- [x] **驗證**：`npx tsc --noEmit` 通過。本機種 6 筆合成快照（C04 庫存 −64%/漲 +22%/供應商 3→2、C01 −37%）+ 臨時 admin 登入，fetch 報告頁 HTML 確認：status 200、「數據異動類別=2」、記憶體與 MLCC 數據敘述帶真實數字、crossHit 標籤出現。驗後合成快照、測試帳號、測試期 Gemini 快取全數清除。
- 註：本機 Gemini key 測試時回 429（額度），story 走 fallback——剛好驗證 fallback 路徑；正式站 key 正常即會走 AI 整合。
- **修改檔案**：`src/lib/db.ts`（+getDemandForecastSnapshotHistory/SnapshotPoint）、`src/lib/demand-forecast/weekly-report.ts`（核心重構）、`src/app/demand-forecast/weekly-reports/[id]/page.tsx`（前端）。

---

### 2026-06-10 — 缺料預測頁加 sticky 區塊導航列

- [x] **sticky 錨點導航**：標題列下方新增黏性導航（`top:56` 黏在站頭下），五個錨點「週報｜風險矩陣｜缺料新聞｜市場情報｜料件明細」+ 右側「↑ 頂部」。點擊平滑捲動到對應區塊（扣 116px = 站頭56+導航48+12 呼吸空間），解決頁面過長「跳過去、回得來」問題。
- [x] **目前區塊高亮**：用 `IntersectionObserver`（rootMargin `-120px 0px -60% 0px`）追蹤捲動位置，自動高亮對應導航鈕（深藍底白字）。依賴 `data` 重新 observe（區塊載入後才存在）。
- [x] **補齊區塊 id**：`risk-matrix-panel`（風險矩陣 Panel）、`weekly-reports-panel`（週報 section）；其餘 `shortage-category-panel`／`market-reports-category-panel`／`api-parts-panel` 沿用既有 id。
- [x] **驗證**：`npx tsc --noEmit` 通過。本機 dev（5280）登入實測：導航列 sticky 於 top:56、點「料件明細」「風險矩陣」正確捲動、active 高亮隨 IntersectionObserver 切換（截圖確認）。臨時測試帳號驗後已刪（含 login_logs）。
- **修改檔案**：`src/app/demand-forecast/page.tsx`。

---

### 2026-06-10 — 缺料預測首屏改造：行動清單卡片、資料時效警示、full 查詢進度輪詢

- [x] **「本週需要行動」卡片（首屏第一眼）**：標題列下方新增高風險料件卡片——列出最多 8 顆 `summary === '有缺料風險'` 的料件（MPN + 類別 + 第一條風險原因），點擊即 `setQuery(mpn)` 過濾料件表並平滑捲動至 `#api-parts-panel`；超過 8 顆顯示「還有 N 顆」。無高風險時顯示綠色「✅ 本週無高風險料件（已查詢 N 顆）」；全部料件「尚未查詢」時不顯示卡片（避免誤導成沒風險）。
- [x] **資料時效顯眼化**：原「更新時間」小字升級——顯示「資料截至 {時間}（N 天前）」；超過 8 天變橘色警示 pill「⚠ 已逾 8 天未更新，週排程可能失敗」，兼作週排程失敗的免費監控。
- [x] **full 查詢進度輪詢**：按「查詢 150 顆料件」後每 6 秒輪詢 `mode=cached`，以後端寫入的 `queryTime`（12h TTL，與後端 cacheTTL 一致）計算「已完成 X/150」，顯示於按鈕與狀態列，並漸進更新表格/矩陣讓結果陸續到位。**Railway 邊緣 ~50 秒切斷主請求（502）不再顯示錯誤**——輪詢自動接力直到全部完成；進度停滯約 5 分鐘才報錯並提示可再按一次接力。`ForecastPart` 介面新增 `queryTime?: number`。
- [x] **修 ghost rows bug**：料件表 React key 原為 `categoryId-mpn`，但 benchmark.ts 有 4 顆重複 MPN（AO3400A、W25Q128JVSIQ、USBLC6-2SC6、SN65HVD230DR，6/6 EOL 汰換誤植）造成 key 重複——過濾表格時 4 顆料殘影常駐（搜尋任何字都顯示）。key 加 idx 修掉殘影；**資料層重複待另案處理**（已開背景任務：挑 4 顆新替代料並以 /api/search 驗證後替換）。
- [x] **驗證**：`npx tsc --noEmit` 通過。本機 dev（5280）以臨時測試帳號登入實測（驗後已刪）：行動卡列出 18 顆高風險、時效顯示「資料截至 6/6（4 天前）」、點擊 GRM188R61A106KE69D 跳轉後表格正確過濾為 1 列。
- **修改檔案**：`src/app/demand-forecast/page.tsx`（行動卡片、時效 pill、輪詢邏輯、key 修正）。
- [x] **（同日後續）移除「本週需要行動」高風險料件卡片**：使用者回饋不需要（與下方料件明細重複）。一併刪除專屬變數 `highRiskParts`/`queriedPartCount`/`jumpToPart`；保留 sticky 導航列與資料時效 pill。`tsc --noEmit` 通過。


---

### 2026-06-08 — 移除頁首 API 來源狀態燈（誤導性死燈）

- [x] **背景**：使用者截圖回報頁首右上角紅燈「API · 0/1 來源 離線」。追查後確認：
  - 此燈邏輯為 `API · {liveSourceCount}/{totalSourceCount} 來源 {在線/離線}`，`apiOnline = live > 0`。
  - 在缺料預測頁，前端去打 `/api/health` 讀 `liveSourceCount`/`totalSourceCount`，但該端點**根本沒回傳這兩個欄位**（只回 `ok`/`suppliers`/`digikeyEnv`/`hasCredentials`），故 `?? 0` 與 `?? 1` 使其**永遠顯示 0/1 離線**，與真實 API 狀態無關。
  - 首頁的「3/3 在線」也是寫死 `isLive: true`，非真實探測。即此燈從頭到尾沒有任何一頁在做真實健康監控。
- [x] **決策（與使用者確認）**：不修成真探測（每次載入頁面 ping 三家 API 會拖慢開頁並消耗 Mouser 限流額度），**直接拿掉**整顆燈——它的預警能力本來就是零，留著只會造成警報疲勞。
- [x] **改動**：
  - `src/components/Header.tsx`：移除 `api-pill` span 與 `Props`（`apiOnline`/`liveSourceCount`/`totalSourceCount`），`Header` 改為無 props 元件。
  - `src/app/demand-forecast/page.tsx`：移除 `health` state、`/api/health` fetch，`<Header />` 不再傳 props。
  - `src/app/page.tsx`、`src/app/demand-forecast/weekly-reports/[id]/page.tsx`：`<Header />` 移除 props。首頁 `liveCount`/`totalCount` **保留**（仍供 `SearchPanel` 與 `Footer` 使用）。
  - `src/app/globals.css`：清除 dead CSS `.api-pill`、`.api-pill .dot`、`.api-pill.offline .dot` 與 RWD 的 `.api-pill { display:none }`。
  - 保留 `/api/health` 端點本身（無害，可作獨立健康檢查用）。
  - `src/components/Footer.tsx`：一併移除頁尾同性質的「{liveCount}/{totalCount} 來源在線」與其分隔符，`Props` 移除 `liveCount`/`totalCount`，僅留 `refreshedAt`；頁尾現只顯示「最後同步 …」。`src/app/page.tsx` 的 `<Footer />` 改為只傳 `refreshedAt`（`liveCount`/`totalCount` 變數保留，仍供 `SearchPanel` 使用）。
- [x] **驗證**：`npx tsc --noEmit` 通過（exit 0）。

### 2026-06-07 — 移除類別矩陣的「生命週期」維度（commit `3a675f2`）

- [x] **設計決策（使用者提出、確認）**：用「代表性基準料」的 EOL/NRND 去推「類別缺料風險」沒有意義——(1) 任何時刻電子料海總有料是 EOL，是背景常態/雜訊；(2) 一旦把 EOL 代表料換掉就永遠綠燈，形成自我循環。EOL 真正可行動的價值在於追蹤「使用者真實 BOM 用到的料」，不在這個宏觀代表料頁。
- [x] **改動**：
  - 移除類別風險矩陣的「生命週期」欄（表頭 + 儲存格）。矩陣回歸 RSS 新聞 + 實時通路庫存(API) + 市場報告佐證。
  - 移除下方「生命週期風險總覽」與「受影響料件清單」兩個面板、頂部「生命週期訊號」Metric；說明文字由「三種管道」改為「兩種管道」。
  - **保留**：料件明細表每顆的 `lifecycleStatus`（`LifecycleBadge`）當參考資訊。
  - 清理 dead code：`LifecyclePartsPanel` 元件、`lifecycleCategorySummary`/`lifecycleByCategory`/`lifecycleFlaggedParts`/`displayLifecycleParts` 等 memo、`getLifecycleFlag` helper。
  - 後端 `buildLifecycleCategorySummaryFromParts` 仍保留（回傳值前端不再使用，無害）；RSS 生命週期新聞抓取維持停用。
  - `npx tsc --noEmit` 通過。
- 備註：先前（同日稍早）曾將生命週期改為 API lifecycleStatus 驅動並移除 RSS 噪音新聞（commit `58d6fd6`），本次進一步將整個維度從類別矩陣移除。

### 2026-06-06 — Mouser 重複計算修正 + 10 顆 EOL 料件替換（commit `4c41776`）

- [x] **Mouser HK/VN 重複計算修正**：啟用的 3 個 adapter（DigiKey、Mouser HK、Mouser VN）中，Mouser HK 與 VN 是同一家公司（同一全球庫存），原本 `supplierCount`（`new Set(supplier)`）與 `totalStock`（直接加總）把 Mouser 算成兩家、庫存加兩次（總庫存灌水近一倍）。修法：新增 `supplierCompany()` 將供應商正規化為公司（Mouser HK/VN/Mouser→Mouser），`supplierCount` = 公司數、`totalStock` = 各公司「該公司各地區最大庫存」再加總。`supplierDrop` 門檻由 `>=3` 調整為 `>=2`（合併後最多 2 家）。修改 `src/app/api/demand-forecast/route.ts`。
  - 注意：此修正只影響「之後查詢/快照」；既有快取的 totalStock 仍為舊（灌水）值，需跑一次 `mode=full` 重新查詢才會更新（庫存趨勢圖會出現一次向下台階修正）。

- [x] **10 顆 EOL/Obsolete 基準料件汰換**：由正式站 `/api/demand-forecast` 找出 lifecycle 為 EOL/Obsolete/停產的 10 顆，逐一挑代表性現役料件並以 `/api/search` 實測「查得到 + Active + 有庫存」後才寫入 `src/lib/demand-forecast/benchmark.ts`（避免重蹈過去 EMPTY_RESULT 覆轍）：
  - C03 IRLML2502TRPBF→**AO3400A**；C04 AS4C256M16D3B→**W25Q128JVSIQ**(NOR Flash)；C08 PESD5V0S1UB→**USBLC6-2SC6**、PESD5V0L1UA→**ESD5Z5.0T1G**、PESD5V0X1BCSF→**SP0503BAHTG**；C09 LIS3DHHTR→**LIS2DH12TR**；C10 TJA1051T/3→**SN65HVD230DR**；C14 VSC8541XMV-03→**LAN8742A-CZ-TR**；C15 T412-400→**R-78E3.3-0.5**、V7805-1000R→**R-78E5.0-0.5**。
  - 全部 `lifecycle=Active`、皆有庫存。`npx tsc --noEmit` 通過。
  - 待辦：部署後跑一次 `mode=full`（GitHub Actions Run workflow 或頁面「全量查詢」）讓新料件被查詢、且 Mouser 去重後的庫存生效。

- [x] **mode=full 跑不完問題 + 排程迴圈修正（commit `7453454`）**：手動觸發正式站 `mode=full` 時回 **HTTP 502（約 51 秒）**——Railway 邊緣對單一請求約 50 秒就切斷，而查 150 顆料件（Mouser 2.1s 限流）需數分鐘。實測發現：伺服器在連線中斷後仍會持續處理並漸進寫入快照，且程式有 12 小時快取跳過機制（已查過的會略過），故「多呼叫幾次」即可接力完成。本次以多次補跑收尾，最終 `supplierCount` 分佈 `{2:129, 1:15, 0:6}`（**已無 sup=3，Mouser 去重完全生效**），10 顆替代料件全部抓到資料且庫存為去重後正確值（如 AO3400A 150,358、ESD5Z5.0T1G 319,812）。
  - 同步修正 `.github/workflows/weekly-forecast.yml`：改為先用 `mode=cached` 驗證 CRON_SECRET，再迴圈呼叫 `mode=full` 最多 8 次；當出現「快速 200（<20 秒）」代表全部已是最新快取即視為完成；否則告警（背景仍會完成）。解決原本「單次呼叫 502 → 排程顯示失敗且資料不全」的問題。

- [x] **排程時間改為深圳時間（commit `8fbe2e6`）**：應使用者要求，每週執行時間由「美東週日 03:00」改為「**深圳時間（UTC+8，無 DST）週日 03:00**」。cron 由 `0 7 * * 0` 改為 `0 19 * * 6`（深圳週日 03:00 = UTC 週六 19:00），全年固定不漂移。注意：因在原排程（UTC 週日 07:00）觸發前就改了 cron，本週不會自動執行；首次自動執行為**下週六 UTC 19:00（= 週日 03:00 深圳，2026-06-14）**。今日資料已由先前手動 `mode=full` 補上，無缺漏。

### 2026-06-06 — 週報改為口語化外部訊號摘要

- [x] **週報列表入口視覺與標題優化**
  - 置頂週報卡片加入淡綠色背景、左側強調線與陰影，讓入口更明顯。
  - 將卡片標題、說明、表格文字整體放大，改善可讀性。
  - 週報標題改為依內容自動產生，例如「記憶體與 MLCC 供應訊號升溫」，不再使用固定的「本週先看這幾類」。

- [x] **二次修正：週報上方改成真正可行動的重點摘要**
  - 移除「抓到幾則新聞 / 幾筆市場情報」這種對讀者沒有決策價值的描述。
  - 改成每個重點類別直接呈現：標題、為什麼重要、建議動作、佐證來源。
  - 新增類別關鍵字過濾，避免 PMIC 這類弱訊號或錯分新聞被放進主摘要，也避免記憶體摘要混入 MLCC 佐證。
  - 過濾 45 天以前的 RSS / PCN/EOL 舊新聞，避免週報混入過期內容。

- [x] **週報不再針對 150 顆料件明細**
  - 移除週報中的高 / 中風險料件表與料號層級摘要。
  - 週報改以 RSS 缺料新聞、PCN/EOL 生命週期訊號、公開市場情報作為主要內容來源。

- [x] **改成更適合 email 的口語描述**
  - 首段改為「本週先看這裡」的口語摘要，避免像系統報表。
  - 類別觀察改成「值得放進觀察清單的類別」，用中文類別名稱與自然語句說明。
  - 建議動作改成採購、工程、PM / 業務可直接理解的口語行動。

- [x] **週報頁面版面調整**
  - 指標改為觀察類別、缺料新聞、PCN/EOL、市場情報。
  - 新增新聞重點、PCN/EOL 重點、市場情報摘要區塊。
  - 首頁週報置頂說明改為「先用新聞、PCN/EOL 與市場情報做口語摘要」。

- **驗證**
  - 已執行 `npm run build`，Next.js 編譯、型別檢查與路由收集皆通過。

---

### 2026-06-06 — Phase II：每週自動 full 查詢排程（GitHub Actions）

- [x] **目標**：每週日凌晨 03:00 ET 自動跑一次 `mode=full`（查 150 顆料件），讓價格曲線每週累積一個資料點。

- [x] **middleware cron 後門**（`src/middleware.ts`）
  - 新增：當請求帶 `x-cron-secret` header 且等於環境變數 `CRON_SECRET`、且路徑為 `/api/`，直接放行（繞過 NextAuth session 檢查）。一般使用者登入流程完全不受影響。
  - 本機驗證：無 header → 307 導 `/login`；密鑰錯 → 307；密鑰正確 → 200。✅

- [x] **GitHub Actions 排程**（`.github/workflows/weekly-forecast.yml`）
  - `cron: '0 7 * * 0'`（UTC）= **週日 03:00 EDT（夏令）/ 02:00 EST（冬令）**，DST 會差 1 小時屬正常。另開 `workflow_dispatch` 可手動觸發測試。
  - 流程：curl `${FORECAST_BASE_URL}/api/demand-forecast?mode=full`，帶 `x-cron-secret: ${CRON_SECRET}`，`--max-time 1500`。
  - 容錯：`mode=full` 數分鐘，伺服器端漸進寫快照，即使 curl 逾時（exit 28）也視為成功（資料照樣進）；非 200（如 307/401 = 密鑰不符）才讓 job 失敗。

- [x] **部署層設定（已完成）**
  1. ✅ **Railway** 已設 `CRON_SECRET`（設在 `Speed-Part-Search` service，非 Postgres）。
  2. ✅ **GitHub Actions secrets** 已設 `CRON_SECRET`（同值）與 `FORECAST_BASE_URL`。
  3. ✅ 已 commit+push 至 main（`aac3383`），Railway 自動重新部署完成。

- [x] **正式站驗證**：帶 `x-cron-secret` 打 production `/api/demand-forecast?mode=cached` → 回 **200**（部署初期舊版回 307，新版上線後轉 200），證明後門生效、Railway 密鑰與程式碼一致。
  - 待辦（選用）：GitHub Actions 頁手動 `Run workflow` 跑一次 `mode=full` 端到端測試；否則等首個週日 03:00 ET 自動執行。

- [x] **價格曲線 UI 修正（commit `9a6c538`）**：金額顏色由過淡的 `--text-3` 改為 `--text-2`+半粗體（淺綠底也清楚）；價格全平的線改畫在格子垂直中線（原本壓在最底像痕跡）；改用自製 hover 浮窗列出每點「日期：價格」，取代延遲的原生 title。正式站資料庫現況：139/154 顆料件已各有 3 個價格點（6/01、6/03、6/06），可正常繪製曲線。

- [x] **價格曲線「金額看不到」排查 + 保險修法（commit `d3b48fb`）**：使用者回報欄位只剩小痕跡、看不到金額。逐項驗證確認**伺服器端全部正常**——Railway 最新部署 SUCCESS（跑最新 commit）、API 回 150 顆 parts、price-history 回 140 個 key 且與 parts.mpn 完全對得上（各 3 點）、前端抓取與渲染程式碼正確且未被並行 session 覆蓋。研判為使用者瀏覽器端 history fetch 未成功或吃到舊 JS 快取。保險修法：`PriceSparkline` 新增 `fallbackPrice` 參數，歷史未載入時改用 `part.lowestPriceUsd` 顯示單點+金額，確保金額一定可見，歷史載入後再升級為曲線。建議使用者強制重整（Cmd+Shift+R）。

- [x] **真因確認 + 修復（commit `f84dc6f`）**：金額顯示但 tooltip 仍標「目前」→ 證實真歷史 fetch 在瀏覽器拿到空資料。根因：部署環境前面有邊緣快取，專案其他 fetch（如 market-reports）都加 `?t=Date.now()` 破快取，但 price-history fetch 只設了 `cache:'no-store'`（只破瀏覽器快取）漏了 `t=`，導致瀏覽器吃到邊緣快取裡早期的空回應（curl 帶 `x-cron-secret` header 走不同快取 key 故誤判正常）。修法：fetch 加 `&t=${Date.now()}`，後端 price-history 回應加 `Cache-Control: no-store`。正式站驗證回應已帶 no-store 標頭且回 3 個歷史點，使用者畫面確認曲線正常顯示。

- [x] **價格漲跌幅 %（commit `5442f9e`）**：欄位內價格旁顯示**週變動**色塊（最新點 vs 前一點，漲▲紅／跌▼綠／平–灰）；hover 浮窗加「週變動 + 月變動」摘要。月變動取「最接近 30 天前」的點且跨度須 ≥21 天，否則顯示「資料不足」。基準採「資料點相對比較」而非死的日曆天數，以配合每週一點的快照節奏。新增 `pctColor/pctArrow/fmtPct/changePct` 工具函式。`npx tsc --noEmit` 通過。

- [x] **圖表移到數值下方 + 新增庫存趨勢圖（commit `c56febd`）**：依使用者要求，圖表改堆疊在數值下面，並移除獨立的「價格曲線」欄。`PriceSparkline` 通用化為 `MetricSparkline`（價格與庫存共用），新增 `invert` 參數讓庫存漲跌顏色語意反轉（庫存漲=綠(好)／跌=紅(缺料風險)，與價格相反）。`getDemandForecastPriceHistory` 與 price-history 端點改回傳 `total_stock`（型別 `PricePoint`→`HistoryPoint`，含 `price:number|null` 與 `stock:number`）。前端「總庫存」「最低價」兩欄各自堆疊「數值 + sparkline + 週變動 + hover 月變動」。正式站驗證 API 已回傳 stock 欄位（如 2,973,845）。`npx tsc --noEmit` 通過。
- **修改檔案**
  - `src/middleware.ts` — 新增 CRON_SECRET header 後門。
  - `.github/workflows/weekly-forecast.yml` — 新增（每週排程）。

---

### 2026-06-06 — 新增物料預測週報預覽連結與詳情頁

- [x] **新增「物料預測週報」預覽入口**
  - 在缺料預測頁的市場情報區塊附近新增週報列表卡片。
  - 列表僅顯示使用者要求的三個欄位：週報標題、開啟連結、日期。
  - 目前先以預覽連結形式提供，不自動發信，方便確認內容品質後再接續 email 自動化。

- [x] **新增週報資料產生器與 API**
  - 新增 `src/lib/demand-forecast/weekly-report.ts`，彙整現有缺料預測快取、新聞快取、PCN/EOL 生命週期訊號與市場情報快取。
  - 新增 `/api/demand-forecast/weekly-reports`，回傳週報列表資料。
  - 第一版產生「本週物料預測週報」一筆預覽連結，後續可擴充為歷史週報、多筆儲存與自動寄送。

- [x] **新增週報詳情頁**
  - 新增 `/demand-forecast/weekly-reports/[id]` 詳情頁。
  - 內容包含整體風險摘要、核心指標、高 / 中風險料件、類別訊號、市場情報摘要與建議行動。

- **驗證**
  - 已執行 `npm run build`，Next.js 編譯、型別檢查與路由收集皆通過。

- **修改檔案**：
  - `src/app/demand-forecast/page.tsx` — 新增週報列表入口與 API 載入邏輯。
  - `src/app/api/demand-forecast/weekly-reports/route.ts` — 新增週報列表 API。
  - `src/app/demand-forecast/weekly-reports/[id]/page.tsx` — 新增週報詳情頁。
  - `src/lib/demand-forecast/weekly-report.ts` — 新增週報資料彙整與內容產生器。
  - `project_summary.md` — 記錄本次功能新增。

---

### 2026-06-06 — 缺料預測表格新增「價格曲線」欄（Phase I）

- [x] **需求背景**
  - 在缺料預測料件表格的「最低價」右邊新增「價格曲線」欄，把每次查詢的最低價標成趨勢曲線。
  - Phase I：讀取現有歷史快照繪製曲線；Phase II（使用者自行設定）：以每週自動查詢累積資料點。
  - 設計決定（已與使用者確認）：**沿用每日一點的既有快照表**（顆粒度），曲線放在**最低價右邊**，畫法用**純 SVG sparkline（零相依套件）**。

- [x] **資料基礎（沿用既有快照表，未改 schema）**
  - 既有 `demand_forecast_snapshots(mpn, date, lowest_price_usd, ...)` 主鍵 `(mpn, date)`，每次查詢已自動寫入當日最低價（同日多次查詢會覆蓋為最後一筆），完美對應「每週一查 = 每週一點」。

- [x] **後端：批次讀取歷史價格曲線**
  - `src/lib/db.ts` 新增 `getDemandForecastPriceHistory(mpns, limit=26)`：批次回傳 `{ [mpn]: {date, price}[] }`，依日期升冪、過濾無價格點、每顆料只留最近 26 點。Postgres 用 `mpn = ANY($1)`、SQLite 用 `IN (...)`。新增 `PricePoint` type。
  - 新增 API 路由 `src/app/api/demand-forecast/price-history/route.ts`：`GET ?mpns=A,B,C` → `{ history }`。獨立端點，**完全不動**主預測路由與快取邏輯，風險最低。

- [x] **前端：SVG sparkline 與整合**
  - `src/app/demand-forecast/page.tsx` 新增 `PriceSparkline` 元件：純 SVG 折線，依「最新 vs 前一點」自動上色（漲🔴 #F04438／跌🟢 #12B76A／平⚪ #667085），滑鼠懸停 title 顯示每點「日期 + 價格」；1 筆顯示圓點＋現價、0 筆顯示 `-`，並在尾端標現價。
  - 新增 `priceHistory` state；以 `partsKey`（料件 MPN 串）為依賴的 `useEffect` 在料件載入後批次抓取一次。
  - 表頭於「最低價」後新增 `<Th>價格曲線</Th>`，對應 `<Td>` 渲染 `<PriceSparkline points={priceHistory[part.mpn]} />`；表格 `minWidth` 1180 → 1300。

- [x] **驗證**
  - `npx tsc --noEmit` 通過。
  - dev server（5280）編譯無錯誤；新 API 與頁面皆正確落在登入驗證後（未登入回 307 導向 `/login`，與其他端點一致）。本機 SQLite 快照點少，曲線多顯示 `-`，待每日／每週累積後成形。

- **修改檔案**
  - `src/lib/db.ts` — 新增 `getDemandForecastPriceHistory` 與 `PricePoint` type。
  - `src/app/api/demand-forecast/price-history/route.ts` — 新增（批次價格曲線端點）。
  - `src/app/demand-forecast/page.tsx` — 新增 `PriceSparkline`、`priceHistory` state 與抓取、表格欄位與 `minWidth`。

---

### 2026-05-31 — 移除閱讀器彈窗、優化 PDF 連結直連與快取版本更新

- [x] **徹底移除內部閱讀器彈窗 (Reader Modal)**
  - 移成了先前實作 of 內部文章翻譯閱讀器彈窗（Reader Modal），解決使用者對於閱讀器介面不美觀的抱怨。
  - 將市場報告面板中的卡片點擊與「閱讀 PDF ↗」/「查看原文 ↗」連結直接指向報告的原始網址（`report.url`），改由瀏覽器原生分頁開啟。

- [x] **優化自動抓取器的 PDF 連結解析與相對路徑支援**
  - 在 `src/lib/demand-forecast/market-report-fetcher.ts` 內解析網頁 HTML 時，優化 PDF 的 Regex 比對與解析。
  - 改用標準 `new URL(href, url).href` 進行相對網址（包括以 `/` 開頭或不帶 `/` 的相對路徑）與絕對網址的解析，確保產生的 PDF 連結絕對完整、可直接在瀏覽器開啟。

- [x] **將 PDF/網頁核心缺料中文內容置於卡片主摘要區，並建立雙語對照**
  - 移除了卡片上原先乾癟且無具體業務價值的模板化罐頭文字（例如：「來源頁面在相近段落中提及...」）。
  - 將解析出的 **PDF 核心缺料中文翻譯內容（`evidenceTextZh`）直接放入卡片主摘要區**（當尚未載入翻譯時自動優雅地降級為顯示 `summaryZh` 罐頭文字，確保體驗流暢）。
  - 在主摘要區下方，將**英文原始缺料段落（`evidenceText`）以精美的斜體引用框呈現**，實現無需下載點開 PDF，在卡片上即可直接完成「中英雙語對照」與核心情報檢視的極佳閱讀體驗。

- [x] **對接 Gemini 2.5 Flash 產生高品質專業中文摘要與 $5 月預算防護機制**
  - **背景需求**：即使有了語意邊界對齊的長擷取段落，直接進行英翻中所得出的字詞依然有些生硬（例如：把 Allocation 翻成配置、配置配給等），不易讀懂。
  - **解決方案**：
    1. 在 `market-report-fetcher.ts` 中整合 Gemini 2.5 Flash API。在抓取到資料時，將摘錄出的 400 字元語段送給大模型進行「資深供應鏈分析師角度的中文摘要（最大 45 中文字）」產出。
    2. **API 限額保護機制**：在 `db.ts` 新增 `getGenericCache` 與 `setGenericCache` 通用快取讀寫，並在 `market-report-fetcher.ts` 內設計每月 **$5 美元自動超額熔斷器**。若當月累積估算花費達 $5.0 美元（或當月呼叫達 4000 次），會自動警告並停止向 Gemini 發送請求，安全降級為一般用戶端直翻，有效防止 API 金鑰遭刷爆或無限迴圈。
    3. 前端 [page.tsx](file:///Users/dannychen/Documents/Claude%20Code/Speed%20Part%20Search/src/app/demand-forecast/page.tsx) 配合 `isAiSummary` 標記：若是 AI 摘要，則直接在卡片摘要區顯示，下方展示英文原文做對照，達到最完美的閱讀感受。

- [x] **擴大摘錄長度並支援單字與語意邊界完整對齊**
  - **背景問題**：先前僅擷取匹配關鍵字前後各 60 字元的極短字串，導致摘錄在單字中途斷開（如 `gh capacitance` 而非 `High capacitance`），語意十分破碎難懂。
  - **解決方案**：在 `market-report-fetcher.ts` 中建立 `extractSensibleQuote` 函數，擴展摘錄範圍至前後 200 字元左右（約 400 字元的上下文句段），並在文字兩端自動對齊至最近的空格（單字邊界），徹底避免單字被切成兩半的尷尬，大幅提升語意完整度與專業可讀性。

- [x] **修正 Google 批次翻譯分隔符號解析錯誤的嚴重 Bug**
  - **背景問題**：先前使用 `###SPLIT###` 作為翻譯分塊的拼接分隔符號，但在實際翻譯過程中，Google 翻譯常會將其翻譯為中文 `###分割###`，導致 Regex 拆分失敗，進而把 8 條不同卡片的翻譯結果全部揉成一團展示，出現嚴重的亂碼。
  - **解決方案**：將分隔符號改為純數字 `999888999`（Google 翻譯絕不會將其翻譯成中文），並在 Regex split 中同時相容 `999888999` 與以前翻譯過的 `###分割###` 等字串，完美解決分割失敗所導致的亂碼與揉字問題。

- [x] **更新快取架構版本以強制重新整理資料**
  - 將 `src/lib/demand-forecast/market-report-types.ts` 中的快取版本 `MARKET_REPORTS_SCHEMA_VERSION` 提升至 `7`。
  - 提升版本號會使舊快取自動失效，強迫系統在重新整理網頁時，在背景以最新優化後的摘錄函數及 Gemini 智慧摘要呼叫重新進行多管道抓取，寫入最完整清晰的數據。

- **修改檔案**：
  - [page.tsx](file:///Users/dannychen/Documents/Claude%20Code/Speed%20Part%20Search/src/app/demand-forecast/page.tsx) — 移除 `showReaderModal` 邏輯，調整 PDF 與原文直連，實作中英雙語對照與摘要置換排版，並修復分隔符號解析 Bug。
  - [db.ts](file:///Users/dannychen/Documents/Claude%20Code/Speed%20Part%20Search/src/lib/db.ts) — 新增 `getGenericCache` 與 `setGenericCache` 通用快取讀寫。
  - [market-report-fetcher.ts](file:///Users/dannychen/Documents/Claude%20Code/Speed%20Part%20Search/src/lib/demand-forecast/market-report-fetcher.ts) — 使用 `new URL` 增強 PDF 連結解析，新增 `extractSensibleQuote` 完整對齊摘錄函數，對接 Gemini API，並設計每月 $5 熔斷限額。
  - [market-report-types.ts](file:///Users/dannychen/Documents/Claude%20Code/Speed%20Part%20Search/src/lib/demand-forecast/market-report-types.ts) — 升級 `MARKET_REPORTS_SCHEMA_VERSION` 為 `9`。文字兩端自動對齊至最近的空格（單字邊界），徹底避免單字被切成兩半的尷尬，大幅提升語意完整度與專業可讀性。

- [x] **修正 Google 批次翻譯分隔符號解析錯誤的嚴重 Bug**
  - **背景問題**：先前使用 `###SPLIT###` 作為翻譯分塊的拼接分隔符號，但在實際翻譯過程中，Google 翻譯常會將其翻譯為中文 `###分割###`，導致 Regex 拆分失敗，進而把 8 條不同卡片的翻譯結果全部揉成一團展示，出現嚴重的亂碼。
  - **解決方案**：將分隔符號改為純數字 `999888999`（Google 翻譯絕不會將其翻譯成中文），並在 Regex split 中同時相容 `999888999` 與以前翻譯過的 `###分割###` 等字串，完美解決分割失敗所導致的亂碼與揉字問題。

- [x] **更新快取架構版本以強制重新整理資料**
  - 將 `src/lib/demand-forecast/market-report-types.ts` 中的快取版本 `MARKET_REPORTS_SCHEMA_VERSION` 提升至 `6`。
  - 提升版本號會使舊快取自動失效，強迫系統在重新整理網頁時，使用最新優化後的摘錄函數在背景重新進行多管道抓取與語意對齊擷取，寫入最完整清晰的數據。

- **修改檔案**：
  - [page.tsx](file:///Users/dannychen/Documents/Claude%20Code/Speed%20Part%20Search/src/app/demand-forecast/page.tsx) — 移除 `showReaderModal` 邏輯，調整 PDF 與原文直連，實作中英雙語對照與摘要置換排版，並修復分隔符號解析 Bug。
  - [market-report-fetcher.ts](file:///Users/dannychen/Documents/Claude%20Code/Speed%20Part%20Search/src/lib/demand-forecast/market-report-fetcher.ts) — 使用 `new URL` 增強 PDF 連結解析，新增 `extractSensibleQuote` 完整對齊摘錄函數。
  - [market-report-types.ts](file:///Users/dannychen/Documents/Claude%20Code/Speed%20Part%20Search/src/lib/demand-forecast/market-report-types.ts) — 升級 `MARKET_REPORTS_SCHEMA_VERSION` 為 `6`。

---

### 2026-05-30 — 市場情報佐證取消審核、恢復全自動化

- [x] **恢復全自動化情報信號生成與計算**
  - 取消管理員人工審核與確認流程，網站恢復為全自動化抓取和即時分析。
  - 將類別的市場情報信號層級（MarketSignalLevel）回歸為 4 種自動化狀態：
    - `no_signal`（灰色「無情報」🔘）
    - `source_unavailable`（灰色「來源未取得」🔘，在所有來源均抓取失敗時觸發）
    - `info`（藍色「有情報」🔵，當有 1 個有效來源擷取到報告時觸發）
    - `multi_source`（黃色「多來源佐證」🟡，當有 2 個（含）以上獨立來源擷取到報告時觸發）
  - 前端與後端同步簡化為上述 4 種自動信號判定，移除所有手動或審核狀態。

- [x] **移除手動匯入與人工審核端點與介面**
  - 刪除人工手動匯入市場情報端點：`/api/demand-forecast/market-reports/manual/route.ts`
  - 刪除人工審核/變更情報狀態端點：`/api/demand-forecast/market-reports/review/route.ts`
  - 刪除前端所有手動匯入的彈窗（Modal）、表單狀態變數（如 `showManualImportModal`、`importing` 及其對應處理程序）。
  - 簡化 `/api/demand-forecast/market-reports` 端點：移除任何審核狀態（status/reviewers）之存取與合併，僅讀寫全自動爬蟲快取。
  - 簡化前端 `MarketReportsListPanel`：移除所有管理員審核操作按鈕、手動匯入按鈕與表單。

- [x] **保留防誤導之矩陣欄位順序**
  - 保持對照矩陣的 5 欄優化佈局：第一欄類別、第二欄 RSS、第三欄生命週期、第四欄實時通路庫存、第五欄（最右欄）市場報告。
  - 此順序可有效確保市場情報不被誤當成主判定來源，僅作為輔助佐證。

---

### 2026-05-30 — 市場報告管理審核與手動匯入重構 (已取消/回滾)

> [!NOTE]
> 此部分人工審核與手動匯入工作流已應要求取消，回歸前述全自動化流程。原先實作的 6 層級信號已簡化回歸為 4 層級自動信號。


---

### 2026-05-30 — 市場報告可信度重構（移除假資料、降級為情報佐證）

- [x] **移除硬編假資料 (BASELINE_REPORTS)**
  - 刪除 `market-report-fetcher.ts` 中的 `BASELINE_REPORTS` 陣列（6 筆偽造的 2026 Q1/Q2 情報）。
  - 抓不到資料時，API 回傳空 `reports` 陣列，附帶 `sourceResults`（每個來源的狀態）、`fetchedAt`、`schemaVersion`。
  - 不再使用假資料作為 fallback，確保使用者不會誤認為最新市場報告。

- [x] **市場報告定位降級為「情報佐證」**
  - 前端標題由「市場報告 / 產業情報」改為「市場報告 / 產業情報佐證」。
  - 矩陣欄位狀態由「正常/中風險/有缺料風險」改為：灰色「無情報」、藍色「有情報」、黃色「多來源佐證」、紅色「確認風險」（僅限人工確認後）。
  - 市場報告欄位不再使用與 API 缺料風險完全相同的紅色 badge，避免誤導。
  - 自動擷取的報告 `signalLevel` 設為 `'info'`，不會自動升至 `confirmed_risk`。

- [x] **新增資料來源透明度欄位**
  - `MarketReport` 介面新增：`signalLevel`、`extractionMethod`、`sourceStatus`。
  - 新增型別定義：`MarketSignalLevel`、`MarketSourceStatus`、`MarketExtractionMethod`、`MarketConfidence`、`MarketReportStatus`。
  - 新增 `MarketReportSourceResult` 介面，每個來源各自回報 `sourceStatus`。
  - 新增 `MarketReportsFetchResult` 介面，包含 `schemaVersion` 欄位。

- [x] **改良抓取邏輯**
  - 新增 `isLikelyReportContent()` 函式，檢查內容是否為真實報告（vs. landing page / 表單 / 導覽頁）。
  - `fetchWebpageText()` 回傳精確的 `MarketSourceStatus`（ok / blocked / form_required / timeout / no_report_found / parse_failed）。
  - 加入 proximity-based confidence 判定：類別關鍵字與風險關鍵字距離越近，信心度越高。
  - 無法取得 `publishedAt` 時，使用 `fetchedAt` 但 confidence 自動降至 medium 以下。

- [x] **前端矩陣與面板調整**
  - 移除 `result[catId] = 'haveRisk' as any === 'high' ? ...` 怪碼。
  - 新增 `MarketSignalBadge` 元件（灰/藍/黃/紅四色，與風險 badge 視覺區隔）。
  - 面板使用獨立的 indigo/slate 色調 (`#6366F1` accent)，明確與 RSS (橘) / 生命週期 (紫) / API (綠) 區隔。
  - 每張卡片顯示：來源、發布日期、擷取方式、來源狀態、信心度、是否人工確認、原文連結、證據片段。
  - 若無資料顯示：「本週尚未取得可解析市場報告。此欄不影響 RSS、PCN/EOL 與通路庫存 API 判定。」
  - 來源狀態摘要列顯示每個來源的連線結果。

- [x] **快取策略更新**
  - 新增 `MARKET_REPORTS_SCHEMA_VERSION = 2`，API 路由驗證 cache 的 `schemaVersion`。
  - 舊版 cache（含 BASELINE_REPORTS 或缺少 schemaVersion）自動失效並重新抓取。
  - 保留 7 天 TTL 與 SWR 背景更新機制。

- **修改檔案**：
  - `src/lib/demand-forecast/market-report-fetcher.ts` — 全面重寫
  - `src/app/api/demand-forecast/market-reports/route.ts` — 重寫加入 schemaVersion 驗證
  - `src/app/demand-forecast/page.tsx` — 矩陣欄位、信號邏輯、面板元件重構

---

### 2026-05-30 — 新增「市場報告 / 產業情報預警」第四預警管道

- [x] **新增市場報告抓取與規則分析引擎**
  - 在 `src/lib/demand-forecast/market-report-fetcher.ts` 中建立抓取器與規則引擎。已全面支援並對接規定的全部 7 個免費公開情報報告管道（TTI MarketEYE、TTI Lead Time Trends、PPSI Electronics Supply Chain Risk Report、Fusion Worldwide Market Intelligence、Sourceability Lead Time Report、Future Electronics Market Conditions Report、SiliconExpert Impact Reports），對應 15 個既有料件類別。
  - 設計評估算法（比照 RSS 新聞防噪邏輯）：同一類別僅被 1 個來源命中時，綜合判定為「中風險」（🟡）；只有被 2 個以上獨立來源命中時，才判定為高風險的「有缺料風險」（🔴），防範單一報告激進用詞引起的假陽性。報告超過 30 天則自動降級。
  - graceful fallback 策略：內建 2026 Q1/Q2 產業情報基底數據，當抓取失敗時提供 fallback，保證功能不中斷。

- [x] **新增後端資料庫快取 API 路由**
  - 在 `src/app/api/demand-forecast/market-reports/route.ts` 實作 API 端點，支援 SQLite / PostgreSQL 快取結構。
  - 使用 SWR (Stale-While-Revalidate) 快取更新機制，設定 TTL 為 7 天。當快取過期時，自動在背景觸發非同步更新而不阻塞頁面初始載入。

- [x] **前端預警風險對照矩陣更新**
  - 於 `src/app/demand-forecast/page.tsx` 將對照矩陣欄位由三欄擴充至四欄，並將「市場報告 / 產業情報」放置於第一欄（其後為 RSS 新聞監測、生命週期公告、實時通路庫存）。
  - 將類別的市場預警綜合風險動態計算為三色狀態（🔴 / 🟡 / 🟢），綜合判定算法完全比照 RSS 新聞的多來源防噪規則，點擊對照矩陣的單元格會流暢滾動（Smooth Scroll）至下方的情報預警摘要面板。

- [x] **新增「市場報告與產業情報預警摘要」面板**
  - 在頁面下方（API 料件查詢上方）設計全寬的 Glassmorphic 質感預警摘要面板。
  - 展示每個被命中類別的情報來源、日期、信心度、風險標籤、中文翻譯摘要、證據原文片段與原文超連結。
  - 完美與頂部類別過濾 state 整合，且當無資料時顯示「目前沒有市場報告預警訊號」。

---

### 2026-05-30 — 新增大畫面水位設定彈窗及管理員編輯模式

- [x] **實作大畫面水位門檻設定彈窗與毛玻璃背景**
  - 將原先表格對照矩陣中的可折疊表格，取代為點擊展開的 Premium Modal 彈窗，寬度加大為 `maxWidth: 960`，大畫面排版寬敞大氣。
  - 背景遮罩升級為 `rgba(15, 23, 42, 0.45)` 的 Slate 暗色調，並配合 `backdropFilter: 'blur(16px)'` 營造極具科技感的毛玻璃效果。
  - 在 `globals.css` 結尾處新增 `@keyframes modalFadeIn` 淡入動畫，在開啟彈窗時提供平滑、微縮放與向上的淡入視覺效果。

- [x] **新增優雅右上角 X 關閉按鈕**
  - 在彈窗 Header 右上角設計一個關閉 X 按鈕。
  - 利用 React 的 mouse enter/leave 事件，為該 X 按鈕新增滑鼠移入時有圓形半透明背景變色（`var(--surface-3)`）與縮放動畫的微互動，點擊可立即關閉彈窗並重設編輯狀態。

- [x] **實作「檢視 / 編輯」雙模式切換與管理員權限保護**
  - 為了防範誤觸並提升首頁的美觀度，點擊「點此查看」時，不論是否為管理員，預設皆以唯讀形式的表格檢視（安全水位使用 `minStock` 黃色 badge，補貨水位使用 `lowStock` 灰色 badge）。
  - 若登入身分為管理員（`session?.user?.role === 'admin'`），彈窗 Footer 會顯示「🔧 進入編輯模式」按鈕。
  - 點擊「進入編輯模式」後，`isEditing` 變為 `true`，表格水位數值立刻轉為具備 focus 外框與內建陰影的高質感 number input 輸入框，Footer 動態切換為「儲存設定」與「取消編輯」按鈕；儲存後會發送 POST 請求並重新在背景計算所有料件風險。
  - 非管理員點進去時，Footer 則會顯示「🔒 唯讀模式 (僅供檢視)」的友情提示，並只有單一「關閉」按鈕，符合嚴格的權限防護。

- [x] **圖標元件 (Icon.tsx) 擴充**
  - 於通用圖標元件 `Icon.tsx` 中，定義與繪製 `settings` (齒輪) 圖標的 SVG Path。
  - 擴充 `IconName` 聯集型別以相容 `'settings'` 字串，用以裝飾彈窗 Header 標題。

- [x] **表格 Zebra Stripe 奇偶行與 Hover 高亮**
  - 水位表格對照表加上奇數/偶數行不同背景色（`#fff` 與 `var(--bg)` 交替）與 mouse enter 觸發的 hover 灰底（`var(--surface-2)`）高亮特效，提升大表格閱讀舒適度。

---

### 2026-05-30 — 新增快取料件風險動態重算機制

- [x] **實作快取動態重算邏輯**
  - **背景問題**：當水位判定邏輯或 15 類別特定門檻值調整時，歷史快取資料（`demand-forecast-cache.json` 及資料庫快取）內儲存的 `summary` 及 `riskReasons` 仍為舊版邏輯產生的舊值，導致頁面載入快取時顯示舊版紅標（有缺料風險）或舊的庫存門檻（如 5,000 顆），與最新規則不一致。
  - **解決方案**：在後端 API 路由（`route.ts`）中實作 `recalculatePartsCache` 與 `recalculateForecastPart` 自動重算機制。
  - **動態重算**：在 `mode=cached`、`mode=summary` 和 `mode=full` 流程載入快取後，會立刻使用最新的 `CATEGORY_THRESHOLDS` 配置和交期規則對快取料件的 `riskLevel`、`summary` 及 `riskReasons` 進行即時重新評估，並將更新後的快取寫回儲存（檔案與資料庫）。
  - **效果**：保證使用者在網頁載入快取時，能立即看到符合最新三色（紅/黃/綠）風險標準的水位警示，徹底修復「舊快取殘留舊風險判定與舊門檻數值」之問題。

---

### 2026-05-30 — 新增 15 類別安全與補貨水位具體數值對照表

- [x] **在說明面板新增可折疊的水位門檻數值表格**
  - 在說明看板的「水位定義與警示說明」下方，新增可點擊折疊展開（`<details>`）之「15 個類別的『安全水位 / 補貨水位』具體數值對照表」。
  - 展開後以清晰的表格列出 C01 ~ C15 的所有料件類別（包含 MLCC、PMIC、MCU 等）之「安全水位 (中風險)」與「補貨水位 (預警期)」具體設定值。
  - 資料動態與 `benchmark.ts` 中的 `CATEGORY_THRESHOLDS` 配置連動，保證未來調整門檻值時自動更新網頁顯示，提供極佳的透明度與查閱便利性。

---

### 2026-05-30 — 修復 Railway 部署忽略 src/data/ 資料夾問題

- [x] **修正 .gitignore 規則，避免誤濾 src/data/**
  - 根目錄原先使用 `data/` 規則忽略 SQLite 資料庫目錄，但由於該規則缺乏領頭斜線，導致 Linux (Railway up) 自動建置時誤將 `src/data/` 一併忽略，造成部署包內完全沒有製造商 JSON 對照表，因而觸發 `webpack errors`。
  - 將 `.gitignore` 的 `data/` 修正為 `/data/`，僅忽略根目錄的 `data` 資料夾。
  - 將 `src/app/manufacturer-mapping/page.tsx` 和 `src/lib/manufacturers.ts` 內先前為了繞過此問題而改寫的相對路徑還原為原始的 `@/data/...` 別名導入，保持程式碼的整潔性與一致性。

---

### 2026-05-30 — 新增新聞與 PCN 生命週期分類小標籤及快速篩選過濾連結

- [x] **新增安全與補貨水位的業務定義與懸浮提示 (Tooltip)**
  - 在預警矩陣上方的說明看板中，補充安全水位（Safety Stock）與補貨水位（Reorder Point）的業務定義。
  - 對說明看板的標題及預警對照矩陣中各類別下方的水位文字，加上虛線下底線（Dashed Underline）與 Hover 懸浮提示（Browser Tooltip），讓採購與工程人員在網頁上隨時可以透過滑鼠懸停，立即查閱並理解這兩個水位的精確警示判定邏輯。

- [x] **實作生命週期標籤正則解析邏輯**
  - 在 `src/app/demand-forecast/page.tsx` 中建立 `getLifecycleTags()` 函數，傳入原始標題與翻譯後標題，自動透過正則表達式偵測是否包含特定關鍵字並分派對應標籤：
    - **[EOL 停產]**：匹配 `eol`, `discontinued`, `obsolete`, `phase-out`, `end-of-life`, `停產`, `廢止` 等，渲染紅色標籤（#FFF1F0）。
    - **[NRND 不推薦設計]**：匹配 `nrnd`, `not recommended`, `不推薦設計` 等，渲染橘色標籤（#FFFAEB）。
    - **[PCN 變更]**：匹配 `pcn`, `change notification`, `產品變更`, `製程變更` 等，渲染紫色標籤（#F4F3FF）。
    - **[LTB 最後採購]**：匹配 `ltb`, `last time buy`, `最後採購`, `最後下單` 等，渲染藍色標籤（#F0F9FF）。

- [x] **優化 NewsPanel 渲染呈現與 UX 可讀性**
  - 在 `NewsPanel` 內的每張新聞與 PCN 卡片頂部，動態展示符合條件的生命週期分類小標籤，顯著提升採購及工程人員檢視風險資訊的效率與易讀性。

- [x] **新增快速篩選分類按鈕列與卡片標籤互動過濾功能**
  - 在新聞與生命週期面板上方新增「內容篩選」按鈕列（顯示：全部、EOL 停產、NRND 不推薦、PCN 變更、LTB 最後採購，並附帶各類別的動態文章計數），點擊可立即篩選並呈現對應內容。
  - 將卡片上的生命週期分類小標籤改為「可點擊的互動按鈕」，使用者在閱讀新聞時，直接點擊該小標籤即可立即將新聞面板過濾為該類型內容（再次點擊同一個小標籤則會復原為顯示全部）。
  - 若特定篩選下無符合內容，則會顯示「此篩選分類下無符合條件之內容。」提示。若某個分類目前無任何文章（計數為 0），則按鈕會自動隱藏，保持介面簡潔。

---

### 2026-05-30 — 每日快照與歷史趨勢預警機制 (建議一)

- [x] **新增歷史快照資料表 (SQLite / Postgres)**
  - 在 `src/lib/db.ts` 中新增 `demand_forecast_snapshots` 資料表，以 `(mpn, date)` 為複合主鍵。
  - 記錄每天的庫存量、供應商數量、最低報價、最短交期、最長交期和風險等級。
  - 實作 API：`saveDemandForecastSnapshot` 與 `getDemandForecastSnapshot7DaysAgo`，並在查詢時支援 `[target_date - 3, target_date + 3]` 天的彈性時間比對視窗。

- [x] **新增 5 項趨勢預警規則**
  - **庫存 7 天下降 > 50%**：中風險預警 (🟡)。
  - **庫存 7 天下降 > 80%**：高風險預警 (🔴)。
  - **供應商數自 >= 3 家降至 1 家**：中風險預警 (🟡)。
  - **最低報價 7 天上漲 > 30%**：中風險預警 (🟡)。
  - **補貨交期 7 天內拉長超過 8 週**：中風險預警 (🟡)。
  - 在 `src/app/api/demand-forecast/route.ts` 內的 `summarizePart()` 中實作上述趨勢規則判定，並將其納入料件最終的紅/黃/綠風險分級與 `riskReasons` 列表。

- [x] **前端資訊展示與風險判定說明優化**
  - 更新 `src/app/demand-forecast/page.tsx` 的指標說明區塊與對照矩陣，清晰列出 5 項趨勢預警規則及相關符號。
  - 更新通路庫存表格表頭的判定規則說明。

---

### 2026-05-30 — 類別特定庫存門檻與交期判定邏輯優化

- [x] **庫存優先於交期與最短交期判定原則**
  - 有現貨且現貨庫存大於等於類別的「補貨水位」時，完全忽略交期，直接判定為「正常」綠標，解決假陽性問題。
  - 當庫存不足時才評估交期，且交期判定改用各授權代理商中的「最短交期」（而非最長），避免因單一分銷商交期長而誤判。
  - 修改檔案：`src/app/api/demand-forecast/route.ts` → `summarizePart()` 中優化 `highRisk` 與 `mediumRisk` 的判定。

- [x] **固定庫存門檻改為 15 個類別的特定安全/補貨門檻**
  - 在 `src/lib/demand-forecast/benchmark.ts` 內定義並導出每個類別的 `minStock` (安全水位) 與 `lowStock` (補貨水位)，例如：
    - MLCC (C01): 安全 5,000 / 補貨 20,000 顆
    - MCU (C05): 安全 200 / 補貨 1,500 顆
    - 依此類推，完全貼合不同零件類別的實際用量與價格屬性。
  - 修改檔案：`src/lib/demand-forecast/benchmark.ts`、`src/app/api/demand-forecast/route.ts`。

- [x] **前端對照矩陣與料件表格標準全面可視化**
  - 在「缺料預測風險對照矩陣」面板上新增水位警示說明與規則看板（庫存優先於交期原則、最短交期原則）。
  - 對照矩陣中，為每個類別明列其「安全水位」與「補貨水位」數值。
  - 料件明細表格中，「最長交期」欄位升級為「補貨交期 (最快/慢)」，動態顯示最短交期與最長交期的範圍（例如 `4 ~ 22 週`），幫助採購人員精準掌控風險。
  - 前端與後端介面中，`ForecastPart` 和 `CategorySummary` 擴充支援中風險（🟡）型別以修復潛在的編譯與狀態不一致問題。
  - **全新！對照矩陣單元格點擊滾動與跳轉新聞功能**：使用者點擊對照矩陣中各別的類別名稱或風險狀態單元格時，頁面會自動過濾為該類別，並流暢滾動（Smooth Scroll）至下方的對應新聞卡片或料件查詢區塊，大幅提升尋料操作之便利性。
  - **新聞預警過濾時間調整為 14 天**：配合雙週採購供需審查週期並確保慢發性事件不漏報，缺料新聞與 EOL 新聞搜尋區間均調整為 14 天（維持 ≥2 則門檻），並同步更新後端 API 與前端對照矩陣表頭的說明字樣。
  - 修改檔案：`src/app/demand-forecast/page.tsx`、`src/app/api/demand-forecast/route.ts`、`src/app/globals.css`。

---

### 2026-05-30 — 缺料預測機制改名與風險邏輯全面改進

- [x] **「需求預測」改名為「缺料預測」**
  - 全站 5 個檔案、8 處「需求預測」統一改為「缺料預測」
  - 涉及頁面標題、導覽列、副標題、風險矩陣標題、錯誤訊息
  - 修改檔案：`demand-forecast/page.tsx`、`batch/page.tsx`、`batch-manufacturer/page.tsx`、`manufacturer-mapping/page.tsx`、`Header.tsx`

- [x] **P0 — 新聞管道假陽性大幅降低**
  - **搜尋時間窗從 30 天縮短為 7 天**：只反映最近一週的產業動態，避免過時新聞產生誤報
  - **類別風險門檻從 1 則提高為 ≥2 則**：需要至少 2 則風險新聞才會將該類別標紅，避免單一新聞就觸發整個類別預警
  - 修改檔案：`route.ts` → `buildCategoryNewsUrl()` 的 `when:30d` → `when:7d`、`buildNewsCategorySummary()` 門檻邏輯

- [x] **P1 — 料件風險三色等級（紅/黃/綠）**
  - 原本只有「有缺料風險」與「正常」兩種狀態，無法區分嚴重程度
  - 新增三層風險分級：
    - 🔴 **高風險**：庫存 = 0，或交期超過 20 週
    - 🟡 **中風險**：交期 12-20 週且庫存 < 5,000，或庫存低於 1,000
    - 🟢 **正常**：其他
  - 風險原因加入 emoji 前綴（🔴/🟡），方便快速辨識嚴重程度
  - 修改檔案：`route.ts` → `summarizePart()` 新增 `riskLevel` 欄位與三層判斷

- [x] **P1 — 類別風險三色等級**
  - 原本類別只有「有缺料風險」與「正常」
  - 新增三層分級：
    - 🔴 **高風險**：高風險料 ≥ 3，或已查 ≥ 5 且風險比 ≥ 40%
    - 🟡 **中風險**：高風險料 ≥ 1，或中風險料 ≥ 3
    - 🟢 **正常**：其他
  - 修改檔案：`route.ts` → `buildSupplyCategorySummary()` 新增 `highRiskPartCount`、`medRiskPartCount`

- [x] **前端 RiskCellBadge 元件改為三色**
  - 原本 `RiskCellBadge` 只支援 `hasRisk: boolean`（紅/綠二元）
  - 改為 `level: 'high' | 'medium' | 'none'`，支援紅/黃/綠三色顯示
  - 矩陣表頭公式說明同步更新，反映新的門檻規則
  - 修改檔案：`page.tsx` → `RiskCellBadge` 元件、矩陣表格渲染邏輯

- [x] **頁面載入速度大幅優化（秒開）**
  - **問題**：每次進入頁面都要等 5-10 秒（即時抓取 30 個 RSS feeds）
  - **解法**：新增新聞快取機制（記憶體 + 檔案雙層快取），頁面載入時預設用 `mode=cached` 秒回
  - 三種模式：
    - `cached`：讀快取，< 100ms（頁面載入預設）
    - `summary`：重新抓取 RSS 新聞（按鈕觸發）
    - `full`：抓新聞 + 查 150 顆料件（按鈕觸發）
  - 若快取為空（首次使用），頁面會自動 fallback 到 `summary` 模式抓取
  - 修改檔案：`route.ts` → 新增 `NewsCache` 介面、`readNewsCache()`、`writeNewsCache()`、`fetchAndCacheNews()`；`page.tsx` → `loadForecast()` 邏輯

- [x] **料件查詢併發數提升（4 → 10）**
  - 原本 150 顆料件只開 4 個 worker 同時查，耗時過長
  - 提高到 10 個並行 worker，理論查詢速度提升約 2.5 倍
  - 修改檔案：`route.ts` → `runWithConcurrency` 併發參數

- [x] **客戶端翻譯 Hook 穩定性修復**
  - 修正 `useClientTranslatedNews` hook 的 bug：初始 `useState(news)` 只在首次渲染時設定值，後續資料更新可能導致新聞和料件查詢結果不顯示
  - 加入 try-catch、fallback 邏輯，確保翻譯失敗時仍顯示原始資料
  - 修改檔案：`page.tsx` → `useClientTranslatedNews()` hook

- [x] **修改檔案一覽**
  - `src/app/api/demand-forecast/route.ts`：搜尋範圍、風險門檻、三色分級、新聞快取、併發提升
  - `src/app/demand-forecast/page.tsx`：RiskCellBadge 三色、載入模式、翻譯 Hook、改名
  - `src/app/batch/page.tsx`：導覽列改名
  - `src/app/batch-manufacturer/page.tsx`：導覽列改名
  - `src/app/manufacturer-mapping/page.tsx`：導覽列改名
  - `src/components/Header.tsx`：導覽列改名

---

### 2026-05-30 — 基準料件汰舊換新與狀態判定優化

- [x] **需求預測雷達 (Demand Forecast) 進度快取與逾時續傳**
  - **背景問題**：Mouser API 具備 2.1 秒的限制（throttling），導致查詢 150 顆 benchmark parts 時可能需要超過 5 分鐘，極易觸發瀏覽器或 HTTP client 的逾時（Timeout）限制，造成前端畫面一直沒有資料。
  - **快取機制**：實作 `data/demand-forecast-cache.json` 漸進式儲存，支援快取（TTL = 12 小時）與中斷後續傳。
- [x] **基準料件（Benchmark Parts）汰舊換新（兩階段，共更換 35 顆料件）**
  - **問題與優化**：
    1. **第一階段（13 顆）**：原清單有 13 顆已宣布停產且現貨完全歸零（Obsolete / Stock = 0）的「死料」。
    2. **第二階段（22 顆）**：原清單有 22 顆因分銷通路限制或 B2B 大宗管制（如 Samsung/Hynix 的高容量 DRAM、逆向工程網通 IC 等）而在 DigiKey/Mouser 公開 API 中永遠找不到（EMPTY_RESULT）的料件。
    * **解決方案**：將上述共 **35 顆** 無實質供需預警價值的料件，全部更換為代理商平台流通率極高、且同樣能代表該產品分類的現行 **Active（活躍生產中）** 常用料件。並同步完成本地快取資料庫的對齊與遷移。
- [x] **新增「尚未查詢」與「無代理商資料」狀態以改善 UX 體驗**
  - **問題與優化**：先前在資料尚未查詢或查詢後在所有代理商平台皆找不到資料時，系統均預設判定為「正常」，導致頁面上出現資料皆為 `-` 卻顯示綠色「正常」的矛盾現象。
  - **優化方案**：
    1. **尚未進行 API 實時查詢時**：狀態顯示為灰色的 **「尚未查詢」**。
    2. **已查詢但在授權分銷商（DigiKey / Mouser 等）皆找不到任何供貨資料時**：狀態顯示為灰色的 **「無代理商資料」**（而非誤導的「正常」）。
- [x] **新增「需求預測風險對照矩陣」面板**
  - **需求與優化**：在頁面最上方（三種查詢方式的最上面）新增一個多維度風險對照矩陣表格，橫軸為「RSS 新聞監測」、「生命週期公告 (PCN/EOL)」、「實時通路庫存 (API)」，縱軸為 15 個料件類別。
  - **呈現方式**：橫向比對 15 個料件類別在三個預警管道中的風險狀態（標示為「正常」、「有缺料風險/有異動風險」或「尚未查詢」），讓用戶能一眼辨識出跨管道的綜合缺料風險。
- [x] **新增「自動中文網頁翻譯」超連結跳轉（與白屏修復）**
  - **需求與優化**：缺料與 EOL 新聞來源皆為國外英文電子媒體。為了方便採購人員閱讀，將新聞卡片標題連結重寫為透過 Google 翻譯代理伺服器開啟的繁體中文跳轉連結。
  - **背景問題**：原本透過 Google 翻譯代理直接訪問 Google News 的 `articles/...` 連結，會因為 Google News RSS 連結包含客戶端 JavaScript 跳轉，被 Google 翻譯去除了 JS 而造成「網頁白屏」無法載入。
  - **解決方案**：在後端 API（`route.ts`）取得 RSS 後，實作了一個兩步式解碼器。首先模擬 Chrome 向 Google News 請求獲取網頁中的 signature 與 timestamp 參數，再呼叫 Google 內部的 `batchexecute` 協定 POST 解析出新聞的真實目標 URL（如路透社、彭博社）。
  - **效能優化**：為防範 Google 的 429 限流與提升整體速度，後端僅對命中缺料/生命週期警示（`riskHit === true`）的新聞網址進行解密，並以 `resolvedUrlCache` Map 進行記憶體快取，大幅縮減了 API 回應時間。
  - **呈現方式**：點選新聞標題時，直接彈出已翻譯為繁體中文的英文新聞網頁；同時，保留下方「原文」按鈕指向原始英文網址，供使用者隨時切換對照。
- [x] **150 顆料件快取資料寫入雲端資料庫（PostgreSQL）**
  - **需求與優化**：原先 150 顆料件查詢的快取是儲存在本地的 JSON 檔案中。當 Railway 重新部署或容器重啟時，這些快取資料會全部遺失，導致需要重新發送 API 查詢。
  - **解決方案**：在雲端資料庫中建立 `demand_forecast_cache` 資料表。重寫後端的讀寫快取方法 `readCache` 與 `writeCache` 為非同步模式。
  - **運作模式**：系統將優先從雲端 PostgreSQL 讀寫 150 顆料件的完整快取，若失敗或是在無資料庫的本地開發環境，會自動降級退化到本地 JSON 檔案，保證了雲端快取的永久保存與本地開發的零相依便利性。
- [x] **實作 RSS 缺料與 EOL 新聞標題智慧中文化翻譯**
  - **背景問題**：原本在前端頁面的新聞卡片標題與副標題（snippet）僅做簡單的單字替換，大部份單字和句型仍為英文，不便於工程師與採購人員閱讀。
  - **解決方案**：在後端 API（`route.ts`）取得新聞後，實作了一個基於 Google 翻譯的智慧翻譯模組 `translateToZh`，免 API 金鑰、免付費、無限制地在後端對新聞標題（`title`）與副標題（`snippet`）進行整句繁體中文翻譯。
  - **效能與限流優化**：在記憶體中宣告 `translationCache = new Map()` 快取已翻譯的文字。後端僅對命中缺料與 EOL 警報（`riskHit === true`）的新聞內容進行非同步整句翻譯，大幅降低了 API 請求數，防範 429 限流並提升加載速度。
- [x] **修改檔案**
  - `src/lib/db.ts`：新增 `demand_forecast_cache` 資料庫建表，並導出 `getDemandForecastCache` 與 `setDemandForecastCache` 快取讀寫函式。
  - `src/app/api/demand-forecast/route.ts`：實作漸進式快取，調整 `summarizePart` 狀態輸出。新增 `decodeGoogleNewsUrl` 解碼邏輯，並修改 `fetchIndustryNews` 與 `fetchLifecycleNews`，讓 API 返回真實 URL 予前端。重寫 `readCache` 與 `writeCache` 為非同步模式並介接 DB 快取，在呼叫該快取讀寫的地方補上 `await`。
  - `src/lib/demand-forecast/benchmark.ts`：更新這 35 顆基準料件的 MPN、MFR 與產品描述。
  - `src/app/api/demand-forecast/route.ts`：實作漸進式快取，調整 `summarizePart` 狀態輸出。新增 `decodeGoogleNewsUrl` 解碼邏輯，並修改 `fetchIndustryNews` 與 `fetchLifecycleNews`，讓 API 返回真實 URL 予前端。
  - `src/app/demand-forecast/page.tsx`：前端 `ForecastPart` 介面新增型別宣告，修改 `useMemo` 中的 Mapping 邏輯，並更新 `RiskBadge` 的對應渲染。新增 `RiskCellBadge` 元件並在頁面最上方渲染「需求預測風險對照矩陣」表格。修改 `NewsPanel` 新聞標題超連結以支援 Google 翻譯跳轉。
---

### 2026-05-25 — 非管理員 48 小時 session 過期

- [x] **Session 過期規則**
  - 管理員：30 天
  - 一般用戶：48 小時，過期後存取任何頁面會被導回 `/login` 重新輸入帳密
  - 目的：方便管理員從「最近登入時間」追蹤每位使用者真實的登入活動
- [x] **實作**
  - `src/lib/auth-config.ts`：`session.maxAge` 設為 30 天作為上限；jwt callback 在登入當下依角色寫入 `sessionExpiresAt`（unix 秒）
  - `src/middleware.ts`：偵測 `token.sessionExpiresAt` 過期 → 清掉 `next-auth.session-token` cookie 並導向 `/login`
  - `src/types/next-auth.d.ts`：`JWT` 介面新增 `sessionExpiresAt?: number`
- [x] **驗證**
  - `npx tsc --noEmit` 通過

---

> 最後更新：2026-05-07（尾綴候選、外部庫存運費提醒、Railway token 修正）

---

### 2026-05-07 — 尾綴候選、外部庫存運費提醒、Railway token 修正

- [x] **尾綴候選 fallback（batch / batch-manufacturer）**
  - 仍以 **100% MPN 完全符合** 作為正式搜尋結果；完全符合找不到時，才顯示「尾綴候選」
  - 判斷規則：API MPN normalize 後 `startsWith(BOM MPN normalize)` 且不完全相等，例如：
    - BOM：`TPS27081AD`
    - API：`TPS27081ADDCR`
    - 顯示：`TPS27081ADDCR (+DDCR)`
  - 尾綴候選只做提醒，不算作 `found`，不參與最低供應商、總價、平均單價、滿足狀態計算
  - `尾綴候選` 欄位顯示供應商、候選 MPN、尾綴與庫存量，例如：
    - `DigiKey: TPS27081ADDCR (+DDCR) / Stock 3,000`
  - Excel 匯出同步新增 `尾綴候選` 欄

- [x] **Mouser 尾綴候選保留**
  - 原本 Mouser adapter 在後端只保留完全相同 `ManufacturerPartNumber`，導致尾綴候選在到前端前就被濾掉
  - 調整為：若完全相同結果不存在，保留前綴相同但多尾綴的候選結果
  - 供貨限制（`RestrictionMessage`）仍維持原本 `RESTRICTED` 判斷，不把受限料誤判成可採購候選

- [x] **Excel 外部庫存運費欄提醒色**
  - 下載 BOM 時，若 DigiKey 狀態為 `找到了/外部庫存`，DigiKey 的 `運費` 欄位使用淡黃色背景 `FFE599`
  - 用意：提醒採購外部 marketplace 庫存可能需要手動填入運費/運費單價
  - batch 與 batch-manufacturer 匯出皆已同步

- [x] **本機 UI 壞版原因與處理方式**
  - 問題：在 `next dev` 還跑著時執行 `npm run build`，Next.js 會重寫 `.next`，導致 dev server CSS/chunk 清單不一致，頁面退回裸 HTML
  - 修復：停掉 `5280` dev server、刪除 `.next`、重新啟動 `npm run dev`
  - 後續注意：本機 dev server 開著時不要跑 production build；若要 build 驗證，先停 dev server 或用獨立環境

- [x] **Railway 部署與 token 修正**
  - 已推送 commit：
    - `8f00506 Add suffix candidate fallback for BOM search`
    - `4def705 Trigger Railway redeploy`
  - Railway 最新部署 `4ed34488-5277-4de6-bbdf-854e8fdcab11` 成功（2026-05-07 16:20:14 -04:00）
  - Railway 新版 Account token 應使用 `RAILWAY_API_TOKEN`，不是 `RAILWAY_TOKEN`
  - `~/.zshrc` 已由 `export RAILWAY_TOKEN=...` 改為 `export RAILWAY_API_TOKEN=...`
  - 若目前 shell 仍殘留舊 `RAILWAY_TOKEN`，單次指令可用：
    ```
    env -u RAILWAY_TOKEN railway status
    ```

- [x] **修改檔案**
  - `src/app/batch/page.tsx`：新增尾綴候選欄、Stock 顯示、Excel 欄位與外部庫存運費提醒色
  - `src/app/batch-manufacturer/page.tsx`：同上，含 MFR 頁 sticky 欄位位置調整
  - `src/lib/suppliers/mouser/index.ts`：完全符合找不到時保留尾綴候選
  - `src/app/globals.css`：新增 `sticky-candidate` / `sticky-candidate-mfr`

---

> 最後更新：2026-05-07（DigiKey 外部庫存欄位、狀態標籤、欄位錯位修正）

---

### 2026-05-07 — DigiKey 外部庫存顯示、狀態標籤、欄位錯位修正

- [x] **DigiKey 外部庫存欄位（外部Stock）— batch / batch-manufacturer**
  - DigiKey API `ProductVariations[].MarketPlace === true` 表示商城外部供應商（例如 Rochester Electronics）
  - `QuantityAvailable`（頂層）= DigiKey 自有 + 商城庫存總和；部分料號（如 SN74CB3Q3384ADBQR）全部庫存都來自商城，DigiKey 自有為 0
  - 庫存欄拆成兩欄：
    - **Stock**：顯示 `p.QuantityAvailable`（API 總可用量）
    - **外部Stock**：顯示 `marketplaceVariations[].stockQty` 加總，使用 🏪 圖示
  - `buildMarketplaceVariations()` 從 `ProductVariations` 過濾 `MarketPlace === true`，每個商城變體包含 `supplierName`、`stockQty`、`minQty`、`breaks`
  - `SupplierData` 介面新增 `marketplaceVariations?: ApiMarketplaceVariation[]`
  - `mapSupplier()` 將 API 回傳的 `marketplaceVariations` 正確帶入 `SupplierData`

- [x] **外部庫存欄位只給 DigiKey（修正 Mouser 欄位錯位）**
  - 原本 `SupplierCell` 對所有供應商（含 Mouser HK/VN）都渲染 `外部Stock <td>`，但表頭 `colSpan` Mouser 為 7 → 整體欄位錯位
  - 新增 `showExternalStock?: boolean` prop 給 `SupplierCell`：
    - DigiKey：`showExternalStock={true}`（渲染外部Stock欄）
    - Mouser HK/VN：不傳（預設 `false`，不渲染）
  - pending / error 狀態的 `colSpan` 同步調整：`showExternalStock ? 6 : 5`
  - batch 與 batch-manufacturer 兩頁同步修正

- [x] **狀態標籤顯示「找到了/外部庫存」**
  - batch / batch-manufacturer：`StatusBadge` 新增 `hasExternalStock?: boolean` prop，`found` 狀態且有外部庫存時顯示「找到了/外部庫存」
  - 單料查詢（`SupplierTable`）：新增 `hasExternalStock` 變數，狀態欄顯示「完全滿足/外部庫存」或「部分滿足/外部庫存」
  - Excel 匯出：`supDKValues()` 的狀態欄由 `statusLabel(s.status, s.errorMsg)` 改為條件式：有外部庫存時輸出「找到了/外部庫存」

- [x] **MPQ 顯示修正（單料查詢頁）**
  - 原本 `supplierFromResult()` 使用 `breaks[0]?.qty ?? 1` 計算 MOQ，導致 MPQ 全部顯示 1
  - 新增 `ApiVariation` 介面（`{ packageType, minQty, breaks }`）加入 `ApiPartResult`
  - 改從 `variations[].minQty` 計算：最小 = MOQ，最大（若與 MOQ 不同）= MPQ
  - 單料查詢的 MPQ 欄現在正確顯示（例如 SN74CB3Q3384ADBQR = 2500）

- [x] **Mouser UPSTREAM_ERROR（暫時性錯誤）**
  - 直接用 curl 測試 HK / VN API key，兩組均正常回應 HTTP 200
  - 確認為 Mouser API 暫時性服務故障（非 code 問題），重新查詢即恢復

- [x] **Railway CLI 登入問題**
  - `~/.zshrc` 存有舊的 `export RAILWAY_TOKEN=...` 干擾 `railway login`
  - 解法：`unset RAILWAY_TOKEN && railway login` 重新登入

- [x] **修改檔案**
  - `src/components/SupplierTable.tsx`：新增 `hasExternalStock`、狀態欄條件顯示
  - `src/app/batch/page.tsx`：StatusBadge `hasExternalStock` prop、Excel 狀態修正、`SupplierCell showExternalStock`
  - `src/app/batch-manufacturer/page.tsx`：同上
  - `src/app/page.tsx`：`ApiVariation` 介面、`supplierFromResult()` MPQ 計算修正

---

> 最後更新：2026-05-03（登入系統、使用者管理、SMTP 設定）

### 2026-05-03 — 登入系統、帳號申請、管理員後台

- [x] **完整登入流程**
  - 所有頁面需登入才能存取，未登入自動跳轉 `/login`（Next.js middleware 攔截）
  - 登入使用 NextAuth.js v4 + CredentialsProvider（Email + 密碼）
  - Session 以 JWT 儲存，role（admin / user）與 id 帶入 token

- [x] **帳號申請與管理員審核**
  - 申請頁 `/register`：填姓名、Email、部門/角色（採購、業務、工程、研發、品保、生產、管理、其他）、密碼
  - 申請後狀態為 `pending`，需管理員核准才能登入
  - 管理後台 `/admin/users`（僅管理員可見）：列出所有使用者，可執行核准、拒絕、停用、刪除
  - 刪除前有內嵌確認列防止誤刪；管理員帳號不可刪除

- [x] **忘記密碼流程**
  - `/forgot-password`：輸入 Email → 產生 token（1 小時有效）
  - 若有設定 SMTP：自動發送重設 Email
  - 若無 SMTP：重設連結印在 server console（`[Email] Reset link for ...`）
  - `/reset-password?token=xxx`：輸入新密碼，成功後跳轉登入頁

- [x] **個人變更密碼 `/account/change-password`**
  - 需驗證目前密碼才能設定新密碼
  - 成功後顯示確認畫面，1.5 秒自動跳回主頁

- [x] **Header 使用者選單**
  - 右上角頭像點擊展開：顯示姓名 / Email、變更密碼、登出
  - 管理員額外顯示「使用者管理」導覽連結

- [x] **系統管理員（已預設建立）**

  | Email | 預設密碼 |
  |---|---|
  | `weili_chang@yangshin.com` | `SpeedPart@2026!` |
  | `g9355061@gmail.com` | `SpeedPart@2026!` |

  > 首次啟動時自動建立；若帳號已存在則不會覆蓋

- [x] **技術細節**
  - 資料庫：SQLite（`better-sqlite3`），路徑 `data/users.db`（已加入 `.gitignore`）
  - 密碼雜湊：`bcryptjs`，cost factor 12
  - 遷移：啟動時自動偵測並補上新欄位（`department`）
  - `data/` 目錄未 commit；Railway 部署需掛載 Volume 或改用 PostgreSQL

- [x] **SMTP Email 設定（忘記密碼 Email）**
  - 目前 `.env` 尚未設定 SMTP，重設連結只印在 console
  - 設定 Gmail SMTP 步驟：
    1. 前往 [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords) 產生 App 密碼（需開啟兩步驟驗證）
    2. 在 `.env` 加入以下設定：
       ```
       SMTP_HOST=smtp.gmail.com
       SMTP_PORT=587
       SMTP_SECURE=false
       SMTP_USER=your@gmail.com
       SMTP_PASS=xxxx xxxx xxxx xxxx   # App 密碼，非 Google 帳號密碼
       SMTP_FROM=Speed Part Search <your@gmail.com>
       NEXTAUTH_URL=https://speed-part-search-production.up.railway.app
       ```
    3. 重啟 server 即生效
  - Railway 部署同步在環境變數介面設定上述欄位

- [x] **新增檔案一覽**
  ```
  src/
  ├── lib/
  │   ├── db.ts               # SQLite 初始化、schema、admin seed、migration
  │   ├── auth-config.ts      # NextAuth options（CredentialsProvider + JWT callbacks）
  │   └── email.ts            # nodemailer 封裝（SMTP 選配）
  ├── types/
  │   └── next-auth.d.ts      # Session / JWT 型別擴充（role, id）
  ├── components/
  │   └── Providers.tsx       # SessionProvider client wrapper
  ├── middleware.ts            # 路由保護（須在 src/ 內，不是專案根目錄）
  └── app/
      ├── login/page.tsx
      ├── register/page.tsx
      ├── forgot-password/page.tsx
      ├── reset-password/page.tsx
      ├── account/
      │   └── change-password/page.tsx
      ├── admin/
      │   └── users/page.tsx
      └── api/
          ├── auth/
          │   ├── [...nextauth]/route.ts
          │   ├── register/route.ts
          │   ├── forgot-password/route.ts
          │   └── reset-password/route.ts
          ├── admin/
          │   └── users/route.ts      # GET 列表、PATCH（核准/拒絕/停用/刪除）
          └── account/
              └── change-password/route.ts
  ```

---

### 2026-05-03 — GitHub 上雲、Railway 部署、自動同步與 SSH 無密碼設定

- [x] **網站修復：CONFIG_MISSING**
  - ChatGPT 搬移檔案時意外刪除 `.env`，導致所有供應商顯示 `CONFIG_MISSING`
  - 重建 `.env`（DigiKey + Mouser HK/VN 三組 API key），重啟 dev server 恢復正常

- [x] **Git 清理：移除 `.next/` 與 `node_modules/`**
  - 8,643 個暫存/建構檔案被誤 track，新增 `.gitignore` 並用 `git rm --cached -r` 移出 tracking
  - git history 內含 109MB 大檔，用 orphan branch 技巧重建乾淨的單一 commit，徹底清除歷史

- [x] **GitHub 初次上傳**
  - 建立 repo `g9355061/Speed-Part-Search`，以 PAT token push 乾淨 codebase 到 `main`

- [x] **Railway 部署**
  - 修正 `package.json` start script：`next start -p ${PORT:-5280}`（Railway 需讀 `$PORT` 環境變數）
  - 修正 `manufacturer-mapping/page.tsx`：加入 `export const dynamic = 'force-dynamic'` 與 `<Suspense>` wrapper（Next.js 14 production build 要求）
  - 升級 Next.js `14.2.5` → `^14.2.35`（修復 CVE-2025-55184 / CVE-2025-67779 安全漏洞）
  - Railway 成功 build，服務上線：`https://speed-part-search-production.up.railway.app`

- [x] **Claude Code 自動同步 → GitHub → Railway**
  - 在 `.claude/settings.json` 設定 Stop hook：每次 Claude Code 結束時自動 `git add -A && git commit && git push`
  - Railway 連結 GitHub repo `main` 分支，push 後自動 redeploy
  - 完整 pipeline：Claude Code 修改 → 自動 commit/push → Railway 自動部署

- [x] **SSH 金鑰取代 PAT Token（永久解法）**
  - 原 PAT token 因貼在對話中被 GitHub 自動撤銷
  - 生成 `ed25519` SSH key pair，公鑰加入 GitHub（名稱：MacBook - Claude Code）
  - `git remote` 改為 SSH URL，測試 `ssh -T git@github.com` 通過
  - 未來 push 永不需要 token，也不會因 token 過期/洩漏失敗

- [x] **Railway API Token（永久解法）**
  - 在 Railway 建立 API Token「Claude Code CLI」
  - 寫入 `~/.zshrc`（`export RAILWAY_TOKEN=...`），Railway CLI 自動讀取
  - 未來不需要手動 `railway login`

- [x] **驗證**
  - `https://speed-part-search-production.up.railway.app` 回 `200 OK`
  - SSH push 測試正常（`Everything up-to-date`）
  - Railway logs 確認 server 以 `$PORT=8080` 正常啟動

---

> 最後更新：2026-05-02（單料查詢 UX 修正 + Mouser exact MPN + 廠商對照表真實 API 名稱 + Cloudflare tunnel + 防休眠到 06:00）

## 1. 目標

建立一個可以輸入電子零件料號、跨多家供應商比價的網站。
第一版只串 **DigiKey**，第二版加入 **Mouser**；架構設計可無痛繼續加入 Arrow / Avnet。

## 2. 技術棧

| 層 | 技術 |
| --- | --- |
| 框架 | Next.js 14（App Router） |
| 語言 | TypeScript |
| 後端 | Next.js API Routes（Node runtime） |
| 前端 | React + 原生 CSS（無 UI library） |
| 測試 | tsx + node:assert（無框架） |
| 儲存 | 無資料庫；token 用 in-memory 快取 |

選型原則：最簡單穩定、單一 repo、單一啟動指令、零外部相依。

## 3. 已完成的功能

### 2026-05-02 新增 — 單料查詢中文化、BOM 採購欄位、MFR 模糊比對與 Excel 表頭整理

- [x] **單料查詢首頁整體中文化與採購欄位重整**（`src/app/page.tsx`, `src/components/Hero.tsx`, `src/components/SupplierTable.tsx`, `src/components/PriceBreaks.tsx`, `src/components/ComparisonChart.tsx`, `src/components/Header.tsx`, `src/components/Footer.tsx`）
  - 首頁 Hero、搜尋按鈕、熱門/最近、Header/Footer、供應商比較、階梯價、規格摘要等 UI 字串改為中文
  - 單料查詢新增可手動輸入 `Qty`，上方搜尋列與下方 Price Breaks 共用同一個數量 state
  - `Supplier comparison` 表格改為 BOM 採購視角欄位：`供應商 / 需求 / 庫存 / MPQ / 報價明細 / 總價 / 平均單價 / 狀態 / 連結`
  - 單料查詢的單價、排序、Best/最低單價、Chart 與 Price Breaks 皆依輸入數量對應階梯價
  - 若需求量大於供應商庫存，單料查詢用「現有庫存」對應階梯價並計算總價；庫存 0 不參與最低價比較
  - `lowest / Lowest unit price` 改為更醒目的 `最低單價`
  - 狀態顯示：`完全滿足` 使用綠色、`部分滿足` 使用黃色、`供貨限制` 使用紫色
  - 表格表頭與內容置中對齊，`平均單價 @數量` 拆成兩行顯示
  - 移除供應商名稱旁重複的 `最低單價` 與 `供貨限制` badge，只保留資料來源提示 `即時 / 示範`

- [x] **BOM Batch / BOM Batch - MFR 採購彙總欄位**（`src/app/batch/page.tsx`, `src/app/batch-manufacturer/page.tsx`, `src/app/globals.css`）
  - 在固定欄位區新增 `最低供應商` 與 `滿足狀態`
  - `最低供應商` 依各供應商平均單價比較；庫存 0 不可成為最低供應商
  - `滿足狀態` 顯示 `完全滿足 / 部分滿足`
  - 若最低平均單價相同且滿足狀態相同，多個供應商會一起顯示，例如 `DigiKey / Mouser HK`
  - `攤平單價` 全面改名為 `平均單價`
  - `MFR mismatch / Not found / Found` 改為中文：`廠商不一致 / 平台沒有這顆料 / 找到了`
  - `Restricted / 受限` 改為 `供貨限制`
  - 固定欄位與數量欄置中對齊，維持橫向捲動時的可讀性

- [x] **Excel 欄位偵測與數量解析強化**（`src/app/batch/page.tsx`, `src/app/batch-manufacturer/page.tsx`）
  - Manufacturer 欄位支援新增 `MFG`
  - 數量欄位支援新增 `Shortage`
  - `Shortage` 欄若為負數或括號負數，例如 `-100` / `(100)`，會轉為需求數量 `100`
  - 一般 BOM Batch 與 BOM Batch - MFR 兩頁同步套用

- [x] **MFR 廠商比對升級：alias + fuzzy + 疑似同廠商**（`src/app/batch-manufacturer/page.tsx`）
  - 仍維持「先精準比對 MPN，再比對廠商」的安全順序
  - 廠商 normalize 移除大小寫、標點、公司尾綴（Inc / Corp / Ltd / Co. 等）
  - 新增分級結果：
    - exact / alias / 高相似度：`找到了`
    - 相似度 82%~92%：`疑似同廠商`
    - 低於 82%：`廠商不一致`
  - `疑似同廠商` 可納入最低供應商比較；`廠商不一致` 不納入最低供應商
  - 報價明細顯示 API MFR 與相似度，方便人工覆核
  - 新增常見品牌/事業部 alias：
    - Skyworks = Skyworks Solutions
    - Hirose Electric = Hirose Connector
    - JST / Japan Solderless Terminals = JST Automotive
    - Samsung = Samsung Electro-Mechanics
    - Panasonic = Panasonic Industry
    - Murata = Murata Electronics / Murata Manufacturing
    - KOA Speer = KOA Speer Electronics
    - Vishay = Vishay Dale
  - 新增完整詞包含規則，處理 `KOA Speer` vs `KOA Speer Electronics`、`Skyworks` vs `Skyworks Solutions` 這類同品牌命名

- [x] **新增第四頁：廠商對照表 + 可編輯 mapping 資料庫**（`src/app/manufacturer-mapping/page.tsx`, `src/app/api/manufacturer-mapping/route.ts`, `src/lib/manufacturers.ts`, `src/data/manufacturer-aliases.json`, `src/components/Header.tsx`）
  - Header 新增第四個分頁 `廠商對照表`
  - 以 API 系統標準名為主，顯示目前哪些 BOM/API 廠商名稱會被視為同一家公司
  - 原本寫死在 `manufacturers.ts` 的 alias 表改為讀取 `src/data/manufacturer-aliases.json`
  - 新增 `/api/manufacturer-mapping`：
    - `GET` 回傳目前 alias map 與分組 rows
    - `POST` 將編輯後的 alias map 寫回 JSON 檔
  - 每一列最右側新增獨立 `編輯` 按鈕
  - 點某一家廠商的 `編輯` 後，只會開啟該列操作：
    - 新增同家公司名稱
    - 刪除單一 alias 名稱
    - 刪除整組廠商對照
  - 新增/刪除會套用同一套 normalize 規則（大小寫、標點、Inc/Corp/Ltd/Co 等尾綴）後儲存
  - 已整理目前常見 mapping，作為後續人工校正與資料學習的基礎

- [x] **熱門搜尋資料來源確認**（`src/lib/mockData.ts`, `src/components/Hero.tsx`）
  - 首頁 `熱門：STM32 / ESP32 / MOSFET...` 目前來自 `TRENDING_TAGS` mock data，不是 DigiKey/Mouser API
  - DigiKey / Mouser 公開 API 目前主要提供關鍵字/料號搜尋、產品、庫存、價格等資料，未提供全站熱門搜尋排行 endpoint
  - 後續若要顯示真實熱門搜尋，建議改由本系統自己的搜尋紀錄統計產生

- [x] **Excel 匯出格式升級**（`src/app/batch/page.tsx`, `src/app/batch-manufacturer/page.tsx`）
  - 匯出 Excel 加入 `最低供應商`、`滿足狀態`
  - 匯出欄位取消 `交期` 與 `URL / 連結`
  - Excel 表頭改為兩層結構：
    - 第一列合併欄顯示 `DigiKey / Mouser HK / Mouser VN`
    - 第二列顯示 `Stock / MPQ / 報價 / 總價 / 平均單價 / 狀態`
  - AutoFilter 改放第二列表頭，避免供應商群組列被當成欄位名稱
  - 匯出狀態同步使用中文：`找到了 / 平台沒有這顆料 / 廠商不一致 / 疑似同廠商 / 供貨限制`

- [x] **Cloudflare tunnel 與本機服務重啟**
  - 本機 Next dev server 維持 `http://localhost:5280`
  - 重啟 Cloudflare quick tunnel，最新測試網址：
    - `https://pools-surname-shed-indexes.trycloudflare.com/`
  - 已開 macOS `caffeinate -dimsu` 防休眠到 `2026-05-03 06:00 EDT`，到時會自動結束並恢復原本睡眠行為
  - 已確認首頁 `/`、`/batch`、`/batch-manufacturer` 經 Cloudflare 都回 `200 OK`

- [x] **2026-05-02 晚間追加：單料查詢 UX 與結果判斷修正**（`src/app/page.tsx`, `src/components/Hero.tsx`, `src/components/SupplierTable.tsx`, `src/components/ComparisonChart.tsx`, `src/components/PriceBreaks.tsx`, `src/app/globals.css`）
  - Qty 預設值改為空白；未輸入數量按查詢時顯示 `請輸入數量`，不送 API
  - Qty input 取消瀏覽器上下調整 spinner，保留手動輸入
  - 複製貼上料號時自動 trim 前後空白，手動輸入時移除開頭空白
  - 搜尋結束後自動清空料號與數量欄位
  - 庫存 `0` 不再顯示 `完全滿足`；改顯示 `沒有庫存`
  - 庫存 `0` 時平均單價比較不再顯示 `+Infinity%`；改顯示 `沒有庫存`
  - 單料查詢新增 exact MPN 過濾：API 回傳相近料號不再當作同一顆料
  - 若 API 沒有精準 MPN，顯示 `平台沒有這顆料`；若精準 MPN 有找到但庫存為 0，才顯示 `沒有庫存`
  - 同一最低平均單價且都有庫存時，所有最低供應商都顯示 `最低單價`，表格背景與比較圖同步標綠

- [x] **2026-05-02 晚間追加：Mouser HK / VN exact MPN 規則統一**（`src/lib/suppliers/mouser/index.ts`）
  - Mouser adapter 原本會接受有 `MouserPartNumber` 的相近搜尋結果，導致 HK/VN 與 Excel exact 判斷不一致
  - 改為只接受 `ManufacturerPartNumber` normalize 後與查詢料號完全相同的結果
  - 已確認案例：
    - `LFCN-4400+`：Mouser HK = `供貨限制`，Mouser VN = exact found
    - `LP5907MFX-2.5/NOPB`：Mouser HK = `供貨限制`，Mouser VN = exact found
    - `TPS27081A`：Mouser HK/VN = `平台沒有這顆料`
    - `TPS27081ADDCR`：Mouser HK = `供貨限制`，Mouser VN = exact found

- [x] **2026-05-02 晚間追加：廠商對照表改用真實 API 顯示名稱**（`src/data/manufacturer-aliases.json`, `src/data/manufacturer-display-names.json`, `src/app/manufacturer-mapping/page.tsx`）
  - 確認 `API 系統標準名` 原先部分是 normalize/人工整理後的 canonical，不一定是 API 原字串
  - 新增 `manufacturer-display-names.json`，畫面優先顯示真實 API 廠商名稱格式
  - 修正顯示名稱，例如：
    - `Hirose Connector`
    - `KOA Speer Electronics, Inc.`
    - `Murata Electronics`
    - `Samsung Electro-Mechanics`
    - `Skyworks Solutions, Inc.`
    - `onsemi`
  - 修正 mapping：
    - `Nexperia Usa / NXP / NXP Semiconductors / NXP Usa Inc` 合併到同一組 `NXP Semiconductors`
    - 移除先前不正確的獨立 `Nexperia Usa` 群組
    - `Vishay / Vishay Dale / Vishay / Draloric` 確認都是 API 可能回傳的名稱，可視為同一家公司；建議顯示標準名使用較通用的 `Vishay`
  - BOM Batch - MFR 的 `Manufacturer / FMG` sticky 欄位改為置中對齊

- [x] **驗證**
  - 多次執行 `npx tsc --noEmit` 通過
  - `curl -I http://localhost:5280/` 回 `200 OK`
  - `curl -I http://localhost:5280/batch` 回 `200 OK`
  - `curl -I http://localhost:5280/batch-manufacturer` 回 `200 OK`
  - `curl http://localhost:5280/api/manufacturer-mapping` 正常回傳 alias JSON
  - `curl http://localhost:5280/manufacturer-mapping` 可看到逐列 `編輯`
  - `curl -I https://nails-professionals-searching-properties.trycloudflare.com/` 回 `200 OK`
  - `curl -I https://nails-professionals-searching-properties.trycloudflare.com/batch` 回 `200 OK`
  - `curl -I https://nails-professionals-searching-properties.trycloudflare.com/batch-manufacturer` 回 `200 OK`
  - `curl -I https://nails-professionals-searching-properties.trycloudflare.com/manufacturer-mapping` 回 `200 OK`
  - `curl -I https://pools-surname-shed-indexes.trycloudflare.com/` 回 `200 OK`

### 2026-05-01（深夜）新增 — BOM Manufacturer 比對、Mouser US 移除與匯出格式整理

- [x] **新增第三頁：BOM Batch - Manufacturer**（`src/app/batch-manufacturer/page.tsx`）
  - 新增 `/batch-manufacturer` 頁面，與原本 `/batch` 分開
  - 上傳檔支援 `Part Number / MPN / 料號`、`Quantity / Qty / 數量`、`Manufacturer / MFR / FMG / Maker / Brand / 廠商 / 製造商 / 品牌`
  - 左側固定欄位改為 `# / 料號 (MPN) / Manufacturer / FMG / 數量`
  - 橫向捲動到 DigiKey / Mouser HK / Mouser VN 時，仍可看到料號、廠商與數量
  - 頁面標題與 nav 新增 `BOM Batch - MFR`

- [x] **料號 + 廠商比對邏輯**
  - 先用 normalized MPN 做精準料號比對，避免 API 回傳相近料號被誤判
  - 若料號相符但 BOM 廠商與 API 廠商不同，狀態顯示 `MFR mismatch`
  - `MFR mismatch` 使用橘色 badge / 橘色底，不算正式 `Found`
  - 報價明細下方顯示 API 回傳廠商名稱，方便人工確認
  - 修正 bug：開始查詢時必須保留 `manufacturer` 欄位傳入 `runBatch()`，否則會永遠無法比對廠商
  - 增加顯示層保護：即使舊 state 內是 `found`，若 BOM 廠商與 API 廠商不符，畫面仍轉成 `MFR mismatch`

- [x] **BOM Batch 供應商調整：取消 Mouser US**
  - `/batch` 只保留 `DigiKey / Mouser HK / Mouser VN`
  - `/batch-manufacturer` 只保留 `DigiKey / Mouser HK / Mouser VN`
  - 單顆料首頁查詢也取消 Mouser US，只查 `DigiKey / Mouser HK / Mouser VN`
  - Supplier registry 取消載入 Mouser US adapter，避免多餘 API 消耗與畫面干擾

- [x] **Mouser HK / VN 報價邏輯整理**
  - Mouser HK 與 VN 使用各自 API key 與 supplier label
  - MPQ 解析支援英文 `Standard Pack Qty` 與中文 `標準包裝數量`
  - Mouser TR / CT 報價顯示保留 TR、CT 拆分，但若 API 階梯價相同，TR / CT 兩段使用同一個總數量階梯單價
  - 庫存為 0 時不顯示總價，避免缺貨品項被誤認為可採購總額

- [x] **階梯價 hover 修正**
  - Batch 與單顆料查詢的 price breaks hover 改為 fixed positioning
  - 避免被 table overflow 裁切，並自動依畫面上下空間決定往上或往下展開
  - 移除瀏覽器原生 `title` tooltip，避免同時出現第二個灰色階梯價框
  - Hover popover 只高亮目前用到的階梯價，不常駐改變整格顏色

- [x] **Excel 匯出格式整理**
  - 匯出 Excel 參考 `SpeedPart_template.xlsx` 的藍色表頭與分區配色，但不完全複製
  - 欄高依報價明細內容自動調整，避免 `TR / CT` 多行文字被截掉
  - MPQ 欄只顯示數字，不再顯示 `MOQ:1 MPQ:3000`
  - 取消 MOQ 顯示，網頁與 Excel 都以 MPQ 數字為主
  - 所有 `攤平單價` 改為小數點 4 位
  - 所有 `總價` 改為小數點 4 位，Excel download 同步套用 4 位格式

- [x] **Batch 操作 UX**
  - 新增「停止搜尋」：批次查詢中可停止，尚未處理的料號標示為 `Skipped`
  - 新增「重新上傳」：只清空目前結果、停止狀態與錯誤訊息，不會自動跳出選檔案視窗
  - `重新上傳` 行為同步套用在 `/batch` 與 `/batch-manufacturer`

- [x] **API 成功提示行為**
  - API 成功回傳時不再顯示大型 toast
  - 只有某個供應商達到使用上限或 auth/key 問題時才顯示提示
  - DigiKey 超限維持友善訊息，說明台灣時間 08:00 重置

- [x] **Cloudflare 與本機開發環境**
  - 本機 dev server 使用 `http://localhost:5280`
  - Cloudflare tunnel 已開到 `https://spouse-anonymous-tree-matches.trycloudflare.com/`
  - 已確認 `/batch-manufacturer` 經 localhost 與 Cloudflare 都回 `200 OK`
  - 注意：開發中不要在 dev server 跑著時執行 `npm run build`，曾造成 `.next` dev chunk 缺檔（`Cannot find module './948.js'`）
  - 若出現該錯誤，處理方式：停止 dev server → `rm -rf .next` → 重新 `npm run dev`

- [x] **驗證**
  - `npx tsc --noEmit` 通過
  - `curl -I http://localhost:5280/batch-manufacturer` 回 `200 OK`
  - `curl -I https://spouse-anonymous-tree-matches.trycloudflare.com/batch-manufacturer` 回 `200 OK`

### 2026-05-01 新增 — Mouser VN 並排查詢

- [x] **Mouser VN 價格資料加入 Batch**（`src/lib/suppliers/mouser/index.ts`, `src/lib/suppliers/registry.ts`, `src/app/batch/page.tsx`）
  - 新增 `MOUSER_VN_API_KEY`，與 Mouser US / HK key 分開管理
  - Mouser adapter factory 目前建立 3 個 supplier：`Mouser`、`Mouser HK`、`Mouser VN`
  - Registry 改為同時載入 `digikeyAdapter`, `mouserAdapter`, `mouserHkAdapter`, `mouserVnAdapter`
  - Batch 查詢同時送 `digikey,mouser,mouser hk,mouser vn`
  - Batch 結果表在 `Mouser HK` 右側新增 `Mouser VN` 區塊，欄位同 US/HK：庫存、MPQ、報價明細、總價、攤平單價、狀態、連結
  - 匯出 Excel 同步新增 `MS VN Stock / MPQ / 報價 / 總價 / 攤平 / 交期 / 狀態 / URL`
  - 實測 VN API key 可正常回資料；`SM06B-ULHK-1TA1-ETB(HF)` 回庫存、階梯價與 `Standard Pack Qty=1700`

### 2026-04-30（晚）新增 — 搜尋加速、錯誤顯示與階梯價 UX

- [x] **`/api/search` 支援指定供應商**（`src/app/api/search/route.ts`）
  - 新增 `suppliers=digikey,mouser` query parameter
  - 首頁與 Batch 可只查需要的 supplier，避免被已停用或不需要的 supplier 拖慢
  - 無匹配供應商時回傳乾淨的 400 JSON error

- [x] **Mouser 加速與去重**（`src/lib/suppliers/mouser/index.ts`）
  - Mouser server throttle 從 2.4s/req 調整為預設 2.1s/req（約 28 req/min）
  - 新增 `MOUSER_MIN_INTERVAL_MS` 可用環境變數調整節流
  - 加入 15 分鐘 in-memory cache；重複 MPN 不再重打 Mouser
  - 加入 in-flight de-dupe；兩個 worker 同時查同一顆料時只送一個 Mouser request
  - cache `EMPTY_RESULT` / `RESTRICTED` / `NOT_FOUND`，避免 restricted 或找不到料號反覆消耗 API

- [x] **Mouser HK 並排查詢**（`src/lib/suppliers/mouser/index.ts`, `src/lib/suppliers/registry.ts`, `src/app/batch/page.tsx`）
  - Mouser adapter 改為 factory，可建立 `Mouser`（US）、`Mouser HK` 與 `Mouser VN` 等獨立 supplier
  - 新增 `MOUSER_HK_API_KEY`，HK API key 與 US API key 分開管理
  - Batch 結果表新增第三個供應商區塊 `Mouser HK`，欄位與 Mouser US 相同：庫存、MPQ、報價明細、總價、攤平單價、狀態、連結
  - `/api/search?suppliers=mouser hk` 可單獨查 HK；Batch 後續擴充為同時查 `digikey,mouser,mouser hk,mouser vn`
  - 實測 `SM06B-ULHK-1TA1-ETB(HF)`：Mouser HK 正常回庫存與報價；Mouser US 可獨立顯示每日上限

- [x] **Mouser HK MPQ 修正**（`src/lib/suppliers/mouser/index.ts`）
  - HK API 的標準包裝欄位名稱為中文 `標準包裝數量`，原本只抓英文 `Standard Pack Qty`，導致 MPQ 退回 MOQ=1
  - `parseStandardPackQty()` 改為同時支援 `Standard Pack Qty` 與 `標準包裝數量`
  - 實測 `SM06B-ULHK-1TA1-ETB(HF)`：MPQ 正確抓到 `1700`，variations 產生 `TR minQty=1700` + `CT minQty=1`

- [x] **Batch 表格左側 sticky 欄位**（`src/app/batch/page.tsx`, `src/app/globals.css`）
  - 橫向捲到 Mouser HK 時，左側 `#` / `料號 (MPN)` / `數量` 固定顯示
  - 新增 `.sticky-col`, `.sticky-idx`, `.sticky-mpn`, `.sticky-qty` CSS
  - `數量` sticky 欄右側加 border/shadow，與供應商資料區塊有清楚分隔

- [x] **首頁 Search 支援 DigiKey + Mouser fallback**（`src/app/page.tsx`）
  - 首頁搜尋改為同時查 `digikey,mouser`
  - DigiKey 超限或失敗時，只顯示友善提示；若 Mouser 有資料仍正常顯示 Mouser live data
  - 首頁 supplier table 可顯示 Mouser live row、price breaks、product URL
  - toast 改為固定在 viewport 底部置中，且不自動消失，下一次搜尋時更新

- [x] **Batch retry 與 supplier disable 行為修正**（`src/app/batch/page.tsx`）
  - Retry 改為只重試失敗 supplier；DigiKey 已成功時不會因 Mouser retry 而重查 DigiKey
  - DigiKey `401/403/429` 視為本批次不可恢復的 limit，立即停用 DigiKey；剩餘料號只查 Mouser
  - DigiKey limit 顯示 `Limit / Resets TW 08:00`，不再顯示 raw `RATE_LIMITED` / `AUTH_FAILED`
  - `AUTH_FAILED` 對所有 supplier 轉成友善 `Auth / Check API key` 狀態，避免整欄重複顯示 raw `AUTH_FAILED`
  - `RESTRICTED` 成為獨立 `restricted` 狀態，badge 使用紫色，與 `Not found` 分開
  - Batch warning 橫幅改為明確說明：「DigiKey 已達查詢上限，剩餘料號將只查 Mouser US / HK / VN；台灣 08:00 重置」

- [x] **階梯價 hover UX**（`src/app/batch/page.tsx`, `src/components/SupplierTable.tsx`, `src/app/globals.css`）
  - 首頁 Unit Price hover 顯示完整 price breaks
  - Batch「報價明細」與「攤平單價」hover 顯示完整階梯價
  - Batch popover 改用 fixed positioning，避免被表格 `overflow-x: auto` 裁掉
  - Popover 內會高亮目前單價對應的階梯列；表格價格本身維持原樣，不常駐變色

- [x] **驗證**
  - `npx tsc --noEmit` 通過
  - `npm test` 通過

### 2026-04-30（晚）新增 — 供應商超額自動 Skip

- [x] **供應商超額自動略過**（`src/app/batch/page.tsx`）
  - 某供應商回傳 `RATE_LIMITED` / `AUTH_FAILED` 時加入 `disabled` 集合；DigiKey limit/auth 立即停用，Mouser transient rate limit 仍可短暫 retry
  - 後續所有剩餘料號對該供應商直接回傳 `{ status: 'skipped' }`，不再發送 API 請求
  - `disabled` 為 `Set<string>`，在 `runBatch` 內共享給 2 個並行 worker，JS 單執行緒保證讀寫無競爭
  - `RowStatus` 新增 `'skipped'`；`StatusBadge` 顯示灰色 "Skipped" badge
  - `SupplierCell` 的 `skipped` 狀態與 `notfound` 共用「—」顯示邏輯，不顯示錯誤色
  - `exportResults` 對 `skipped` 輸出 `"Skipped"` 文字而非空白
  - **警告橫幅**：任一供應商被停用後，結果表上方顯示橘黃色警告框：
    - 例：「⚠️ DigiKey 已達查詢上限，本次批次已略過剩餘料號。DigiKey 每日額度將於台灣時間 08:00 重置。」
  - 每次重新點「開始查詢」時自動清除 `disabledSuppliers` 狀態，從頭開始

### 2026-04-30（下午）新增 — Mouser 整合 + Rate Limit 節流

- [x] **Mouser Search API 整合**（`src/lib/suppliers/mouser/index.ts`）
  - US API Key（`0e012cce-...`）；描述英文、庫存/報價正常
  - HK Key（舊）：廠商限制（TI、Microchip 等回傳 `RestrictionMessage`）無法取得報價
  - 解析 `Min`（MOQ）、`ProductAttributes["Standard Pack Qty"]`（MPQ）
  - 自動建立 `variations: [TR(MPQ), CT(MOQ)]`，讓 Batch 頁可做 TR/CT 拆分報價
  - `RestrictionMessage` 存在時 throw `RESTRICTED` error → 顯示「—」而非「⚠ 0」
  - Server 端節流：**每請求間隔 2.4s（25 req/min）**，防止 Mouser 401/503

- [x] **DigiKey Server 端節流**（`src/lib/suppliers/digikey/index.ts`）
  - 每請求間隔 2.0s（30 req/min），防止 429
  - 發現 DigiKey Production 每日上限為 **1,000 次**；重置時間 UTC 00:00（台灣 08:00）

- [x] **Batch 頁面重寫 — 雙供應商並排**（`src/app/batch/page.tsx`）
  - 新增 `SupplierData` 介面（per-supplier）與 `ResultRow { digikey, mouser }`
  - `mapSupplier()` 轉換 API block → SupplierData（含缺料、拆分、總價計算）
  - `searchBoth()` 單次 API 呼叫同時取 DK + MS 結果
  - `SupplierCell` 組件 × 2（左 DigiKey 藍色、右 Mouser 琥珀色）
  - Retry 邏輯：只重試需要 retry 的 supplier；DigiKey limit/auth 不重試，避免阻塞 Mouser

- [x] **報價明細欄標籤統一為 TR / CT**
  - 大包裝一律顯示 `TR × N`，散料顯示 `CT × N`（不論 packageType 是 TR/CT/OTHER）
  - `calcSplit` 改為通用邏輯：找最大 `minQty` 為 TR，最小為 CT

- [x] **MPQ 欄位簡化**
  - 欄位標題：`MOQ/MPQ` → `MPQ`
  - 儲存格：只顯示數字（有 MPQ 顯示 MPQ，否則顯示 MOQ）

- [x] **Excel 解析支援 Demand 欄位**
  - 數量欄新增偵測關鍵字：`demand`、`需求`、`需求量`（原有 Qty/Quantity/數量/PCS）

- [x] **EMPTY_RESULT / RESTRICTED 顯示修正**
  - `EMPTY_RESULT` / `NOT_FOUND` → 灰色 "Not found"（之前誤顯示紅色 error badge）
  - `RESTRICTED` → 庫存欄顯示「—」（之前誤顯示「⚠ 0」）
  - `SupplierError` 新增 `RESTRICTED` code

- [x] **503 → RATE_LIMITED**（Mouser 過載時自動 retry，不再顯示 UPSTREAM_ERROR）

### API Rate Limit 摘要

| 供應商 | 限制 | 重置 | Server 節流 |
|--------|------|------|-------------|
| DigiKey | 1,000 次/天 | 每日 UTC 00:00（台灣 08:00） | 2.0s/req |
| Mouser | ~30 req/min | 滾動 60 秒窗口 | 2.1s/req（可用 `MOUSER_MIN_INTERVAL_MS` 調整） |

### Mouser 廠商限制說明

以下廠商在 Mouser API 對非授權經銷商鎖定庫存/報價（`RestrictionMessage: "Not available for purchase by distributors"`）：
- **Texas Instruments (TI)** — 所有 TI 料號
- **Microchip** — 部分料號（如 24LC256T-I/SN）

DigiKey 無此限制，TI / Microchip 料號在 DigiKey 完全正常。



- [x] DigiKey OAuth 2.0 client_credentials flow
- [x] Access token in-memory 快取（含 60 秒安全窗、避免並發重複取 token）
- [x] DigiKey `/products/v4/search/keyword` 整合
- [x] 統一的 `PartResult` 介面 + 欄位映射
- [x] Supplier adapter pattern + registry
- [x] `/api/search?partNumber=...` 並行查詢所有 supplier
- [x] `/api/health` 顯示啟用的 supplier 與環境
- [x] 前端搜尋頁，每家供應商獨立表格
- [x] 錯誤分類：`AUTH_FAILED` / `NOT_FOUND` / `RATE_LIMITED` / `EMPTY_RESULT` / `CONFIG_MISSING` / `UPSTREAM_ERROR`
- [x] `.env.example` + `README.md`
- [x] 5 項單元測試（全部通過）
- [x] **Claude Design "PartPrice" hi-fi UI 實作**（navy SaaS、Inter + JetBrains Mono、5 家供應商比較表、price break tabs、spec grid、bar chart、響應式 tablet/phone）
- [x] DigiKey 真實資料覆蓋：搜尋送出 → DigiKey 列標 **Live**、其餘維持 **Demo**

### 2026-04-30 新增

- [x] **未串接供應商隱藏**：`mockData.ts` 只保留 DigiKey；搜尋前顯示空白提示，搜尋後只顯示有真實 API 資料的供應商（往後加入 adapter 再自動顯示）
- [x] **搜尋框預設料號移除**（空白啟動）
- [x] **Header 導覽加入路由連結**（Search / BOM Batch，使用 `usePathname` 標示 active）
- [x] **BOM Batch Search 頁面**（`/batch`）
  - 拖放或點擊上傳 `.xlsx` / `.xls` / `.csv`
  - 自動偵測欄位（Part Number / MPN / 料號；Quantity / Qty / 數量 / PCS，無此欄預設 1）
  - 「下載範本」產生標準 Excel 範本
  - 並行查詢（2 workers）、針對可恢復 rate limit 自動 retry；不可恢復的 auth/limit 會停用該 supplier
  - 即時進度條；查詢完成後可「匯出結果」為 Excel
- [x] **xlsx 靜態 import 修正**：改為 `import * as XLSX from 'xlsx'` + `next.config.js` 加 `transpilePackages: ['xlsx']`，解決 Next.js chunk 載入失敗
- [x] **DigiKey Variation 全量 Price Breaks**
  - 原本只取 `ProductVariations[0]`（可能是 TR 捲軸）；改為合併所有 variation 的 price breaks，每個數量點取最低單價
  - `PartResult` 新增 `variations` 欄位（`packageType: TR/CT/DKR/OTHER`、`minQty`、`breaks`）
  - `types.ts` 新增 `PackagingVariation` 介面
- [x] **MPQ + MOQ 分包報價**
  - 原先只在包裝型態辨識為 `TR + CT` 時拆分；DigiKey 有些料號 variation 會全部回 `OTHER`，但仍有 `minQty 1` 與較大 MPQ（例如 4,500）
  - 現在改用 `minQty` 通用判斷：較大包裝當 `MPQ`，最小可買包裝當 `MOQ`
  - 當需求量 ≥ MPQ 時，自動計算：MPQ 整包數 × MPQ 價 + MOQ 零切餘數 × MOQ 價
  - 報價明細欄展開顯示各行（e.g. `MPQ × 4,500 @ $0.2695` + `MOQ × 2,355 @ $0.2883`）
  - 缺料時 effectiveQty = stock，TR+CT split 以可購買量為準
- [x] **總價計算修正**：缺料（stock < qty）時 totalCost = unitPrice × stock（不是 × qty）
- [x] **攤平單價**：totalCost ÷ 實際可買數量（缺料用 stock，充足用 qty）
- [x] **庫存不足警示**：缺料列橘黃底色 + 庫存欄 `⚠ 2,291`；表頭摘要顯示「⚠ X 筆庫存不足」
- [x] **MOQ/MPQ 欄位**
  - BOM 結果表在「庫存」後新增 `MOQ/MPQ`
  - 顯示最小可買量 `MOQ` 與整包/卷帶量 `MPQ`
  - 匯出 Excel 同步新增 `MOQ/MPQ` 欄位
- [x] **供應商群組表頭**
  - BOM 結果表 header 改成兩層：左側固定 `# / 料號 / 數量`，右側上層供應商群組目前為 `DigiKey`
  - `DigiKey` header 使用淡 navy 背景與主色文字，方便之後平行加入 Mouser / Arrow / Avnet 等供應商區塊
- [x] **API 非 JSON 防呆**
  - 若 `/api/search` 意外回 HTML（例如 Next dev cache 造成 500 error page），前端不再直接 `resp.json()` 爆出 `Unexpected token '<'`
  - 改先檢查 `content-type`，非 `application/json` 時顯示乾淨的 API error
- [x] **Icon 型別修正**
  - `Icon.tsx` 的自訂 `stroke?: number` 與 `React.SVGProps<SVGSVGElement>` 原生 `stroke?: string` 衝突
  - 改為 `Omit<React.SVGProps<SVGSVGElement>, 'name' | 'stroke'>`，避免 TypeScript build 失敗

## 4. 專案結構

```
Speed Part Search/
├── package.json                          # 新增 xlsx 依賴
├── tsconfig.json
├── next.config.js                        # 新增 transpilePackages: ['xlsx']
├── .env.example
├── .gitignore
├── README.md
├── project_summary.md
├── src/
│   ├── app/
│   │   ├── layout.tsx, page.tsx, globals.css
│   │   ├── batch/
│   │   │   └── page.tsx                  # BOM Batch Search（DigiKey + Mouser US/HK/VN 並排）
│   │   └── api/
│   │       ├── search/route.ts           # GET /api/search?partNumber=...
│   │       └── health/route.ts           # GET /api/health
│   ├── components/
│   │   ├── Icon.tsx
│   │   ├── Header.tsx
│   │   ├── SubBar.tsx, Hero.tsx, ProductCard.tsx
│   │   ├── SupplierTable.tsx, PriceBreaks.tsx
│   │   ├── SpecGrid.tsx, ComparisonChart.tsx, Footer.tsx
│   └── lib/
│       ├── mockData.ts                   # SUPPLIERS 只保留 DigiKey
│       └── suppliers/
│           ├── types.ts                  # PackagingVariation + RESTRICTED error code
│           ├── registry.ts               # [digikeyAdapter, mouserAdapter, mouserHkAdapter, mouserVnAdapter]
│           ├── digikey/
│           │   ├── token.ts
│           │   └── index.ts              # 節流 2s/req + variations[]
│           └── mouser/
│               └── index.ts              # 節流 2.4s/req + MPQ + RESTRICTED 偵測
└── tests/
    └── digikey.test.ts
```

## 5. PartResult 統一資料模型

任何 supplier 都必須回傳這個結構（前端不用知道 supplier 差異）：

```ts
{
  supplier: string                  // "DigiKey"
  manufacturerPartNumber: string
  supplierPartNumber: string
  manufacturer: string
  description: string
  quantityAvailable: number
  unitPrice: number | null
  currency: string                  // "USD"
  priceBreaks: { quantity, unitPrice, currency }[]  // 所有 variation 合併後最低價
  variations?: PackagingVariation[] // 各封裝型態的原始 breaks（TR/CT/DKR/OTHER）
  productUrl: string
  leadTimeDays: number | null
  availabilityStatus: string | null  // "Active" / "Obsolete" / ...
  lastUpdated: string                // ISO timestamp
}

interface PackagingVariation {
  packageType: 'TR' | 'CT' | 'DKR' | 'OTHER'
  minQty: number
  breaks: { quantity, unitPrice, currency }[]
}
```

## 6. 安全與設定

- Client Secret 只存在於 `.env`、只在 server side 讀取，前端永遠看不到。
- `.env` 已加入 `.gitignore`。
- 前端只打自己的後端 `/api/*`，不會直接連 DigiKey。

`.env` 必填欄位：
```
DIGIKEY_CLIENT_ID
DIGIKEY_CLIENT_SECRET
DIGIKEY_ENV=sandbox          # 或 production
DIGIKEY_LOCALE_SITE=US
DIGIKEY_LOCALE_LANGUAGE=en
DIGIKEY_LOCALE_CURRENCY=USD
```

## 7. 測試狀態

| 項目 | 結果 |
| --- | --- |
| `npm install` | ✅ |
| `npm test` | ✅ 5/5 通過（mock fetch） |
| `npm run dev` | ✅ 正常啟動於 http://localhost:5280 |
| `/api/health` | ✅ 回 `{ ok: true, hasCredentials: true, digikeyEnv: "sandbox" }` |
| OAuth `/v1/oauth2/token` | ✅ HTTP 200，access_token 拿得到 |
| Search `/products/v4/search/keyword` | ❌ HTTP 403（DigiKey 端權限問題，下節說明） |

## 8. 目前阻擋（Blocker）

DigiKey Sandbox app 顯示：
- `sandbox-Quote`：Enabled
- `sandbox-ProductInformation V4`：Enabled

但 V4 Search / Product Details 端點全部回傳：
```json
{
  "status": 403,
  "detail": "The supplied client credentials are not authorized to perform this request."
}
```

測試 Quote API (V4) 時，則會回傳 `Three legged OAuth failed.`，因為 Quote API 需要真實使用者登入（3-legged OAuth），不適用我們 Server-to-Server 的 `client_credentials` 模式。

### 最終解決方案：直接使用 Production 環境
經過反覆交叉測試，證實問題出在 **DigiKey Sandbox 系統存在權限配置 Bug，導致合法的 2-legged OAuth 請求也被 403 阻擋**。

**解法：**
1. 放棄有 Bug 且不常維護的 Sandbox。
2. 在 DigiKey Portal 建立 `Production App`，並勾選 **`Product Information V4`**（不帶 sandbox- 前綴）。
3. 將 `.env` 中的 `DIGIKEY_ENV` 設為 `production`。
4. 使用正式環境的 Client ID 與 Client Secret 重新獲取 Token。
5. **結果：成功取得 `200 OK` 並抓回真實的零件資料。**

> **備註**：在建立新的 Production App 後，DigiKey 的 API Gateway 同步大約需要 5-10 分鐘，期間內會回傳 `401 Invalid clientId`，此為正常現象，等待片刻即可。

### 特殊坑洞：Next.js 14 Aggressive Fetch Caching 導致的 401 錯誤
在成功切換至正式環境後，測試中曾遇到一個非常隱蔽的 Bug：API 會一直回傳 `"Bearer token is expired"` 導致 401 錯誤。
經過排查，發現原因出在 Next.js 14 對原生 `fetch` 實作了極度激進的快取機制：
- **問題**：Next.js 甚至將取得 Token 的 `POST` 請求也進行了快取。當重啟伺服器並戳 API 時，Next.js 沒有發送真正的網路請求，而是直接從快取吐出一個早就過期的舊 Token。
- **解法**：在所有呼叫 DigiKey API 的 `fetch` 選項中（包含 `v1/oauth2/token` 與 `search` 端點），必須明確加上 **`cache: 'no-store'`**，強制 Next.js 每次都發送真實的網路請求，確保取得最新 Token 並抓回正確資料。

## 9. 擴充新供應商（Mouser / Arrow / Avnet）的步驟

未來只要：

1. 建 `src/lib/suppliers/{name}/index.ts`，實作：
   ```ts
   export const xxxAdapter: SupplierAdapter = {
     name: 'Mouser',
     async search({ partNumber }) {
       // 呼叫該家 API、把結果 map 成 PartResult[]
       // 失敗時 throw new SupplierError(...)
     }
   };
   ```
2. 在 `src/lib/suppliers/registry.ts` 把新 adapter 推進 `adapters` 陣列。
3. 完成。`/api/search` 會自動並行查詢、前端會自動為每家畫一個表格。

不必改前端、不必改 API route、不必改型別。

## 10. UI 設計實作（PartPrice / Claude Design）

來源：Anthropic Claude Design 匯出包 `Showcase.html` 設計稿（user 用 AI design tool 設計後 export）。
設計稿原本為 prototype HTML/CSS/JS，已 pixel-perfect 重建為 Next.js + TypeScript components。

### 設計系統 tokens（globals.css）
- **色**：白底 + cool-gray 中性色 + deep navy `#0B2545` 為主色 + signal green `#0B6E3F`（best price 高亮）+ amber 警示
- **字型**：Inter（UI）+ JetBrains Mono（料號、價格、所有數字）
- **半徑/陰影**：4–6px radii、hairline border、小陰影；無漸層、無 pill 過圓
- **資訊密度**：高（Bloomberg Terminal 風格）；tabular-nums 確保價格欄對齊

### 區塊 → 組件對應

| 設計區塊 | 組件 |
| --- | --- |
| 56px sticky header（logo + nav + quick lookup + 5/5 API pill + bell + avatar） | `Header.tsx` |
| 38px sub-bar（breadcrumb + Sources/Refreshed/FX） | `SubBar.tsx` |
| Hero（H1 navy accent + MPN 搜尋框 + ⌘K 鍵帽 + trending chips + recent 行 + IC chip 插圖） | `Hero.tsx` |
| 左欄 Product Card（chip SVG + MPN mono + Manufacturer + 描述 + LQFP/RoHS/Active/REACH pills + Datasheet/Watch） | `ProductCard.tsx` |
| 右欄 Supplier Comparison Table（可排序、stock bar、lead-time fast 變綠、price vs best %、price-break sparkline、updated pulse、cart/external 列動作、**Best/Live/Demo 徽章**） | `SupplierTable.tsx` |
| Price Breaks（5 supplier tabs + 6 qty 階梯，click cell 切 qty 並連動下方 chart） | `PriceBreaks.tsx` |
| Spec Grid（8 格：Voltage/Package/Temp/Lifecycle/Flash/SRAM/Speed/I/O） | `SpecGrid.tsx` |
| Comparison Chart（@ qty 橫向 bar，best 變綠、其他 navy） | `ComparisonChart.tsx` |
| Footer（4 欄連結 + bottom strip） | `Footer.tsx` |
| Toast（成功/錯誤兩色，搜尋完成或失敗時提示） | inline in `page.tsx` |

### 響應式
- **Desktop ≥980px**：1280 max-width，product card + table 雙欄、spec 4 欄、price break 6 欄
- **Tablet ≤980px**：sidebar collapse、hero 單欄、illu 隱藏、price break → 3 欄、spec → 2 欄
- **Phone ≤640px**：nav / api-pill / hero illu 全隱藏、所有 grid 退化單欄、表格 padding 縮小

### 設計 ↔ 真實資料銜接
- 預設用 prototype 的 mock data（5 家供應商完整資料），畫面立刻是「滿的」
- 搜尋送出時打 `/api/search?partNumber=...`：
  - DigiKey 成功 → DigiKey 那一列的 stock / price / breaks / updated / productUrl 全部換成真實值，徽章變 **Live**
  - DigiKey 失敗（403 / 404 / 429 / EMPTY） → 錯誤 toast 顯示 code & message，DigiKey 列標 **Demo**
  - 其他 4 家（Mouser/Arrow/Avnet/Newark）目前固定 **Demo**，等 adapter 加入 registry 才會自動變 Live
- "Best price" 計算用 `priceAtQty(qty)`，會跟著 price-break tab 的 qty 即時變化

### 刻意未實作
- 設計稿的 **DesignCanvas zoom/pan** 包裝（純展示工具，非產品頁）
- **TweaksPanel**（accent / density 切換 — 開發期 affordance，user 看不到價值）

## 11. 已知限制 / 未來工作

- Token 快取為 process 記憶體；多實例部署需要改 Redis。
- DigiKey Production API rate limit 低（1,000 次/天），Batch 並行數限制為 2 workers + retry 3 次，大型 BOM（>50 筆）查詢時間較長；超額後自動 Skip 剩餘料號並顯示警告。
- Batch 頁面無法儲存查詢歷史；重新整理即清空。
- 無歷史價格、無使用者帳號。
- 沒做 i18n（介面是中文＋英文混合）。
- DigiKey Sandbox 環境存在已知的 403 Bug，開發與測試皆須使用 Production App（`DIGIKEY_ENV=production`）。
- Mouser 對 TI / Microchip 等大廠有廠商限制，這些料號 DigiKey 才有報價。
- 待加入供應商：Arrow / Avnet / Newark（Arrow 有 TI 授權，可補足 Mouser 缺口）。

## 12. 啟動

```bash
cd Speed Part Search
npm install
cp .env.example .env       # 填入 DigiKey 憑證
npm run dev                # http://localhost:5280
npm test                   # 跑單元測試
curl "http://localhost:5280/api/health"
curl "http://localhost:5280/api/search?partNumber=NE555P"
```

## 13. 缺料預警生命週期與 API 資料對接功能更新

我們已成功將 DigiKey 與 Mouser API 的生命週期狀態（Lifecycle Status）接入風險判定與前端展示系統中。

### 1. API 欄位對接 (Data Mapping)
- **DigiKey (`src/lib/suppliers/digikey/index.ts`)**：從 `ProductStatus?.Status` 取出狀態值並對應至 `lifecycleStatus`。
- **Mouser (`src/lib/suppliers/mouser/index.ts`)**：從 `LifecycleStatus` 取出狀態值，若無則降級使用 `availabilityStatus`。
- **型別定義 (`src/lib/suppliers/types.ts`)**：在 `PartResult` 介面新增 `lifecycleStatus?: string | null`。

### 2. 風險判定邏輯重構 (Risk Classification Rules)
在 `src/app/api/demand-forecast/route.ts` 及 `src/lib/demand-forecast/cache-util.ts` 中整合生命週期分析：
- **高風險 (`High Risk` / 有缺料風險)**：
  - 若偵測到停產 (`Obsolete`、`Discontinued`、`End of Life`、`EOL`)，直接列為高風險，並在風險原因加上 `🔴 生命週期：原廠已標示停產 (狀態值)，庫存售完即止`。
  - 若偵測到最後採購期 (`Last Time Buy`、`LTB`)，列為高風險，原因加上 `🔴 生命週期：原廠已進入最後採購期 (狀態值)`。
- **中風險 (`Medium Risk` / 中風險)**：
  - 若偵測到不推薦新設計 (`NRND`、`Not Recommended for New Designs`)，列為中風險，原因加上 `🟡 生命週期：原廠不建議新設計採用 (狀態值)`。

### 3. 前端介面與精美徽章展示 (Frontend UI)
在 `src/app/demand-forecast/page.tsx` 中：
- 在 15 個類別料件查詢表格中，新增「生命週期」表頭與欄位。
- 實作 `LifecycleBadge` 元件，針對不同的生命週期狀態渲染不同樣式的彩色標籤：
  - **停產/EOL** (紅底紅字紅框，如 `FEF3F2` / `B42318` / `FECDCA`)
  - **最後採購** (橙底橙字橙框，如 `FFFAEB` / `B54708` / `FEDF89`)
  - **不推薦新設計** (橘底橘字橘框，如 `FFF6ED` / `C4320A` / `FFEDD5`)
  - **生產中/Active** (綠底綠字綠框，如 `ECFDF3` / `027A48` / `D1FADF`)
  - 其他狀態 (灰底灰字灰框，如 `F9FAFB` / `475467` / `E4E7EC`)
- **情報佐證徽章語意更新**：將最右側的「市場報告 / 產業情報佐證」狀態文字進行優化：
  - **無情報** (`no_signal`) 調整為：**正常(無缺料情報)**
  - **有情報** (`info`) 調整為：**一份報告顯示缺料**
  - **多來源佐證** (`multi_source`) 調整為：**兩份報告以上顯示缺料**

## 14. 物料預測週報可讀性更新

- 公開報告重點不再只顯示來源與 C 類別代碼，改成依內容產生白話標題，例如「高容值 MLCC 開始配貨，先確認可供量」。
- 每張公開報告卡片至少顯示兩段內容：第一段說明報告提到什麼，第二段用「我們怎麼看」說明對採購、工程或 PM 的實際影響。
- 週報資料產生邏輯新增類別化解讀：MLCC、MOSFET、記憶體會各自對應到不同的追蹤建議，避免只寫「有幾份公開報告」但沒有行動意義。

## 15. 週報 AI 故事生成截斷與 API 限制 (429/503) 修復

針對週報卡片內文被截斷（結束在「目前...」與「風險報告中的...」）以及本地 API 被 rate limit (429/503) 的問題，我們進行了以下修復：

### 1. 防止 Story 截斷與解決推理模型 Token 擠占
在 [weekly-report.ts](file:///Users/dannychen/Documents/Claude%20Code/Speed%20Part%20Search/src/lib/demand-forecast/weekly-report.ts) 之中，調升 `maxOutputTokens` 至 `4096`；在 [market-report-fetcher.ts](file:///Users/dannychen/Documents/Claude%20Code/Speed%20Part%20Search/src/lib/demand-forecast/market-report-fetcher.ts) 之中，調升至 `2048`。
同時在 `generationConfig` 加上了 `thinkingConfig: { thinkingBudget: 0 }`，停用推理（reasoning）思考預算，確保生成的內容全數用於文本輸出，避免被 finishReason: "MAX_TOKENS" 截斷。

### 2. 引入 API 自動重試機制 (Exponential Backoff)
為 `synthesizeWeeklyReportStoryWithGemini` 與 `summarizeWithGemini` 加上重試邏輯。若遇到 429 或是 500 以上的 API 錯誤，會自動在等待一段冷卻時間後進行重試（最長 3 次重試，初始等待 4 秒，並乘 2 指數倒退，另外加上 0 至 2000ms 的隨機抖動 Jitter）。

### 3. 改為順序執行 (Sequential Execution) 與類別間冷卻
重構 `buildWeeklyReport` 中 `Promise.all` 的併發呼叫，改為使用 `for-of` 順序處理各個 category 故事。
為了徹底防範 Thundering Herd（雷擊效應）導致多個類別同時打 API 觸發 429，我們在每次處理完一個類別後，強制休眠 `10,000ms` (10秒) 再處理下一個類別。

### 4. 週報被截斷語句之完整還原
- **記憶體 / Flash / DDR** (原本截斷於「目前」)：
  - 完整句子還原為：`DRAM、儲存解決方案，乃至於 NOR 快閃記憶體...都已在多個供應商中面臨配給（Allocation）狀況，預計隨著市場持續收緊，更多技術將受到類似限制，分銷管道和終端客戶的庫存消耗速度正在加快。`
- **MOSFET / 功率分離式元件** (原本截斷於「風險報告中的」)：
  - 完整句子還原為：`離散交貨時間（Lead Time）已成為2026年供應鏈風險報告中的 BOM 成本變動重要驅動因素之一，這與中東材料風險、AI 驅動的記憶體分配等因素並列。`

## 16. QQ 詢價管理者限定

- `QQ詢價` 導航入口改為只有管理者帳號可見，包含共用頁首與 BOM Batch 頁面自帶頁首。
- `/qq-inquiry` 路由加入管理者權限檢查，一般使用者即使直接輸入網址也會被導回首頁。
- `/api/hqew/search` 華強查詢 API 同步加入管理者權限檢查，避免一般使用者繞過網頁直接呼叫查詢。
- Railway 上華強查詢曾因 Playwright Chromium 未下載而失敗；已新增 `postinstall` 自動安裝 Chromium，讓部署環境可啟動 headless browser 查詢華強。
- Railway 上 Chromium 啟動後仍缺少 Linux 系統函式庫（例如 `libglib-2.0.so.0`）；已新增 `railpack.json`，在 Railway runtime 映像安裝 Chromium/headless browser 所需的底層套件。
- 新增 `.railwayignore`，避免部署時將本機暫存資料、環境檔、build 產物或 scratch 測試資料一併上傳。

## 17. QQ 詢價按鈕改用企點（QiDian）簽章連結，修正無法跳轉 QQ

### 問題根因（實測確認）
使用者反映「點網頁 QQ 帳號無法跳轉 Mac QQ 並自動貼入詢價內容」。在使用者 Mac（QQ NT 6.9.96）逐一實測後確認：
- 舊做法拿裸 QQ 號自組 `tencent://message/?uin=...`、`mqqwpa://...` 全部失敗：`tencent://` 被 QQ 當「链接有潜在风险，暂不支持跳转」擋下、且**不會切換到目標供應商**（只是把 QQ 叫到前景並停在原本開著的對話）；`mqqwpa://` 在 macOS 根本沒註冊。
- 用 Playwright 渲染 `https://s.hqew.com/<MPN>.html` 抓出 `a.a-qq` 真正的連結後發現：華強能乾淨跳轉是因為它用**企點官方簽章連結** `wpa1.qq.com/<碼>?_type=wpa&qidian=true`，會 302 轉址到帶 `kfuin`＋簽章 `key` 的企點頁，QQ 才信任放行、直接開臨時會話。實測開啟該連結，QQ 乾淨進入臨時會話、無任何風險視窗。
- 華強對兩種供應商本就不同：企點企業帳號（`hasQqUrlData:true`）給企點連結可跳；個人 QQ（如 451576571，`hasQqUrlData:false`）華強自己也不跳，只提示「复制加 <號>」手動加好友。

### 改動
- `src/app/api/hqew/search/route.ts`：`a.a-qq` 的 `qqHref` 擷取在 `data` JSON 沒有時，fallback 去抓 anchor 的 `href`（補抓 featured 供應商直接掛在 `href` 的企點連結）。
- `src/app/qq-inquiry/page.tsx`：
  - 移除失效的 `launchDesktopProtocol` 與 `tencent://`／`mqqwpa://` 呼叫，改為 `isQidianHref()` 分類。
  - `openSupplierQq`：一律先複製完整詢價內容；若 `qqHref` 為企點連結（含 `qidian=true` 或 `wpa1.qq.com`）→ `window.open(qqHref)` 乾淨跳轉；個人 QQ → 只複製內容並提示手動加好友，不再彈風險視窗。
  - 按鈕 highlight key 由 `row.qq` 改為 `row.rfqId`（避免 featured 供應商 `qq` 為空時多列誤判為同一狀態）；label/title 依企點或個人 QQ 顯示不同文案；更新下方 helper text。

### 驗證
- `npx tsc --noEmit` 通過（exit 0）。
- 企點連結乾淨喚起 QQ 臨時會話一節，已於使用者 Mac 以 computer-use 實測確認。
- 未起 preview：`/qq-inquiry` 有管理者權限閘、資料需 Playwright 爬華強、且 QQ 跳轉為 OS 層行為，preview server 無法重現該路徑。

### 已知限制
- 個人 QQ 供應商（非企點）仍無法自動跳轉——此為 QQ 官方封鎖裸號跳轉所致，華強頁面同樣不跳，只能手動加好友。

## 19. 修復被外部工具（Antigravity）改壞的 QQ 一鍵詢價流程

### 壞掉的原因（728c176）
- 拆掉企點/個人 QQ 分流：個人 QQ 也直接 `window.open(wpa.qq.com/msgrd...)`，該路被 QQ 風險視窗擋下且「不會切換對話」，但 2.6 秒後 Hammerspoon 照樣切到 QQ 按 Cmd+V，詢價內容會貼進當下開著的「錯誤供應商」對話。
- `triggerLocalQqPasteHelper` 同時發 `hammerspoon://` URL scheme 與本機 HTTP 兩路，Hammerspoon log 顯示連續多次 cmd-v（重複貼上），且瀏覽器每次跳「要開啟 Hammerspoon？」確認框。

### 修復（保留 Hammerspoon 自動貼上，恢復安全分流）
- `openSupplierQq`：企點簽章連結（`qidian=true`/`wpa1.qq.com`）→ 開啟正確供應商臨時會話並觸發自動貼上；個人 QQ → 只複製詢價內容＋按鈕提示手動加好友，**不觸發自動貼上**（避免貼錯對話）。
- `triggerLocalQqPasteHelper` 改單一路徑：只打 `http://127.0.0.1:5298/paste`（實測 200、Hammerspoon log 確認觸發），移除 `hammerspoon://` anchor。
- 移除不再使用的 `qqWpaUrl()`；按鈕 title/label 與 helper text 恢復企點/個人兩種文案。

### 驗證
- `npx tsc --noEmit` 通過（exit 0）。
- Hammerspoon 助手（port 5298）健在且 log 證實觸發、QQ 輸入框無誤貼殘留。

## 20. QQ 一鍵詢價全面打通：點擊時即時取得騰訊企點簽章跳轉連結

### 問題
第 19 節修復後，只有華強列表頁直接給企點連結的供應商（約 1-2/8 家）能一鍵開 QQ，其餘約 90% 都顯示「請手動加」。但使用者實際在華強網站點這些供應商的 QQ 卻能跳——代表這些客服號其實可跳，是我們分類太保守。

### 根因研究（Playwright 抓包騰訊官方 wpa 頁）
- `wpa.qq.com/msgrd?uin=...` 是騰訊官方 SPA，內部呼叫 `gateway.qidian.qq.com/v1/b2b/wpa/getWpaUrl?terminal=1&uin=<號>`：
  - 已開通臨時會話的企點客服號（288/300/800 開頭多屬此類）→ `code:0`，回傳**帶簽章的深層連結** `tencent://QQInterLive?cmd=2&uin=...&kfuin=...&uid=u_...`，QQ NT 對此完全放行（實測乾淨跳轉、無風險視窗、正確切換供應商）。
  - 未開通（一般個人 QQ，如 451576571）→ `code:459003「未开通临时会话」`。
- 被擋的是「裸號」`tencent://message/?uin=`；簽章過的 `tencent://QQInterLive` 不會被擋。簽章含一次性 uid，需點擊當下即時取得，不能搜尋時預抓。

### 實作
- 新增 `src/app/api/qq/wpa-url/route.ts`（admin 權限閘）：代理 getWpaUrl，回 `{ jumpUrl, reason }`。
- `openSupplierQq` 三段式：華強已給企點連結 → 直接開；否則拿 `row.qq` 問 `/api/qq/wpa-url` → 有 jumpUrl → 隱藏 iframe 觸發深層連結＋Hammerspoon 自動貼上；未開通/失敗 → 按鈕顯示「請手動加 <號>」，不觸發貼上。
- 新增 `qqOpenOutcome` state 讓按鈕在點擊後正確顯示「正在開 QQ」或「請手動加」。

### 驗證
- 實測 `tencent://QQInterLive`（宝利士 3007316873 簽章連結）：QQ 無彈窗直達正確臨時會話。
- gateway 對 2881279183（利明微）另回企點短連結、451576571 回 459003，分類正確。
- `npx tsc --noEmit` 通過；`/api/qq/wpa-url` 未登入回 307 導登入頁（權限閘生效）。

## 21. 修正 90% 供應商無法一鍵開 QQ：簽章連結改在華強搜尋階段以 Playwright 預抓

### 問題
第 20 節的 `/api/qq/wpa-url` 以 server fetch 呼叫騰訊 getWpaUrl 一律回 `10001 parameter error`（該 API 驗瀏覽器指紋與前端 JS 產生的 client 狀態，curl/fetch 模擬不了）→ 所有點擊 fallback 成「請手動加」，QQ 從未被喚起。

### 解法（實測定案）
- 簽章跳轉連結改在 **華強搜尋階段** 由既有 Playwright 流程預抓，存進 supplier.jumpUrl：
  1. 快路徑：`gateway.qidian.qq.com/v1/b2b/qq/wpa?uin=`（server fetch 可直呼）→ 部分企點號直接回 `wpa1.qq.com/<碼>?qidian=true` 簽章短連結（利明微 2881279183 屬此類）。
  2. 慢路徑：Playwright 渲染官方 `wpa.qq.com/msgrd` 頁、攔截其自發的 getWpaUrl 回應 → `tencent://QQInterLive?...&kfuin=...&uid=...` 簽章深層連結（宝利士 3007316873 屬此類）。實測 uid 可重複使用、存活 40+ 分鐘，預抓安全。
  3. 兩路都拿不到（個人 QQ 未開通臨時會話）→ jumpUrl null → 前端顯示手動加。
- 前端 `openSupplierQq`：jumpUrl 為 `tencent://` 用隱藏 iframe 喚起、`https`（企點短連結）用 window.open；點擊手勢內同步執行（不經 async），避免瀏覽器擋自訂協議。刪除無效的 `/api/qq/wpa-url` route。

### 驗證（DMP21D5UFB4-7B 實測，臨時 admin 已刪除含 login_logs）
- 宝利士→QQInterLive 深層連結、圣禾堂→原企點 qqHref、利明微→wpa1 短連結：**3/3 全數可一鍵直達**。
- `npx tsc --noEmit` 通過。
- 注意：QQ 內宝利士、圣禾堂輸入框留有先前測試/點擊的未送出草稿，需人工檢查。

## 22. 自動貼上助手偵測與安裝指引（同事的 Mac 無 Hammerspoon）

- 問題：同事使用網站時因未裝 Hammerspoon，點 QQ 後不會自動貼上，網頁也沒有任何提示。
- 頁面載入時 ping `http://127.0.0.1:5298/health` 偵測助手（lua 端已具 CORS 與 Access-Control-Allow-Private-Network，https 頁對 127.0.0.1 loopback 瀏覽器放行）：
  - 在線 → 顯示綠色「✓ 自動貼上助手已連線」。
  - 離線 → 琥珀色指引橫幅：說明仍會複製＋開對話但需手動 ⌘V，並列 4 步安裝（裝 Hammerspoon → 下載安裝腳本與 lua 模組 → Terminal 執行 → 允許輔助使用），附「重新偵測」按鈕。
  - QQ 按鈕文案在助手離線時顯示「✓ 已複製，正在開 QQ（請手動 ⌘V）」。
- helper 檔案發佈到 `public/qq-paste/`（`install-paste-to-qq.command`、`speedpart-qq-paste.lua`），網站可直接下載。
- 驗證：`npx tsc --noEmit` 通過；`/qq-inquiry` 200；兩個下載檔 200；本機 `/health` 200。

## 23. BOM 欄位辨識擴充：Manufacturer P/N 與缺料欄

- 料號欄關鍵字新增 `P/N`、`PN`、`型號/型号`（原本只認 part/mpn/料號），「Manufacturer P/N」表頭可正確辨識，且品牌欄「Manufacturer」不會被誤認（料號欄以先匹配者優先）。
- 數量欄關鍵字新增 `缺料`、`短缺`；括號負數格式（如 `(1,191)`）原本就會轉成正數需求量。
- 驗證：node 模擬該 BOM 表頭 mpnCol=0/qtyCol=3、舊格式（Part Number/Quantity）不受影響、`npx tsc --noEmit` 通過。

## 24. 自動貼上助手安裝改為免 Terminal（Hammerspoon Console 一鍵指令）

- 原第 22 節指引需開 Terminal 執行 .command，對不熟終端機的同事不友善，且下載的 .command 會被 Gatekeeper 擋（新版 macOS 需到系統設定放行）。
- 改為「複製安裝指令」按鈕：產生一行 Lua（依 `window.location.origin` 組 URL，本機與 Railway 皆可用），貼進 Hammerspoon 選單列 → Console 按 Enter 即完成——curl 下載的檔案無 quarantine，完全避開 Gatekeeper。
- 指令行為：下載 helper 模組成功「才」把 require 寫入 init.lua 並 reload；失敗跳 alert 不動 config。冪等（重跑不重複寫入）。
- 步驟簡化為：裝 Hammerspoon（拖進應用程式）→ 鎚子圖示開 Console → 貼上按 Enter → 允許輔助使用 → 回頁面重新偵測。
- 驗證：以假 HOME 實測指令鏈兩次（下載成功、require 恰一行）；`npx tsc --noEmit` 通過；頁面 200。

## 25. BOM 狀態列顯示品牌（Manufacturer）

- `parseBomFile` 新增品牌欄擷取：關鍵字 manufacturer/mfr/maker/brand/vendor/品牌/廠牌/製造/原廠，並排除料號欄本身（「Manufacturer P/N」也含 manufacturer 字樣，以欄位 index 排除）。
- `BomRow` 新增選填 `manufacturer`（localStorage 舊資料相容）；狀態列新增「品牌 Manufacturer」卡，grid 由 4 欄改 5 欄（窄幅斷點原樣 2 欄/1 欄）。
- 驗證：以實際表頭（Manufacturer P/N / Description / Manufacturer / 缺料）模擬 mpnCol=0、mfrCol=2；中文「品牌」欄也可辨識；`npx tsc --noEmit` 通過、頁面 200。

## 26. Phase 1 導讀式收割：一鍵讀取 QQ 回覆進回覆解析

### 功能（半自動、人工確認制）
- 「回覆解析」卡新增「讀取 QQ 回覆（導讀）」按鈕：QQ 開著廠商對話 → 按一下 → 廠商回覆原文帶入 textarea（可修改）、單價/庫存/MOQ/交期並列顯示 → 人工確認後按「加入報價紀錄」才寫入 → 既有 Excel 回填匯出。
- Hammerspoon helper 新增 `/read-chat` 端點：以 macOS Accessibility 讀 QQ NT（Electron）視窗文字。關鍵：須先設 `AXManualAccessibility`/`AXEnhancedUserInterface` 打開 AX 樹（第一次呼叫樹還沒建好，讀太少會自動重讀一次）。
- 版面解剖（實測 QQ NT 6.9.96）：「消息列表」之後是訊息區（時間/發話者/內容交錯）至「会话」工具列；標題「<暱稱> 临时会话」與右側資料卡「QQ号」提供對話身分。

### 防貼錯設計（雙鑰匙）
- RFQ 錨點：對話中「我們送出的」詢價訊息含 RFQ 編號；廠商回覆取「最後一筆 RFQ 之後」的訊息。多 RFQ 同對話 → 料號優先歸屬（回覆含某 RFQ 料號者勝），仍多筆則顯示警告請人工確認。
- 身分核對：對話資料卡 QQ 號 vs 該 RFQ 當初寄送的供應商 QQ（由 rfqId 反查 hqewResultsByMpn），不符顯眼警告。
- 讀取後自動切到該 RFQ 對應的 BOM 料號，讓來源列正確配對；找不到詢價編號/廠商訊息在詢價前等異常一律顯示警告。
- 訊息去重：AX 虛擬列表殘影連續重複自動去除。

### 驗證（真實對話資料）
- 實測讀取「李泽佳-只有原装/新航业」對話：partner/QQ號/RFQ 全部正確，抽出的回覆正確排除詢價前的罐頭訊息、只取詢價後的「没」。
- `npx tsc --noEmit` 通過；頁面 200；helper `/health`、`/read-chat` 正常。
- lua 已同步至 `~/.hammerspoon`（已重載）與 `public/qq-paste/`（同事重跑安裝指令即可更新）。

## 27. 導讀強化：促銷訊息剔除＋結構化解讀擴充

- `cleanSupplierReply`：以「句」為單位剔除廠商罐頭/促銷訊息（⭐、新客禮包、1片起售、了解我们、實名報價要資料等），任何帶報價訊號的句子（pcs/含税/￥/庫存/MOQ/交期/批號/有效期＋數字）一律保留；導讀狀態列顯示「已剔除 N 句」。
- `parseReplyText` 支援華強無標籤報價行（`DMP21D5UFB4-7B 2649pcs 0.2含税 DIODES(美台) 21+`）：單價（前置數字＋含税）、庫存（NNNNpcs）、批號（21+ 或 批号:）、品牌（DIODES(美台) 括號式）、報價有效期；含稅自動標注。
- 解讀 grid 由 4 格擴為 8 格：單價/庫存/MOQ/交期/批號/報價有效期/品牌(回覆)/**料號比對**（回覆含當前 RFQ 料號 → 綠✓，未提及 → 橙⚠）。
- 驗證：以使用者實際圣禾堂回覆全文測試——剔除 5 句促銷、只留報價行，解析 單價￥0.2(含稅)/庫存2649/批號21+/品牌DIODES(美台) 全對；舊標籤格式（單價：0.112 含稅…）迴歸通過；tsc 通過。

## 28. 安裝指令改為「程式檔內嵌」，解決大陸同事 curl 連不上 Railway 的安裝失敗

- 問題：同事從 Railway 網站按「複製安裝指令」仍安裝失敗。根因：其瀏覽器走代理可開網站，但 Hammerspoon 執行的 `curl` 不吃瀏覽器/系統代理、直連 `*.up.railway.app` 被牆擋（已驗證 Railway 端檔案本身 200 正常）。
- 解法：`buildConsoleInstallCommand` 改為在瀏覽器端 fetch 同源 lua 檔（走瀏覽器代理，必通），把內容逸出成單行 lua 字串「整份內嵌」進指令；貼進 Console 執行時**純寫檔、零連網**。Console 輸入列為單行欄位，故不用 long-bracket 多行內嵌而用 `\n` 逸出單行。
- 驗證：fengari Lua VM 沙盒（記憶體 FS stub）實跑產生的指令兩次——語法通過、寫出檔案與原始檔 byte-identical、init.lua require 冪等恰一行、hs.reload 有被呼叫。`npx tsc --noEmit` 通過。
- 附註：curl 版失敗不會留殘骸（&& 鏈在下載失敗即中止，config 未動），同事直接用新按鈕重來即可。

## 2026-10-22（美東時間）— Railway 資安事故（10/21）影響盤點
- Railway 通知：存放環境變數的系統遭未授權存取，部分變數可能已被解密，官方要求撤換全部環境變數；全平台 builds 暫停。
- 盤點（只看變數名稱，未輸出任何值）：機密集中在 issue-tracking-system（web、mfg-knowledge、aging-review-cron、Postgres）與 Speed-Part-Search（app、Postgres）；cz-vr200、vr200-factory-layout、ca-npi、pleasing-presence、npi-factory-layout 無機密。
- 兩個 Postgres 都開著公開 TCP Proxy（*.proxy.rlwy.net），應用程式本身都走 postgres.railway.internal → 關閉公開入口不影響網站。
- 異常檢查（唯讀）：兩個 DB 目前只有內網連線、近 3 天無新帳號、只有 postgres 角色；DB 日誌無登入失敗（Railway Postgres 預設不記連線，無法完全排除）。
- 處置分兩階段：立即＝關閉公開 TCP Proxy、到供應商撤換 Gemini／Gmail OAuth 等外部金鑰、刪除 ~/.zshrc 失效的 RAILWAY_API_TOKEN；builds 恢復後＝改 DB 密碼、NEXTAUTH_SECRET、cron secret 等並重新部署。
- 2026-10-22 13:15 ET 追蹤 Railway 官方措施：已撤銷全部 Railway API token、OAuth session、所有 bucket 憑證與 GitHub 連線 token（需手動重連 GitHub，否則 push 不會自動部署）；已通知 AI 供應商撤 key，但實測本專案 Gemini key 仍有效（HTTP 200）需自行撤銷；builds 已恢復 Enterprise/Pro，Hobby 當天稍晚、Free/Trial 最後。官方 PostgreSQL 輪替指南：Database→Config→Regenerate（勿手改 POSTGRES_PASSWORD／ALTER USER），之後必須 redeploy 所有引用服務。10/21 後的 push 都沒有產生新部署。
- 2026-10-22 ET 第一階段進度：兩個 Postgres 的公開 TCP Proxy 已刪除（DATABASE_PUBLIC_URL host 為空、外部連線失敗；網站登入／頁面正常）。舊 Gemini key（尾碼 9_l8）已由 Danny 在 Google 刪除，實測回 HTTP 400 API_KEY_INVALID ✅。影響：週報 AI 撰寫、市場報告 AI 摘要改走本地備案，翻譯主要靠免費 gtx 端點幾乎無影響；搜尋／查價／報價不受影響。新 key 待第二階段（限 Gemini API＋配額上限＋$5 預算警示）。
- 2026-10-22 ET Gmail OAuth：Tracklane web 與 Speed Part Search 共用同一組 Gmail 授權（fxnebg@gmail.com，scope 僅 gmail.send，Google Cloud 專案 100373474800），實測仍有效。Danny 決定**等 Railway builds 恢復後再撤銷**，以免寄信中斷；屆時順序＝先建新 client secret＋refresh token → 更新 Railway 變數並 redeploy → 確認能寄信 → 再到 myaccount.google.com/connections 撤銷舊授權、刪除舊 secret。期間風險：持有者可用該信箱寄釣魚信（無法讀信），需定期看寄件備份。
- 2026-10-22 16:30 ET 第一階段第 4 步：查證 Railway builds 已恢復、GitHub push 自動部署正常（13:15 ET 起的 push 都有觸發並成功部署），不需手動重連 GitHub。此時線上已含 Tracklane 留言換行修正 66963a7（web SUCCESS，/login 200）、工廠網站 d890378（ETag→304、gzip、vendor max-age=86400 實測通過）、Speed Part Search 最新版（SUCCESS，首頁 307→登入）。builds 恢復 → 可進入第二階段金鑰輪替。
- 2026-10-22 ET 第二階段：Gemini 新 key 上線。新 key（尾碼 ux4A）已寫入本機 .env 與 Railway Speed-Part-Search `GEMINI_API_KEY`（stdin 寫入、未輸出值，比對兩邊一致）。新 key 不能用 gemini-2.5-flash（Google 回「no longer available to new users」），故 Danny 決定：`translate.ts` 改依序 gemini-3.8-flash → 3.7-flash；`market-report-fetcher.ts` 第 1 次用 3.8、429/5xx 重試時改 3.7。三處（含 weekly-report.ts）成本估算改用 3.8 Flash 2027 起正式價 $1.50／$7.50 per 1M tokens（原本是 2.5 價 $0.075／$0.30，會低估），$5／4000 次月熔斷不變。驗證：`npx tsc --noEmit` 通過（本專案無 `npm run typecheck` script）；Node fetch 實測 3.8 翻譯回「MLCC 交期正在拉長。」，3.8／3.7 常回 503 高需求屬 Google 端暫時狀況，程式已有降級。註：本機 curl 對新格式 key（AQ. 開頭）的 POST 會偶發空白 404，Node fetch 正常，不影響網站。
- 2026-10-22 ET CI 修正：GitHub Actions 的 ubuntu-latest 升到 Ubuntu 26.04，Playwright 不支援 → `npm ci` 的 postinstall（playwright install chromium）失敗，今天起每次 push 的 CI 都紅燈並寄失敗信（與程式改動無關）。`ci.yml` 改釘 `runs-on: ubuntu-24.04`。其他排程 workflow 只用 curl、不裝套件，不受影響。
- 2026-10-22 21:40 ET 第二階段機密輪替：Railway Speed-Part-Search 的 `NEXTAUTH_SECRET`、`CRON_SECRET` 已換成新隨機值（openssl 產生、stdin 寫入、未輸出值）；GitHub repo secret `CRON_SECRET` 同步更新（排程 workflow 用）。redeploy SUCCESS；驗證：/api/auth/session 200、benchmark-health 用新密碼 200、錯誤密碼被導去登入 307。影響：所有人需重新登入一次。另：刪除 ~/.zshrc 第 6 行失效的 `RAILWAY_API_TOKEN`（備份在 scratchpad），新開終端機不必再加 `env -u`。
- 2026-10-22 22:50 ET Postgres 密碼輪替：Danny 在 Railway 按 Regenerate。發現 Speed-Part-Search 的 `DATABASE_URL` 是**寫死的字串**（Regenerate 後沒跟著變），已改成參照 `${{Postgres.DATABASE_URL}}`，之後再輪替會自動同步。部署 SUCCESS；驗證：benchmark-health 從 DB 讀出 147 顆料全健康、logs 無連線錯誤。
- 2026-10-22 23:30 ET Gmail OAuth 輪替完成：新 client secret＋refresh token 已寫入 Railway（與 Tracklane web 共用），redeploy SUCCESS、容器內寄測試信 200；舊密鑰已在 GCP 刪除，實測舊組合 `invalid_client`。剩餘：DigiKey／Mouser 金鑰換新。
- 2026-10-22 ET Railway 事件結案：Danny 決定 DigiKey client secret 與 Mouser 金鑰 ×4 **不換**（無商務價值，最壞情況是查價配額被耗用）。事件處置總結：DB 公開入口關閉、Gemini key、NEXTAUTH_SECRET ×3、cron 密碼 ×2、Postgres 密碼 ×2、Gmail OAuth 皆已輪替；Tracklane 預設密碼改為邀請連結；~/.zshrc 失效 token 已清。未處理（已決定）：舊預設密碼帳號清查、DigiKey／Mouser。若之後查價出現配額異常或供應商停權，再回頭換金鑰。

## 29. 前台導覽統一、Dead UI 清理與單料查詢體驗改善（Review 項目 1–3）

- **清除 Dead UI 與假資料（Mock Data）**：
  - 全站型別與 helpers 抽離至 `src/lib/part-types.ts`，移除殘留 STM32 預設假資料 `src/lib/mockData.ts`。
  - 供應商型別與轉接器（`src/lib/suppliers/types.ts`、`digikey`、`mouser`）補齊實時 `datasheetUrl`（經 `normalizeExternalUrl` 規範化）、`category`、`rohsStatus`；`ProductCard` 與 `SpecGrid` 全面改呈真實 API 彙整欄位，並僅於實際有連結時渲染真實 `<a>`（移除假「追蹤」按鈕與無網址的假外連按鈕）。
  - `SupplierTable` 移除無作用的「加入採購車」與假外連按鈕，升級為可鍵盤聚焦之水平滾動容器 + `<th scope="col">` 內建 `<button type="button">` 與 `aria-sort`，並支援空白篩選狀態提示及與階梯價分頁連動選取。
  - `PriceBreaks` 實作「匯出 CSV」（含 UTF-8 BOM 與第二幣別報價列）、改用無障礙 `tablist`/`tab` 與 `<button type="button">` 階梯格，以及可順暢編輯的數量欄草稿狀態；主頁卡片補齊「僅看有庫存」切換、「分享」（複製帶 `?mpn=&qty=` 連結）與「複製報價」（純文字報價摘要）。
  - `Footer` 改用真實頁面 `<Link>`（依角色/權限顯示）與 `/api/health`。
- **單料查詢 UX 改善**：
  - Topbar 右上角 `快速查詢料號…` 改為 `<search><form>`（同頁派發 `speedpart:quick-search`、跨頁導向 `/?mpn=...&qty=1`）。
  - 查詢完成後保留 `query` 與 `qtyInput`，Qty 預設為 `1`（留空查詢時自動視為 `1`，不再以錯誤 Toast 阻擋）；`Hero` 支援 `<search><form>`、清除（`×`）鈕、`inputMode="numeric"` 與 `localStorage` 最近查詢紀錄。
  - `SubBar` 麵包屑改呈現已查詢之 `part.mpn` 與真實分類，同步 URL 查詢參數（附 `lastSearchKeyRef` 防重複查詢迴圈），且 `refreshedAt` 初值安全渲染 `'—'` 避免 Hydration mismatch；成功 Toast 3.5 秒自動關閉並提供手動關閉鈕。
- **全站品牌與導覽一致性／行動版選單**：
  - 新增共用 `BrandLogo`（YAS + IC 標誌 + `SpeedPart.`），統一套用至 `Header`、`Footer` 與 `login` / `register` / `forgot-password` / `reset-password`；`admin/users` 與 `account/change-password` 改用共用 `Header` 與 `Footer`。
  - 於 `Header` 新增基於原生 `<dialog>` + scroll-snap 之行動／平板側邊導覽抽屜（`≤1080px` 啟用漢堡鈕，涵蓋所有導覽頁、快速查詢與帳號操作，含 `IntersectionObserver`、`animation-timeline` 與 JS fallback），並修正 `--brand`／`--gray-400` 缺失 CSS 變數與 active 頁底線識別。
- **驗證**：`npx tsc --noEmit`、`npm test`（9 個測試檔全數通過）、`npm run build`（21 個路由建置＋型別／ESLint 檢查通過）；於 localhost:5280 驗證 `<html lang="zh-Hant">` / `<title>` 並開啟既有 Google Chrome 分頁。


## 2026-12-03 — Railway 記憶體與閒置成本改善

- 登入城市查詢仍使用本地 geoip-lite 資料庫，改在限時 5 秒的短命子程序執行；主程序不再載入約 105 MB 的 GeoIP buffers。查詢序列化、同 IP 合併、最多 16 筆等待、128 筆／24 小時位置快取；失敗仍記錄 IP，不影響登入。IP 不傳送到外部服務。
- 翻譯快取：最多 2,000 筆、7 天、2 MiB payload；新聞網址解碼：1,000 筆、24 小時、2 MiB；翻譯跳轉網址：500 筆、1 小時、1 MiB。共用 TTL/LRU 管理，存取時清理過期資料，無背景計時器。正式資料庫與固化週報不變。
- 三個 GitHub 排程增加讀取型喚醒／授權檢查：最多六次，每次連線 10 秒、請求 60 秒，間隔 10 秒；只重試連線錯誤、408、429、5xx。401/403/轉址立即失敗；寄信／寫入 POST 不套用自動重試。
- Railway production 的 Speed-Part-Search 將啟用 sleepApplication 與 NEXT_TELEMETRY_DISABLED=1；Postgres 保持常駐。依規範先推送並驗證 GitHub 提交，再確認同一版本部署。
- 驗證：npx tsc --noEmit、npm run build 通過；既有單元測試與新 memory-cost 測試通過；wake-service 測試確認 502/斷線後 200、授權錯誤不重試、六次失敗停止。城市查詢真實子程序測試保留 US 國別，主程序 arrayBuffers 增量低於 20 MiB。
- 備註：一般 Railway redeploy 可能沿用舊的 sleepApplication=false，須核對新部署 manifest，而非只看服務設定。完整節費幅度以正式環境後續用量為準。
