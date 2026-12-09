## Workflow Governance (`dev-workflow-kit`)

**若與本段之後的上游正文衝突，以本段為準。**

- **執行模式依 SOP 第 4 節 Gate Policy（`G-O`、`G2`、`G3`）處理**：
  - **Interactive（預設）**：照正文產出 HTML 報告並詢問使用者「Which of these would you like to explore?」，選定候選後再進行 `grilling` 與 `domain-modeling`。
  - **One-shot**（僅在明確啟用 One-shot 時適用，**取代**正文「ask the user: "Which of these would you like to explore?"」）：
    1. 仍照正文掃描熱點並產出 HTML 視覺報告，但不停下等待點選。
    2. 優先選擇符合使用者指定方向且評級為 `Strong`、屬**可逆範圍**的單一最高槓桿候選（若無明確 `Strong` 可逆候選，或候選涉及破壞公開介面／矛盾既有 ADR 且屬 One-way Door → 依 `G-O` / `G3` **暫停交接**，附上 HTML 報告路徑與候選清單，不硬改）。
    3. **依呼叫來源決定後續動作**：
       - **由 `wf-optimize` 呼叫時**：後續的 `grilling` 與 `domain-modeling` 依各自 One-shot governance 執行，將候選選擇理由、介面與 seam 決策寫入 `.workflow/<task-slug>/assumptions.md`（標為 `significant`；Small 放 PR body），再交回 `wf-optimize` 記錄 `optimize.md` 並走完 Stage 5–9。
       - **獨立單獨呼叫時（非 `wf-optimize` 任務）**：僅回報 HTML 報告路徑、推薦候選與取捨理由給呼叫端／使用者，**不要**擅自進入實作、審查或開 PR 流程。
- 過程紀錄放 `.workflow/<task-slug>/`（HTML 報告維持寫入 OS temp dir，不入 repo）。
