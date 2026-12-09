# Assumptions Ledger: <task-slug>

One-shot 模式下，AI 代替使用者做的每個決策都記在這裡（規則見 SOP 第 4 節 Gate Policy）。
Small 任務不建檔，直接把同樣的表格放進 PR body。

- **`significant`**：Interactive 下會停下確認的決策（核心行為解讀、公開介面、資料模型、模組 Seam、外部依賴、使用者可見行為的取捨）。存在任何未確認的 `significant` 假設時，Stage 8 **強制 Draft PR**。
- **`trivial`**：命名、內部實作細節等隨時可改的決策；只列出，不影響 Draft / Ready。
- **Status**：`open`（未確認）→ `confirmed`（使用者同意）/ `overturned`（使用者推翻，或 Stage 5 Spec 軸 reviewer 判定與程式碼矛盾而列為 Blocker 並修復後改寫，須補記修正後的決策與依據）。

| ID | Stage | 問題 | 採用的答案 | 其他選項 | 依據（檔案 / 指令 / 文件） | 等級 | 可逆性 | Status |
|---|---|---|---|---|---|---|---|---|
| A1 | 1 | <例：匯出格式要支援 CSV 還是 JSON？> | <CSV> | <JSON、兩者> | <`src/export/index.ts` 既有只有 CSV writer> | significant | two-way | open |
| A2 | 4 | <例：helper 命名> | <`formatRow`> | — | <沿用 `src/utils/` 命名慣例> | trivial | two-way | open |

## Stage 5 審查與需求回退更新
- Spec 軸 reviewer 對每筆假設的判斷（站得住 / 證據不足 / 與程式碼矛盾），矛盾者視為 Blocker；實作者修復後必須同步把該筆假設改標為 `overturned`（並補記修正後的決策與依據），避免 PR 頂部殘留過時假設。
- 若 One-shot 期間觸發需求層級回退（退回 Stage 1–2，上限 1 次），Medium / Large 必須將推翻的舊假設改標為 `overturned`、新增替代假設並更新 `state.md` 的 `Spec Rollback: 1/1`；Small 不建檔，改在對話明確記下 `Spec Rollback: 1/1` 與被推翻假設並帶入 PR body 或暫停交接摘要。第 2 次再觸發需求回退時依 `G4` 暫停交接。

## Stage 9 Retro 準確率統計（One-shot）
- `significant` 假設總數：`N`（`confirmed: X` / `overturned: Y` / `open: Z`）
- 被推翻假設根因歸類（缺 `GLOSSARY.md` / 文件 / 專案規則，或屬不應自動假設的高歧義情境）：
