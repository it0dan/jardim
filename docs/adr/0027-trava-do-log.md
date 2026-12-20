# 0027 · Texto que muda precisa dizer o que mudou: a trava do log

- Estado: aceita
- Data: 2026-12-20

## Contexto

O jardim promete que toda mudança que importa entra no histórico. Até aqui isso dependia de memória: o build aceitava texto novo e até uma semente virando perene sem nenhuma linha no `historico`. A única regra era que `regado` batesse com a última rega registrada, então quem esquecia de registrar esquecia dos dois.

## Decisão

Mudou título, descrição, texto ou estágio de algo que já está no jardim, tem que entrar uma linha nova no `historico`. A regra mora em `nucleo/registro.ts` e quem lê o git é `scripts/registro.mjs`.

- **Estágio** pede `regou`, `podou` ou `merge`: conserto de vírgula não amadurece texto.
- **O log só cresce:** linha antiga não é reescrita, apagada nem trocada de lugar. `plantado` nunca muda.
- **Espaço e linha em branco** não contam como mudança.
- Roda no pull request, contra a `main`, e no push, contra o commit anterior. Sem achar o commit de comparação, falha.
- **Quem lê vê o log no fim do texto**, fechado por padrão, além da página de atualizações.

## Alternativas consideradas

- **Ler o log direto do git:** a imagem do site é gerada sem a pasta `.git`, e arrumação de código sujaria o diário.
- **Gancho de commit no computador:** só funciona onde foi instalado. A trava precisa valer para qualquer porta de entrada.
- **Barrar também texto apagado:** se algo expôs alguém, tirar do ar não pode esperar por um portão. Apagar gera aviso.

## Consequências

- Boas: o histórico público é confiável, e vale para o Dan, para uma IA e para o painel ([0028](0028-painel-que-pede.md)).
- Ruins: até uma vírgula pede uma linha `fix`. A trava confere que existe registro, não que ele é honesto: isso continua com quem aprova.

## Ameaças relacionadas

SUP-R1.
