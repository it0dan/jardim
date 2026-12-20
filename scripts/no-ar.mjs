/**
 * Confere o site publicado contra o build (ADR 0030).
 *
 *   node scripts/no-ar.mjs <endereço> <pasta do build>
 *
 * Toda página no ar tem que ser idêntica, byte a byte, à do build. A Cloudflare sabe mexer no HTML no caminho
 * (script de medição, troca de e-mail por link protegido), e liga isso sozinha em conta gratuita. A página de
 * privacidade promete que nada disso acontece, então a promessa é conferida a cada publicação.
 * Também confere cabeçalhos, cookies, o 404 e o que não pode existir enquanto o servidor não está no ar.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const MARCAS = [
  [/cloudflareinsights|\/cdn-cgi\/rum/, 'script de medição da Cloudflare: desligue o Web Analytics da zona'],
  [/\/cdn-cgi\/l\/email-protection|email-decode/, 'troca de e-mails da Cloudflare: desligue o Email Address Obfuscation'],
  [/\/cdn-cgi\/challenge-platform/, 'detecção de robôs da Cloudflare: desligue o Bot Fight Mode'],
];
const CABECALHOS = {
  'strict-transport-security': 'max-age=31536000; includeSubDomains',
  'content-security-policy': "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  'x-frame-options': 'DENY',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
};

const paginas = (pasta, base = pasta) => readdirSync(pasta, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? paginas(join(pasta, e.name), base) : e.name === 'index.html' ? [`/${relative(base, pasta)}/`.replace('//', '/')] : []);

/** Devolve a lista de problemas. Vazia: está tudo certo. */
export async function confereNoAr(origem, dist, { pede = fetch } = {}) {
  const problemas = [];
  const busca = (caminho) => pede(new URL(caminho, origem), { redirect: 'manual', cache: 'no-store' });
  for (const caminho of paginas(dist)) {
    const r = await busca(caminho);
    if (r.status !== 200) { problemas.push(`${caminho}: respondeu ${r.status}`); continue; }
    const corpo = Buffer.from(await r.arrayBuffer());
    if (!corpo.equals(readFileSync(join(dist, caminho, 'index.html')))) {
      const motivo = MARCAS.find(([marca]) => marca.test(corpo.toString('utf8')));
      problemas.push(`${caminho}: diferente do build (${motivo?.[1] ?? 'versão antiga ou página alterada no caminho'})`);
    }
    if (r.headers.has('set-cookie')) problemas.push(`${caminho}: mandou cookie`);
    if (/noindex/.test(r.headers.get('x-robots-tag') ?? '')) problemas.push(`${caminho}: está com noindex`);
    for (const [nome, valor] of Object.entries(CABECALHOS)) if (r.headers.get(nome) !== valor) problemas.push(`${caminho}: ${nome} é ${r.headers.get(nome)}`);
  }
  if ((await busca('/nao-existe-mesmo/')).status !== 404) problemas.push('página que não existe não dá 404');
  for (const caminho of ['/.well-known/ai-catalog.json', '/.well-known/api-catalog']) {
    if (!existsSync(join(dist, caminho)) && (await busca(caminho)).status !== 404) problemas.push(`${caminho}: responde sem existir no build`);
  }
  return problemas;
}

if (process.argv[1]?.endsWith('no-ar.mjs')) {
  const [origem, dist] = process.argv.slice(2);
  if (!origem || !dist) { console.error('uso: node scripts/no-ar.mjs <endereço> <pasta do build>'); process.exit(2); }
  // O Pages leva alguns segundos para trocar a versão em toda parte.
  for (let tentativa = 1; ; tentativa++) {
    const problemas = await confereNoAr(origem, dist).catch((e) => [`não consegui abrir ${origem}: ${e.message}`]);
    if (!problemas.length) { console.log(`${origem}: igual ao build, com os cabeçalhos certos.`); break; }
    if (tentativa === 6) {
      console.error(`O site está no ar, mas não como devia:\n- ${problemas.slice(0, 30).join('\n- ')}`);
      process.exit(1);
    }
    await new Promise((ok) => setTimeout(ok, 20_000));
  }
}
