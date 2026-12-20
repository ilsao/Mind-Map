# MindAtlas 教材合約 v1

這份合約和 [AGENTS.md](../AGENTS.md) 是全部必讀文件。`knowledge` 指 `node core/cli.ts`，也可用 `npm run --silent knowledge --`。命令均支援 `--json`，成功回傳 0，資料或用法錯誤回傳 1。JSON Schema 2020-12 在 [schemas](../schemas/)。跨檔條件、Markdown 和完整性規則由 CLI、開發伺服器及正式建置共用同一驗證器。

## 1. 目錄、版本、識別碼

```text
courses/<course>/course.yaml
courses/<course>/nodes/<id>.yaml
courses/<course>/scopes/<scope>.yaml
```

每檔一個 YAML 1.2 物件，UTF-8。不可有額外欄位、重複鍵、別名或空白字串。標題和短標籤至多 120 字元。所有檔案必填 `version: 1`、`id` 和 `title`。ID 是 `^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$`，不能有句點。課程 ID 同目錄名，節點和範圍 ID 同不含副檔名的檔名，在所屬集合內唯一。課程與範圍依 ID 的字元序排序。節點先依 `order` 整數升冪（預設 0），再依 ID，閱讀採先序走訪。只掃描各層直屬、非隱藏檔案。設定 `KNOWLEDGE_DIR` 可換掉 courses 根目錄。

外部尋址用 `course.id`，課內欄位一律用本地 ID。建立後不得以改名、排序、移動為由更換 ID，刪除後也不要把 ID 用給別的概念。先搜尋索引，確認同一概念只存一份。若兩份內容重複，保留原 ID，合併來源，修正全課 parent、relations、內文連結與範圍後再刪副本。v1 不跨課引用。未知版本會拒絕載入，升級見 [擴充與遷移](extensions.md)。

## 2. 課程與來源

```yaml
version: 1
id: demo
title: 示範課程
subtitle: Study guide
description: 練習把講義拆成可獨立評量的概念。
sources:
  - id: lecture
    title: 示範講義
    local: materials/week-1.pdf
types:
  - id: observation
    label: 觀察
    required: [example]
```

`subtitle`、`description`、`sources`、`types` 皆可省略。每份教材必填 `id, title`，可另給 `url`（絕對 HTTP(S) 網址）、`local`（供人辨識之路徑，不會自動上傳或公開檔案）。每個自訂類型必填 `id, label, required`，最後一項列出內容完整時必須有的區塊種類，可用 `[]`，不可覆蓋內建類型。建立空課程也有效。

任何 `references` 都是非空陣列。每項必填 `source` 指向 course.yaml 的來源，可再給 `page, section, theorem, equation`，值為正整數或字串，章節編號有小數點時務必加引號。引用放在最準確的層級。不要引用未提供或未閱讀的頁碼。沒有證據的推論應明確標記。

## 3. 節點與有向邊

```yaml
version: 1
id: parity
title: 偶數
type: definition
order: 10
status: complete
verification: unverified
summary: 利用整除性判斷整數的奇偶。
references: [{source: lecture, section: "1.2"}]
blocks:
  - kind: definition
    origin: source
    body: |
      若存在 $k \in \mathbb{Z}$ 使 $n=2k$，則稱整數 $n$ 為偶數。
  - kind: assessment
    origin: explanation
    body: 零是不是偶數？請從定義解釋。
    answer: |
      是。取 $k=0$ 即可。
```

除共同欄位外，必填 `type, status, verification`。其餘可選。`summary`、課程描述與標題為純文字。`parent: parity` 只表示被包含，省略即掛在課程根。框架產生 `parent → contains → child`，不把 contains 放進 relations。禁止自指與階層環。獨立可理解或評量的概念才拆節點，代數步驟、程式敘述放在區塊內。

`relations: [{type: requires, target: parity}]` 表示本節點 A 指向同課另一個既存節點 B。不能重複同一組 (type, target)。允許同一對節點有不同語意或雙向概念關係。反向索引自動提供，不為顯示反向而重複建邊。

| type | A → B 的意思 |
|---|---|
| requires | 先理解 B 才能學 A，唯一計入範圍外先修的關係 |
| derives_from | A 由 B 推得 |
| applies | A 運用 B |
| generalizes | A 是 B 的推廣 |
| contrasts_with | 從 A 的角度與 B 對照 |
| implemented_by | A 可由 B 實作 |
| proves | A 證明 B |
| related_to | 由 A 延伸閱讀 B，優先使用更精確的類型 |

`status` 為 `stub`（只列大綱，無內容區塊）、`partial`（至少一個區塊）、`complete`（至少一個且符合下表）。前兩者只產生提示。`verification` 另選 `unverified`（未查證）、`reviewed`（已審閱）、`verified`（作者明確核實，必須有節點層來源）。新增或實質改寫預設 unverified，切勿由結構檢查自動升級。

| type | complete 必含 | 撰寫重點 |
|---|---|---|
| topic | explanation | 概觀、範圍、連接各子概念 |
| definition | definition | 正式定義、直覺、正反例 |
| theorem / lemma | statement、proof | 前提、結論、證明與限制 |
| technique | derivation | 動機、完整推導、適用條件 |
| algorithm | pseudocode、proof、complexity | 問題、設計、正確性、不變量、資源成本 |
| data-structure | explanation、complexity | 表示、操作、不變量 |
| mechanism | explanation | 動機、狀態轉移、不變量 |
| system | explanation、diagram | 架構、資料流與取捨 |
| pattern | example | 辨識、策略、應用 |
| comparison | explanation | 差異、前提、適用性 |
| pitfall | counterexample、pitfall | 錯誤、反例、修正 |

## 4. blocks

每塊必填 `kind, origin, body`，可加 `title, references, collapsed, steps, answer`。`kind` 可用上表各種區塊及 `code, insight, assessment, reference`。`origin` 選 `source`（教材直接支持，區塊或節點必須有來源）、`explanation`（作者或代理補述）、`derivation`（自行推導）、`unverified`（待核實主張）。證明、推導、虛擬碼預設折疊，`collapsed: false` 可覆寫。`steps` 為非空 Markdown 字串陣列，逐步揭露。`answer` 預設隱藏。assessment 可設計自我解釋、導出公式、實作、構造反例或除錯。

body、steps、answer 用 YAML `|` literal，支援 Markdown、GFM 表格、`$x$`、獨立行 `$$` 包圍的 KaTeX、`[概念](#parity)` 與 HTTP(S) 網址。禁用原始 HTML、圖片和其他 URL 協定。程式碼用 fenced code（如 python、js、cpp、text、pseudocode）。diagram 必須有 fenced mermaid，採 beautiful-mermaid 子集，建議簡單 flowchart。例：

````yaml
- kind: proof
  origin: derivation
  body: |
    設 $a=2m,b=2n$，其中 $m,n$ 為整數。
  steps:
    - |
      $$
      a+b=2(m+n).
      $$
    - |
      整數對加法封閉，因此由[定義](#parity)可知和為偶數。
- kind: pseudocode
  origin: explanation
  body: |
    ```pseudocode
    EVEN(n): return n mod 2 = 0
    ```
- kind: diagram
  origin: explanation
  body: |
    ```mermaid
    graph LR
      A[整數] --> B[除以二取餘數]
      B -->|零| C[偶數]
    ```
````

## 5. 考試範圍

```yaml
version: 1
id: midterm
title: 期中考
objectives:
  - title: 解釋偶數
    nodes: [parity]
    references: [{source: lecture}]
  - title: 質數分解
    nodes: []
```

`description` 可選。`objectives` 至少一項，每項必填 title 與不重複的 nodes（可空），可加 references。先根據考綱列目標，分開不同範圍。列出的節點全 complete 才是 covered，空陣列或全 stub 是 missing，其餘 partial。列出不完整與未核實者，另列 requires 的遞移閉包中不在範圍的節點。不把子節點或先修自動算成考點。

## 6. 修復

執行 `node core/cli.ts validate demo --json`。例：`$.blocks.1.references.0.source` 是第 2 塊第 1 個引用，索引從零開始。unknown source 請先補來源清單，broken reference 請檢查 ID 或建 stub，cycle 請拆除錯誤 parent，內容不足先改 partial，數學錯誤檢查反斜線與括號。修正後重跑，最後以 `coverage demo midterm` 檢視缺口。`validate --changed` 在 Git 下含已暫存、未暫存、未追蹤及刪除檔案的現存課程；變更框架則需完整驗證。

最小範例見 [examples](../examples)，完整資料見 [courses](../courses)。
