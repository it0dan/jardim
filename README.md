<picture>
  <source media="(prefers-color-scheme: dark)" srcset="marca/logos/arq-logo-principal-raiz-escuro.svg">
  <img src="marca/logos/arq-logo-principal-raiz-claro.svg" alt="arq" width="160">
</picture>

# Jardim digital do Dan

Reflexões e conteúdos sobre tecnologia, filosofia e vida.

Este é o repositório do meu jardim digital, que vai morar em [daniloamaral.me](https://daniloamaral.me). Em um jardim, eu consigo colocar a ideia central e ir trabalhando nela aos poucos, sem a formalidade de um artigo técnico. Os textos nascem crus, crescem com revisões e se ligam uns aos outros.

```
~/arq/
├── dan/       # whoami: quem cuida do jardim
├── textos/    # ls: os textos
├── history/   # git log: o que foi plantado, regado e podado
└── contato/   # ping: para trocar uma ideia
```

## Como os textos crescem

Todo texto tem um estágio, e ele mostra o quanto já cresceu: **semente**, **muda** ou **perene**. Eles se dividem em três partes:

- **raiz**, os fundamentos: arquitetura, agentes, engenharia;
- **tronco**, a prática: carreira, liderança, tendências;
- **broto**, a vida: leituras, filosofia, reflexões.

A IA participa, e o jardim conta onde. Cada texto abre com uma legenda, como num desenho de arquitetura: o que eu escrevi, às vezes revisado ou complementado por IA, tem uma cor. O que foi escrito por IA e revisado por mim tem outra.

## Por dentro

O jardim também é onde eu testo arquitetura. O mesmo conteúdo público foi pensado para quatro portas, todas só de leitura: o site, uma API, um servidor MCP para agentes de IA e o comando `arq`, para quem vive no terminal. O site vem primeiro; as outras estão prontas e ainda não foram ao ar.

```mermaid
flowchart LR
  conteudo[(conteudo/<br/>os textos)] --> site
  marca[(marca/<br/>identidade visual)] --> site
  site[site/<br/>Astro] --> nucleo((nucleo/<br/>regras do jardim))
  servidor[servidor/<br/>API e MCP] --> nucleo
  cli[cli/<br/>comando arq] -->|HTTPS| servidor
```

| Pasta | O que guarda |
|---|---|
| [`conteudo/`](conteudo) | os textos |
| [`marca/`](marca/README.md) | a identidade visual arq: guia, cores, logos |
| [`nucleo/`](nucleo) | as regras do jardim, sem depender de framework |
| [`site/`](site), [`servidor/`](servidor), [`cli/`](cli/README.md) | as portas de entrada, em volta do núcleo |
| [`docs/`](docs) | a [arquitetura](docs/arquitetura.md), as [decisões e os porquês](docs/adr/README.md), a segurança e o [estado do projeto](docs/estado.md) |
| [`deploy/`](deploy/README.md), [`scripts/`](scripts), [`tests/`](tests) | o que mantém tudo de pé |

Se for passear por aqui, comece pelas [decisões](docs/adr/README.md): cada uma conta o problema, o que eu escolhi, o que ficou de fora e o preço da escolha.

Para mexer no código, veja [`docs/desenvolvimento.md`](docs/desenvolvimento.md). IAs começam pelo [`AGENTS.md`](AGENTS.md).

## Licença

Código em [MIT](LICENSE). Textos, áudio e documentação em [CC BY 4.0](docs/LICENSE-conteudo.md): pode copiar, traduzir e adaptar, com crédito. O nome e o logo **arq** são reservados.

Achou um problema de segurança? Veja a [política](.github/SECURITY.md). Para o resto, [me chama](https://www.linkedin.com/in/it0dan).
