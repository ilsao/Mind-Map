# MindAtlas · 代理開發與課程編寫

使用現有 checkout。每個雲端任務已有獨立環境，除非使用者要求，勿建立 worktree。Node 24、`npm ci`。以下指令在儲存庫根目錄執行。

## 教材編寫

1. 只需讀本檔與 [v1 合約](docs/knowledge-spec.md)。先用 `node core/cli.ts course list --json`、`node core/cli.ts node list <course> --json` 找現有概念。範圍先列明考點，缺漏用空陣列。
2. 新課用 `node core/cli.ts course create <course> --title '課名'`。新節點用 `node core/cli.ts node create <course> <id> --type definition --title '標題'`，可加 `--parent <id>`。生成 stub 即可瀏覽。只編輯 courses/<course>/ 的 YAML，無需改前端或登記索引。
3. 用 `node core/cli.ts node inspect <course>.<id>` 與 `node core/cli.ts graph dependencies <course>.<id>` 取回單一節點和雙向關係。重用 ID，保留證據，新增內容先標 unverified。不要把推導當作教材原文。不要編造來源或查證狀態。
4. `node core/cli.ts validate <course> --json`，依 file/path 修正後重跑。也可 `validate --changed`。用 `graph incomplete <course>` 與 `coverage <course> [scope]` 回報待補教材、範圍外先修和未核實項目。結構通過不等同內容正確。
5. 框架開發見 README。修改 schema 後以 `npm run schemas` 同步匯出，提交前執行 `npm run check`。保護使用者既有教材、工作區改動和學習紀錄。

## 規格導向的自主開發

以下流程適用於框架、工具和交付行為的變更。純教材工作沿用上方的兩份文件入口。代理負責維護規格、實作、獨立複查與驗收，依驗證結果推進各階段。

1. **界定範圍。** 檢查 Git 狀態、[架構決策](KnowledgeFramework_decision.md)、README、環境與建置設定、相關元件、呼叫端及測試。列出需求 ID、預計改動檔案與驗證方式。只修改達成任務所需的內容，保留既有格式、術語、介面與未提交變更。無關發現另列。
2. **先研究再設計。** 新功能先查官方文件、權威教材與成熟開源實作，比較替代方案、相容性和成本。按任務規模記錄來源、結論與無法取得的資料，禁止杜撰。
3. **同步規格。** 每個元件在 `docs/specs/<component_name>.md` 維護一份權威規格，檔名採小寫與底線。現有入口為 [核心](docs/specs/knowledge_core.md)、[學習網站](docs/specs/study_app.md)、[交付](docs/specs/delivery.md)。共用教材格式直接引用 v1 合約。規格缺漏時依任務、現有介面與測試補齊；有衝突時依明確需求和可驗證證據採取最小相容方案，記錄依據與影響。不確定且不可逆的變更保留原狀，繼續獨立工作並報告限制。
4. **先測試。** 依下節建立並執行基準，確認新增案例的失敗原因確實是尚未實作的行為。
5. **實作與整理。** 維持單一正式實作與穩定名稱，元件僅透過已定義的介面交換資料。更新受影響的呼叫端、入口、預設值、設定與文件。公開介面加型別與文件註解，說明前提、回傳、例外及不變量。實作後跑測試，精簡後再跑一次。禁止在錯誤輸入時悄悄切回舊實作。
6. **獨立複查。** 另做一輪以原始需求、規格、測試和最終 diff 為依據的審查，檢查反例、下游影響、遺漏及越界變更。修復範圍內的問題並重跑受影響檢查。只撤回本次工作造成的無關修改。

規格可跨多個檔案。Requirements 與 Design 標題均可省略。需求用穩定 ID 描述目的、可觀察行為、公開介面、限制、驗收準則及端到端範例。設計以 ID 對應資料結構、演算法、依賴和執行流程。

## 測試與隔離

- 把案例對應到元件、需求 ID 和驗收準則。按有效、無效、邊界、例外與交互作用分組。單元測試隔離公開行為，端到端測試從實際入口覆蓋預設、明確選項、失敗、持久化與重載。
- 基準確立後以新增測試補足涵蓋。只有斷言、樣本、容差或設定與規格不符或需求已改變時才改動既有測試，記錄理由並重新核對預期值。不得為求通過而弱化檢查。
- 僅使用本地樣本或獲授權的運算環境。隔離生成的程式，限制資源、輸入與可存取檔案，排除憑證及無關資料。文件任務不包含向 Notion 或其他外部服務寫入的權限。
- 執行 `npm test`、`npm run test:e2e` 或完整的 `npm run check`。驗證運行中的網站用 `npm run smoke`。分別列出通過、失敗、跳過與受阻的檢查。

## 決策、產物與提交

- 每項開發或修改任務起始時建立 `docs/decisions/<TaskName>_decision.md`，持續區分明確需求、沿用決策與來源、新假設、取捨、替代或偏離的理由與影響。結案逐項核對功能測試、原始需求、下游入口、最終差異與決策一致性。記錄實際指令、結果、路徑、版本、工作 ID 及殘留風險。
- 實驗方法、設定或實作變更後，追查結果、日誌、檢查點、暫存腳本和報告的依賴。只清理已被驗證結果取代、無引用且不再用於重現、比較或回歸的本次產物。保留原始證據、識別碼、必要基線與用途不明的檔案。記錄清理項目、理由與查核證據。
- 每個可獨立驗證的邏輯單元完成後，檢查 staged diff、執行相關測試並自動提交。分開不同目的的變更，不提交暫存輸出、憑證或他人變更。保留既有歷史。推送、合併及發布限於任務授權範圍。
- 提交訊息採英文祈使句 `type(scope): description`，可省略括號及 scope。類型為 feat、fix、perf、refactor、test、docs、style、build、ci、chore、revert。必要時在內文解釋動機。結案列出短雜湊、提交訊息、未提交變更與驗證限制。

## main 自動部署

每次推送 main 都由 `.github/workflows/pages.yml` 安裝鎖定依賴與 Chromium、執行 `npm run check`。測試失敗時停止發布，修復後重新推送。僅最新且通過的提交可由 publish 工作同步測過的 dist 至 gh-pages 並要求 Pages 建置。交付時核對 Actions 的提交版本、兩個工作結果與 Pages 部署狀態。不要手動推送產物跳過測試。
