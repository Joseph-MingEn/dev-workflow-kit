# Assumptions Ledger: <task-slug>

One-shot 模式下，AI 代替使用者做的每個決策都記在這裡（規則見 SOP 第 4 節 Gate Policy）。
Small 任務不建檔，直接把同樣的表格放進 PR body。

- **`significant`**：Interactive 下會停下確認的決策（核心行為解讀、公開介面、資料模型、模組 Seam、外部依賴、使用者可見行為的取捨）。存在任何未確認的 `significant` 假設時，Stage 8 **強制 Draft PR**。
- **`trivial`**：命名、內部實作細節等隨時可改的決策；只列出，不影響 Draft / Ready。
- **Status**：`open`（未確認）→ `confirmed`（使用者同意）/ `overturned`（使用者推翻，記錄改成什麼）。

| ID | Stage | 問題 | 採用的答案 | 其他選項 | 依據（檔案 / 指令 / 文件） | 等級 | 可逆性 | Status |
|---|---|---|---|---|---|---|---|---|
| A1 | 1 | <例：匯出格式要支援 CSV 還是 JSON？> | <CSV> | <JSON、兩者> | <`src/export/index.ts` 既有只有 CSV writer> | significant | two-way | open |
| A2 | 4 | <例：helper 命名> | <`formatRow`> | — | <沿用 `src/utils/` 命名慣例> | trivial | two-way | open |

## Stage 5 審查結果
- Spec 軸 reviewer 對每筆假設的判斷（站得住 / 證據不足 / 與程式碼矛盾），矛盾者視為 Blocker。
