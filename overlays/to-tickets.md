## Workflow Governance (`dev-workflow-kit`)

**若與本段之後的上游正文衝突，以本段為準。**

- **忽略**正文要求執行 `/setup-matt-pocock-skills` 而中斷的指示。
- **忽略**正文中的 `.scratch/<feature-slug>/issues/` 路徑。本地 ticket **一律**寫入 `.workflow/<task-slug>/tickets/<NN>-<slug>.md`。
- **依任務規模彈性套用**：
  - **Small 任務**：無須拆多張 ticket，直接於對話中列 3–5 點實作與驗證步驟即可。正文「Quiz the user」對 Small 不適用。
  - **Medium 任務**：可選擇在 `.workflow/<task-slug>/plan.md` 寫一份含驗證策略的輕量實作計畫，或拆成 2–4 張本地 ticket。粒度確認僅在切片會改變範圍或風險時停下。
  - **Large 任務 / 寬重構**：完整使用垂直切片 task graph（或 Expand–Contract），優先發布至專案既有 tracker，無外部 tracker 時寫入 `.workflow/<task-slug>/tickets/`。
- **正文「Quiz the user」依 SOP 第 4 節 Gate Policy（G2）處理**：Interactive 照常確認；One-shot 不發問，採推薦切片並把影響範圍或風險的切片決策記成假設。Large + One-shot 在本階段完成後固定暫停一次（`G-L`）。
- **驗證計畫必含兩層**：每份計畫或關鍵 ticket 須同時註明「開發期自檢指令（build/lint/tests）」與「對照 Spec 的最終驗收方式（Stage 6 `wf-verify`）」。
