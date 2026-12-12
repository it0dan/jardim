# 0007 · Deploy pull com imagem assinada (cosign keyless)

- Estado: aceita
- Data: 2026-12-12

## Contexto

O jeito comum de fazer deploy é o CI entrar na VM por SSH e trocar a versão. Isso exige guardar uma chave SSH de longa duração no CI e abrir uma porta na VM ([0003](0003-tunel-sem-porta-de-entrada.md) fecha todas). E nada garante que a imagem que chegou à VM é a mesma que o CI construiu.

Falhas na cadeia de suprimentos de software (dependência maliciosa, build adulterado, registro comprometido) viraram a categoria A03 do OWASP Top 10:2025.

## Decisão

- **Sem segredo de longa duração.** O GitHub Actions se identifica por OIDC (token de curta duração emitido para aquele workflow, naquele commit).
- **Imagem assinada sem chave guardada:** Sigstore/cosign no modo *keyless*. A assinatura fica ligada à identidade do workflow (`https://github.com/<dono>/<repo>/.github/workflows/<arquivo>@refs/heads/main`) e ao emissor `https://token.actions.githubusercontent.com`.
- **Atestado de proveniência** (de onde, de que commit e como a imagem foi feita) e **SBOM** (lista de tudo o que está dentro) publicados junto.
- **Modelo pull:** um timer do systemd na VM baixa a imagem nova, roda `cosign verify` exigindo exatamente aquela identidade e aquele emissor, e só então troca. Se não conferir, mantém a versão atual e registra o evento.
- Imagens referenciadas por digest (`@sha256:…`), nunca só por tag.

Os scripts ficam em `deploy/vm/` e o workflow em `.github/workflows/`. Nada é provisionado por mim no código: o Dan aplica.

## Alternativas consideradas

- **Push por SSH:** chave de longa duração e porta aberta.
- **Assinatura com chave própria:** uma chave a mais para guardar, rodar e perder.
- **Webhook que dispara o deploy:** porta de entrada e um endpoint a mais para proteger.

## Consequências

- Boas: comprometer o registro não basta para rodar código na VM. Não há chave de deploy para vazar. Cada imagem tem procedência verificável.
- Ruins: o deploy demora até o próximo tick do timer (minutos). Depende da infraestrutura pública do Sigstore estar no ar no momento da verificação; se não estiver, a VM não troca (falha fechada) e a versão atual continua servindo.

## Ameaças relacionadas

SUP-T1, SUP-T2, SUP-S1, VM-T1.
