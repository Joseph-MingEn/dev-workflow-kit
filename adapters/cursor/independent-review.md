### Cursor 派發方式
- 若目前 Cursor 版本與工作模式支援獨立 Subagent，平行啟動 **兩個** 隔離上下文 reviewer（Standards 軸、Spec 軸各一），分別傳入該軸材料、變更檔案或 `git diff` 與 Stage 4 自檢輸出；One-shot 模式或存在 `.workflow/<task-slug>/assumptions.md`／對話假設表時，**Spec 軸 subagent 必須一併拿到假設紀錄**，逐筆驗證是否站得住或與程式碼矛盾。
- 兩個審查 subagent 都必須把每項發現標成 `Blocker`、`Non-blocking` 或 `Needs User Decision`。
- 若目前環境不支援工具層級啟動獨立 reviewer（或無法隔離對話上下文），請勿把同上下文自審偽裝成獨立 review：直接觸發下方降級規則（嚴格雙軸自審 + 標記 `Independent Review: Skipped` + 建立 **Draft PR**）。不要把流程停在「請使用者另開視窗」，除非使用者已主動說要自己開。
