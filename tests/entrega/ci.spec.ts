import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { parseFrontmatter } from 'astro/markdown';

/**
 * Passo 8: os workflows dizem o que o modelo de ameaças promete (SUP-S1, SUP-T1, SUP-T2, SUP-I1, SUP-R1, SUP-T3)
 * e batem com o que a VM exige (deploy/vm/atualizar.sh). Não roda nenhum workflow: lê os arquivos.
 * A prévia no Cloudflare Pages (previa.yml, ADR 0024) também: token só no job que publica (SUP-I2), noindex (SITE-I3).
 */
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'sem navegador: basta uma vez'));

const ler = (caminho: string) => readFileSync(caminho, 'utf8');
const yaml = (texto: string): any => parseFrontmatter(`---\n${texto}\n---\n`).frontmatter;
const PASTA = '.github/workflows';
const arquivos = readdirSync(PASTA).filter((n) => /\.ya?ml$/.test(n)).sort();
const workflows = Object.fromEntries(arquivos.map((n) => [n, yaml(ler(`${PASTA}/${n}`))]));
const passos = (wf: any) => Object.entries<any>(wf.jobs).flatMap(([job, j]) => (j.steps ?? []).map((s: any) => ({ job, ...s })));

test('existem só os workflows previstos', () => {
  expect(arquivos).toEqual(['portoes.yml', 'previa.yml', 'producao.yml', 'publicar.yml']);
});

test('toda action fixada por SHA e toda imagem por digest (SUP-S1)', () => {
  for (const [nome, wf] of Object.entries<any>(workflows)) {
    const usos = [
      ...passos(wf).map((p) => p.uses).filter(Boolean),
      ...Object.values<any>(wf.jobs).map((j) => j.uses).filter(Boolean),
    ];
    expect(usos.length, nome).toBeGreaterThan(0);
    for (const uso of usos) {
      const ok =
        /^[\w.-]+\/[\w./-]+@[0-9a-f]{40}$/.test(uso) || // owner/repo[/caminho]@sha
        /^docker:\/\/[\w./:-]+@sha256:[0-9a-f]{64}$/.test(uso) || // imagem por digest
        /^\$\/\.github\/workflows\/[\w.-]+\.yml$/.test(uso); // workflow do próprio repositório
      expect(ok, `${nome}: ${uso}`).toBe(true);
    }
  }
  // O comentário com a versão ao lado do SHA (o Renovate usa e quem lê também).
  for (const nome of arquivos) {
    for (const linha of ler(`${PASTA}/${nome}`).split('\n').filter((l) => /uses: [\w.-]+\/[\w./-]+@[0-9a-f]{40}/.test(l))) {
      expect(linha, nome).toMatch(/@[0-9a-f]{40} # v\d+\.\d+\.\d+$/);
    }
  }
});

test('permissões: nada no topo, mínimo por job, escrita só no job que publica', () => {
  for (const [nome, wf] of Object.entries<any>(workflows)) {
    expect(wf.permissions, nome).toEqual({});
    for (const [job, j] of Object.entries<any>(wf.jobs)) {
      expect(j.permissions, `${nome}/${job}`).toBeDefined();
      const escrita = Object.entries<string>(j.permissions).filter(([, v]) => v === 'write').map(([k]) => k).sort();
      const permitido =
        nome === 'publicar.yml' && job === 'imagens' ? ['id-token', 'packages'] :
        job === 'estatica' || (nome === 'publicar.yml' && job === 'portoes') ? ['security-events'] : [];
      expect(escrita, `${nome}/${job}`).toEqual(permitido);
      expect(j.permissions.contents ?? 'read', `${nome}/${job}`).toBe('read');
    }
  }
});

test('gatilhos: nada de pull_request_target; disparo manual só na prévia e na produção, e só a partir de main; publicar só em push para main', () => {
  for (const [nome, wf] of Object.entries<any>(workflows)) {
    const gatilhos = Object.keys(wf.on);
    expect(gatilhos, nome).not.toContain('pull_request_target');
    expect(gatilhos, nome).not.toContain('workflow_run');
    if (!['previa.yml', 'producao.yml'].includes(nome)) expect(gatilhos, nome).not.toContain('workflow_dispatch');
  }
  expect(workflows['previa.yml'].on).toEqual({ push: { branches: ['main'] }, workflow_dispatch: null });
  for (const [job, j] of Object.entries<any>(workflows['previa.yml'].jobs)) expect(j.if, job).toBe("github.ref == 'refs/heads/main'");
  // Produção nunca roda sozinha (ADR 0030).
  expect(workflows['producao.yml'].on).toEqual({ workflow_dispatch: null });
  for (const [job, j] of Object.entries<any>(workflows['producao.yml'].jobs)) expect(j.if, job).toBe("github.ref == 'refs/heads/main'");
  expect(workflows['publicar.yml'].on).toEqual({ push: { branches: ['main'] } });
  expect(Object.keys(workflows['portoes.yml'].on).sort()).toEqual(['pull_request', 'schedule', 'workflow_call']);
});

test('checkout sem credencial guardada; nenhum ${{ }} dentro de run (injeção de template)', () => {
  for (const [nome, wf] of Object.entries<any>(workflows)) {
    for (const p of passos(wf)) {
      if (String(p.uses ?? '').startsWith('actions/checkout@')) {
        expect(p.with?.['persist-credentials'], `${nome}/${p.job}`).toBe(false);
      }
      if (p.run) expect(p.run, `${nome}/${p.job}/${p.name}`).not.toContain('${{');
    }
  }
});

test('trava do log antes do build, no pull request e no push, com o histórico inteiro (ADR 0027)', () => {
  for (const [nome, job, evento, base] of [
    ['portoes.yml', 'testes', 'pull_request', '${{ github.event.pull_request.base.sha }}'],
    ['previa.yml', 'construir', 'push', '${{ github.event.before }}'],
  ]) {
    const { steps } = workflows[nome].jobs[job];
    const i = steps.findIndex((p: any) => p.run === 'node scripts/registro.mjs');
    expect(i, nome).toBeGreaterThan(-1);
    expect(i, nome).toBeLessThan(steps.findIndex((p: any) => p.run === 'pnpm build'));
    expect(steps[i].if, nome).toBe(`github.event_name == '${evento}'`);
    expect(steps[i].env, nome).toEqual({ BASE: base });
    expect(steps[0].with['fetch-depth'], nome).toBe(0);
  }
});

test('portões: lockfile congelado, build, testes, osv-scanner, gitleaks no histórico, CodeQL, zizmor e shellcheck', () => {
  const wf = workflows['portoes.yml'];
  const runs = passos(wf).map((p) => p.run ?? '').join('\n');
  expect(runs).toContain('pnpm install --frozen-lockfile');
  expect(runs).not.toMatch(/pnpm install(?! --frozen-lockfile)/);
  expect(runs).toContain('pnpm build');
  expect(runs).toContain('pnpm test');
  expect(runs).toContain('deploy/ci/conferir-imagens.sh');
  expect(passos(wf).find((p) => p.env?.JARDIM_TESTE_ORIGEM)?.run).toContain('tests/entrega/deploy.spec.ts');

  const uso = (prefixo: string) => passos(wf).filter((p) => String(p.uses ?? '').startsWith(prefixo));
  expect(uso('docker://ghcr.io/google/osv-scanner:')[0].with.args).toBe('scan source --config .github/osv-scanner.toml --lockfile pnpm-lock.yaml --lockfile scripts/audio/requirements.txt --lockfile deploy/previa/package-lock.json');
  const gitleaks = uso('docker://ghcr.io/gitleaks/gitleaks:')[0];
  expect(gitleaks.with.args).toMatch(/^git .*--redact/);
  expect(wf.jobs[gitleaks.job].steps[0].with['fetch-depth']).toBe(0);
  expect(uso('github/codeql-action/analyze@')).toHaveLength(1);
  expect(wf.jobs.estatica.strategy.matrix.linguagem).toEqual(['javascript-typescript', 'python', 'actions']);
  expect(uso('docker://ghcr.io/zizmorcore/zizmor:')).toHaveLength(1);

  // Todo script shell do repositório passa pelo shellcheck.
  const listados = uso('docker://koalaman/shellcheck:')[0].with.args.split(/\s+/).filter((a: string) => a.endsWith('.sh')).sort();
  const scripts = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '*.sh'], { encoding: 'utf8' })
    .split('\n').filter(Boolean).sort();
  expect(listados).toEqual(scripts);
});

test('publicar: portões antes, identidade e tipos de atestado iguais aos que a VM confere (SUP-T1, SUP-R1)', () => {
  const wf = workflows['publicar.yml'];
  expect(wf.jobs.portoes.uses).toBe('$/.github/workflows/portoes.yml');
  expect(wf.jobs.imagens.needs).toBe('portoes');
  // Desligado até a VM existir (ADR 0024): sem a variável, nada vai ao GHCR nem ao log público do Sigstore.
  expect(wf.jobs.portoes.if).toBe("vars.JARDIM_PUBLICAR == 'sim'");
  expect(wf.jobs.imagens.if).toBe("github.ref == 'refs/heads/main' && vars.JARDIM_PUBLICAR == 'sim'");
  expect(wf.concurrency['cancel-in-progress']).toBe(false);

  const script = passos(wf).map((p) => p.run ?? '').join('\n');
  // Conferir o conteúdo antes de enviar; assinar e atestar por digest; mover a tag do ramo só no fim.
  const ordem = ['conferir-imagens.sh', 'docker push --quiet "$REGISTRO/$alvo:sha-', 'cosign sign --yes "$imagem"',
    'cosign attest --yes --type slsaprovenance1', 'cosign attest --yes --type cyclonedx', 'cosign verify ',
    'cosign verify-attestation --type slsaprovenance1', 'docker push --quiet "$REGISTRO/$alvo:$RAMO"'];
  const posicoes = ordem.map((t) => script.indexOf(t));
  for (const [i, p] of posicoes.entries()) expect(p, ordem[i]).toBeGreaterThan(-1);
  expect([...posicoes].sort((a, b) => a - b)).toEqual(posicoes);
  expect(script).toContain('/.github/workflows/publicar.yml@refs/heads/${RAMO}');
  expect(wf.jobs.imagens.env.EMISSOR).toBe('https://token.actions.githubusercontent.com');
  // Imagem só local antes de conferida; nada de atestado automático do buildx (o da VM é o do cosign).
  expect(script).toContain('--provenance=false --sbom=false');
  // Segredo só por stdin, nunca em argumento nem no log.
  expect(script).toContain('docker login ghcr.io --username "$GITHUB_ACTOR" --password-stdin');
  expect(script).not.toMatch(/set -x|--password[ =]/);

  const vm = ler('deploy/vm/atualizar.sh');
  expect(vm).toContain('IDENTIDADE="https://github.com/${REPO_GITHUB}/${WORKFLOW}@refs/heads/${RAMO}"');
  expect(vm).toContain('EMISSOR="https://token.actions.githubusercontent.com"');
  expect(vm).toContain('cosign verify-attestation --type slsaprovenance1');
  expect(vm).toContain('WORKFLOW=.github/workflows/publicar.yml');
});

test('prévia: testes antes, noindex, token só no job que publica e só para o arq-previa (SUP-I2, SITE-I3)', () => {
  const wf = workflows['previa.yml'];
  const texto = ler(`${PASTA}/previa.yml`);
  expect(wf.concurrency['cancel-in-progress']).toBe(false);

  const construir = passos({ jobs: { construir: wf.jobs.construir } }).map((p) => p.run ?? '').join('\n');
  for (const t of ['pnpm install --frozen-lockfile', 'pnpm build', 'pnpm test', '>> dist/_headers', 'X-Robots-Tag: noindex, nofollow']) {
    expect(construir, t).toContain(t);
  }
  // Acrescenta, nunca sobrescreve os cabeçalhos que já existirem.
  expect(construir).not.toMatch(/(?<!>)>\s*dist\/_headers/);

  // Segredo só no job do ambiente previa, que não instala o site nem roda o código dele.
  const comSegredo = Object.entries<any>(wf.jobs).filter(([, j]) => JSON.stringify(j).includes('secrets.')).map(([k]) => k);
  expect(comSegredo).toEqual(['publicar']);
  const pub = wf.jobs.publicar;
  expect(pub.needs).toBe('construir');
  expect(pub.environment.name).toBe('previa');
  const runPub = pub.steps.map((p: any) => p.run ?? '').join('\n');
  expect(runPub).not.toMatch(/pnpm|npm install|npx/);
  expect(runPub).toContain('npm ci --prefix repo/deploy/previa --ignore-scripts');
  expect(pub.steps.find((p: any) => String(p.uses).startsWith('actions/checkout@')).with['sparse-checkout']).toBe('deploy/previa');
  expect(runPub).toContain('pages deploy dist --project-name=arq-previa --branch=main');
  expect(texto.match(/--project-name=/g)).toHaveLength(1);
  expect(texto).not.toContain('arq-em-breve');

  // Wrangler em versão exata, com lockfile íntegro e só do registro público.
  const pacote = JSON.parse(ler('deploy/previa/package.json'));
  expect(pacote.dependencies.wrangler).toMatch(/^\d+\.\d+\.\d+$/);
  const trava = JSON.parse(ler('deploy/previa/package-lock.json'));
  expect(trava.packages['node_modules/wrangler'].version).toBe(pacote.dependencies.wrangler);
  for (const [nome, p] of Object.entries<any>(trava.packages)) {
    if (!nome) continue;
    expect(p.resolved, nome).toMatch(/^https:\/\/registry\.npmjs\.org\//);
    expect(p.integrity, nome).toMatch(/^sha512-/);
  }
});

test('produção: testes antes, aprovação no ambiente, token num job só e conferência do que está no ar (SUP-I3, SITE-T3)', () => {
  const wf = workflows['producao.yml'];
  const { construir, publicar, conferir } = wf.jobs;
  expect(Object.keys(wf.jobs)).toEqual(['construir', 'publicar', 'conferir']);
  expect([publicar.needs, conferir.needs]).toEqual(['construir', 'publicar']);
  const runs = (j: any) => j.steps.map((p: any) => p.run ?? '').join('\n');
  for (const t of ['pnpm install --frozen-lockfile', 'pnpm build', 'pnpm test']) expect(runs(construir), t).toContain(t);

  // Segredo só no job do ambiente producao, que não instala nem roda nada do site.
  expect(Object.entries<any>(wf.jobs).filter(([, j]) => JSON.stringify(j).includes('secrets.')).map(([k]) => k)).toEqual(['publicar']);
  expect(publicar.environment).toEqual({ name: 'producao', url: 'https://daniloamaral.me' });
  expect([construir.environment, conferir.environment]).toEqual([undefined, undefined]);
  expect(runs(publicar)).not.toMatch(/pnpm|npm install|npx/);
  expect(runs(publicar)).toContain('npm ci --prefix repo/deploy/previa --ignore-scripts');
  expect(runs(publicar)).toContain('pages deploy dist --project-name=arq-em-breve --branch=main');
  // O build da prévia (noindex) não passa por produção.
  expect(runs(publicar)).toMatch(/if grep -q 'X-Robots-Tag: noindex, nofollow' dist\/_headers; then .*exit 1; fi/);
  expect(ler(`${PASTA}/producao.yml`)).not.toContain('arq-previa');
  expect(runs(conferir).trim()).toBe('node repo/scripts/no-ar.mjs https://daniloamaral.me dist');
});

test('pnpm na mesma versão no CI e no Containerfile', () => {
  const versao = ler('deploy/Containerfile').match(/pnpm@(\d+\.\d+\.\d+)/)?.[1];
  expect(versao).toBeTruthy();
  expect(ler(`${PASTA}/portoes.yml`)).toContain(`pnpm@${versao}`);
});

test('Renovate: 7 dias de quarentena com data obrigatória, major só com aprovação, nada automático (ADR 0014)', () => {
  const r = JSON.parse(ler('.github/renovate.json'));
  expect(r.minimumReleaseAge).toBe('7 days');
  expect(r.minimumReleaseAgeBehaviour).toBe('timestamp-required');
  expect(r.internalChecksFilter).toBe('strict');
  expect(r.automerge).toBe(false);
  expect(r.lockFileMaintenance.enabled).toBe(false);
  expect(r.extends).toEqual(expect.arrayContaining(['helpers:pinGitHubActionDigests', 'docker:pinDigests']));
  expect(r.packageRules.find((p: any) => p.matchUpdateTypes?.includes('major'))?.dependencyDashboardApproval).toBe(true);
});

test('exceções do osv-scanner: todas com motivo e validade de no máximo 90 dias', () => {
  const texto = ler('.github/osv-scanner.toml');
  const blocos = texto.split('[[IgnoredVulns]]').slice(1);
  for (const bloco of blocos) {
    const id = bloco.match(/^id = "([^"]+)"$/m)?.[1];
    const ate = bloco.match(/^ignoreUntil = (\d{4}-\d{2}-\d{2})$/m)?.[1];
    expect(id).toBeTruthy();
    expect(ate, id).toBeTruthy();
    expect(bloco, id).toMatch(/^reason = ".{20,}"$/m);
    const dias = (Date.parse(ate!) - Date.now()) / 86_400_000;
    expect(dias, `${id} vale até ${ate}`).toBeLessThanOrEqual(90);
  }
});
