# 自動交付與期末教材

- SITE-2 延續 GitHubPages_decision.md 的相對路徑與現有 gh-pages 發布來源。Pages 設定 API 拒絕切換來源（403）。依 GitHub 的 [Pages 建置 API](https://docs.github.com/en/rest/pages/pages#request-a-github-pages-build)，推送後明確要求建置，避免依賴 GITHUB_TOKEN 觸發另一個工作流程。
- UI-4 沿用節點的 parent 與順序形成章節，保留所有舊網址。調整空教材端到端測試，建立教材後先從首頁進入。
- 課程網頁連線受阻。依提供的圖片列出目標，自編推導標為未查證，不杜撰講義內容。
