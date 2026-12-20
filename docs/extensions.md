# 擴充與遷移

## 資料流

1. `core/schema.ts` 是結構定義，`core/vocabulary.ts` 提供區塊、關係、內建型別、查證和來源詞彙。`schemas/*.v1.json` 是對外的衍生輸出，須以 `npm run schemas` 產生並納入版本控制。
2. `core/documents.ts` 解析 YAML 並套用 schema。`core/load.ts` 依路徑探索並驗證跨檔關係、層級環和必要區塊，產生依閱讀順序排列的節點索引。查詢單一節點只讀該檔；列課程只讀課程清單。查詢可在修復期間回傳仍能解析的資料，不能取代 validate。
3. `core/markdown.ts` 將 Markdown 轉成 HTML。編譯器拒絕原始 HTML、外部圖片與非 HTTP(S) 的外部連結，解析節點連結。KaTeX 關閉信任模式；Mermaid 子集在編譯時產生 SVG，以圖片呈現。前端只把編譯器輸出交給 HTML 容器，不接受外部輸入的 HTML。升級 Markdown 外掛或改動轉換邏輯時應重跑渲染與拒絕測試。
4. `core/graph.ts` 產生雙向索引查詢、先序閱讀和考綱計算。`vite.config.ts` 於開發時監看課程根目錄，異動後使快取失效並重載；正式建置只寫出通過驗證的教材。`knowledge/catalog.json` 為課程清單，`knowledge/<course>/index.json` 包含探索索引和範圍，`knowledge/<course>/nodes/<id>.json` 是單一節點的已轉譯區塊。離線模式內嵌同一批輸出。`dist/`、`offline/`、`test-results/` 和工具快取皆非教材，不手動編輯。
5. `src/layout.ts` 負責兩種圖的座標與線條，`src/useViewport.ts` 管理平移縮放。`src/Study.tsx` 使用同一套區塊元件處理詳情與閱讀。`src/App.tsx` 管理 `#/<course>/<map|dependencies|read|scope>/<node>` 路由和獨立學習記錄。localStorage 以 `mindatlas:v1:<course>` 儲存，內層以節點 ID 對應使用者主動設定的書籤與能力。

## 擴充點

### 只新增知識類型

在 course.yaml 設定類型與所需區塊。建立節點時指定 `--type lab` 即可使用預設圖示和通用區塊。本課以外不受影響。

```yaml
types:
  - id: lab
    label: 實驗
    required: [explanation, example, assessment]
```

若多門課都需要同一類型，可依下方的版本規則將它提升至 builtins。先檢查既有課程沒有相同 ID。

### 新增區塊或關係

一般教材優先使用既有 Markdown 區塊加上標題。若要引入新語意，例如新的例題提示區塊：

1. 更新 `blockLabels` 並提供標籤。Kind、Zod 列舉、型別規則和通用折疊渲染會沿用同一份詞彙。需要額外資料時，在 blockSchema 明訂欄位和驗證。涉及可信 HTML 的新轉譯器放在核心，避免執行教材內的程式。
2. 若僅需樣式，在 `src/study.css` 加入相應的 `.block` 類別。只有需要新操作時才改 ContentBlock。保留 provenance、引用、收合和鍵盤操作。
3. 新的純語意關係在 `relationLabels` 註冊，說明方向與反向名稱，明訂是否影響範圍計算。只有 parent 可改變包含階層。新增檢視時以 CourseIndex 和渲染後的區塊為輸入，請勿維護額外教材副本。
4. 記錄相容性、更新規格、匯出 schema、補上正反例與測試，執行 `npm run check`。目前 KaTeX 的 override 使 remark 和 rehype 共用同一套已修補版本與字型，升級時確認套件相容與公式測試。

## v1 相容性政策

- v1 僅接受整數版本 1，未知版本、型別、欄位及區塊會失敗。純教材編輯、註冊本課類型與不變更資料意義的呈現修正沿用版本。相容新增必須讓所有有效的既有 v1 教材仍可讀。發佈新詞彙時先更新讀取工具，再發佈需要它的教材。舊工具會拒絕新詞彙，避免默默遺失內容。
- 刪改欄位、變更方向、收緊既有合法值或改變語意時提高主版本。在新分支或既有版本控制的可回復狀態測試一次性轉換。先輸出舊版索引、雙向邊、範圍報告與來源；逐檔轉換並保留所有穩定 ID，先驗證暫存目錄，再逐課切換。比較新舊節點、關係、範圍、連結、引用與書籤識別碼，測試通過再交付。失敗時回復整批教材與相應讀取工具。
- 不把個人進度寫回教材。若不得不更動 ID，另提供舊新對照和獨立的學習記錄遷移，不可沿用舊 ID 代表新概念。v1 是首版，尚無歷史格式需要轉換。
