# `@daniloamaral/arq`

O jardim digital de Danilo Amaral ([daniloamaral.me](https://daniloamaral.me/)) no terminal.

Somente leitura, sem credenciais, zero dependências, em português (`pt`, padrão) e espanhol (`--lang es`). Consome apenas a API pública em `https://daniloamaral.me/api/v1`.

## Comandos

Os comandos são os mesmos que o site mostra nas pastas do jardim:

```sh
arq whoami                       # dan/: quem cuida do jardim
arq ls textos/                   # textos/: os textos, regados por último primeiro
arq ls textos/raiz/agentes/      # uma parte (raiz, tronco, broto) ou um pilar
arq ping dan                     # contato/: para trocar uma ideia

arq tree                         # partes e pilares, com quantos textos há em cada um
arq cat man-mcp                  # um texto em Markdown, com conexões e "citado por"
arq grep arquitetura             # busca em título, descrição, etiquetas e corpo
arq man jardim                   # o manual: pastas, partes, estágios e datas
```

Atalhos: `arq ls agentes` e `arq cat textos/man-mcp.md` também valem. Em espanhol (`--lang es`), `man jardín`.

## Opções

- `--lang es` (ou `--lang pt`): escolhe o idioma de leitura.
- `--json`: saída em JSON puro para automação (`jq`, scripts).
- `-h`, `--help`: ajuda rápida.
- `-v`, `--version`: versão do pacote.

## Licença

Código em MIT; textos retornados pela API sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Marca **arq** com todos os direitos reservados.
