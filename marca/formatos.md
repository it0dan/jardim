# Formatos, tamanhos e arquivos

## Tamanhos por peça

| Peça | Tamanho (px) | Proporção | Observações |
|---|---|---|---|
| Carrossel Instagram / LinkedIn | 1080 × 1350 | 4:5 | Formato-mestre. O mesmo arquivo serve aos dois. Deixe o essencial num miolo 3:4 centralizado, porque a grade do perfil do Instagram corta as laterais. Margem `space-7` (48). |
| Post Instagram (alternativa) | 1080 × 1440 | 3:4 | Ocupa a grade inteira, mas só funciona publicando pelo app. |
| Stories e Reels | 1080 × 1920 | 9:16 | Deixe cerca de 250px livres em cima e embaixo para a interface do app. |
| Post de imagem LinkedIn | 1200 × 1200 ou 1200 × 627 | 1:1 ou 1,91:1 | Quadrado para frase ou diagrama, horizontal para link. |
| Carrossel LinkedIn (documento) | 1080 × 1350 | 4:5 | Mesmas lâminas do Instagram, exportadas como um único PDF. |
| Capa do perfil LinkedIn | 1584 × 396 | 4:1 | Mantenha texto e logo nos 60–70% centrais. A foto de perfil cobre o canto inferior esquerdo. |
| Imagem de artigo / newsletter LinkedIn | 1200 × 644 | ~1,86:1 | Título curto e o caminho em mono. |
| Foto de perfil / avatar | 400 × 400 (mín.) | 1:1, exibida em círculo | Sua foto. O símbolo só em páginas de projeto ou apps. |
| Miniatura YouTube | 1280 × 720 | 16:9 | No máximo 5 palavras, rosto ou diagrama, comando em mono pequeno. |
| Capa do canal YouTube | 2560 × 1440 | 16:9 | Área segura central de 1546 × 423. |
| Slides de palestra | 1920 × 1080 | 16:9 | Margem `space-8` (64). Uma ideia por slide. |
| Imagem de compartilhamento do site (OG) | 1200 × 630 | 1,91:1 | Comando, título e logo principal, tema Raiz · escuro. |
| Favicon e ícone do site | SVG + 32 × 32, 180 × 180, 512 × 512 PNG | 1:1 | Sempre o símbolo (*a* com broto) sobre Mata noite. |

As redes mudam esses números com frequência. Confira antes de uma campanha grande.

## Formatos de arquivo

| Uso | Formato |
|---|---|
| Logo, ícones e elementos (mestre) | **SVG**, sempre a fonte da verdade |
| Redes sociais | **PNG** (arte com texto) ou **JPG** em qualidade 90+ (com foto) |
| Carrossel do LinkedIn e impressos | **PDF** |
| Slides | Deck no Claude ou **PPTX**, exportado em **PDF** para enviar |
| Cores e fontes em código | `tokens.json` e `tokens.css` deste sistema |
| Vídeo | MP4 (H.264). A abertura pode usar a chuva de caracteres e o cursor |

## Nomes de arquivo

Tudo em minúsculas, com hífen, no formato do caminho:

`arq_<pasta>_<tema>_<peça>_<aaaa-mm-dd>.<ext>`

Exemplos:
- `arq_raiz-agentes_mata-escuro_carrossel-01_2027-01-14.png`
- `arq_broto-leituras_raiz-claro_post_2027-02-03.png`
- `arq_tronco-carreira_raiz-escuro_slides_2027-03-20.pdf`

## Pastas no computador

```
~/arq/
├── 00-marca/            # este sistema: logos (svg/png), tokens, fontes, modelos
│   ├── logos/
│   ├── elementos/
│   ├── icones/
│   └── modelos/         # carrossel, slide, capa, miniatura
├── raiz/
├── tronco/
├── broto/
└── _arquivo/            # o que já foi publicado, por ano
```

Espelhe as pastas do jardim: uma pasta de trabalho por pilar, com uma subpasta por peça (`2027-01-14_decisao/`) guardando rascunho, arte final e o texto da legenda.

## Exportar este sistema

- **Tokens:** `tokens.json` tem todas as cores (nos seis temas), tipos, espaços, raios e traços. O `tokens.css` gerado traz as mesmas variáveis prontas para site, slides ou qualquer página.
- **Logos e elementos:** baixe os SVGs pelos grupos Logos, Elementos e Ícones.
- **Guia:** este brand book (README e seções) é texto puro e pode ser copiado para outra ferramenta ou IA. O resumo para colar está no fim do README.
- **No Claude:** ao criar um design, slide ou documento, peça para usar o design system **arq**. Os tokens, as fontes e os componentes entram aplicados.
