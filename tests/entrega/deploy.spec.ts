import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { parseFrontmatter } from 'astro/markdown';
import { NO_AR } from '../../site/lib/no-ar';

/**
 * Passo 7: os arquivos de deploy dizem o que o modelo de ameaças promete.
 * VM-T1, VM-D1, VM-E1 (compose e imagem), SITE-T2 e SITE-I1 (cabeçalhos do Caddy), OPS-* (proxy de /ops),
 * SUP-* (bases por digest, deploy só com imagem conferida pelo cosign).
 *
 * Com JARDIM_TESTE_ORIGEM (ex.: http://127.0.0.1:8090, a pilha do compose no ar), o último teste
 * confere os cabeçalhos de verdade, servidos pelo Caddy. Sem ela, é pulado.
 */
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'sem navegador: basta uma vez'));

const ler = (caminho: string) => readFileSync(caminho, 'utf8');
const yaml = (texto: string): any => parseFrontmatter(`---\n${texto}\n---\n`).frontmatter;
const DIGEST = /@sha256:[0-9a-f]{64}$/;

test('Containerfile: bases por digest, sem root, só o necessário na imagem do servidor', () => {
  const arquivo = ler('deploy/Containerfile');
  const args = Object.fromEntries([...arquivo.matchAll(/^ARG (\w+)=(\S+)$/gm)].map((m) => [m[1], m[2]]));
  const froms = [...arquivo.matchAll(/^FROM (\S+)(?: AS (\w+))?$/gm)].map((m) => ({ imagem: m[1], estagio: m[2] }));
  expect(froms.length).toBeGreaterThanOrEqual(5);
  for (const { imagem, estagio } of froms) {
    const ref = imagem.match(/^\$\{(\w+)\}$/)?.[1];
    const real = ref ? args[ref] : imagem;
    // Ou um estágio anterior, ou uma base externa fixada por digest.
    const ehEstagio = froms.some((f) => f.estagio === imagem);
    expect(ehEstagio || DIGEST.test(real ?? ''), `FROM ${imagem} (${estagio})`).toBe(true);
  }
  // Estágios finais sem root.
  const estagio = (nome: string) => arquivo.split(/^FROM /m).find((b) => new RegExp(` AS ${nome}\\n`).test(b)) ?? '';
  expect(estagio('servidor')).toMatch(/^USER nonroot$/m);
  expect(estagio('site')).toMatch(/^USER 65532:65532$/m);
  // Servidor: só dependências de produção, só o índice do build, nunca o conteúdo cru.
  expect(estagio('dependencias')).toContain('pnpm install --prod --frozen-lockfile');
  expect(estagio('build')).toContain('pnpm install --frozen-lockfile');
  expect(estagio('servidor')).not.toMatch(/COPY (\.|src) /);
  expect(estagio('servidor')).not.toContain('conteudo');
  expect(estagio('servidor')).toContain('COPY --from=build /app/dist/jardim.v1.json ./dist/jardim.v1.json');
  // Sem ADD remoto, sem segredo em ENV/ARG.
  expect(arquivo).not.toMatch(/^ADD /m);
  expect(arquivo).not.toMatch(/^(ENV|ARG) .*(SECRET|TOKEN|SENHA|PASSWORD|KEY)/im);
  // pnpm na versão exata do package.json.
  expect(arquivo).toContain('pnpm@10.17.1');
});

test('.dockerignore: segredos, git, dependências e saídas locais ficam fora do contexto', () => {
  const linhas = ler('deploy/Containerfile.dockerignore').split('\n').map((l) => l.trim());
  for (const item of ['.git', '.env', '.env.*', '*.pem', '*.key', 'node_modules', 'dist', 'dist-vazamento', 'dist-testes', 'test-results', 'tests', '**/credenciais*.json']) {
    expect(linhas, item).toContain(item);
  }
});

test('compose: só leitura, sem capacidades, sem privilégio, limites, healthcheck e nenhuma porta no host', () => {
  const compose = yaml(ler('deploy/compose.yaml'));
  const servicos = Object.entries<any>(compose.services);
  expect(servicos.map(([n]) => n).sort()).toEqual(['cloudflared', 'servidor', 'site']);
  for (const [nome, s] of servicos) {
    expect(s.read_only, nome).toBe(true);
    expect(s.cap_drop, nome).toEqual(['ALL']);
    expect(s.cap_add, nome).toBeUndefined();
    expect(s.security_opt, nome).toContain('no-new-privileges:true');
    expect(s.privileged, nome).toBeUndefined();
    expect(s.ports, nome).toBeUndefined();
    expect(s.network_mode, nome).toBeUndefined();
    expect(s.pid, nome).toBeUndefined();
    expect(JSON.stringify(s.volumes ?? []), nome).not.toContain('docker.sock');
    expect(typeof s.mem_limit, nome).toBe('string');
    expect(s.cpus, nome).toBeGreaterThan(0);
    expect(s.pids_limit, nome).toBeGreaterThan(0);
    expect(s.healthcheck?.test?.[0], nome).toBe('CMD');
    expect(s.user ?? 'nonroot', nome).not.toMatch(/^(0|root)(:|$)/);
  }
  // Volumes: só a configuração do túnel, só leitura.
  expect(compose.services.cloudflared.volumes).toEqual(['/etc/cloudflared:/etc/cloudflared:ro']);
  expect(compose.services.site.volumes).toBeUndefined();
  expect(compose.services.servidor.volumes).toBeUndefined();
  // Imagem de terceiro por digest; as nossas vêm por variável (o atualizar.sh grava o digest conferido).
  expect(compose.services.cloudflared.image).toMatch(DIGEST);
  expect(compose.services.site.image).toMatch(/^\$\{JARDIM_IMAGEM_SITE:-/);
  expect(compose.services.servidor.image).toMatch(/^\$\{JARDIM_IMAGEM_SERVIDOR:-/);
  // Redes: o site não sai para a internet; o servidor só fala com o Caddy e com o JWKS.
  expect(compose.networks.interno.internal).toBe(true);
  expect(compose.networks.tunel.internal).toBe(true);
  expect(compose.services.site.networks.sort()).toEqual(['interno', 'tunel']);
  expect(compose.services.servidor.networks.sort()).toEqual(['interno', 'saida']);
  expect(compose.services.cloudflared.networks.sort()).toEqual(['saida', 'tunel']);
  expect(compose.services.cloudflared.profiles).toEqual(['tunel']);
  expect(compose.services.servidor.environment.JARDIM_CABECALHO_IP).toBe('cf-connecting-ip');
  // Nenhum segredo literal no compose.
  expect(ler('deploy/compose.yaml')).not.toMatch(/TUNNEL_TOKEN|eyJ[A-Za-z0-9_-]{10,}/);
});

test('Caddyfile: cabeçalhos de segurança, proxy só das rotas do servidor, tipos e log sem credencial', () => {
  const c = ler('deploy/Caddyfile');
  for (const linha of [
    'admin off',
    'auto_https off',
    'Strict-Transport-Security "max-age=31536000; includeSubDomains"',
    'X-Content-Type-Options "nosniff"',
    'Referrer-Policy "strict-origin-when-cross-origin"',
    'Cross-Origin-Opener-Policy "same-origin"',
    'Cross-Origin-Resource-Policy "same-origin"',
    `Content-Security-Policy "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'"`,
    'X-Frame-Options "DENY"',
    '-Server',
    '@servidor path /api/* /mcp /mcp/* /healthz /ops/*',
    'reverse_proxy servidor:8787',
    'header_up Cf-Connecting-Ip {client_ip}',
    'header @markdown Content-Type "text/markdown; charset=utf-8"',
    'header @feed Content-Type "application/atom+xml; charset=utf-8"',
    'header @apiCatalog Content-Type "application/linkset+json; profile=\\"https://www.rfc-editor.org/info/rfc9727\\""',
    'request>headers>Cf-Access-Jwt-Assertion delete',
    'request>headers>Cookie delete',
    'request>headers>Authorization delete',
    'request>client_ip ip_mask 24 48',
  ]) expect(c, linha).toContain(linha);
  // O termo buscado na API não fica no log de acesso (passo 9, decisão do Dan).
  expect(c).toMatch(/request>uri query \{\s*replace q REDACTED\s*\}/);
  expect(c).toMatch(/Permissions-Policy "[^"]*camera=\(\)[^"]*microphone=\(\)[^"]*"/);
  expect(c).not.toMatch(/\bbrowse\b/);
  expect(c).not.toMatch(/tls internal/);
  expect(c.match(/reverse_proxy/g)).toHaveLength(1);
});

test('VM: deploy só com imagem conferida pelo cosign (identidade e emissor fixos) e endurecimento sem entrada', () => {
  const atualizar = ler('deploy/vm/atualizar.sh');
  expect(atualizar).toContain('set -euo pipefail');
  expect(atualizar).toContain('EMISSOR="https://token.actions.githubusercontent.com"');
  expect(atualizar).toContain('IDENTIDADE="https://github.com/${REPO_GITHUB}/${WORKFLOW}@refs/heads/${RAMO}"');
  expect(atualizar).toMatch(/cosign verify --certificate-identity "\$IDENTIDADE" --certificate-oidc-issuer "\$EMISSOR"/);
  expect(atualizar).toMatch(/cosign verify-attestation --type slsaprovenance1/);
  expect(atualizar).not.toMatch(/--certificate-identity-regexp|--insecure-ignore/);
  // Sobe pelo digest conferido, sem build nem pull de tag na hora de subir.
  expect(atualizar).toContain('--no-build --pull never --wait');
  const endurecer = ler('deploy/vm/endurecer.sh');
  expect(endurecer).toContain('[[ "${1:-}" == "--aplicar" ]] && APLICAR=1');
  expect(endurecer).toContain('policy drop;');
  expect(endurecer).not.toMatch(/^\s*flush ruleset/m);
  expect(endurecer).toContain('PasswordAuthentication no');
  expect(endurecer).toContain('PermitRootLogin no');
  expect(endurecer).toContain('Unattended-Upgrade::Automatic-Reboot "true";');
  const tunel = ler('deploy/cloudflared/config.yml.exemplo');
  expect(tunel).toContain('service: http_status:404');
  expect(tunel).not.toMatch(/"AccountTag"|"TunnelSecret"|eyJ[A-Za-z0-9_-]{10,}/);
});

test('ao vivo (JARDIM_TESTE_ORIGEM): cabeçalhos, tipos e rotas servidos pelo Caddy', async () => {
  const origem = process.env.JARDIM_TESTE_ORIGEM;
  test.skip(!origem, 'defina JARDIM_TESTE_ORIGEM com a pilha do compose no ar');
  const pede = (caminho: string) => fetch(`${origem}${caminho}`, { redirect: 'manual' });

  const pagina = await pede('/pt/');
  expect(pagina.status).toBe(200);
  const h = pagina.headers;
  expect(h.get('strict-transport-security')).toBe('max-age=31536000; includeSubDomains');
  expect(h.get('content-security-policy')).toContain("frame-ancestors 'none'");
  expect(h.get('x-frame-options')).toBe('DENY');
  expect(h.get('x-content-type-options')).toBe('nosniff');
  expect(h.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
  expect(h.get('cross-origin-opener-policy')).toBe('same-origin');
  expect(h.get('cross-origin-resource-policy')).toBe('same-origin');
  expect(h.get('permissions-policy')).toContain('camera=()');
  expect(h.get('server')).toBeNull();
  // A CSP com hashes continua no <meta> da página.
  expect(await pagina.text()).toContain('http-equiv="content-security-policy"');

  // Uma nota que esteja no ar, seja qual for: as do Dan mudam.
  const { textos: notas } = await (await pede('/jardim.v1.json')).json();
  const nota = new URL(notas[0].url).pathname.replace(/\/$/, '.md');
  for (const [caminho, tipo] of [
    [nota, 'text/markdown; charset=utf-8'],
    ['/llms.txt', 'text/plain; charset=utf-8'],
    ['/pt/feed.xml', 'application/atom+xml; charset=utf-8'],
    // Os catálogos só existem no build com o servidor marcado como no ar (ADR 0030).
    ...(NO_AR.servidor ? [
      ['/.well-known/api-catalog', 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"'],
      ['/.well-known/ai-catalog.json', 'application/json; charset=utf-8'],
    ] as const : []),
    ['/.well-known/security.txt', 'text/plain; charset=utf-8'],
    ['/api/v1/whoami', 'application/json; charset=utf-8'],
    ['/mcp/server-card', 'application/mcp-server-card+json; charset=utf-8'],
  ] as const) {
    const r = await pede(caminho);
    expect(r.status, caminho).toBe(200);
    expect(r.headers.get('content-type'), caminho).toBe(tipo);
  }
  const api = await pede('/api/v1/whoami');
  expect(api.headers.get('content-security-policy')).toBe("default-src 'none'; frame-ancestors 'none'");
  expect(api.headers.get('access-control-allow-origin')).toBe('*');
  expect((await pede('/healthz')).status).toBe(200);
  expect((await pede('/ops/saude')).status).toBeGreaterThanOrEqual(401);
  expect((await pede('/nao-existe/')).status).toBe(404);
  expect((await pede('/pt')).status).toBe(308);
});
