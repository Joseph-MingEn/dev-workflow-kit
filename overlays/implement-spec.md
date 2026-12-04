## Workflow Governance (`dev-workflow-kit`)

**若與本段之後的上游正文衝突，以本段為準。**

- **忽略**正文要求執行 `/setup-matt-pocock-skills` 而中斷的指示。無 tracker 時從 `.workflow/<task-slug>/` 讀 spec 與 tickets。
- 全部 ticket 完成後**禁止將 PR 標記為 Ready**。忽略正文把 draft PR 標成 ready 的指示。
- **不要在本 skill 內執行 step 7 的 `code-review`**。全部 ticket 完成後交還總控，由 Stage 5 啟動獨立雙軸審查，不要在 Stage 4 內部再跑一輪。忽略正文「call the Skill tool with `code-review`」。
- 不要為了關票而在本階段開 PR。若使用者已要求或 tracker 需要關聯，最多維持 **Draft**；Stage 8（`pr`）才處理 Draft/Ready 門檻。
- 本階段結束後必須交還總控，依序跑 Stage 5（`code-review`）→ 6（`wf-verify`）→ 7（文件）→ 8（`pr`）→ 9（`retro`），**不得跳過 Verify 與 Document**。
- 過程檔與本地 tickets 寫入 `.workflow/<task-slug>/`，不要用 `.scratch/`。
- 背景 implementer 僅在目前平台確實支援隔離 worktree/subagent 時使用；否則改為單一上下文依 frontier 序列實作。
