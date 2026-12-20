# 自動交付與期末教材

- SITE-2 延續 GitHubPages_decision.md 的相對路徑與現有 gh-pages 發布來源。Pages 設定 API 拒絕切換來源（403）。依 GitHub 的 [Pages 建置 API](https://docs.github.com/en/rest/pages/pages#request-a-github-pages-build)，推送後明確要求建置，避免依賴 GITHUB_TOKEN 觸發另一個工作流程。
- UI-4 沿用節點的 parent 與順序形成章節，保留所有舊網址。調整空教材端到端測試，建立教材後先從首頁進入。
- 課程網頁連線受阻。依提供的圖片列出目標，自編推導標為未查證，不杜撰講義內容。

## 附件與驗收

收到 16 份課堂 PDF 後改以附件原文為準。12 份 handout 優先，僅貪心、DP 和 SCC 使用 15、16、18 的投影片。17-GraphTraversal 與 BFS、DFS 講義重疊，故未引用。原文節錄整理換行、符號與程式縮排。引用記錄檔名與 PDF 頁碼，未上傳原始 PDF。中文推導與練習另外標示。考試範圍以手寫圖為主，另含附件延伸小節，未經授課者確認。

- 首頁和期末內容的新增測試在實作前各自失敗。改版後 npm run check 通過，原示例中的 complexity、routing 仍是刻意保留的未完整節點。
- npm run smoke -- http://127.0.0.1:4356/Mind-Map/ 核對 3 門教材、64 份資料。首輪 Actions 50587716716 與 Pages 50587820884 成功。
- 複測發現連續新增節點時可能未等到上一輪熱載入，另一輪測試也碰到 4173 埠衝突。改為逐節點斷言並循序執行。最終 npm run check 通過 15 項 Node、13 項 Playwright。另以 390px 寬開啟 31 個知識點與 25 個虛擬碼區塊，無頁面例外。
- GitHub 50588688594 的 check 步驟失敗，publish 正確跳過。環境無法存取日誌下載主機，故在 Actions 中加入 Playwright github reporter，使失敗斷言直接出現在提交註解。保留全部測試。
