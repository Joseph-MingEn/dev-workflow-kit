### Codex 派發方式
- 使用 `spawn_agent` 平行啟動 **兩個** 唯讀審查子 agent（Standards 軸、Spec 軸各一）並等待回報；若在 T3 Code 且需跨模型審查，每軸使用新的 `delegate_task`。
- 兩個任務的提示詞必須分開：Standards 只帶標準文件 + Fowler smells；Spec 只帶 Spec/AC（One-shot 模式或存在 `.workflow/<task-slug>/assumptions.md`／對話假設表時，**Spec 軸 subagent 必須一併拿到假設紀錄**，逐筆驗證是否站得住或與程式碼矛盾）。兩者都要有變更範圍、`git diff` 檢視方式與 Stage 4 自檢結果，並要求輸出 `Blocker` / `Non-blocking` / `Needs User Decision`。
- 每一輪重檢都應派發一對全新審查請求，附上上一輪問題與本次修正摘要。
- 兩個審查 subagent 都必須把每項發現標成 `Blocker`、`Non-blocking` 或 `Needs User Decision`。
- 若環境不支援啟動子 agent，立即依下方降級規則處理。
