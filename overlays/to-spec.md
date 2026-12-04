## Workflow Governance (`dev-workflow-kit`)

**若與本段之後的上游正文衝突，以本段為準。**

- **忽略**正文要求執行 `/setup-matt-pocock-skills` 或因缺少 issue tracker 而中斷的指示。
- **無外部 Issue Tracker 時的預設落點**：
  - **Small 任務**：直接輸出精簡 Spec 於對話中。
  - **Medium / Large 任務**：優先沿用專案既有規格目錄；無慣例時直接寫入 `.workflow/<task-slug>/spec.md`（不入 Git 版控）。**不要**寫入 `.scratch/`。
- **明確可驗收條目**：每條關鍵行為或 User Story 須能對應到客觀可測的驗收條件，方便 Stage 5（`code-review`）與 Stage 6（`wf-verify`）逐條核對。
- **風險確認點**：若存在重大設計取捨、不可逆變更（One-way Door）或需團隊人工審查的高風險範圍，於 Spec 結尾明示並停下確認；一般可逆範圍可自主推進至 Stage 3。正文「Check with the user that these seams match their expectations」僅在 seam 為新增或屬重大設計取捨時適用。
