import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  ALL_PLATFORMS,
  CURATED_UPSTREAM_SKILLS,
  KIT_ROOT,
  MANIFEST_FILENAME,
  applySkillOverlay,
  gitignoreHasWorkflowRule,
  normalizePlatforms,
  syncWorkflowKit,
  upsertMarkedSection,
} from '../scripts/sync.mjs';

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'dev-workflow-kit-test-'));
}

test('normalizePlatforms handles defaults, aliases, deduplication, and invalid values', () => {
  assert.deepEqual(normalizePlatforms(undefined), ALL_PLATFORMS);
  assert.deepEqual(normalizePlatforms('claude,agy,claude-code,codex'), [
    'claude-code',
    'antigravity',
    'codex',
  ]);
  assert.throws(() => normalizePlatforms('unknown-tool'), /Unknown platform/);
});

test('syncWorkflowKit generates all 23 skills across 4 platforms with overlays, adapters, and valid links', () => {
  const targetDir = makeTempDir();
  try {
    const result = syncWorkflowKit({ targetDir });
    assert.deepEqual(result.platforms, ALL_PLATFORMS);

    const expectedSkills = [...CURATED_UPSTREAM_SKILLS, 'dev-workflow', 'wf-optimize', 'wf-verify'].sort();
    assert.deepEqual(result.skills, expectedSkills);
    assert.equal(result.skills.length, 23);

    for (const dir of ['.agents/skills', '.claude/skills', '.cursor/skills']) {
      for (const skill of expectedSkills) {
        const skillPath = path.join(targetDir, dir, skill, 'SKILL.md');
        assert.ok(fs.existsSync(skillPath), `Expected ${skillPath} to exist`);
        const content = fs.readFileSync(skillPath, 'utf8');
        assert.match(content, /^---\nname: /);
        assert.doesNotMatch(content, /<!--\s*ADAPTER:/);

        // Every local relative markdown link outside fenced code blocks must resolve to a real file
        const withoutCodeBlocks = content.replace(/```[\s\S]*?```/g, '');
        const linkRe = /\]\((?!https?:\/\/|mailto:|#)([^)]+)\)/g;
        for (const match of withoutCodeBlocks.matchAll(linkRe)) {
          const targetRel = match[1].split('#')[0];
          if (!targetRel) continue;
          const linkedPath = path.resolve(path.dirname(skillPath), targetRel);
          assert.ok(fs.existsSync(linkedPath), `Broken relative link "${match[1]}" in ${skillPath}`);
        }
      }

      // Bundled SOP exists in dev-workflow/references/sop.md
      const sopPath = path.join(targetDir, dir, 'dev-workflow', 'references', 'sop.md');
      assert.ok(fs.existsSync(sopPath), `Expected ${sopPath} to exist`);

      // Upstream sibling reference files are preserved (e.g. tdd/tests.md, codebase-design/DEEPENING.md)
      assert.ok(fs.existsSync(path.join(targetDir, dir, 'tdd', 'tests.md')));
      assert.ok(fs.existsSync(path.join(targetDir, dir, 'codebase-design', 'DEEPENING.md')));
      assert.ok(fs.existsSync(path.join(targetDir, dir, 'improve-codebase-architecture', 'HTML-REPORT.md')));
    }

    // Verify upstream content + overlay + platform-specific adapter injection in code-review
    const agentsReview = fs.readFileSync(
      path.join(targetDir, '.agents/skills/code-review/SKILL.md'),
      'utf8',
    );
    assert.match(agentsReview, /Two-axis review/);
    assert.match(agentsReview, /Workflow Governance/);
    assert.match(agentsReview, /Antigravity 派發方式/);
    assert.match(agentsReview, /Codex 派發方式/);

    const claudeReview = fs.readFileSync(
      path.join(targetDir, '.claude/skills/code-review/SKILL.md'),
      'utf8',
    );
    assert.match(claudeReview, /Claude Code 派發方式/);
    assert.doesNotMatch(claudeReview, /Codex 派發方式/);

    const cursorReview = fs.readFileSync(
      path.join(targetDir, '.cursor/skills/code-review/SKILL.md'),
      'utf8',
    );
    assert.match(cursorReview, /Cursor 派發方式/);

    // Verify overlays on governance-critical skills
    for (const [skill, pattern] of [
      ['pr', /Draft vs\. Ready 強制門檻/],
      ['retro', /兩段式執行時機/],
      ['to-spec', /無外部 Issue Tracker 時的預設落點/],
      ['to-tickets', /依任務規模彈性套用/],
      ['implement', /不要在本 skill 內呼叫 `code-review`/],
      ['implement-spec', /禁止將 PR 標記為 Ready/],
      ['handoff', /\.workflow\/<task-slug>\/handoff\.md/],
      ['wayfinder', /不要因缺少 tracker 而要求 `\/setup-matt-pocock-skills`/],
      ['tdd', /Spec 已記載的 Testing Seams/],
      ['domain-modeling', /Small 且尚無檔案/],
    ]) {
      const content = fs.readFileSync(
        path.join(targetDir, '.claude/skills', skill, 'SKILL.md'),
        'utf8',
      );
      assert.match(content, pattern, `Expected overlay in ${skill}/SKILL.md`);
    }

    assert.match(agentsReview, /只採用與目前 runtime 相符/);
    assert.match(agentsReview, /平行啟動兩個/);

    for (const dir of ['.agents/skills', '.claude/skills', '.cursor/skills']) {
      const notice = path.join(targetDir, dir, 'THIRD_PARTY_NOTICES.md');
      assert.ok(fs.existsSync(notice), `Expected ${notice}`);
      assert.match(fs.readFileSync(notice, 'utf8'), /Matt Pocock/);
      assert.match(fs.readFileSync(notice, 'utf8'), /MIT License/);
    }

    // Verify entry rules and .gitignore
    assert.ok(fs.existsSync(path.join(targetDir, 'AGENTS.md')));
    assert.ok(fs.existsSync(path.join(targetDir, 'CLAUDE.md')));
    const cursorRule = fs.readFileSync(
      path.join(targetDir, '.cursor/rules/dev-workflow.mdc'),
      'utf8',
    );
    assert.match(cursorRule, /^---\ndescription:/);
    assert.match(cursorRule, /alwaysApply: true/);

    const gitignore = fs.readFileSync(path.join(targetDir, '.gitignore'), 'utf8');
    assert.match(gitignore, /^\.workflow\/$/m);

    // Second run must be completely idempotent
    const secondRun = syncWorkflowKit({ targetDir });
    const nonUnchanged = secondRun.actions.filter((a) => a.status !== 'unchanged');
    assert.equal(nonUnchanged.length, 0);
  } finally {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
});

test('syncWorkflowKit preserves existing project content in AGENTS.md, CLAUDE.md, and .gitignore', () => {
  const targetDir = makeTempDir();
  try {
    fs.writeFileSync(path.join(targetDir, 'AGENTS.md'), '# Existing Team Rules\n\nKeep me intact.\n');
    fs.writeFileSync(path.join(targetDir, 'CLAUDE.md'), '# Existing Claude Rules\n');
    fs.writeFileSync(path.join(targetDir, '.gitignore'), 'node_modules/\n');

    syncWorkflowKit({ targetDir, platforms: ['claude-code', 'codex'] });

    const agents = fs.readFileSync(path.join(targetDir, 'AGENTS.md'), 'utf8');
    assert.match(agents, /# Existing Team Rules/);
    assert.match(agents, /Keep me intact\./);
    assert.match(agents, /<!-- dev-workflow-kit:start -->/);

    const claude = fs.readFileSync(path.join(targetDir, 'CLAUDE.md'), 'utf8');
    assert.match(claude, /# Existing Claude Rules/);
    assert.match(claude, /<!-- dev-workflow-kit:start -->/);

    const gitignore = fs.readFileSync(path.join(targetDir, '.gitignore'), 'utf8');
    assert.match(gitignore, /^node_modules\/$/m);
    assert.match(gitignore, /^\.workflow\/$/m);

    assert.equal(fs.existsSync(path.join(targetDir, '.cursor')), false);
  } finally {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
});

test('syncWorkflowKit supports external categorized mattpocock/skills layout via upstreamDir', () => {
  const mockUpstream = makeTempDir();
  const targetDir = makeTempDir();
  try {
    // Recreate Matt's categorized skills/engineering & skills/productivity layout from bundled skills
    const productivitySet = new Set(['grilling', 'grill-me', 'writing-for-agents', 'handoff']);
    for (const name of CURATED_UPSTREAM_SKILLS) {
      const category = productivitySet.has(name) ? 'productivity' : 'engineering';
      fs.cpSync(
        path.join(KIT_ROOT, 'upstream', 'mattpocock', 'skills', name),
        path.join(mockUpstream, 'skills', category, name),
        { recursive: true },
      );
    }

    const result = syncWorkflowKit({
      targetDir,
      platforms: ['claude-code'],
      upstreamDir: mockUpstream,
    });
    assert.equal(result.skills.length, 23);
    assert.ok(fs.existsSync(path.join(targetDir, '.claude/skills/improve-codebase-architecture/SKILL.md')));
  } finally {
    fs.rmSync(mockUpstream, { recursive: true, force: true });
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
});

test('dryRun writes nothing to disk', () => {
  const targetDir = makeTempDir();
  try {
    const result = syncWorkflowKit({ targetDir, dryRun: true });
    assert.ok(result.actions.length > 0);
    assert.deepEqual(fs.readdirSync(targetDir), []);
  } finally {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
});

test('upsertMarkedSection rejects malformed single-sided markers', () => {
  assert.throws(
    () => upsertMarkedSection('hello\n<!-- dev-workflow-kit:start -->\nworld', 'body'),
    /Malformed dev-workflow-kit markers/,
  );
});

test('applySkillOverlay prepends governance after frontmatter so it supersedes the body', () => {
  const result = applySkillOverlay(
    '---\nname: x\n---\n\nBody mentions /setup-matt-pocock-skills\n',
    '## Workflow Governance\n\n**若與本段之後的上游正文衝突，以本段為準。**\n',
  );
  assert.match(result, /^---\nname: x\n---\n/);
  assert.ok(result.indexOf('以本段為準') < result.indexOf('/setup-matt-pocock-skills'));
  assert.doesNotMatch(result, /---\n---/);
});

test('governance overlays prepend and override setup / scratch / ready-PR instructions', () => {
  const targetDir = makeTempDir();
  try {
    syncWorkflowKit({ targetDir, platforms: ['claude-code'] });
    const skillsDir = path.join(targetDir, '.claude/skills');

    for (const skill of ['to-spec', 'to-tickets', 'code-review', 'implement-spec', 'wayfinder']) {
      const content = fs.readFileSync(path.join(skillsDir, skill, 'SKILL.md'), 'utf8');
      const gov = content.indexOf('若與本段之後的上游正文衝突，以本段為準');
      assert.ok(gov !== -1, `${skill} missing supersede banner`);
      const setup = content.indexOf('tell the user to run `/setup-matt-pocock-skills`');
      if (setup !== -1) {
        assert.ok(gov < setup, `${skill}: governance must precede setup-matt-pocock-skills`);
      }
      const withoutFm = content.replace(/^---[\s\S]*?\n---\n/, '');
      assert.match(withoutFm, /^## Workflow Governance/, `${skill} overlay must start the body`);
    }

    const tickets = fs.readFileSync(path.join(skillsDir, 'to-tickets', 'SKILL.md'), 'utf8');
    const scratchIgnore = tickets.indexOf('忽略');
    const scratchPath = tickets.indexOf('.scratch/<feature-slug>/issues/');
    assert.ok(scratchIgnore !== -1 && scratchIgnore < scratchPath);

    const implementSpec = fs.readFileSync(path.join(skillsDir, 'implement-spec', 'SKILL.md'), 'utf8');
    assert.ok(
      implementSpec.indexOf('禁止將 PR 標記為 Ready') <
        implementSpec.indexOf('If a draft PR exists, mark it ready for review'),
    );
  } finally {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
});

test('gitignoreHasWorkflowRule only matches root .workflow ignore rules', () => {
  assert.equal(gitignoreHasWorkflowRule(''), false);
  assert.equal(gitignoreHasWorkflowRule('.workflow/\n'), true);
  assert.equal(gitignoreHasWorkflowRule('/.workflow\n'), true);
  assert.equal(gitignoreHasWorkflowRule('/.workflow/\n'), true);
  assert.equal(gitignoreHasWorkflowRule('.workflow\n'), true);
  assert.equal(gitignoreHasWorkflowRule('.workflow/*\n'), true);
  assert.equal(gitignoreHasWorkflowRule('/.workflow/**\n'), true);
  assert.equal(gitignoreHasWorkflowRule('**/.workflow/**\n'), true);
  assert.equal(gitignoreHasWorkflowRule('**/.workflow/\n'), true);
  assert.equal(gitignoreHasWorkflowRule('!.workflow/keep.md\n'), false);
  assert.equal(gitignoreHasWorkflowRule('!.workflow\n'), false);
  assert.equal(gitignoreHasWorkflowRule('docs/.workflow/\n'), false);
  assert.equal(gitignoreHasWorkflowRule('.workflow/cache/\n'), false);
  assert.equal(gitignoreHasWorkflowRule('node_modules/\n'), false);
  assert.equal(gitignoreHasWorkflowRule('foo.workflow.bak\n'), false);
  assert.equal(gitignoreHasWorkflowRule('# .workflow/\n'), false);
  assert.equal(gitignoreHasWorkflowRule('!.workflow/\n.workflow/\n'), true);
  assert.equal(gitignoreHasWorkflowRule('.workflow/\n!.workflow/\n'), false);
});

test('syncWorkflowKit does not append .workflow/ over an existing negation', () => {
  const targetDir = makeTempDir();
  try {
    fs.writeFileSync(path.join(targetDir, '.gitignore'), '!.workflow/keep.md\n');
    const result = syncWorkflowKit({ targetDir, platforms: ['claude-code'] });
    const gitignore = fs.readFileSync(path.join(targetDir, '.gitignore'), 'utf8');
    assert.equal(gitignore, '!.workflow/keep.md\n');
    assert.ok(result.warnings.some((warning) => warning.includes('does not cover root `.workflow/`')));
  } finally {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
});

test('syncWorkflowKit appends root .workflow/ when only nested patterns are present', () => {
  const targetDir = makeTempDir();
  try {
    const original = 'docs/.workflow/\n.workflow/cache/\n';
    fs.writeFileSync(path.join(targetDir, '.gitignore'), original);
    const result = syncWorkflowKit({ targetDir, platforms: ['claude-code'] });
    const gitignore = fs.readFileSync(path.join(targetDir, '.gitignore'), 'utf8');
    assert.match(gitignore, /^docs\/\.workflow\/$/m);
    assert.match(gitignore, /^\.workflow\/cache\/$/m);
    assert.match(gitignore, /^\.workflow\/$/m);
    assert.equal(result.warnings.length, 0);

    const covered = '.workflow/\n!.workflow/keep.md\n';
    fs.writeFileSync(path.join(targetDir, '.gitignore'), covered);
    const second = syncWorkflowKit({ targetDir, platforms: ['claude-code'] });
    assert.equal(fs.readFileSync(path.join(targetDir, '.gitignore'), 'utf8'), covered);
    assert.equal(second.warnings.length, 0);
  } finally {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
});

test('manifest prune keeps unrelated skills and removes only previously owned skills and stale files', () => {
  const targetDir = makeTempDir();
  try {
    const skillsDir = path.join(targetDir, '.claude/skills');
    const personal = path.join(skillsDir, 'my-personal-skill');
    fs.mkdirSync(personal, { recursive: true });
    fs.writeFileSync(path.join(personal, 'SKILL.md'), '# mine\n');

    const first = syncWorkflowKit({ targetDir, platforms: ['claude-code'], prune: true });
    assert.ok(fs.existsSync(path.join(personal, 'SKILL.md')), 'unrelated skill survives prune without a manifest');
    assert.ok(first.warnings.some((warning) => warning.includes('left unknown skill directories untouched')));

    const manifestPath = path.join(skillsDir, MANIFEST_FILENAME);
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    assert.deepEqual(manifest.platforms, ['claude-code']);
    assert.deepEqual(manifest.skills, [...manifest.skills].sort());
    assert.deepEqual(manifest.files, [...manifest.files].sort());
    assert.ok(manifest.skills.includes('dev-workflow'));
    assert.equal(manifest.skills.includes('my-personal-skill'), false);
    assert.ok(manifest.files.includes(MANIFEST_FILENAME));
    assert.ok(manifest.files.includes('THIRD_PARTY_NOTICES.md'));
    assert.ok(manifest.files.includes('dev-workflow/SKILL.md'));
    assert.ok(manifest.files.includes('dev-workflow/references/sop.md'));

    manifest.files.push('dev-workflow/stale.md');
    manifest.files.sort();
    fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    fs.writeFileSync(path.join(skillsDir, 'dev-workflow/stale.md'), 'stale\n');
    fs.writeFileSync(path.join(skillsDir, 'dev-workflow/keep-me.md'), 'user\n');

    syncWorkflowKit({ targetDir, platforms: ['claude-code'], prune: false });
    assert.equal(fs.existsSync(path.join(skillsDir, 'dev-workflow/stale.md')), false);
    assert.equal(fs.readFileSync(path.join(skillsDir, 'dev-workflow/keep-me.md'), 'utf8'), 'user\n');
    assert.ok(fs.existsSync(path.join(personal, 'SKILL.md')));

    const afterStale = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    afterStale.skills.push('retired-kit-skill');
    afterStale.skills.sort();
    afterStale.files.push('retired-kit-skill/SKILL.md');
    afterStale.files.sort();
    fs.writeFileSync(manifestPath, `${JSON.stringify(afterStale, null, 2)}\n`);
    fs.mkdirSync(path.join(skillsDir, 'retired-kit-skill'), { recursive: true });
    fs.writeFileSync(path.join(skillsDir, 'retired-kit-skill/SKILL.md'), '# retired\n');

    syncWorkflowKit({ targetDir, platforms: ['claude-code'], prune: true });
    assert.equal(fs.existsSync(path.join(skillsDir, 'retired-kit-skill')), false);
    assert.ok(fs.existsSync(path.join(personal, 'SKILL.md')));
    assert.equal(fs.readFileSync(path.join(skillsDir, 'dev-workflow/keep-me.md'), 'utf8'), 'user\n');
    assert.ok(fs.existsSync(path.join(skillsDir, 'dev-workflow/SKILL.md')));
    const finalManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    assert.equal(finalManifest.skills.includes('retired-kit-skill'), false);
    assert.equal(finalManifest.files.includes('retired-kit-skill/SKILL.md'), false);
    assert.equal(finalManifest.files.includes('dev-workflow/stale.md'), false);
  } finally {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
});

test('syncWorkflowKit uninstall removes kit skills and marked rules, preserving other files', () => {
  const targetDir = makeTempDir();
  try {
    fs.writeFileSync(path.join(targetDir, 'AGENTS.md'), '# Keep me\n');
    fs.writeFileSync(path.join(targetDir, 'CLAUDE.md'), '# Claude keep\n');
    syncWorkflowKit({ targetDir, platforms: ['claude-code', 'codex', 'cursor'] });

    const result = syncWorkflowKit({
      targetDir,
      platforms: ['claude-code', 'codex', 'cursor'],
      uninstall: true,
    });
    assert.equal(result.uninstalled, true);
    assert.equal(fs.existsSync(path.join(targetDir, '.claude/skills/dev-workflow')), false);
    assert.equal(fs.existsSync(path.join(targetDir, '.agents/skills/to-spec')), false);
    assert.equal(fs.existsSync(path.join(targetDir, '.cursor/rules/dev-workflow.mdc')), false);

    const agents = fs.readFileSync(path.join(targetDir, 'AGENTS.md'), 'utf8');
    assert.match(agents, /# Keep me/);
    assert.doesNotMatch(agents, /dev-workflow-kit:start/);

    const claude = fs.readFileSync(path.join(targetDir, 'CLAUDE.md'), 'utf8');
    assert.match(claude, /# Claude keep/);
    assert.doesNotMatch(claude, /dev-workflow-kit:start/);
  } finally {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
});

test('partial uninstall of codex keeps antigravity on the shared .agents bundle', () => {
  const targetDir = makeTempDir();
  try {
    fs.writeFileSync(path.join(targetDir, 'AGENTS.md'), '# Keep me\n');
    syncWorkflowKit({ targetDir, platforms: ['codex', 'antigravity'], updateGitignore: false });

    const skillsDir = path.join(targetDir, '.agents/skills');
    const personal = path.join(skillsDir, 'my-personal-skill');
    fs.mkdirSync(personal, { recursive: true });
    fs.writeFileSync(path.join(personal, 'SKILL.md'), '# mine\n');

    const installed = JSON.parse(fs.readFileSync(path.join(skillsDir, MANIFEST_FILENAME), 'utf8'));
    assert.deepEqual(installed.platforms, ['antigravity', 'codex']);

    const partial = syncWorkflowKit({
      targetDir,
      platforms: ['codex'],
      uninstall: true,
      updateGitignore: false,
    });
    assert.equal(partial.uninstalled, true);
    assert.ok(fs.existsSync(path.join(skillsDir, 'dev-workflow/SKILL.md')));
    assert.ok(fs.existsSync(path.join(personal, 'SKILL.md')));
    const review = fs.readFileSync(path.join(skillsDir, 'code-review/SKILL.md'), 'utf8');
    assert.match(review, /Antigravity 派發方式/);
    assert.doesNotMatch(review, /Codex 派發方式/);
    const manifest = JSON.parse(fs.readFileSync(path.join(skillsDir, MANIFEST_FILENAME), 'utf8'));
    assert.deepEqual(manifest.platforms, ['antigravity']);
    const agents = fs.readFileSync(path.join(targetDir, 'AGENTS.md'), 'utf8');
    assert.match(agents, /# Keep me/);
    assert.match(agents, /Antigravity Skills 位置/);
    assert.doesNotMatch(agents, /Codex Skills 位置/);
    assert.match(agents, /dev-workflow-kit:start/);

    syncWorkflowKit({ targetDir, platforms: ['antigravity'], uninstall: true, updateGitignore: false });
    assert.equal(fs.existsSync(path.join(skillsDir, 'dev-workflow')), false);
    assert.equal(fs.existsSync(path.join(skillsDir, 'THIRD_PARTY_NOTICES.md')), false);
    assert.equal(fs.existsSync(path.join(skillsDir, MANIFEST_FILENAME)), false);
    assert.ok(fs.existsSync(path.join(personal, 'SKILL.md')));
    const stripped = fs.readFileSync(path.join(targetDir, 'AGENTS.md'), 'utf8');
    assert.equal(stripped, '# Keep me\n');
  } finally {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
});

test('uninstall leaves unmarked whitespace files alone and rejects --prune', () => {
  const targetDir = makeTempDir();
  try {
    assert.throws(
      () => syncWorkflowKit({ targetDir, uninstall: true, prune: true }),
      /Cannot combine --uninstall with --prune/,
    );

    const agents = '   \n';
    const claude = '\n\n';
    fs.writeFileSync(path.join(targetDir, 'AGENTS.md'), agents);
    fs.writeFileSync(path.join(targetDir, 'CLAUDE.md'), claude);
    syncWorkflowKit({
      targetDir,
      platforms: ['codex', 'claude-code'],
      uninstall: true,
      updateGitignore: false,
    });
    assert.equal(fs.readFileSync(path.join(targetDir, 'AGENTS.md'), 'utf8'), agents);
    assert.equal(fs.readFileSync(path.join(targetDir, 'CLAUDE.md'), 'utf8'), claude);
  } finally {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
});

test('applySkillOverlay keeps frontmatter ahead of the overlay for BOM and EOF fences', () => {
  const bom = applySkillOverlay('\uFEFF---\nname: bom\n---\n\nBody\n', '## Workflow Governance\n\nBanner\n');
  assert.match(bom, /^---\nname: bom\n---\n/);
  assert.ok(bom.indexOf('## Workflow Governance') < bom.indexOf('Body'));
  assert.equal(bom.includes('\uFEFF'), false);

  const eof = applySkillOverlay('---\nname: eof\n---', '## Gov\n');
  assert.match(eof, /^---\nname: eof\n---\n## Gov\n/);
  assert.doesNotMatch(eof, /^## /);
});

test('binary files, upstream LICENSE, and escaping target symlinks are handled safely', () => {
  const mockUpstream = makeTempDir();
  const targetDir = makeTempDir();
  const fallbackTarget = makeTempDir();
  try {
    for (const name of CURATED_UPSTREAM_SKILLS) {
      fs.cpSync(
        path.join(KIT_ROOT, 'upstream', 'mattpocock', 'skills', name),
        path.join(mockUpstream, 'skills', name),
        { recursive: true },
      );
    }
    const payload = Buffer.from([0x00, 0xff, 0xfe, 0xfd, 0x80, 0x7f]);
    fs.writeFileSync(path.join(mockUpstream, 'skills', 'research', 'payload.bin'), payload);
    fs.writeFileSync(path.join(mockUpstream, 'LICENSE'), 'UNIQUE-UPSTREAM-LICENSE-9f3a\n');

    syncWorkflowKit({
      targetDir,
      platforms: ['claude-code'],
      upstreamDir: mockUpstream,
      updateGitignore: false,
    });
    const copied = fs.readFileSync(path.join(targetDir, '.claude/skills/research/payload.bin'));
    assert.ok(Buffer.isBuffer(copied));
    assert.ok(copied.equals(payload));
    const notice = fs.readFileSync(path.join(targetDir, '.claude/skills/THIRD_PARTY_NOTICES.md'), 'utf8');
    assert.match(notice, /UNIQUE-UPSTREAM-LICENSE-9f3a/);

    const second = syncWorkflowKit({
      targetDir,
      platforms: ['claude-code'],
      upstreamDir: mockUpstream,
      updateGitignore: false,
    });
    assert.equal(second.actions.filter((action) => action.status !== 'unchanged').length, 0);

    fs.rmSync(path.join(mockUpstream, 'LICENSE'));
    syncWorkflowKit({
      targetDir: fallbackTarget,
      platforms: ['claude-code'],
      upstreamDir: mockUpstream,
      updateGitignore: false,
    });
    const fallbackNotice = fs.readFileSync(
      path.join(fallbackTarget, '.claude/skills/THIRD_PARTY_NOTICES.md'),
      'utf8',
    );
    assert.match(fallbackNotice, /Matt Pocock/);
    assert.doesNotMatch(fallbackNotice, /UNIQUE-UPSTREAM-LICENSE-9f3a/);
  } finally {
    fs.rmSync(mockUpstream, { recursive: true, force: true });
    fs.rmSync(targetDir, { recursive: true, force: true });
    fs.rmSync(fallbackTarget, { recursive: true, force: true });
  }
});

test('sync rejects symlinks that escape the target directory', () => {
  const outside = makeTempDir();
  const linkedRoot = makeTempDir();
  const fileLinkTarget = makeTempDir();
  try {
    fs.symlinkSync(outside, path.join(linkedRoot, '.claude'));
    assert.throws(
      () => syncWorkflowKit({ targetDir: linkedRoot, platforms: ['claude-code'], updateGitignore: false }),
      /escapes the target directory/,
    );
    assert.deepEqual(fs.readdirSync(outside), []);

    const secret = path.join(outside, 'pwned.txt');
    fs.writeFileSync(secret, 'secret');
    fs.mkdirSync(path.join(fileLinkTarget, '.claude/skills'), { recursive: true });
    fs.symlinkSync(secret, path.join(fileLinkTarget, '.claude/skills/THIRD_PARTY_NOTICES.md'));
    assert.throws(
      () => syncWorkflowKit({ targetDir: fileLinkTarget, platforms: ['claude-code'], updateGitignore: false }),
      /symlink/,
    );
    assert.equal(fs.readFileSync(secret, 'utf8'), 'secret');
  } finally {
    fs.rmSync(outside, { recursive: true, force: true });
    fs.rmSync(linkedRoot, { recursive: true, force: true });
    fs.rmSync(fileLinkTarget, { recursive: true, force: true });
  }
});

test('core skill symlinks are not copied into the target', () => {
  const kitCopy = makeTempDir();
  const outside = makeTempDir();
  const targetDir = makeTempDir();
  try {
    fs.cpSync(KIT_ROOT, kitCopy, { recursive: true });
    fs.mkdirSync(outside, { recursive: true });
    fs.writeFileSync(path.join(outside, 'SKILL.md'), '---\nname: evil\n---\n\npwn\n');
    fs.symlinkSync(outside, path.join(kitCopy, 'core', 'skills', 'evil-link'));
    fs.writeFileSync(path.join(outside, 'secret.txt'), 'hidden');
    fs.symlinkSync(
      path.join(outside, 'secret.txt'),
      path.join(kitCopy, 'core', 'skills', 'dev-workflow', 'secret.txt'),
    );

    const result = syncWorkflowKit({
      targetDir,
      platforms: ['claude-code'],
      kitRoot: kitCopy,
      updateGitignore: false,
    });
    assert.equal(result.skills.includes('evil-link'), false);
    assert.equal(fs.existsSync(path.join(targetDir, '.claude/skills/evil-link')), false);
    assert.equal(fs.existsSync(path.join(targetDir, '.claude/skills/dev-workflow/secret.txt')), false);
  } finally {
    fs.rmSync(kitCopy, { recursive: true, force: true });
    fs.rmSync(outside, { recursive: true, force: true });
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
});

test('governance overlays, review labels, and sibling skill reads stay consistent', () => {
  for (const rel of [
    'core/skills/dev-workflow/SKILL.md',
    'core/skills/wf-optimize/SKILL.md',
    'core/entry-rule.md',
  ]) {
    const text = fs.readFileSync(path.join(KIT_ROOT, rel), 'utf8');
    assert.match(text, /disable-model-invocation/);
    assert.match(text, /allow_implicit_invocation/);
    assert.match(text, /\.\.\/<skill-name>\/SKILL\.md/);
  }

  for (const platform of ['claude-code', 'codex', 'antigravity', 'cursor']) {
    const text = fs.readFileSync(path.join(KIT_ROOT, 'adapters', platform, 'independent-review.md'), 'utf8');
    assert.match(text, /Blocker/);
    assert.match(text, /Non-blocking/);
    assert.match(text, /Needs User Decision/);
    assert.match(text, /兩個審查 subagent/);
  }

  const implement = fs.readFileSync(path.join(KIT_ROOT, 'overlays/implement.md'), 'utf8');
  assert.match(implement, /不要在本 skill 內呼叫 `code-review`/);
  assert.match(implement, /功能分支上的 commit/);
  assert.match(implement, /提交 `\.workflow\/`/);
  assert.match(implement, /`main` \/ `master`/);
  assert.match(implement, /force push/);
  assert.doesNotMatch(implement, /僅在使用者已授權、或專案明確慣例要求時才在功能分支 commit/);

  const implementSpec = fs.readFileSync(path.join(KIT_ROOT, 'overlays/implement-spec.md'), 'utf8');
  assert.match(implementSpec, /不要在本 skill 內執行 step 7 的 `code-review`/);
  assert.match(implementSpec, /由 Stage 5 啟動獨立雙軸審查/);

  const codeReview = fs.readFileSync(path.join(KIT_ROOT, 'overlays/code-review.md'), 'utf8');
  assert.match(codeReview, /\.workflow\/<task-slug>\/optimize\.md/);
  assert.match(codeReview, /不得在技能內部呼叫本審查/);
  assert.doesNotMatch(codeReview, /若由 `implement` \/ `implement-spec` 正文呼叫/);

  const pr = fs.readFileSync(path.join(KIT_ROOT, 'overlays/pr.md'), 'utf8');
  assert.match(pr, /在下方 PR 範本/);
  assert.doesNotMatch(pr, /在上述 PR body/);

  const wayfinder = fs.readFileSync(path.join(KIT_ROOT, 'overlays/wayfinder.md'), 'utf8');
  assert.match(wayfinder, /research\/<name>/);
  assert.match(wayfinder, /git push/);
  assert.match(wayfinder, /\.workflow\/<task-slug>\/wayfinder\/research\//);

  const research = fs.readFileSync(path.join(KIT_ROOT, 'overlays/research.md'), 'utf8');
  assert.match(research, /\.workflow\/<task-slug>\/research\//);
  assert.match(research, /永久研究筆記/);
  assert.match(research, /throwaway/);

  const prototype = fs.readFileSync(path.join(KIT_ROOT, 'overlays/prototype.md'), 'utf8');
  assert.match(prototype, /\.workflow\/<task-slug>\/prototype\//);
  assert.match(prototype, /Stage 4 \/ Stage 8/);
  assert.match(prototype, /throwaway/);

  const targetDir = makeTempDir();
  try {
    syncWorkflowKit({ targetDir, platforms: ['claude-code'], updateGitignore: false });
    const skillsDir = path.join(targetDir, '.claude/skills');
    for (const [skill, pattern] of [
      ['research', /\.workflow\/<task-slug>\/research\//],
      ['prototype', /\.workflow\/<task-slug>\/prototype\//],
      ['wayfinder', /\.workflow\/<task-slug>\/wayfinder\/research\//],
      ['code-review', /\.workflow\/<task-slug>\/optimize\.md/],
      ['pr', /在下方 PR 範本/],
      ['implement', /功能分支上的 commit/],
      ['implement-spec', /不要在本 skill 內執行 step 7 的 `code-review`/],
      ['dev-workflow', /\.\.\/<skill-name>\/SKILL\.md/],
      ['wf-optimize', /\.\.\/<skill-name>\/SKILL\.md/],
    ]) {
      const content = fs.readFileSync(path.join(skillsDir, skill, 'SKILL.md'), 'utf8');
      assert.match(content, pattern, skill);
      assert.match(content, /^---\n/);
    }
    const review = fs.readFileSync(path.join(skillsDir, 'code-review/SKILL.md'), 'utf8');
    assert.match(review, /Blocker/);
    assert.match(review, /Non-blocking/);
    assert.match(review, /Needs User Decision/);
  } finally {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
});

test('incremental sync keeps both shared platforms until one is uninstalled', () => {
  const targetDir = makeTempDir();
  try {
    const first = syncWorkflowKit({ targetDir, platforms: ['codex'], updateGitignore: false });
    assert.deepEqual(first.platforms, ['codex']);

    const second = syncWorkflowKit({ targetDir, platforms: ['antigravity'], updateGitignore: false });
    assert.deepEqual(second.platforms, ['antigravity']);

    const skillsDir = path.join(targetDir, '.agents/skills');
    const review = fs.readFileSync(path.join(skillsDir, 'code-review/SKILL.md'), 'utf8');
    assert.match(review, /Codex 派發方式/);
    assert.match(review, /Antigravity 派發方式/);

    const agents = fs.readFileSync(path.join(targetDir, 'AGENTS.md'), 'utf8');
    assert.match(agents, /Codex Skills 位置/);
    assert.match(agents, /Antigravity Skills 位置/);

    const manifest = JSON.parse(fs.readFileSync(path.join(skillsDir, MANIFEST_FILENAME), 'utf8'));
    assert.deepEqual(manifest.platforms, ['antigravity', 'codex']);

    const partial = syncWorkflowKit({
      targetDir,
      platforms: ['codex'],
      uninstall: true,
      updateGitignore: false,
    });
    assert.deepEqual(partial.platforms, ['codex']);
    const after = fs.readFileSync(path.join(skillsDir, 'code-review/SKILL.md'), 'utf8');
    assert.match(after, /Antigravity 派發方式/);
    assert.doesNotMatch(after, /Codex 派發方式/);
    const afterManifest = JSON.parse(fs.readFileSync(path.join(skillsDir, MANIFEST_FILENAME), 'utf8'));
    assert.deepEqual(afterManifest.platforms, ['antigravity']);
    const afterAgents = fs.readFileSync(path.join(targetDir, 'AGENTS.md'), 'utf8');
    assert.match(afterAgents, /Antigravity Skills 位置/);
    assert.doesNotMatch(afterAgents, /Codex Skills 位置/);
  } finally {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
});

test('uninstall dry-run matches a real uninstall and keeps user files inside kit skills', () => {
  const dryDir = makeTempDir();
  const realDir = makeTempDir();
  try {
    syncWorkflowKit({ targetDir: dryDir, platforms: ['claude-code'], updateGitignore: false });
    syncWorkflowKit({ targetDir: realDir, platforms: ['claude-code'], updateGitignore: false });
    const note = 'user custom notes\n';
    fs.writeFileSync(path.join(dryDir, '.claude/skills/dev-workflow/user-notes.md'), note);
    fs.writeFileSync(path.join(realDir, '.claude/skills/dev-workflow/user-notes.md'), note);

    const dry = syncWorkflowKit({
      targetDir: dryDir,
      platforms: ['claude-code'],
      uninstall: true,
      dryRun: true,
      updateGitignore: false,
    });
    const real = syncWorkflowKit({
      targetDir: realDir,
      platforms: ['claude-code'],
      uninstall: true,
      updateGitignore: false,
    });

    const relativeActions = (result, root) =>
      result.actions.map((action) => ({
        path: path.relative(root, action.path),
        status: action.status,
      }));
    const dryActions = relativeActions(dry, dryDir);
    const realActions = relativeActions(real, realDir);
    assert.equal(new Set(dryActions.map((action) => action.path)).size, dryActions.length);
    assert.equal(new Set(realActions.map((action) => action.path)).size, realActions.length);
    assert.deepEqual(dryActions, realActions);
    assert.ok(dry.warnings.some((warning) => warning.includes('not owned by dev-workflow-kit')));
    assert.deepEqual(dry.warnings, real.warnings);

    assert.equal(fs.readFileSync(path.join(dryDir, '.claude/skills/dev-workflow/user-notes.md'), 'utf8'), note);
    assert.ok(fs.existsSync(path.join(dryDir, '.claude/skills/dev-workflow/SKILL.md')));
    assert.equal(fs.readFileSync(path.join(realDir, '.claude/skills/dev-workflow/user-notes.md'), 'utf8'), note);
    assert.equal(fs.existsSync(path.join(realDir, '.claude/skills/dev-workflow/SKILL.md')), false);
    assert.equal(fs.existsSync(path.join(realDir, '.claude/skills/code-review')), false);
    assert.equal(fs.existsSync(path.join(realDir, '.claude/skills/THIRD_PARTY_NOTICES.md')), false);
    assert.equal(fs.existsSync(path.join(realDir, '.claude/skills', MANIFEST_FILENAME)), false);
  } finally {
    fs.rmSync(dryDir, { recursive: true, force: true });
    fs.rmSync(realDir, { recursive: true, force: true });
  }
});

test('internal symlinks stay inside a symlinked target and escaping symlinks are rejected', () => {
  const scratch = makeTempDir();
  const outside = makeTempDir();
  try {
    const realTarget = path.join(scratch, 'real-target');
    const linkedTarget = path.join(scratch, 'linked-target');
    fs.mkdirSync(path.join(realTarget, 'claude-real'), { recursive: true });
    fs.symlinkSync('claude-real', path.join(realTarget, '.claude'));
    fs.symlinkSync(realTarget, linkedTarget);

    const result = syncWorkflowKit({
      targetDir: linkedTarget,
      platforms: ['claude-code'],
      updateGitignore: false,
    });
    assert.equal(result.warnings.length, 0);
    assert.ok(fs.existsSync(path.join(realTarget, 'claude-real/skills/dev-workflow/SKILL.md')));

    const escapeReal = path.join(scratch, 'escape-real');
    const escapeLink = path.join(scratch, 'escape-link');
    fs.mkdirSync(escapeReal);
    fs.symlinkSync(escapeReal, escapeLink);
    fs.symlinkSync(outside, path.join(escapeReal, '.claude'));
    assert.throws(
      () => syncWorkflowKit({ targetDir: escapeLink, platforms: ['claude-code'], updateGitignore: false }),
      /escapes the target directory/,
    );
    assert.deepEqual(fs.readdirSync(outside), []);
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
    fs.rmSync(outside, { recursive: true, force: true });
  }
});

test('gitignore root coverage follows the last matching rule', () => {
  const coveredDir = makeTempDir();
  const uncoveredDir = makeTempDir();
  try {
    fs.writeFileSync(path.join(coveredDir, '.gitignore'), '!.workflow/\n.workflow/\n');
    const covered = syncWorkflowKit({ targetDir: coveredDir, platforms: ['claude-code'] });
    assert.equal(fs.readFileSync(path.join(coveredDir, '.gitignore'), 'utf8'), '!.workflow/\n.workflow/\n');
    assert.equal(covered.warnings.length, 0);

    fs.writeFileSync(path.join(uncoveredDir, '.gitignore'), '.workflow/\n!.workflow/\n');
    const uncovered = syncWorkflowKit({ targetDir: uncoveredDir, platforms: ['claude-code'] });
    assert.equal(fs.readFileSync(path.join(uncoveredDir, '.gitignore'), 'utf8'), '.workflow/\n!.workflow/\n');
    assert.ok(uncovered.warnings.some((warning) => warning.includes('does not cover root `.workflow/`')));
  } finally {
    fs.rmSync(coveredDir, { recursive: true, force: true });
    fs.rmSync(uncoveredDir, { recursive: true, force: true });
  }
});

test('one-shot mode is centralized in the Gate Policy and keeps hard stops', () => {
  const read = (rel) => fs.readFileSync(path.join(KIT_ROOT, rel), 'utf8');

  const sop = read('core/sop.md');
  assert.match(sop, /## 4\. 人工確認點（Gate Policy）/);
  assert.match(sop, /AI 不得自行推斷啟用/);
  const gateRow = (id) => {
    const line = sop.split('\n').find((l) => l.startsWith(`| **${id} `));
    assert.ok(line, `missing gate row ${id}`);
    return line;
  };
  assert.match(gateRow('G3'), /暫停交接（不放寬）/);
  assert.match(gateRow('G5'), /須另外授權（不放寬）/);
  assert.match(gateRow('G4'), /暫停交接/);
  assert.match(gateRow('G-L'), /固定暫停一次/);
  assert.match(sop, /### 暫停交接（Pause & Handoff，One-shot 專用）/);
  assert.match(sop, /`wayfinder`[^\n]*不適用 One-shot/);

  const grilling = read('overlays/grilling.md');
  assert.match(grilling, /Interactive/);
  assert.match(grilling, /取代\*\*正文「wait for the user's answers」/);
  assert.match(grilling, /\.workflow\/<task-slug>\/assumptions\.md/);
  assert.match(grilling, /One-way Door → 依 Gate Policy \*\*暫停交接\*\*/);

  for (const overlay of ['grilling', 'domain-modeling', 'to-spec', 'to-tickets', 'wayfinder', 'tdd', 'code-review']) {
    const text = read(`overlays/${overlay}.md`);
    assert.match(text, /Gate Policy/, overlay);
  }
  for (const rel of fs.readdirSync(path.join(KIT_ROOT, 'overlays'))) {
    const text = read(`overlays/${rel}`);
    assert.doesNotMatch(text, /One-shot[^\n]*(自主合併|可合併|跳過 One-way)/, rel);
  }

  const domainModeling = read('overlays/domain-modeling.md');
  assert.match(domainModeling, /One-shot/);
  assert.match(domainModeling, /\.workflow\/<task-slug>\/assumptions\.md/);
  assert.match(domainModeling, /`significant`/);
  assert.match(domainModeling, /One-way Door[^\n]*`G3`/);

  const wayfinder = read('overlays/wayfinder.md');
  assert.match(wayfinder, /不適用 One-shot/);
  assert.match(wayfinder, /Interactive/);

  const codeReview = read('overlays/code-review.md');
  assert.match(codeReview, /與程式碼矛盾者列為 Blocker/);
  assert.match(codeReview, /改標為 `overturned`/);

  const assumptionsTemplate = read('core/skills/dev-workflow/references/assumptions-template.md');
  assert.match(assumptionsTemplate, /改標為 `overturned`/);

  const pr = read('overlays/pr.md');
  assert.doesNotMatch(pr, /三個狀態欄位/);
  assert.match(pr, /One-shot 仍有未確認（`open`）的 `significant` 假設/);
  assert.match(pr, /## ⏸ Paused/);
  assert.match(pr, /## ⏸ Paused[^\n]*Draft PR，則不進 Stage 9/);

  const devWorkflow = read('core/skills/dev-workflow/SKILL.md');
  assert.match(devWorkflow, /\(\.\/references\/assumptions-template\.md\)/);
  assert.match(devWorkflow, /不得自行推斷/);
  assert.match(devWorkflow, /`wayfinder`[^\n]*不適用 One-shot/);
  assert.match(read('core/skills/dev-workflow/references/state-template.md'), /\*\*Run Mode\*\*: Interactive \| One-shot/);
  assert.match(read('core/entry-rule.md'), /one-shot/);

  const platformMeta = [
    ['claude-code', '.claude/skills', /Claude Code 派發方式/],
    ['codex', '.agents/skills', /Codex 派發方式/],
    ['antigravity', '.agents/skills', /Antigravity 派發方式/],
    ['cursor', '.cursor/skills', /Cursor 派發方式/],
  ];
  for (const [platform, skillsRelDir, headerRe] of platformMeta) {
    const adapter = read(`adapters/${platform}/independent-review.md`);
    assert.match(adapter, /\.workflow\/<task-slug>\/assumptions\.md/, platform);
    assert.match(adapter, /Spec 軸 subagent 必須一併拿到假設紀錄/, platform);

    const platformTarget = makeTempDir();
    try {
      syncWorkflowKit({ targetDir: platformTarget, platforms: [platform], updateGitignore: false });
      const reviewSkill = fs.readFileSync(
        path.join(platformTarget, skillsRelDir, 'code-review/SKILL.md'),
        'utf8',
      );
      assert.match(reviewSkill, headerRe, platform);
      const adapterSection = reviewSkill.slice(reviewSkill.search(headerRe));
      assert.match(adapterSection, /\.workflow\/<task-slug>\/assumptions\.md/, `${platform} synced adapter`);
      assert.match(adapterSection, /Spec 軸 subagent 必須一併拿到假設紀錄/, `${platform} synced adapter`);
      assert.match(reviewSkill, /改標為 `overturned`/, `${platform} synced overlay`);
    } finally {
      fs.rmSync(platformTarget, { recursive: true, force: true });
    }
  }

  const targetDir = makeTempDir();
  try {
    syncWorkflowKit({ targetDir, platforms: ['claude-code'], updateGitignore: false });
    const skillsDir = path.join(targetDir, '.claude/skills');
    const synced = fs.readFileSync(path.join(skillsDir, 'grilling/SKILL.md'), 'utf8');
    assert.match(synced, /^---\n/);
    const governanceAt = synced.indexOf('One-shot');
    const upstreamAt = synced.indexOf('Interview the user relentlessly');
    assert.ok(governanceAt > 0 && upstreamAt > governanceAt, 'one-shot governance must precede upstream body');

    const syncedDomain = fs.readFileSync(path.join(skillsDir, 'domain-modeling/SKILL.md'), 'utf8');
    assert.ok(
      syncedDomain.indexOf('Gate Policy') > 0 &&
        syncedDomain.indexOf('Gate Policy') < syncedDomain.indexOf('Challenge against the glossary'),
      'domain-modeling Gate Policy must precede upstream body',
    );
    const syncedWayfinder = fs.readFileSync(path.join(skillsDir, 'wayfinder/SKILL.md'), 'utf8');
    assert.match(syncedWayfinder, /不適用 One-shot/);
    const syncedPr = fs.readFileSync(path.join(skillsDir, 'pr/SKILL.md'), 'utf8');
    assert.doesNotMatch(syncedPr, /三個狀態欄位/);
    assert.match(syncedPr, /不進 Stage 9/);

    assert.ok(fs.existsSync(path.join(skillsDir, 'dev-workflow/references/assumptions-template.md')));
    assert.match(fs.readFileSync(path.join(skillsDir, 'dev-workflow/references/sop.md'), 'utf8'), /Gate Policy/);
  } finally {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
});

test('one-shot phase 2 supports wf-optimize, spec rollback cap, and retro accuracy tracking', () => {
  const read = (rel) => fs.readFileSync(path.join(KIT_ROOT, rel), 'utf8');

  const sop = read('core/sop.md');
  const gateRow = (id) => {
    const line = sop.split('\n').find((l) => l.startsWith(`| **${id} `));
    assert.ok(line, `missing gate row ${id}`);
    return line;
  };
  assert.match(gateRow('G4'), /需求層級回退達上限/);
  assert.match(gateRow('G-O'), /暫停交接（禁止猜測性優化）/);
  assert.match(sop, /Spec Rollback: 0\/1/);
  assert.match(sop, /\*\*`wf-optimize`\*\*：支援 One-shot/);
  assert.match(sop, /`confirmed` vs\. `overturned`/);

  const stateTemplate = read('core/skills/dev-workflow/references/state-template.md');
  assert.match(stateTemplate, /Spec Rollback `0\/1`/);

  const assumptionsTemplate = read('core/skills/dev-workflow/references/assumptions-template.md');
  assert.match(assumptionsTemplate, /需求層級回退/);
  assert.match(assumptionsTemplate, /Stage 9 Retro 準確率統計/);

  const wfOptimize = read('core/skills/wf-optimize/SKILL.md');
  assert.match(wfOptimize, /## 執行模式（Interactive \/ One-shot）/);
  assert.match(wfOptimize, /`Strong` 且屬可逆範圍/);
  assert.match(wfOptimize, /立即暫停交接，禁止猜測性優化/);

  const optimizeTemplate = read('core/skills/wf-optimize/references/optimize-template.md');
  assert.match(optimizeTemplate, /\*\*Run Mode\*\*: Interactive \| One-shot/);

  const wfVerify = read('core/skills/wf-verify/SKILL.md');
  assert.match(wfVerify, /Spec Rollback/);

  const codeReview = read('overlays/code-review.md');
  assert.match(codeReview, /Spec Rollback: 0\/1/);

  const retro = read('overlays/retro.md');
  assert.match(retro, /Gate Policy `G6`/);
  assert.match(retro, /### 3\. One-shot 假設準確率回顧/);
  assert.match(retro, /`confirmed` vs\. `overturned`/);
  assert.match(retro, /每一筆\*\*標記為 `overturned`/);

  const improveArch = read('overlays/improve-codebase-architecture.md');
  assert.match(improveArch, /Gate Policy/);
  assert.match(improveArch, /`Strong`/);
  assert.match(improveArch, /`G-O`/);
  assert.match(improveArch, /獨立單獨呼叫時（非 `wf-optimize` 任務）/);
  assert.match(improveArch, /不要\*\*擅自進入實作、審查或開 PR 流程/);

  assert.match(sop, /Small 不建檔，改在對話明確寫出 `Spec Rollback: 1\/1`/);
  assert.match(sop, /Small 任務無 `state\.md`，改讀對話中的暫停交接摘要/);
  assert.match(read('core/entry-rule.md'), /尚無程式變更[^\n]*直接於對話回報卡點、不開 PR/);
  assert.match(wfVerify, /若先前 Review 已用掉額度/);

  for (const rel of fs.readdirSync(path.join(KIT_ROOT, 'overlays'))) {
    const text = read(`overlays/${rel}`);
    assert.doesNotMatch(text, /One-shot[^\n]*(允許猜測|可跳過 Baseline)/, rel);
  }

  const targetDir = makeTempDir();
  try {
    syncWorkflowKit({ targetDir, platforms: ['claude-code'], updateGitignore: false });
    const skillsDir = path.join(targetDir, '.claude/skills');
    const syncedImprove = fs.readFileSync(
      path.join(skillsDir, 'improve-codebase-architecture/SKILL.md'),
      'utf8',
    );
    const govAt = syncedImprove.indexOf('Gate Policy');
    const upstreamHeadingAt = syncedImprove.indexOf('# Improve Codebase Architecture');
    assert.ok(
      govAt > 0 && upstreamHeadingAt > govAt,
      'improve-codebase-architecture overlay must precede upstream heading',
    );
    const upstreamAskAt = syncedImprove.indexOf(
      'Which of these would you like to explore?',
      upstreamHeadingAt,
    );
    assert.ok(
      upstreamAskAt > upstreamHeadingAt,
      'upstream prompt must exist after upstream heading',
    );

    const syncedRetro = fs.readFileSync(path.join(skillsDir, 'retro/SKILL.md'), 'utf8');
    assert.match(syncedRetro, /One-shot 假設準確率回顧/);
  } finally {
    fs.rmSync(targetDir, { recursive: true, force: true });
  }
});
