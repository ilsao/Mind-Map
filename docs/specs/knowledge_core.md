# 教材核心與 CLI

- CORE-1　[教材合約](../knowledge-spec.md) 定義 v1 介面。由 `core/schema.ts` 匯出 JSON Schema；CLI 和 Vite 共用 `load(root, selected, mode)`。預設驗證全部教材，回傳課程、受檢 ID、錯誤與警告。錯誤含檔案與欄位，阻止正式建置。合法的 stub 只產生提示。
- CORE-2　節點 ID 獨立於標題和順序。parent 形成森林，語意邊允許循環。coverage 依明列目標與 requires 閉包計算，內容完整度和查證分開。
- CORE-3　CLI 建立課程及節點不覆寫既有檔案。單節點查詢只讀該檔，變更驗證涵蓋 Git 變更所屬的完整課程。成功退出 0，錯誤退出 1，支援 JSON。

驗收用 `tests/core.test.ts`（CORE-1、2）、`tests/cli.test.ts`（CORE-3）及 `tests/authoring.spec.ts`（全部）。例如建立新課與兩節點，讓先修引用不存在的 ID，驗證失敗後修正，確認新課可直接瀏覽。
