# Comandos e estrutura

A marca é um jardim organizado em pastas. Cada pilar é uma pasta, cada série é um comando, e cada peça tem um caminho. Isso organiza o conteúdo, vira linguagem visual e ajuda quem acompanha a se localizar.

## O jardim em pastas

```
~/arq/
├── raiz/                # fundamentos: o que sustenta tudo
│   ├── arquitetura/     # integrações, soluções, software, enterprise
│   ├── agentes/         # arquitetura agêntica, IA, segurança de agentes
│   └── engenharia/      # dev, devops, plataforma
├── tronco/              # prática: o que liga a raiz ao broto
│   ├── carreira/        # transição, júnior, sênior, estudo
│   ├── lideranca/       # tech lead, gestão, decisões
│   └── tendencias/      # mercado, IA, o que está mudando
└── broto/               # vida: o que nasce daqui
    ├── leituras/        # livros, literatura, notas de leitura
    ├── filosofia/       # ideias, autores, perguntas antigas
    └── reflexoes/       # vida, música, finanças, poemas
```

**Regras:**
- **A metáfora é jardim, não árvore.** Em texto para quem lê, escreva jardim. "Árvore" só quando for a saída do comando `tree`.
- Pastas sempre em minúsculas, sem acento e com barra no fim (`lideranca/`, `reflexoes/`).
- Toda peça mostra o caminho em JetBrains Mono, no rodapé ou no topo: `~/arq/raiz/agentes`.
- Uma pasta nova (um pilar novo) nasce dentro de `raiz/`, `tronco/` ou `broto/`, nunca solta. A única exceção é `arquivo/`.
- **`arquivo/`** (es `archivo/`) guarda os textos aposentados. Eles continuam no ar, no mesmo endereço, com um aviso do motivo.

## O log do jardim

Toda mudança num texto entra no `git log` dele com uma destas palavras. Três vêm do jardim, três do terminal.

| Palavra | Quando |
|---|---|
| `plantou` | o texto nasceu |
| `regou` | o sentido mudou ou ganhou algo |
| `podou` | saiu o que sobrava ou envelheceu |
| `merge` | dois textos viraram um |
| `fix` | link, vírgula, acento (não conta como rega) |
| `mv` | o texto foi para o `arquivo/` ou voltou de lá |

- Exemplo: `regou(man-mcp): novo exemplo, sem estado`.
- **Metáfora meio a meio:** metade jardim, com palavras que todo mundo conhece, metade terminal. Termo de botânica que precisa de explicação fica de fora.
- **Muvuca** é o nome interno do material que dá origem a um texto (fala, anotação, desenho, link), como a mistura de sementes plantada de uma vez só.

## Comandos como séries

| Comando | Série | Exemplo de capa |
|---|---|---|
| `tree` | Mapa: índice, "sobre", retrospectiva do jardim | `dan@arq:~$ tree raiz/` |
| `whoami` | Quem é o Dan: bio, apresentação em palestra | `dan@arq:~$ whoami` |
| `cat` | Leitura completa: artigo, carrossel, ensaio | `dan@arq:~$ cat decisao.md` |
| `man` | Manual: um conceito explicado do zero (MCP, gateway, ADR…) | `dan@arq:~$ man mcp` |
| `diff` | Comparação e trade-off: A × B, antes × depois | `dan@arq:~$ diff rest grpc` |
| `grep` | Revisitar: buscar o que já foi publicado sobre um tema | `dan@arq:~$ grep -r "agentes" raiz/` |
| `echo` | Pensamento curto: frase, reflexão rápida | `dan@arq:~$ echo "a raiz decide"` |
| `git log` | Diário do jardim: o que foi plantado, regado e podado, do mais novo para o mais antigo. No site, é a página de atualizações | `dan@arq:~$ git log --since=2027-01` |
| `history` | Leituras e referências que marcaram | `dan@arq:~$ history \| grep livros` |
| `ping` | Chamado pra comunidade: pergunta aberta, convite | `dan@arq:~$ ping comunidade` |
| `./consultorio.sh` | Consultório: um problema real de alguém, desenhado e comentado | `dan@arq:~$ ./consultorio.sh 07` |
| `rm -rf` | Desapego: um mito ou dogma que vale jogar fora | `dan@arq:~$ rm -rf mitos/microsservico-pra-tudo` |
| `touch` | Começo: anúncio de série ou projeto novo | `dan@arq:~$ touch broto/filosofia/` |
| `top` | Listas: os 5 mais de alguma coisa | `dan@arq:~$ top -n 5 livros` |
| `sudo` | Opinião forte, com humor | `dan@arq:~$ sudo opiniao --forte` |

**Regras:**
- O comando aparece em `accent`, e o resto do prompt em `ink-muted` ou `accent`. O título vem logo abaixo, em Bricolage, sem o comando repetido.
- O comando é piada interna, não barreira. A frase do título precisa fazer sentido para quem nunca abriu um terminal.
- Em português no texto, em inglês no comando (`cat`, `grep`), do jeito que o terminal é.

## Microcópia de terminal

- **Carregando:** `baixando sementes… 64%`
- **Vazio:** `nenhuma muda aqui ainda.`
- **Erro 404:** `cd: no such file or directory, essa página não brotou.`
- **Sucesso:** `✓ plantado em ~/arq/broto/leituras`
- **Fim de carrossel:** `dan@arq:~$ exit` (salve, comente, compartilhe)
- **Assinatura de e-mail e slide:** `~/arq` com o cursor.
