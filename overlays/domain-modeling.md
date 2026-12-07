## Workflow Governance (`dev-workflow-kit`)

**若與本段之後的上游正文衝突，以本段為準。**

- **執行模式依 SOP 第 4 節 Gate Policy 處理**：
  - **Interactive**：維持既有互動規則——**Small 且尚無檔案**時不要新建 `GLOSSARY.md` 或 `docs/adr/`，詞彙與取捨留在對話；**Medium / Large** 或 repo 已有 `GLOSSARY.md` / ADR 時照正文更新（已存在的檔案即使是 Small 也可修正錯誤詞彙）。
  - **One-shot**：不在中途停下來反問詞彙衝突或提議 ADR；優先對齊 codebase 既有命名與現有 `GLOSSARY.md`。若引入新術語、消解詞彙衝突或有 ADR 候選，記錄至 `.workflow/<task-slug>/assumptions.md`（Small 放 PR body）並標記為 `significant`（若該架構決策屬 One-way Door 則依 `G3` 暫停交接）。
- 正式領域檔是專案資產，寫入 repo 根或既有慣例路徑，不要放進 `.workflow/`。
