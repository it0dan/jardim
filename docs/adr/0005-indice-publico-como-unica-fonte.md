# 0005 · Índice público gerado no build é a única fonte do servidor

- Estado: aceita
- Data: 2026-12-12

## Contexto

As notas vivem em `src/content/textos/`, públicas e privadas lado a lado. O site já decide o que publicar com um filtro único (`visivel`, em `src/lib/jardim/notas.mjs`), usado por `textosEm`, `citadoPor` e `regadosPorUltimo` (`src/lib/textos.ts`). Um teste (`tests/vazamento.spec.ts`) prova que nota privada não aparece em nenhum arquivo do build.

Se a API, o MCP e a CLI lessem as notas por conta própria, cada um teria o seu filtro, e bastaria um esquecer para vazar.

## Decisão

O build gera um único arquivo, **`jardim.v1.json`**, com tudo o que é público: notas (só campos públicos), pilares, palestras, `whoami`, mais `versao`, `geradoEm` e o hash SHA-256 do conteúdo. **API, MCP e CLI leem só esse arquivo.** O container do servidor recebe só o `dist/`; `src/content/` nem existe dentro dele.

Detalhes que importam:

- O arquivo sai de um **endpoint estático do Astro** (`src/pages/jardim.v1.json.ts`), no mesmo padrão do `indice.json` da paleta, e não de um script solto. Motivo: `textosEm` depende de `astro:content`, que só existe dentro do Astro. Assim o índice passa pelo mesmo filtro que o HTML e entra sozinho na varredura do teste de vazamento.
- O campo `conteudo` **não é o Markdown cru**. O corpo de uma nota pública pode citar uma privada com `[[slug]]`, e o slug já entrega a existência dela. Uma função pura extraída do plugin de conexões (`resolverConexoesMd`) aplica a regra do site: link para nota pública, aviso "nota ainda não publicada" no lugar da privada. Comentários HTML (`<!-- -->`) são removidos. A mesma função serve o `.md` e o `llms-full.txt`.
- `conexoes` e `citadoPor` listam só slugs públicos. O hash é calculado sobre o conteúdo público, então não permite inferir notas privadas.

## Alternativas consideradas

- **Servidor lê `src/content/` e filtra:** dado privado dentro da imagem de produção; um bug vira vazamento.
- **Banco de dados:** mais uma peça para operar e proteger, sem necessidade (fora do escopo pelo spec).
- **Script `scripts/indice.mjs`:** era a proposta inicial; não tem acesso a `astro:content` e teria que duplicar o filtro.

## Consequências

- Boas: vazamento por bug de runtime fica impossível por construção. O teste de vazamento existente cobre o índice sem código novo. O servidor fica trivial: carrega um JSON e responde da memória.
- Ruins: mudar conteúdo exige build e deploy (é o que já acontece hoje). O índice inteiro fica em memória; com centenas de notas são poucos MB, aceitável.

## Ameaças relacionadas

ALL-I1, API-I1, MCP-I1, CLI-I1, BUILD-I1.
