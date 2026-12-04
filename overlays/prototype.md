## Workflow Governance (`dev-workflow-kit`)

**若與本段之後的上游正文衝突，以本段為準。**

- Throwaway prototype 檔案必須放在 `.workflow/<task-slug>/prototype/`，**或**在進入 Stage 4 / Stage 8 之前明確清掉／移出工作樹，避免一次性原型程式進入功能 PR。
- **不要**在未經使用者授權時推送 throwaway 分支。忽略正文把原型 commit 到 throwaway 分支並留作遠端 primary source 的要求；決策結論寫進 spec / ticket / `.workflow/<task-slug>/`，原型本體留在本地 `.workflow/` 或不入 commit。
