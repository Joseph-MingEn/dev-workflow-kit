### Antigravity 派發方式
- 使用 `invoke_subagent` 平行啟動 **兩個** 隔離上下文 reviewer（建議 `research` 唯讀類型，或以獨立 `self` subagent 限制唯讀）：Standards 軸、Spec 軸各一。若需跨模型審查且在 T3 Code 中，每軸改用新的 `delegate_task`。
- 兩個任務都要傳遞完整審查包中該軸所需材料（不要只丟片段）；共用 `git diff` 檢視指令與 Stage 4 開發自檢輸出，禁止省略 Spec。One-shot 模式或存在 `.workflow/<task-slug>/assumptions.md`／對話假設表時，**Spec 軸 subagent 必須一併拿到假設紀錄**，逐筆驗證是否站得住或與程式碼矛盾。
- 每一輪重檢皆附上上一輪 Blocker 清單與本次修正範圍，確認已解決且無回歸。
- 兩個審查 subagent 都必須把每項發現標成 `Blocker`、`Non-blocking` 或 `Needs User Decision`。
- 若無法派發獨立 subagent，立即依下方降級規則處理。
