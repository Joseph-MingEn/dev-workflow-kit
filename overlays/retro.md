## Workflow Governance (`dev-workflow-kit`)

**若與本段之後的上游正文衝突，以本段為準。**

### 1. 兩段式執行時機
- **Phase 1（開 PR 時立即執行，簡短回顧）**：
  - 聚焦本次實作、最佳化、審查與驗收過程中的順暢點、摩擦點、回退根因與可補強的自動化 guardrail。
  - **Small 任務**：於對話結尾輸出 3–5 行精簡回顧即可。
  - **Medium / Large 任務**：寫入 `.workflow/<task-slug>/retro.md` 並於對話摘要重點。
- **Phase 2（PR 合併後，由使用者視需要手動觸發）**：
  - 傳入 PR 連結或編號後，納入人工 review 意見、CI 失敗紀錄或上線後觀察，補充至同一份 retro 紀錄（或對話摘要）。

### 2. 改善建議的落地權限（先分類再執行，依 SOP Gate Policy `G6`）
1. **明確且低風險的局部改善（可直接執行）**：例如補單一專案測試 fixture、補 `.gitignore`、修正明顯過時的文件範例或單一專案現成 lint 設定漏洞；執行後回報結果。
2. **涉及修改共用流程、SOP、入口規則（`AGENTS.md`/`CLAUDE.md`）或 Skills（先提案、確認後才改，One-shot 下同樣不放寬）**：列出「問題現象 → 建議修改處 → 預期效果」，取得使用者明確同意後再執行修改。

### 3. One-shot 假設準確率回顧（Run Mode 為 One-shot 時執行）
- **Phase 1（開 PR 時）**：讀取 `.workflow/<task-slug>/assumptions.md`（或 PR body 的假設表），簡短摘要本次 `significant` 假設總數、Stage 5 審查或需求回退推翻（`overturned`）的筆數與原因，並將每筆已標記為 `overturned` 的 `significant` 假設先依下方根因分類記錄，同時註記是否觸發過暫停交接（`G1`–`G4`、`G-L`、`G-O`）。
- **Phase 2（PR 合併後）**：統計最終 `significant` 假設準確率（`confirmed` vs. `overturned`），對**每一筆**標記為 `overturned` 的 `significant` 假設（不論由 Stage 5 審查、需求回退或使用者推翻）統一歸類根因：
  - **缺少專案資訊**：應補進 `GLOSSARY.md`、`docs/adr/` 或專案文件（低風險文件補強可直接執行或列入改善）。
  - **門檻過寬／高歧義情境不應自動假設**：依 `G6` 提出調整 Gate Policy 或 overlay 的具體提案，經使用者確認後再修改共用流程。
