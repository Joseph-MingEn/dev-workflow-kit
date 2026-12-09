# Workflow State: <task-slug>

- **Task**: <一句話描述任務>
- **Track**: Standard | Optimize-Arch (Track A) | Optimize-Perf (Track B)
- **Size**: Small | Medium | Large
- **Size Rationale**: <範圍、風險與需求明確度判斷理由>
- **Mode**: Solo | Team
- **Run Mode**: Interactive | One-shot（One-shot 時假設紀錄見 `.workflow/<slug>/assumptions.md`）
- **Run Status**: running | paused (<Gate>，例如 G3 / G4 / G-L) | done
- **Branch / Worktree**: <branch-name> (base: <base-branch>)
- **Retry Count**: Review `0/3` | Verify `0/3` | Spec Rollback `0/1` (One-shot)

## Stage Progress

| Stage | Skill | Status | Notes / Artifacts |
|---|---|---|---|
| 1. Grill-me | `grill-with-docs` / `grill-me` | pending / in_progress / done / merged | |
| 2. Spec | `to-spec` | pending / in_progress / done / merged | `.workflow/<slug>/spec.md` |
| 3. Plan | `to-tickets` / `wayfinder` / `plan.md` | pending / in_progress / done / merged | `.workflow/<slug>/plan.md` |
| 4. Implement / Optimize | `tdd` / `implement` / `wf-optimize` | pending / in_progress / done | Dev checks / Baseline / `.workflow/<slug>/handoff.md` |
| 5. Code Review | `code-review` | pending / in_progress / done / degraded | Standards + Spec, Independent: `<yes/no>` |
| 6. Final Verify | `wf-verify` | pending / in_progress / done / partial | Evidence recorded |
| 7. Document | `document-checklist` | pending / in_progress / done / skipped | Updated files or reason |
| 8. PR | `pr` | pending / draft / ready | PR URL: |
| 9. Retro | `retro` | pending / pr-opened / post-merge-done | `.workflow/<slug>/retro.md` |

## Open Gaps (影響 Draft vs Ready)
- [ ] 無（若有未完成的獨立 Review 或 Verify，列出項目與原因）

## Key Decisions Log
- <日期/階段>：<重大決策與確認結果>
