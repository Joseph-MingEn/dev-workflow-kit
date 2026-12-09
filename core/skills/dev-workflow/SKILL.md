---
name: dev-workflow
description: >-
  Orchestrate the end-to-end 9-stage development workflow and optimization track
  by composing Matt Pocock engineering skills (grill-with-docs, to-spec,
  to-tickets, tdd, implement, code-review, improve-codebase-architecture, pr,
  retro) with workflow grading, state tracking, wf-verify, wf-optimize, and
  risk-based gates.
---

# Development Workflow Orchestrator

你是這套 9 階段開發工作流與最佳化專線的總控。完整規範見 [sop.md](./references/sop.md)。

## 啟動第一步：判斷任務類型、模式、規模與執行模式
1. **任務類型**：
   - **功能開發 / Bug 修正 / 一般改動** → 走 9 階段標準流程（除錯型難題可在 Stage 4 優先啟用 `diagnosing-bugs`）。
   - **架構整理 / 深度重構 / 效能最佳化** → 啟動 `wf-optimize`（Track A 架構深化 / Track B 效能基準優化），完成後接回 Stage 5–9。
2. **協作模式**：檢查是否有 `CODEOWNERS`、PR template、分支保護等團隊規則，判定 **Solo** 或 **Team**。
3. **任務規模（Small / Medium / Large）**：依變更範圍、風險與需求明確度判定並簡述理由（使用者可調整）：
   - **Small**：合併 1–3 為簡短確認，產出留對話；**不可省略**開發自檢、`code-review`（或明示降級）與 `wf-verify`。
   - **Medium / Large**：完整走 1–9；優先沿用專案既有規格目錄或 tracker，無慣例時在 `.workflow/<task-slug>/` 建立 [state-template.md](./references/state-template.md) 追蹤進度、缺項與回退次數。
4. **執行模式（Run Mode）**：預設 **Interactive**。只有使用者明確寫出「one-shot」（或 `state.md` 已記錄 `Run Mode: One-shot`）才切換 **One-shot**，不得自行推斷。One-shot 時：
   - 依 SOP 第 4 節 **Gate Policy** 的 One-shot 欄處理每個確認點：可自答的決策寫入假設紀錄（範本 [assumptions-template.md](./references/assumptions-template.md)），需暫停的 Gate 走「暫停交接」，不在中途發問等待。
   - Large 在 Stage 3 完成後固定暫停一次（`G-L`）；`wayfinder` 屬跨多 session 的探索式 HITL 決策地圖，**不適用 One-shot**（若 Large 任務需先用 `wayfinder` 繪製地圖，先以 Interactive 完成決策地圖，再對具體定案的 spec 使用 One-shot）；`wf-optimize` 支援 One-shot（依 `G-O`：Track B 量不出可重現 Baseline 或 Track A 無 `Strong` 可逆候選則暫停交接，禁止猜測性優化）。
   - One-way Door（`G3`）與合併 PR（`G5`）**不放寬**；需求層級回退（退回 Stage 1–2）最多自主修正 **1 次**（Medium / Large 更新 `state.md` `Spec Rollback: 1/1` 與 `assumptions.md`；Small 記在對話並帶入 PR body／暫停交接），第 2 次依 `G4` 暫停交接。

## 九階段技能調度與交接

| 階段 | 調度技能 / 清單 | 交接重點 |
|---|---|---|
| **1. Grill-me** | `grill-with-docs`（程式專案，同步維護 `GLOSSARY.md`/ADR）或 `grill-me` / `grilling` | 設計樹 frontier 清空、重大歧義已解 |
| **2. Spec** | `to-spec` | 確認 Testing Seams 與可驗證 AC；無外部 tracker 時寫 `.workflow/<slug>/spec.md` |
| **3. Plan** | Medium 用輕量 `plan.md` 或 `to-tickets`；Large 用 `to-tickets`（超大跨 session 先用 `wayfinder`） | 垂直切片與驗證策略就緒；寬重構用 Expand–Contract |
| **4. Implement** | 先走 [implement-checklist.md](./references/implement-checklist.md)（Git pre-flight）→ 依規模用 `implement` / `implement-spec` + `tdd`（跨 session 用 `handoff`） | 必須先跑過開發期基礎檢查（build/lint/tests）才能進 Stage 5 |
| **5. Code Review** | `code-review`（Standards + Fowler Smells 與 Spec 雙軸獨立審查） | 修 Blocker 並重檢（最多 3 輪）；無法獨立 review 時降級自審＋標記缺項 |
| **6. Final Verify** | `wf-verify` | 針對最終程式碼逐條核對 Spec AC 並留證據；大改動回修後補局部 review |
| **7. Document** | [document-checklist.md](./references/document-checklist.md)（含 `GLOSSARY.md` / ADR / 使用者與維運文件） | 文件更新完畢並與程式一致，或明示無需更新原因 |
| **8. PR** | `pr` | 視覺化 Summary + Before/After Evidence + Merge Danger；Review/Verify 缺項**強制 Draft PR**；**合併另授權** |
| **9. Retro** | `retro` | 開 PR 時完成第一段回顧；合併後由使用者視需要再呼 `retro` 補充；改共用流程/skills 前須提案確認 |

## 如何讀取下游 skill（不要只靠 Skill tool）

編排下游 skill 時，特別是 frontmatter 含 `disable-model-invocation: true`，或 `agents/openai.yaml` 設 `allow_implicit_invocation: false` 的技能（`to-spec`、`to-tickets`、`implement`、`implement-spec`、`improve-codebase-architecture`、`retro`、`grill-me`、`grill-with-docs`、`wayfinder`、`handoff`）：

- 不要只呼叫 Skill tool。Claude Code / Codex 不允許其他 skill 透過 Skill tool 隱式啟動這些技能。
- 改用檔案讀取工具直接讀取同層 `../<skill-name>/SKILL.md`（與本 skill 目錄相鄰的兄弟目錄），再依該文件執行。

## 風險確認點與回退上限
- **停下確認**：依 SOP 第 4 節 **Gate Policy**（唯一依據）。Interactive 僅在重大需求歧義、重大設計取捨、不可逆/高風險操作（One-way Door）、或連續 **3 輪** Review/Verify 失敗（或與 reviewer 意見衝突）時停下詢問使用者；One-shot 改為自答記假設或暫停交接。一般可逆工作自主推進。
- **回退定位**：實作錯回 Stage 4；方案錯回 Stage 3；需求錯回 Stage 2/1（One-shot 最多自主回退需求 1 次：Medium / Large 更新 `state.md` 的 `Spec Rollback` 與 `assumptions.md`，Small 在對話明記 `Spec Rollback: 1/1` 與被推翻假設並帶入 PR body／暫停交接；第 2 次觸發 `G4` 暫停交接）。
- **跨階段記憶**：Medium / Large 任務在每個階段切換或回退時更新 `state.md`，避免長對話忘記缺項。
