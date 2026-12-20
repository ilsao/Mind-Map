# MindAtlas 首次發布

## 要求與決策

- 完整專案推送至 `ilsao/Mind-Map`，預設分支為 `main`。依 [原架構決策](../../KnowledgeFramework_decision.md) 延續 Vite 相對路徑與靜態教材，不需新增後端。
- 沿用附件的規格、測試、複查、產物管理與提交規則。由代理依驗收結果自主推進，保留既有教材入口。新增[元件規格](../specs/)作為各項測試的對照。
- GitHub 拒絕透過 API 建立 Pages 設定（403）。首次推送 `gh-pages` 後 GitHub 自動啟用分支發布，已透過 Pages API 核對來源。因此採用內建部署流程，無需另外配置工作流程或金鑰。

## 發布方式

後續更新網站時，從乾淨的 `main` 執行 `npm ci` 和 `npm run check`，依 [SITE-2](../specs/delivery.md) 測試子路徑。把通過驗證的 `dist/` 內容及空白 `.nojekyll` 放到 `gh-pages` 根目錄，保留提交歷史並正常推送。核對 Pages 部署版本與結果。只推送 `main` 不會更新網站。

## 首次驗證

- Node.js 24.22.3，來源 `d4ad398`。執行 `npm run check`，14 項 Node 測試與 11 項 Playwright 測試通過。
- `npm run smoke -- http://127.0.0.1:4321/Mind-Map/` 驗證首頁與 32 份 JSON。Playwright 開啟 Dijkstra 深層連結，確認圖解及 17 個節點。
- [GitHub 部署工作 50586866941](https://github.com/ilsao/Mind-Map/actions/runs/50586866941) 成功，發布版本 `c924653`。Pages API 回報 built，來源為 `gh-pages` 根目錄。雲端代理拒絕與 `ilsao.github.io` 建立 HTTPS 通道，因此尚未從此環境驗證公開網址的 HTTP 回應。
