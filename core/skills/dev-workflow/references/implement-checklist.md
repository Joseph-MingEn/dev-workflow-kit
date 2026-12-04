# Stage 4: Implement & Dev Pre-flight Checklist

在開始寫程式碼之前與結束前，依序確認以下項目。

## 1. Git & Workspace Pre-flight（動工前必查）
- [ ] 檢查目前分支：若位於 `main` / `master` 等預設主分支，先建立新分支或 worktree（除非使用者明確要求直接修改主分支）。
- [ ] 檢查工作區狀態（`git status`）：若有與本任務無關的未提交改動，先詢問或隔離，勿將無關變更混入本任務 PR。
- [ ] 確認基準分支是否需要同步最新變更（不執行破壞性 reset/force push）。
- [ ] 若為 Medium / Large 任務且使用 `.workflow/`，確認 `.workflow/` 不會被意外 `git add` 進 PR（建議列入 `.gitignore`）。

## 2. Implementation Discipline
- [ ] 嚴格對照 Spec 與 Plan 實作；若實作途中發現 Plan 需要微調，先更新 Plan（涉及重大取捨則停下確認）。
- [ ] 避免順手做與本任務無關的大範圍重構，保持 diff 聚焦可審查。
- [ ] 針對新增或修改的關鍵邏輯補齊對應測試。

## 3. Dev Self-Checks（進入 Stage 5 Review 前必過）
- [ ] 編譯 / 型別檢查通過（依專案工具，如 `tsc`, `cargo check`, `go build`, `pytest` 等）。
- [ ] Lint / Format 檢查通過（若專案有設定）。
- [ ] 相關單元或整合測試已執行並通過。
- [ ] 整理一份簡短的「自檢結果摘要（執行指令＋通過/失敗輸出）」，連同 Spec 與 Diff 一起交給 Stage 5 獨立 Reviewer。
