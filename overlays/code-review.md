## Workflow Governance (`dev-workflow-kit`)

**若與本段之後的上游正文衝突，以本段為準。**

### 1. 進入審查前置條件
- 在啟動雙軸審查前，Stage 4 的開發期基礎檢查（build / lint / tests）必須已執行並通過；請一併把**自檢結果摘要**提供給審查 subagent，避免浪費獨立審查輪次。
- 若使用者未指定 fixed point，**預設**使用預設主分支（`main` / `master` / 目前追蹤的 upstream）的 merge-base，不要停下詢問。空 diff 或無效 ref 仍應中止。
- Spec 來源優先：`.workflow/<task-slug>/spec.md`、`.workflow/<task-slug>/optimize.md`（`wf-optimize` 沒有獨立 spec 時）、專案 `docs/specs/`、對話摘要。**忽略**正文中的 `.scratch/` 與「tell the user to run `/setup-matt-pocock-skills`」；無 tracker 時不得中斷。
- **One-shot 假設審查**：若存在假設紀錄（`.workflow/<task-slug>/assumptions.md` 或對話／PR body 中的假設表），一併交給 **Spec** 軸 subagent，逐筆判斷「站得住 / 證據不足 / 與程式碼矛盾」；與程式碼矛盾者列為 Blocker。實作者修復此類 Blocker 後，必須同步把該筆假設改標為 `overturned`（並補記修正後的決策與依據），避免 PR 頂部殘留過時假設。
- **最佳化與效能輕量檢查**：在 Standards 軸中，若發現明顯效能風險（如 N+1 查詢、無界記憶體配置、重複昂貴計算）或嚴重結構冗餘，一併標註；局部低風險問題直接處理，跨模組重構或深度調校則列為 Non-blocking，建議拆出後續 `wf-optimize` 任務，避免膨脹目前功能 PR。

### 2. 獨立 Reviewer 派發方式（平台適配）
必須**平行啟動兩個**隔離上下文 subagent：一個只做 **Standards** 軸，一個只做 **Spec** 軸（維持雙軸分別呈現，不合併重排）。下方平台段落只說明「用什麼工具派發」，不是只派一個 reviewer。

若下方因 Codex 與 Antigravity 共用 `.agents/skills` 而出現多個平台段落，**只採用與目前 runtime 相符**的那一段，不要兩套工具都試。

<!-- ADAPTER:independent-review -->

### 3. 發現分級與 3 輪回退上限
收到 **Standards** 與 **Spec** 兩份獨立報告後（維持雙軸分別呈現，不合併重排）：
- **Blocker**：違反 Spec / AC、功能或資料錯誤、安全/權限漏洞、嚴重回歸或破壞專案明定強制規範 → 實作者自行修復、重跑受影響開發自檢，再啟動新一輪獨立重檢（仍為兩軸各一、全新上下文）。
- **Needs User Decision**：涉及需求矛盾、重大設計取捨、或實作者與 reviewer 判斷衝突 → 依 SOP 第 4 節 Gate Policy（G4）：Interactive 停下詢問使用者；One-shot 暫停交接。
- **Non-blocking / Smell Judgement Call**：可順手安全修，或記錄至 PR 描述不阻塞流程。
- **最多 3 輪上限／需求回退上限**：若連續 **3 輪**仍有未解 Blocker 或分歧，或 One-shot 因 Spec 缺陷觸發第 2 次需求層級回退（Medium / Large 見 `state.md` `Spec Rollback: 0/1`；Small 見對話中已記錄的 `Spec Rollback: 1/1`，第 1 次回退須在對話記明並帶入 PR body／暫停交接），**強制停下**升級請使用者裁決（One-shot 依 `G4` 改為暫停交接）。Stage 4（`implement` / `implement-spec`）不得在技能內部呼叫本審查，必須交還總控由 Stage 5 啟動，避免與 Stage 5 重複審查；本輪不得取代 Stage 6–8。

### 4. 無法啟動獨立 Reviewer 時的降級規則
若工具環境無法啟動隔離上下文的獨立 subagent：
1. 實作者切換視角，仍按 **Standards（含 Fowler 12 Smells）** 與 **Spec** 雙軸嚴格自審並分開呈現報告。
2. 明確標示 `Independent Review: Skipped (<原因>)`，不可宣稱已完成獨立審查。
3. Stage 8（`pr`）**必須建立為 Draft PR** 並註明缺項，補齊獨立審查後才能標記為 Ready。
