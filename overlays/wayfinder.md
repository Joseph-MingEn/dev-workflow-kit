## Workflow Governance (`dev-workflow-kit`)

**若與本段之後的上游正文衝突，以本段為準。**

- **不要因缺少 tracker 而要求 `/setup-matt-pocock-skills`**。無外部 tracker 時使用本地 markdown 地圖，**不要中斷**。
- 地圖與 child tickets 寫入 `.workflow/<task-slug>/wayfinder/`（map.md + tickets/）。**忽略**正文任何 `.scratch/` 路徑。
- 本 skill 只做決策地圖，不把目的地實作做完；地圖完成後交還總控進入 Stage 1–3（或已完成的下一階段）。
- **執行模式邊界（依 SOP 第 4 節 Gate Policy）**：本 skill 屬跨多 session 的探索式 HITL 決策地圖，**不適用 One-shot**。若 Large 任務需先用 `wayfinder` 繪製地圖，應先以 Interactive 完成決策地圖，再對具體定案的 spec 使用 One-shot。
- `research` / `prototype` 僅在地圖 ticket 需要時呼叫，不插入標準 1–9 主鏈。
- **禁止**在未經使用者授權時對 throwaway `research/<name>` 分支執行 `git push`。忽略正文「Push the branch but open no PR」。本地研究筆記改放 `.workflow/<task-slug>/wayfinder/research/`。
