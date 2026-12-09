## Development Workflow Rules

本專案採用 9 階段開發工作流（整合 Matt Pocock Skills 與程式最佳化專線）：
`grill-me → spec → plan → implement (+dev checks) → independent code review → final verify → document → PR → retro`（以及最佳化專線 `wf-optimize`）。

- **啟動總控**：遇到新功能、重構或完整端到端任務時，啟用 `dev-workflow`；遇到架構深化或效能最佳化任務時，啟用 `wf-optimize`；也可直接單獨呼叫階段技能（`grill-me`、`grill-with-docs`、`to-spec`、`to-tickets`、`wayfinder`、`tdd`、`implement`、`implement-spec`、`code-review`、`wf-verify`、`improve-codebase-architecture`、`codebase-design`、`diagnosing-bugs`、`pr`、`retro`、`handoff`、`writing-for-agents`、`research`、`prototype`）。上游 skill 若與文首 Workflow Governance 衝突，以 Governance 為準。
- **跨平台呼叫技能慣例**：當任何 skill 指示 `Call the Skill tool with "<name>"` 時，在目前平台直接載入並遵循對應 `<name>/SKILL.md` 的規則即可。若該 skill 標了 `disable-model-invocation: true`，或 `agents/openai.yaml` 設了 `allow_implicit_invocation: false`，其他 skill 無法只靠 Skill tool 呼叫它（Claude Code / Codex 會拒絕）。編排這些下游 skill 時，改用檔案讀取工具直接讀取同層 `../<skill-name>/SKILL.md`。
- **規模與檔案**：開始前判定規模（Small / Medium / Large）並簡述理由；Small 產出留對話，Medium / Large 優先沿用專案慣例，無慣例時放本地 `.workflow/<task-slug>/`（不入版控，重點摘要進 PR body）。
- **確認與回退上限**：一般可逆工作自主推進；僅在重大需求歧義、重大設計取捨、不可逆/高風險操作（One-way Door）、或 Review/Verify 連續 **3 輪**失敗時停下確認。
- **執行模式**：預設 Interactive；使用者明確寫出「one-shot」才切換 One-shot（含 `wf-optimize`），依 SOP Gate Policy 自答並記入假設紀錄（Medium / Large 寫 `assumptions.md`；Small 留對話並帶入 PR body）、或依 SOP 條件式暫停交接（已有程式變更則 commit 進度＋`## ⏸ Paused` Draft PR；尚無程式變更如初始 Baseline 失敗或 Stage 1–3 暫停則直接於對話回報卡點、不開 PR），一次跑到開 PR。One-way Door、合併 PR 與 Track B 基準量測在 One-shot 下皆不放寬；需求層級回退最多自主 1 次（第 2 次暫停交接）；有未確認的 `significant` 假設時強制 Draft PR。
- **PR 與 Retro 邊界**：可自主建立 PR，**合併 PR 必須另外授權**；若獨立 Review 或 Verify 未完整完成，**強制建立為 Draft PR** 並標明缺項。Retro 的低風險小改善可直接執行；修改共用 SOP 或 skills 須先提案確認。
