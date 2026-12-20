import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { audioDa, BASE_AUDIO, hashDoTexto, ManifestoAudio } from '../../nucleo/audio';
import { CAMINHO_MANIFESTO, carregaManifesto } from '../../site/lib/manifesto-audio';

/**
 * Passo 6: áudio das notas. O pipeline do Kokoro roda no PC do Dan (scripts/audio/gerar.py);
 * aqui se confere o que liga o áudio ao site: hash igual nos dois lados, manifesto estrito,
 * CSP só para o domínio do áudio, script que só lê o índice público e dependências fixadas por hash.
 * O fluxo com notas privadas (isca no manifesto, player na página) está em tests/entrega/vazamento.spec.ts.
 */
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop', 'sem navegador: basta uma vez'));

const ler = (caminho: string) => readFileSync(caminho, 'utf8');
const A = 'a'.repeat(64);
const entrada = { objeto: `textos/${A}.mp3`, sha256: A, bytes: 10, duracao: 61.2, voz: 'Kokoro v1.0 · x', receita: 'pt-1' };

test('hash do texto: TypeScript (build) e Python (script) dão o mesmo valor', () => {
  // O mesmo valor fixo está em scripts/audio/test_texto.py.
  expect(hashDoTexto('pt', 'Toda arquitetura é uma decisão', 'Primeira frase.\n\nSegunda, com ação.'))
    .toBe('679e806baec8d41b684667b6be6e81aba73822d5fc2b3ee39654f10d07f1abe6');
  // E de novo, com o Python de verdade, num texto com acento, emoji de teclado e quebra de linha.
  const [idioma, titulo, conteudo] = ['es', 'Ñandú: ¿por qué?', 'Línea uno\nlínea dos — fin.\n'];
  const py = execFileSync('python3', ['-c',
    'import sys,json; sys.path.insert(0,"scripts/audio"); from texto import hash_do_texto as h; a=json.loads(sys.argv[1]); print(h(*a))',
    JSON.stringify([idioma, titulo, conteudo])], { encoding: 'utf8' }).trim();
  expect(py).toBe(hashDoTexto(idioma, titulo, conteudo));
});

test('texto falado: testes do Python (sem código, sem URL, sem marcação)', () => {
  const saida = execFileSync('python3', ['-m', 'unittest', 'discover', '-s', 'scripts/audio'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  expect(saida).toBe('');
});

test('manifesto do repositório é válido, sem slug, e na base liberada pela CSP', () => {
  const m = carregaManifesto('conteudo/audio/manifesto.json');
  expect(m.base).toBe(BASE_AUDIO);
  expect(ler('conteudo/audio/manifesto.json')).not.toMatch(/"slug"|textos\//);
  // A CSP do build libera media-src só para o próprio site e o domínio do áudio.
  const html = ler('dist/pt/index.html');
  expect(html).toContain(`media-src 'self' ${new URL(BASE_AUDIO).origin};`);
});

test('manifesto estrito: base, nome do objeto, campo a mais e chave fora do formato derrubam', () => {
  const pasta = mkdtempSync(join(tmpdir(), 'manifesto-'));
  const tenta = (m: unknown) => {
    const caminho = join(pasta, 'm.json');
    writeFileSync(caminho, JSON.stringify(m));
    return () => carregaManifesto(caminho);
  };
  const base = { versao: 1, base: BASE_AUDIO, textos: { [A]: entrada } };
  expect(tenta(base)()).toEqual(base);
  expect(tenta({ ...base, base: 'https://outro.exemplo/' })).toThrow(/manifesto de áudio inválido/);
  expect(tenta({ ...base, textos: { [A]: { ...entrada, objeto: `textos/${'b'.repeat(64)}.mp3` } } })).toThrow(/SHA-256 do MP3/);
  expect(tenta({ ...base, textos: { [A]: { ...entrada, slug: 'x' } } })).toThrow(/inválido/);
  expect(tenta({ ...base, textos: { 'pt/x': entrada } })).toThrow(/inválido/);
  expect(tenta({ ...base, textos: { [A]: { ...entrada, receita: 'en-1' } } })).toThrow(/inválido/);
  expect(ManifestoAudio.safeParse({ ...base, extra: 1 }).success).toBe(false);
});

test('audioDa: só pelo hash do texto, sempre sintética, URL na base do áudio', () => {
  const nota = { idioma: 'pt', titulo: 'T', conteudo: 'C' };
  const m = { versao: 1 as const, base: BASE_AUDIO as typeof BASE_AUDIO, textos: { [hashDoTexto('pt', 'T', 'C')]: entrada } };
  expect(audioDa(m, nota)).toEqual({ url: `${BASE_AUDIO}textos/${A}.mp3`, duracao: 61.2, voz: 'Kokoro v1.0 · x', sintetica: true });
  expect(audioDa(m, { ...nota, conteudo: 'C!' })).toBeUndefined();
  expect(audioDa(m, { ...nota, idioma: 'es' })).toBeUndefined();
});

test('script de áudio: só lê o índice público, base igual à do build, credencial só por ambiente (AUDIO-I1, AUDIO-T1)', () => {
  const gerar = ler('scripts/audio/gerar.py');
  const texto = ler('scripts/audio/texto.py');
  for (const s of [gerar, texto]) {
    // Chave "textos" do índice pode; montar caminho até a pasta dos textos crus, não.
    expect(s).not.toMatch(/conteudo\/textos|\/\s*"textos"|join\([^)]*"textos"/);
    expect(s).not.toMatch(/JARDIM_NOTAS|\.md["']/);
  }
  expect(gerar).toContain('RAIZ / "dist" / "jardim.v1.json"');
  // O manifesto que o script escreve é o mesmo que o build lê.
  expect(gerar).toContain('RAIZ / "conteudo" / "audio" / "manifesto.json"');
  expect(CAMINHO_MANIFESTO).toBe('conteudo/audio/manifesto.json');
  expect(gerar).toContain(`BASE = "${BASE_AUDIO}"`);
  // Modelo conferido por SHA-256; checksum CRC32 desligado (S3 compatível) e integridade por Content-MD5.
  expect(gerar).toMatch(/"kokoro-v1\.0\.onnx": "[0-9a-f]{64}"/);
  expect(gerar).toMatch(/"voices-v1\.0\.bin": "[0-9a-f]{64}"/);
  expect(gerar).toContain('request_checksum_calculation="when_required"');
  expect(gerar).toContain('ContentMD5=');
  expect(gerar).not.toMatch(/print\([^)]*(SECRET|ACCESS_KEY)/);
  // Receitas com id por idioma (trocar a voz regenera tudo daquele idioma).
  expect(gerar).toContain('"id": "pt-1"');
  expect(gerar).toContain('"id": "es-1"');
});

test('dependências do áudio: versão exata e hash em tudo; nenhum MP3 no git', () => {
  for (const linha of ler('scripts/audio/requirements.in').split('\n').filter((l) => l && !l.startsWith('#'))) {
    expect(linha).toMatch(/^[a-z0-9-]+==\d+(\.\d+)*$/);
  }
  const req = ler('scripts/audio/requirements.txt');
  const pacotes = req.split('\n').filter((l) => /^[a-z0-9]/i.test(l));
  expect(pacotes.length).toBeGreaterThan(5);
  for (const p of pacotes) expect(p, p).toMatch(/^[A-Za-z0-9._-]+==[^ ]+ \\$/);
  expect((req.match(/--hash=sha256:[0-9a-f]{64}/g) ?? []).length).toBeGreaterThanOrEqual(pacotes.length);
  expect(req).toContain('--exclude-newer');
  const rastreados = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' }).split('\n');
  expect(rastreados.filter((f) => /\.(mp3|wav|onnx|bin)$/.test(f))).toEqual([]);
});
