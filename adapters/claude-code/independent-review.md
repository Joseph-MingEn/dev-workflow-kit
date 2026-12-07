### Claude Code 派發方式
- 平行啟動 **兩個** 獨立上下文的唯讀審查 subagent（Standards 軸、Spec 軸各一；前景等待，勿在背景執行未回收結果）。
- 使用 `Agent` 工具（或對應 subagent 機制）。若需跨模型審查且環境支援 T3 `delegate_task`，每軸、每輪重檢皆開新任務，勿延用舊上下文。
- 兩個 subagent 的提示詞必須分開：Standards 只帶標準文件 + Fowler smells；Spec 只帶 Spec/AC（One-shot 模式或存在 `.workflow/<task-slug>/assumptions.md`／對話假設表時，**Spec 軸 subagent 必須一併拿到假設紀錄**，逐筆驗證是否站得住或與程式碼矛盾）。兩者都要有 `git diff` 檢視方式與 Stage 4 自檢摘要，並明示「僅審查不改檔」。
- 兩個審查 subagent 都必須把每項發現標成 `Blocker`、`Non-blocking` 或 `Needs User Decision`。
- 若 subagent 工具不可用或被權限限制，立即依下方降級規則處理。
