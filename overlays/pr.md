## Workflow Governance (`dev-workflow-kit`)

**若與本段之後的上游正文衝突，以本段為準。**

### 1. 開立 PR 前檢查
- 確認不在 `main` / `master` 等主分支，且 `.workflow/` 等本地過程檔**未被意外 staged 或 commit**。
- 在下方 PR 範本（`Summary`、`Evidence`、`Merge Danger`）之外，簡短補充以下三個狀態欄位（若專案自有 PR template 則優先相容專案模板）：
  - **Code Review Status**：獨立 AI 雙軸審查已完成或已降級（註明原因）、已解 Blocker 數、保留之 Non-blocking 筆記。
  - **Documentation**：本次更新的文件清單，或一句話說明為何無需更新。
  - **Open Gaps**：若為 Draft PR，於頂部或此區塊清楚條列未完成的 Review / Verify 項目與原因。

### 2. Draft vs. Ready 強制門檻
- **Ready PR**：獨立 `code-review` 已完成且無未解 Blocker **且** `wf-verify` 關鍵驗收全數通過。
- **Draft PR（強制）**：只要獨立 Review 降級/未完成、關鍵 Verify 無法完成或尚有阻塞待確認，**必須建立為 Draft PR**；補齊缺項前不可標記為 Ready。
- **忽略**其他 skill 正文把 PR 標為 Ready 的指示（包含 `implement-spec`）。
- **團隊模式**：重要變更（架構、API、資安、DB schema、核心邏輯，或 Merge Danger 為 One-way Door）須標示需要人工 reviewer 審查。

### 3. 授權邊界
- **建立 PR**：流程啟動後 AI 可自主推送分支並建立 PR。
- **合併 PR**：**禁止自主合併**，必須另行取得使用者明確授權並遵守專案審查/CI 規則。
- 建立完成後，回報 PR 連結與狀態（Draft / Ready），並進入 Stage 9（`retro`）執行第一段簡短回顧。
