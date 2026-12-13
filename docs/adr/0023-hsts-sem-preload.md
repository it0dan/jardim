# 0023 · HSTS sem preload, por enquanto

- Estado: aceita
- Data: 2026-12-13

## Contexto

O Caddy manda `Strict-Transport-Security: max-age=31536000; includeSubDomains`. Com isso, o navegador só aceita HTTPS no domínio e nos subdomínios depois da primeira visita. A lista de *preload* (hstspreload.org) grava o domínio direto no código dos navegadores e protege até a primeira visita. Sair da lista leva meses, e ela vale para todo subdomínio que existir ou vier a existir.

## Decisão

Ficar **sem `preload`** (decisão do Dan em 13/12/2026). Reavaliar quando os subdomínios estiverem definitivos (hoje: o site e `audio.`). O runbook registra o lembrete.

## Alternativas consideradas

- **Preload agora:** a primeira visita também fica protegida, mas é difícil de desfazer, e algum subdomínio futuro sem HTTPS quebraria em todos os navegadores.

## Consequências

- Boas: dá para mudar de ideia sem esperar a lista dos navegadores.
- Ruins: a primeira visita de alguém, numa rede hostil, ainda pode ser rebaixada para HTTP. A Cloudflare já redireciona para HTTPS na borda, o que reduz essa janela.

## Ameaças relacionadas

SITE-I1.
