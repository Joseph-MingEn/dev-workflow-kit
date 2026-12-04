## Workflow Governance (`dev-workflow-kit`)

**若與本段之後的上游正文衝突，以本段為準。**

- 動工前先遵循 `dev-workflow` 的 implement-checklist（Git pre-flight + 開發自檢）。
- **不要在本 skill 內呼叫 `code-review`**。實作與開發自檢通過後交還總控，由 Stage 5 啟動獨立雙軸審查。
- 功能分支上的 commit 是自主工作流的可逆動作，允許執行（之後由 Stage 8 的 `pr` 推送分支並建立 PR）。仍**禁止**提交 `.workflow/`、**禁止**在 `main` / `master` 上 commit、**禁止** force push。
- 完成後不要開 PR、不要標記 Ready；進入 Stage 5–9。
