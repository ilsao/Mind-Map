# MindAtlas 設計決策

## 目標與邊界

外部代理拿到教材後，能從大綱開始、逐次補齊單一概念，學習者可在同一份資料上看結構、讀推導與檢查考試範圍。第一版使用靜態交付，不需要帳號、資料庫、金鑰或內建模型。驗證只能判斷證據欄位與結構，事實、來源品質及證明仍需獨立審閱。

## 實作前的選擇

1. **每個節點一份 YAML，區塊使用 Markdown 字串。** 單一 JSON 檔會增加合併衝突及代理讀取成本。MDX 能執行程式碼，需信任作者。YAML 的 `|` 可保留 LaTeX 反斜線、程式碼與段落，代價是需要正確縮排。禁止不明欄位、重複鍵及別名展開。課程內以不可變 slug 引用，跨課程以 course.node 尋址。v1 關係限課內，避免局部更新牽動其他課程。
2. **組織與語意分開。** 一個可選的 parent 產生 contains，根節點由課程統合。多條有向語意邊獨立存在，閱讀順序依階層及固定排序生成。課程的 nodes 是唯一內容來源。範圍明列目標與對應節點，空清單有「尚缺教材」的意義。
3. **一次定義，兩種消費者。** Zod 4 strict objects 可同時提供 TypeScript 型別、逐欄錯誤與 JSON Schema 匯出，減少手維 schema 和型別偏差。比較過 Ajv 的 compile/validate 流程。跨檔案與型別內容規則由同一個 Node 載入器處理。CLI、Vite 開發伺服器、正式建置共用。以課程為最小增量驗證邊界，可捕捉刪除後失效的反向參照。
4. **建置時渲染。** 參考 unified / react-markdown 的 remark + rehype 管線，將 Markdown、GFM、KaTeX、highlight 與 Mermaid 子集在 Node 編譯，避免瀏覽器每次解析與打包大型轉譯器。阻擋原始 HTML 與任意協定，圖解輸出隔離為圖片。靜態索引只含探索與篩選所需欄位，詳情按需載入。代價是教材變更要重建靜態輸出。
5. **React + Vite、HTML 節點和 SVG 線條。** 比較 React Flow 的編輯器式節點與 D3 層級圖。此處只需閱讀、摺疊和導覽，採用依可見子樹高度配置的雙向心智圖，保留原生按鈕、鍵盤和自訂排版。非樹狀依賴圖交給 Dagre 排序布線。手機優先維持文字大小，允許平移。所有檢視共用同一課程索引。
6. **學習記錄分離。** localStorage 僅記錄使用者明確勾選的五種能力與書籤，以完整 ID 為鍵。瀏覽行為不推定掌握，不傳送紀錄。跨裝置同步與自適應評量超出第一版。

## 作者合約與驗收順序

- 先建立 v1 schema、決定性探索、驗證器和範圍分析。以測試證實重複、缺漏、環、無效連結、來源及不支援類型能定位檔案與欄位。
- 將最短操作路徑放在 AGENTS.md，完整契約放在 docs/knowledge-spec.md。代理用 CLI 產生課程與節點，編輯 YAML 後驗證，無手動註冊與索引。
- 建立四個檢視、詳情和主動回想功能。用機率和最短路徑兩份獨立教材驗證表示能力，保留部分未完成節點。
- 以獨立暫存課程模擬代理從建立到修復、驗證及瀏覽，記錄文件數、步驟、無關檔案、修復次數與前端改動。另驗證正式建置、桌面與手機、個人記錄隔離。

## 交付與離線閱讀

雲端環境沒有預設的 HTTP 預覽入口，因此另提供選用的單檔建置。它透過 vite-plugin-singlefile 內嵌程式、字型與相同的編譯後教材。一般網站繼續使用按需載入，離線檔案則以較大的首次讀取換取無伺服器閱讀。兩者不增加新的編寫格式。

## 參考

實作前查閱下列官方套件隨 npm 發布的說明、API 與示例。網站直連在此環境受限。

- [Vite](https://www.npmjs.com/package/vite)、[React Flow](https://www.npmjs.com/package/@xyflow/react)、[D3 hierarchy](https://www.npmjs.com/package/d3-hierarchy)、[Dagre](https://www.npmjs.com/package/@dagrejs/dagre)
- [Zod](https://www.npmjs.com/package/zod)、[Ajv](https://www.npmjs.com/package/ajv)
- [react-markdown](https://www.npmjs.com/package/react-markdown)、[remark-math](https://www.npmjs.com/package/remark-math)、[rehype-katex](https://www.npmjs.com/package/rehype-katex)、[KaTeX](https://www.npmjs.com/package/katex)、[beautiful-mermaid](https://www.npmjs.com/package/beautiful-mermaid)
