# `@daniloamaral/arq`

O jardim digital de Danilo Amaral ([daniloamaral.me](https://daniloamaral.me/)) no terminal.

Somente leitura, sem credenciais, zero dependências, em português (`pt`, padrão) e espanhol (`--lang es`). Consome apenas a API pública em `https://daniloamaral.me/api/v1`.

## Comandos

Os comandos são os mesmos que o site mostra nas pastas do jardim:

```sh
arq whoami --jardineiro          # jardineiro/: quem planta
arq ls canteiro/                 # canteiro/: as notas, regadas por último primeiro
arq ls canteiro/raiz/agentes/    # um galho (raiz, tronco, broto) ou um pilar
arq git log --colheita           # colheita/: palestras e eventos
arq ping polen                   # polen/: contato

arq tree                         # galhos e pilares, com quantas notas há em cada um
arq cat man-mcp                  # uma nota em Markdown, com conexões e "citado por"
arq grep arquitetura             # busca em título, descrição, etiquetas e corpo
arq man jardim                   # o manual: pastas, galhos, estágios e datas
```

Atalhos: `arq whoami`, `arq ls agentes`, `arq cat canteiro/man-mcp.md` e `arq log` também valem. Em espanhol (`--lang es`): `--jardinero`, `cantero/`, `--cosecha` e `man jardín`.

## Opções

- `--lang es` (ou `--lang pt`): escolhe o idioma de leitura.
- `--json`: saída em JSON puro para automação (`jq`, scripts).
- `-h`, `--help`: ajuda rápida.
- `-v`, `--version`: versão do pacote.

## Licença

Código em MIT; textos retornados pela API sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Marca **arq** com todos os direitos reservados.
