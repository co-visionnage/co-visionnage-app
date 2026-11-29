import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const current = 'a'.repeat(40);
const newer = 'b'.repeat(40);
const script = fileURLToPath(new URL('./deploy-app.sh', import.meta.url));

async function runDeployment(scenario) {
  const directory = await mkdtemp(join(tmpdir(), 'notrecinema-deploy-'));
  const bin = join(directory, 'bin');
  await mkdir(bin);
  const head = join(directory, 'head');
  const log = join(directory, 'commands');
  await writeFile(head, scenario === 'stale' ? newer : current);
  await writeFile(log, '');
  await writeFile(join(directory, 'check-posters.sh'), 'exit 0\n');
  const commands = {
    git: 'cat "$TEST_HEAD_FILE"\n',
    docker:
      'printf "%s tag=%s\\n" "$*" "$APP_IMAGE_TAG" >> "$TEST_COMMAND_LOG"\ncase "$*" in *inspect*) printf "ghcr.io/co-visionnage/co-visionnage-app:ccccccc" ;; *pull*) if [ "$TEST_SCENARIO" = changed ]; then printf "%s" "$TEST_NEW_HEAD" > "$TEST_HEAD_FILE"; fi ;; esac\n',
    curl: 'if [ "$TEST_SCENARIO" = unhealthy ]; then printf 503; else printf 200; fi\n',
    sleep: 'exit 0\n',
  };
  for (const [name, body] of Object.entries(commands))
    await writeFile(join(bin, name), body, { mode: 0o755 });
  try {
    const result = spawnSync(
      'sh',
      [script, directory, current, current.slice(0, 7)],
      {
        env: {
          ...process.env,
          PATH: `${bin}:${process.env.PATH}`,
          DEPLOY_LOCK_FILE: join(directory, 'lock'),
          TEST_HEAD_FILE: head,
          TEST_COMMAND_LOG: log,
          TEST_SCENARIO: scenario,
          TEST_NEW_HEAD: newer,
        },
        encoding: 'utf8',
      },
    );
    return {
      status: result.status,
      log: await readFile(log, 'utf8'),
      output: result.stdout + result.stderr,
    };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

test(
  'stale commits never touch containers',
  { skip: process.platform === 'win32' },
  async () => {
    const result = await runDeployment('stale');
    assert.equal(result.status, 0, result.output);
    assert.equal(result.log, '');
  },
);

test(
  'a commit superseded during pull never activates its image',
  { skip: process.platform === 'win32' },
  async () => {
    const result = await runDeployment('changed');
    assert.equal(result.status, 0, result.output);
    assert.match(result.log, /pull app/);
    assert.doesNotMatch(result.log, /up -d/);
  },
);

test(
  'an unhealthy release restores the previous image',
  { skip: process.platform === 'win32' },
  async () => {
    const result = await runDeployment('unhealthy');
    assert.equal(result.status, 1, result.output);
    assert.match(result.log, /up -d --remove-orphans app tag=aaaaaaa/);
    assert.match(result.log, /up -d --remove-orphans app tag=ccccccc/);
  },
);
