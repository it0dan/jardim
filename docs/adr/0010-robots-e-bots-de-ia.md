# 0010 · Robots: busca e leitura a pedido liberadas, treino de IA recusado

- Estado: aceita
- Data: 2026-12-12

## Contexto

O `robots.txt` diz a cada robô o que ele pode ler. Hoje existem quatro tipos de robô, e eles fazem coisas muito diferentes com o mesmo texto:

| Tipo | Exemplos de user-agent | O que faz com o texto |
|---|---|---|
| Buscador clássico | Googlebot, Bingbot | indexa e mostra um link na busca |
| Busca de IA | OAI-SearchBot, Claude-SearchBot, PerplexityBot | indexa para citar, com link, em respostas de IA |
| Leitura a pedido | ChatGPT-User, Claude-User, Perplexity-User | lê a página quando uma pessoa pede ("resuma este texto") |
| Treino | GPTBot, ClaudeBot, CCBot, Google-Extended, Applebot-Extended, Meta-ExternalAgent, Bytespider | usa o texto para treinar modelos, sem link e sem atribuição |

O jardim existe para ser lido e citado: tem `llms.txt`, API e MCP justamente para agentes. Bloquear toda IA contradiria o projeto. Liberar tudo maximiza o alcance, mas aceita o uso sem atribuição, que é o oposto do que a licença pede ([0011](0011-licenca.md)).

## Decisão

Política em duas camadas:

- **Liberados:** buscadores clássicos, busca de IA e leitura a pedido. Em todos eles, o texto volta para uma pessoa com o meu nome e um link.
- **Recusados:** os robôs de treino da tabela acima, com `Disallow: /`.
- Uma linha de sinais de conteúdo para quem a lê: `Content-Signal: search=yes, ai-input=yes, ai-train=no`.
- O `robots.txt` aponta para o sitemap. `llms.txt`, API e MCP seguem abertos a qualquer agente, porque servem leitura com atribuição e não um *crawl* de treino.

O `robots.txt` é gerado no passo 2. A lista de user-agents é conferida nas páginas oficiais de cada empresa na hora de escrever, porque os nomes mudam.

## Alternativas consideradas

- **Liberar tudo:** os modelos futuros "conheceriam" o jardim. É um ganho real de alcance, mas abre mão de uma posição sobre consentimento que combina com o tom da marca.
- **Bloquear toda IA:** contradiz a existência do MCP e do `llms.txt`.
- **Liberar o CCBot (Common Crawl) como exceção:** ele alimenta também pesquisa acadêmica e modelos abertos. Ficou recusado para a política ser coerente: o Common Crawl é a maior porta de entrada de dados de treino. Pode ser revisto numa ADR nova.

## Consequências

- Boas: continuo aparecendo em buscas e sendo citado com link por assistentes de IA. A posição fica pública e explicada.
- Ruins: o `robots.txt` é um **pedido, não um controle**. Robô que ignora o arquivo (o Bytespider tem fama disso) raspa o conteúdo mesmo assim, e o conteúdo é público. Por isso esta política não aparece como mitigação no [modelo de ameaças](../seguranca/modelo-de-ameacas.md). A lista de user-agents precisa de manutenção: entra no runbook (passo 9).
- Bloquear o Google-Extended não tira o site da busca do Google nem dos resumos de IA dela, que usam o Googlebot. Ele só controla o uso para treino do Gemini.

## Ameaças relacionadas

Nenhuma: é uma decisão de política, não um controle de segurança.
