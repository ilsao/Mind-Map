# MindAtlas · 課程作者入口

使用現有 checkout。每個雲端任務已有獨立環境，除非使用者要求，勿建立 worktree。Node 24、`npm ci`。以下指令在儲存庫根目錄執行。

1. 只需讀本檔與 [v1 合約](docs/knowledge-spec.md)。先用 `node core/cli.ts course list --json`、`node core/cli.ts node list <course> --json` 找現有概念。範圍先列明考點，缺漏用空陣列。
2. 新課用 `node core/cli.ts course create <course> --title '課名'`。新節點用 `node core/cli.ts node create <course> <id> --type definition --title '標題'`，可加 `--parent <id>`。生成 stub 即可瀏覽。只編輯 courses/<course>/ 的 YAML，無需改前端或登記索引。
3. 用 `node core/cli.ts node inspect <course>.<id>` 與 `node core/cli.ts graph dependencies <course>.<id>` 取回單一節點和雙向關係。重用 ID，保留證據，新增內容先標 unverified。不要把推導當作教材原文。不要編造來源或查證狀態。
4. `node core/cli.ts validate <course> --json`，依 file/path 修正後重跑。也可 `validate --changed`。用 `graph incomplete <course>` 與 `coverage <course> [scope]` 回報待補教材、範圍外先修和未核實項目。結構通過不等同內容正確。
5. 框架開發見 README。修改 schema 後以 `npm run schemas` 同步匯出，提交前執行 `npm run check`。保護使用者既有教材、工作區改動和學習紀錄。
