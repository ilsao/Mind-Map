# 靜態交付

- SITE-1　`npm run build` 產生 `dist/`，Vite 使用相對路徑，支援專案子目錄與雜湊路由。無效教材須使建置失敗。`npm run offline` 將同一批資料嵌入獨立 HTML。
- SITE-2　`main` 是預設原始碼分支。GitHub Pages 從 `gh-pages` 根目錄部署，只發布通過檢查的靜態建置與空白 `.nojekyll`。更新保留分支歷史。每次推送 main 都須通過 npm run check 才能發布同一份產物，過期版本跳過發布。

驗收用 `tests/authoring.spec.ts`、`tests/browser.spec.ts`（SITE-1）。SITE-2 在子路徑掛載建置後執行 `npm run smoke -- <網站根網址含尾斜線>`，開啟 `#/algorithms/map/dijkstra` 確認圖解與節點。發布後核對 GitHub Pages 來源、部署版本及工作結果。

正式首頁內嵌同版教材清單，避免舊目錄隱藏新增教材。Pages 另以 study.html 提供單檔版，支援相同雜湊網址。發布後核對兩個公開頁面的內容與測試過的建置一致。
