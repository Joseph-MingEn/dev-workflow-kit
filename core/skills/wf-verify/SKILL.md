---
name: wf-verify
description: >-
  Stage 6 (Final Verify): Verify the final code against every acceptance
  criterion in the spec (and before/after metrics for optimization tasks) using
  risk-proportional tests and runtime checks, record objective evidence, and
  document any unverifiable items with reason and impact.
---

# Stage 6: Final Verify（最終驗收）

在 Stage 5（`code-review`）修復完所有 Blocker 之後，針對**最終程式碼**逐條對照 Spec（或最佳化目標）進行驗收，證明需求與改善確實被滿足。

## 執行步驟
1. **依變更風險選擇驗證範圍**：
   - 至少執行與變更相關的自動化測試（單元、整合、E2E、型別檢查、建置）。
   - 若變更影響核心路徑、設定或相容性，擴大執行受影響模組或全套回歸測試。
   - 若涉及 UI / CLI / API 行為，執行實際指令或操作驗證並保留關鍵輸出。
   - 若為 `wf-optimize` 最佳化任務，重跑可重現 Benchmark 並驗證 Before/After 指標達成且零功能回歸。
2. **逐條核對 Spec 的 Acceptance Criteria**：
   若本次為 `wf-optimize` 且沒有獨立 Spec，改以 `.workflow/<task-slug>/optimize.md`（或對話中的 Before/After 目標）作為驗收來源，仍須逐列填表，不可略過。
   建立驗證對照表（可直接沿用至 `pr` 的 `## Evidence`）：

   | AC / Target | 驗證方式（指令 / 測試 / 操作） | 結果 | 證據摘要 |
   |---|---|---|---|
   | AC-1 | `...` | PASS / FAIL / UNVERIFIED | 關鍵輸出或檔案路徑 |

3. **處理無法驗證的項目**：
   - 若因環境限制（如缺少外部憑證、僅能於 staging 驗證）而無法完成某項檢查，**不可跳過或宣稱通過**。
   - 必須明確記錄：**無法驗證的項目、具體原因、潛在影響**，並在 Stage 8（`pr`）反映於 PR 狀態（關鍵驗證缺項須建為 **Draft PR**）。

## 失敗與回退規則（上限 3 輪）
- 任一條 AC 失敗或回歸測試失敗 → 依根因退回 Stage 4（實作缺陷）、Stage 3（方案缺陷）或 Stage 2（規格缺陷；One-shot 需求層級回退最多自主 1 次：Medium / Large 查並更新 `state.md` `Spec Rollback` 與 `assumptions.md`，Small 查並於對話記下 `Spec Rollback: 1/1` 與被推翻假設再帶入 PR body／暫停交接；若先前 Review 已用掉額度，本次為第 2 次，須依 SOP `G4` 暫停交接）。
- 修正後重跑受影響的驗證；**若修正超出極小微調，必須先回 Stage 5（`code-review`）補做受影響範圍的獨立審查，再重跑 Final Verify**。
- 連續 **3 輪** Verify 失敗時，強制停下彙整失敗證據，交由使用者裁決（One-shot 依 SOP 第 4 節 Gate Policy 改為暫停交接：commit 進度、開 Draft PR 並在頂部寫明失敗證據與選項）。
- One-shot 時，驗證對照表另列「依賴的假設」欄，標出哪些 AC 結果建立在 `significant` 假設之上。
