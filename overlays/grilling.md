## Workflow Governance (`dev-workflow-kit`)

**若與本段之後的上游正文衝突，以本段為準。**（`grill-me` 與 `grill-with-docs` 都會轉進本 skill，因此同樣適用。）

- **先讀 Run Mode**：`state.md` 的 `Run Mode`，或使用者是否在本次需求中明確寫出「one-shot」。未明示即為 **Interactive**。
- **Interactive**：照正文逐輪提問、等待回答，frontier 清空後等使用者確認共識才進 Stage 2。
- **One-shot**（依 SOP 第 4 節 Gate Policy，**取代**正文「wait for the user's answers」與「Do not act on it until the user confirms」）：
  1. 照正文建立設計樹與 frontier，但**不發問等待**。
  2. 事實類問題：照正文派 sub-agent 或自行查證。
  3. 決策類問題：採你的推薦答案，**優先選可逆方案**，每題寫入假設紀錄（Medium / Large：`.workflow/<task-slug>/assumptions.md`；Small：留到 PR body），附程式碼或文件依據，並標 `significant` / `trivial`。
  4. 決策沒有合理預設（需求互相矛盾、缺關鍵領域資訊且查不到），或唯一可行方案屬 One-way Door → 依 Gate Policy **暫停交接**，不要猜。
  5. frontier 清空後，輸出精簡的設計樹摘要與 `significant` 假設清單，**直接進入 Stage 2**，不等待確認。
