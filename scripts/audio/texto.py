"""Texto falado de uma nota pública e o hash que liga a nota ao áudio (passo 6, ADR 0021).

Só biblioteca padrão: roda no Python do sistema (testes e CI) sem o ambiente do Kokoro.

- `hash_do_texto` precisa dar exatamente o mesmo resultado que `hashDoTexto` em
  src/lib/jardim/audio.ts: é a chave do manifesto que o build usa para achar o áudio da nota.
- `frases_para_fala` transforma o Markdown público (já resolvido, do índice) em frases curtas para
  o sintetizador: sem código, sem URL, sem marcação; o texto dos links fica, o endereço sai.
"""
from __future__ import annotations

import hashlib
import re
import unicodedata

PREFIXO_HASH = "jardim-audio-v1"

# Pronúncia: palavra -> como falar, por idioma (fronteira de palavra, maiúsculas importam).
# Vazio de propósito: entra só o que o Dan ouvir e achar errado.
PRONUNCIA: dict[str, dict[str, str]] = {"pt": {}, "es": {}}

_FIM = ".!?…:;"


def hash_do_texto(idioma: str, titulo: str, conteudo: str) -> str:
    dados = f"{PREFIXO_HASH}\n{idioma}\n{titulo}\n{conteudo}".encode("utf-8")
    return hashlib.sha256(dados).hexdigest()


def _com_ponto(frase: str) -> str:
    frase = frase.strip()
    return frase if not frase or frase[-1] in _FIM else frase + "."


def _limpa_markdown(md: str) -> list[str]:
    """Parágrafos (uma string cada) do Markdown, sem marcação."""
    md = unicodedata.normalize("NFC", md).replace("\r\n", "\n")
    md = re.sub(r"^(```|~~~).*?^\1[^\n]*$", "", md, flags=re.S | re.M)  # blocos de código
    md = re.sub(r"<!--.*?-->", "", md, flags=re.S)
    md = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", md)  # imagens
    md = re.sub(r"\[\^[^\]]+\]", "", md)  # chamadas de nota de rodapé
    md = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", md)  # links: fica o texto
    md = re.sub(r"<https?://[^>]+>", "", md)
    md = re.sub(r"https?://\S+", "", md)
    md = re.sub(r"<[^>]+>", "", md)  # HTML
    md = re.sub(r"`([^`]*)`", r"\1", md)  # código em linha: fica o texto

    paragrafos: list[str] = []
    atual: list[str] = []

    def fecha() -> None:
        if atual:
            paragrafos.append(" ".join(atual))
            atual.clear()

    for linha in md.split("\n"):
        linha = linha.strip()
        if not linha or re.fullmatch(r"([-*_]\s*){3,}", linha) or linha.startswith("|"):
            fecha()
            continue
        if m := re.match(r"#{1,6}\s+(.*)", linha):  # título vira frase própria
            fecha()
            paragrafos.append(_com_ponto(m.group(1)))
            continue
        linha = re.sub(r"^>\s?", "", linha)
        if m := re.match(r"([-*+]|\d+[.)])\s+(.*)", linha):  # item de lista vira frase própria
            fecha()
            paragrafos.append(_com_ponto(m.group(2)))
            continue
        atual.append(linha)
    fecha()
    return paragrafos


def _limpa_enfase(texto: str) -> str:
    texto = re.sub(r"(\*\*|__)(.+?)\1", r"\2", texto)
    texto = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"\1", texto)
    texto = re.sub(r"(?<!\w)_(?!\s)(.+?)(?<!\s)_(?!\w)", r"\1", texto)
    return re.sub(r"\s+", " ", texto).strip()


def frases_para_fala(idioma: str, titulo: str, conteudo: str) -> list[str]:
    """Título e corpo em frases, na ordem de leitura. Frase vazia ou só pontuação some."""
    frases = [_com_ponto(_limpa_enfase(titulo))]
    for paragrafo in _limpa_markdown(conteudo):
        paragrafo = _com_ponto(_limpa_enfase(paragrafo))
        frases += re.split(r"(?<=[.!?…:;])\s+", paragrafo)
    trocas = PRONUNCIA.get(idioma, {})
    saida = []
    for frase in frases:
        for palavra, fala in trocas.items():
            frase = re.sub(rf"\b{re.escape(palavra)}\b", fala, frase)
        if re.search(r"\w", frase):
            saida.append(frase.strip())
    return saida
