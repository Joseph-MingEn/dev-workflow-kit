## Workflow Governance (`dev-workflow-kit`)

**若與本段之後的上游正文衝突，以本段為準。**

- **忽略**正文「Save to the temporary directory / `$TMPDIR` / `/tmp`」。
- **Medium / Large**：寫入 `.workflow/<task-slug>/handoff.md`（不入版控）。**Small**：可留在對話。
- 仍須 redact API keys、密碼與 PII。不要複製 spec / ADR / tickets 全文，改以路徑引用。
