## Workflow Governance (`dev-workflow-kit`)

**若與本段之後的上游正文衝突，以本段為準。**

- **Spec 已記載的 Testing Seams** 視為已確認，無須再問使用者。
- 僅當要**新增** seam、或 seam 本身屬於重大設計取捨時，才依 SOP 第 4 節 Gate Policy（G2）處理：Interactive 停下確認；One-shot 採可逆方案並記 `significant` 假設後續跑。
- 其餘可逆的紅綠循環自主推進，對齊 SOP 風險門（重大歧義 / 重大設計 / One-way Door / 3 輪上限）。
