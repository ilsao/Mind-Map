# MindAtlas 知識地圖

[演算法期末 · 直接閱讀](https://ilsao.github.io/Mind-Map/study.html#/algo-final/read/greedy) · [期末心智圖](https://ilsao.github.io/Mind-Map/study.html#/algo-final/map)

[開啟 MindAtlas 線上版](https://ilsao.github.io/Mind-Map/) · [GitHub Pages 發布紀錄](docs/decisions/GitHubPages_decision.md)

將教材寫入獨立的 YAML 節點，即可產生繁體中文的互動心智圖、依賴圖、線性閱讀和考試範圍。內容使用 Markdown、KaTeX、程式碼與圖解。網站為靜態檔案，無需後端、帳戶、資料庫或模型金鑰。

**教材作者或外部代理**請先讀 [AGENTS.md](AGENTS.md) 和 [教材合約 v1](docs/knowledge-spec.md)。這兩份文件涵蓋完整建課流程。網站供探索、閱讀與自評，新增與修改教材在檔案中進行。

## 啟動

在專案根目錄使用 Node.js 24 和 npm，最小支援版本為 Node 22.18（原生執行可移除型別的 TypeScript）。

```sh
npm ci
npm run validate
npm run dev -- --host 0.0.0.0
```

Vite 使用連接埠 3000，已占用時會退出。僅本機使用時執行 `npm run dev` 即可。雲端預設專案位置為 `/workspace/Mind-Map`。若 npm 的預設快取目錄不可寫，安裝時指定 `npm ci --cache /workspace/scratch/npm-cache`。套件下載使用 npm registry，教材編譯和網站執行無須外連。請勿將開發伺服器直接暴露至公開網路。

- 首頁可搜尋教材，選擇封面開啟心智圖，或展開章節閱讀小節。點選左上角 MindAtlas 回書架。根節點是章，子節點依教材順序列為小節。
- 從頂部選單切換課程或檢視方式。點中央課程卡片可讀課程介紹和來源。
- 拖曳畫布、用滾輪或雙指縮放。點分支旁的加減符號收放節點，下方工具可回到全圖。手機和大型課程預設收合分支。
- 用 `/` 或 `Ctrl/⌘ + K` 搜尋節點，方向鍵與 Enter 可選取。用 Esc 關閉對話框或詳情。
- 實線表示包含關係，預設隱藏語意邊。啟用「顯示關聯」後，可從「篩選」指定關係。依賴圖的「需要先修」箭頭由待學概念指向其先修。
- 點節點顯示內容。可隱藏證明、逐步推導、放大圖解或揭露練習答案。書籤和五項自評只保存在同一瀏覽器、同一來源的 localStorage，不會寫入教材或上傳。清除瀏覽資料會移除紀錄。
- 用考試範圍下拉選單切換考綱，檢查尚缺目標、範圍外先修和未核實節點。**結構驗證、作者查證與個人能力分開計算。**

## 建立課程

以下從零建立一門課與兩個待補節點，無需修改框架。請依自己教材替換 ID 與標題。命令不覆寫同名檔案。

```sh
node core/cli.ts course create physics --title '物理學'
node core/cli.ts node create physics motion --title '運動學'
node core/cli.ts node create physics speed --type definition --title '速率' --parent motion
node core/cli.ts node list physics --json
node core/cli.ts validate physics
```

在 `courses/physics/nodes/speed.yaml` 增加區塊，把 status 改成 partial 或 complete。執行 `node core/cli.ts validate --changed` 後，開發頁會自動載入合法內容。使用 `node core/cli.ts --help` 列出其他命令。每個命令支援 `--json`。試寫教材時可以指定 `KNOWLEDGE_DIR` 為另一個課程根目錄，CLI 與 Vite 必須使用相同設定。

| 參考資料 | 可觀察的能力 |
|---|---|
| [最小範例](examples/minimal) | 只有大綱也能驗證及瀏覽 |
| [最短路徑演算法](courses/algorithms) | 鬆弛、Dijkstra、Bellman–Ford、DAG、執行追蹤、不變量、圖解、複雜度 |
| [機率與條件期望](courses/probability) | 可數分割、全期望、全變異數、隨機和、假設與反例 |

兩門課為獨立範例，內容標為未核實，供演示和測試。最短路徑刻意保留 `complexity`（部分完成）與 `routing`（待展開），考綱也包含尚無教材的目標。這兩個提示屬於預期結果。請依課堂原始資料查證後再作正式考試準備。

## 建置與測試

| 命令 | 結果 |
|---|---|
| `npm run typecheck` | 檢查核心、CLI、設定、介面與測試的 TypeScript |
| `npm run smoke` | 在服務啟動後核對首頁、索引和每個節點，預設檢查 3000 埠 |
| `npm test` | Node 測試，含結構、覆蓋、Markdown、排版、Git 變更與 CLI |
| `npm run build` | 型別檢查及靜態網站 `dist/` |
| `npm run preview` | 在連接埠 4173 檢視已建置的網站 |
| `npm run offline` | 產生含課程、圖解和字型的 `offline/index.html` 單檔版 |
| `npm run test:e2e` | 建置一般版、單檔版後用 Playwright 測試，使用連接埠 4173、4174 |
| `npm run check` | 依序驗證教材、執行 Node 測試、建置與瀏覽器測試 |
| `npm run schemas` | 從核心重新匯出 v1 JSON Schema |

Playwright 優先使用 `CHROMIUM_PATH`，其次使用已安裝的 `/usr/bin/chromium`。兩者都沒有時，先執行 `npx playwright install chromium`。執行全套測試需要 Git、可用的本機測試埠和 Chromium。測試建立的暫存課程與暫存 Git 儲存庫獨立於使用者的工作目錄，結束後清除。

交付時將整個 `dist/` 部署到靜態 HTTP 伺服器並保留相對路徑。一般版按需取回 JSON，需要 HTTP。單檔版將相同資料嵌入 HTML，適合離線閱讀，資料量會隨課程增長。瀏覽器或機構政策可能限制本機檔案與儲存，網路版和單檔版不共用學習紀錄。教材修改後需重建才能更新已交付的檔案。兩種建置都包含全部公開教材，請先確認分享權限，使用說明中列出第三方套件授權。

## 維護文件

- [設計決策與取捨](KnowledgeFramework_decision.md)
- [擴充、版本與遷移](docs/extensions.md)
- [驗收方式與代理操作成本](docs/acceptance.md)
- [機器可讀 Schema](schemas)
