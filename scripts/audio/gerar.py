#!/usr/bin/env python3
"""Áudio das notas públicas com o Kokoro, no PC do Dan (passo 6, ADRs 0006 e 0021).

    python scripts/audio/gerar.py --simular      # só mostra o que faria (sem modelo, sem rede)
    python scripts/audio/gerar.py --so-local /tmp/ouvir   # gera os MP3 numa pasta, sem enviar nem mexer no manifesto
    python scripts/audio/gerar.py                # gera o que falta, envia e atualiza o manifesto

Lê SÓ o índice público (dist/jardim.v1.json, gerado por `pnpm build`), nunca as notas cruas (AUDIO-I1).
Para cada nota e idioma, gera o áudio quando o texto mudou (hash do texto) ou a receita de voz mudou,
codifica em MP3 mono 64 kbps (ffmpeg), envia ao Object Storage (S3 compatível) e grava em
conteudo/audio/manifesto.json: hash do texto -> objeto, SHA-256 do MP3, tamanho, duração, voz e receita.
O manifesto não guarda slug: o que sai do índice também sai do manifesto (e, com --apagar-orfaos, do bucket).

Variáveis de ambiente (nada disso entra no repositório; ver scripts/audio/README.md):
    JARDIM_AUDIO_ENDPOINT   https://... do Object Storage (Magalu Cloud)
    JARDIM_AUDIO_REGIAO     região do bucket
    JARDIM_AUDIO_BUCKET     nome do bucket
    JARDIM_AUDIO_ESTILO     path (padrão) ou virtual
    AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY   chave com escrita só nesse bucket
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import json
import os
import subprocess
import sys
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from texto import frases_para_fala, hash_do_texto  # noqa: E402

RAIZ = Path(__file__).resolve().parents[2]
BASE = "https://audio.daniloamaral.me/"

# Modelo e vozes: release oficial do kokoro-onnx, conferidos por SHA-256 antes de usar.
_RELEASE = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/"
MODELO = {
    "kokoro-v1.0.onnx": "beb0d1848dee9a49da392cc3df26958d46cfa35d321edf434f52949153f0df3a",
    "voices-v1.0.bin": "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
}

# Vozes escolhidas pelo Dan ouvindo amostras (13/12/2026): feminina, suave, calma, pausada.
# Mudar qualquer coisa aqui? Troque o `id`: o script regera todas as notas daquele idioma.
RECEITAS = {
    "pt": {"id": "pt-1", "lang": "pt-br", "mistura": [("pf_dora", 0.8), ("af_heart", 0.2)],
           "velocidade": 0.85, "pausa_ms": 550},
    "es": {"id": "es-1", "lang": "es", "mistura": [("ef_dora", 0.8), ("af_heart", 0.2)],
           "velocidade": 0.85, "pausa_ms": 550},
}
TAXA_MP3 = "64k"


def nome_da_voz(receita: dict) -> str:
    partes = " + ".join(f"{v} {round(p * 100)}%" for v, p in receita["mistura"])
    return f"Kokoro v1.0 · {partes} · velocidade {receita['velocidade']}"


def falha(msg: str) -> None:
    print(f"[audio] {msg}", file=sys.stderr)
    sys.exit(1)


# ---------- índice e manifesto ----------

def carrega_indice(caminho: Path) -> list[dict]:
    if not caminho.is_file():
        falha(f"{caminho} não existe: rode `pnpm build` antes")
    indice = json.loads(caminho.read_text("utf-8"))
    if indice.get("versao") != 1 or not isinstance(indice.get("textos"), list):
        falha(f"{caminho} não parece o índice público v1")
    for n in indice["textos"]:
        if n.get("idioma") not in RECEITAS or not all(isinstance(n.get(c), str) for c in ("slug", "titulo", "conteudo")):
            falha(f"texto inesperado no índice: {n.get('idioma')}/{n.get('slug')}")
    return indice["textos"]


def carrega_manifesto(caminho: Path) -> dict:
    if not caminho.exists():
        return {"versao": 1, "base": BASE, "textos": {}}
    m = json.loads(caminho.read_text("utf-8"))
    if m.get("versao") != 1 or m.get("base") != BASE or not isinstance(m.get("textos"), dict):
        falha(f"{caminho} fora do formato esperado (versao 1, base {BASE})")
    return m


def salva_manifesto(caminho: Path, m: dict) -> None:
    m["textos"] = dict(sorted(m["textos"].items()))
    temp = caminho.with_suffix(".json.tmp")
    temp.write_text(json.dumps(m, ensure_ascii=False, indent=2) + "\n", "utf-8")
    temp.replace(caminho)


# ---------- modelo, síntese e MP3 ----------

def sha256_arquivo(caminho: Path) -> str:
    h = hashlib.sha256()
    with caminho.open("rb") as f:
        for bloco in iter(lambda: f.read(1 << 20), b""):
            h.update(bloco)
    return h.hexdigest()


def garante_modelo(pasta: Path) -> None:
    pasta.mkdir(parents=True, exist_ok=True)
    for nome, esperado in MODELO.items():
        destino = pasta / nome
        if destino.exists() and sha256_arquivo(destino) == esperado:
            continue
        parcial = destino.with_suffix(destino.suffix + ".part")
        print(f"[audio] baixando {nome}…")
        with urllib.request.urlopen(_RELEASE + nome, timeout=60) as r, parcial.open("wb") as f:  # noqa: S310 (URL fixa)
            while bloco := r.read(1 << 20):
                f.write(bloco)
        if sha256_arquivo(parcial) != esperado:
            parcial.unlink()
            falha(f"{nome} baixado não confere com o SHA-256 esperado; nada foi usado")
        parcial.replace(destino)


def sintetiza(kokoro, receita: dict, frases: list[str]):
    import numpy as np

    voz = sum(peso * kokoro.get_voice_style(nome) for nome, peso in receita["mistura"])
    partes, taxa = [], 24000
    for frase in frases:
        audio, taxa = kokoro.create(frase, voice=voz, speed=receita["velocidade"], lang=receita["lang"])
        partes += [audio.astype(np.float32), np.zeros(int(taxa * receita["pausa_ms"] / 1000), dtype=np.float32)]
    return np.concatenate(partes), taxa


def para_mp3(amostras, taxa: int, titulo: str) -> bytes:
    cmd = [
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-f", "f32le", "-ar", str(taxa), "-ac", "1", "-i", "pipe:0",
        "-map_metadata", "-1", "-metadata", f"title={titulo}", "-metadata", "comment=voz sintetica (Kokoro)",
        "-ac", "1", "-codec:a", "libmp3lame", "-b:a", TAXA_MP3, "-f", "mp3", "pipe:1",
    ]
    r = subprocess.run(cmd, input=amostras.tobytes(), capture_output=True, check=False)
    if r.returncode != 0 or not r.stdout:
        falha(f"ffmpeg falhou: {r.stderr.decode('utf-8', 'replace')[:300]}")
    return r.stdout


# ---------- armazenamento ----------

def cliente_s3():
    import boto3
    from botocore.config import Config

    faltando = [v for v in ("JARDIM_AUDIO_ENDPOINT", "JARDIM_AUDIO_REGIAO", "JARDIM_AUDIO_BUCKET",
                            "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY") if not os.environ.get(v)]
    if faltando:
        falha(f"faltam variáveis de ambiente: {', '.join(faltando)}")
    endpoint = os.environ["JARDIM_AUDIO_ENDPOINT"]
    if not endpoint.startswith("https://"):
        falha("JARDIM_AUDIO_ENDPOINT precisa ser https://")
    estilo = os.environ.get("JARDIM_AUDIO_ESTILO", "path")
    if estilo not in ("path", "virtual"):
        falha("JARDIM_AUDIO_ESTILO: path ou virtual")
    config = Config(
        # boto3 1.36+ manda checksum CRC32 por padrão; nem todo S3 compatível aceita. A integridade vai pelo Content-MD5.
        request_checksum_calculation="when_required",
        response_checksum_validation="when_required",
        s3={"addressing_style": estilo},
        retries={"max_attempts": 5, "mode": "standard"},
    )
    return boto3.client("s3", endpoint_url=endpoint, region_name=os.environ["JARDIM_AUDIO_REGIAO"], config=config)


def envia(s3, bucket: str, chave: str, dados: bytes) -> None:
    from botocore.exceptions import ClientError

    try:
        atual = s3.head_object(Bucket=bucket, Key=chave)
        if atual["ContentLength"] == len(dados):
            return  # mesmo nome = mesmo conteúdo (o nome é o SHA-256 do MP3)
    except ClientError as e:
        if e.response.get("Error", {}).get("Code") not in ("404", "NoSuchKey", "NotFound"):
            raise
    s3.put_object(
        Bucket=bucket, Key=chave, Body=dados, ContentType="audio/mpeg",
        CacheControl="public, max-age=31536000, immutable",
        ContentMD5=base64.b64encode(hashlib.md5(dados).digest()).decode(),  # noqa: S324 (integridade, não segurança)
    )
    if s3.head_object(Bucket=bucket, Key=chave)["ContentLength"] != len(dados):
        falha(f"{chave}: tamanho no bucket não confere depois do envio")


# ---------- principal ----------

def main() -> None:
    p = argparse.ArgumentParser(description="Gera e envia o áudio dos textos públicos.")
    p.add_argument("--indice", type=Path, default=RAIZ / "dist" / "jardim.v1.json")
    p.add_argument("--manifesto", type=Path, default=RAIZ / "conteudo" / "audio" / "manifesto.json")
    p.add_argument("--modelos", type=Path, default=Path.home() / ".cache" / "jardim-audio")
    p.add_argument("--simular", action="store_true", help="só mostra o que faria")
    p.add_argument("--so-local", type=Path, metavar="PASTA", help="gera os MP3 em PASTA para ouvir; não envia nem mexe no manifesto")
    p.add_argument("--apagar-orfaos", action="store_true", help="apaga do bucket o áudio que saiu do manifesto")
    a = p.parse_args()

    notas = carrega_indice(a.indice)
    manifesto = carrega_manifesto(a.manifesto)
    atuais = {hash_do_texto(n["idioma"], n["titulo"], n["conteudo"]): n for n in notas}

    orfaos = {h: e for h, e in manifesto["textos"].items() if h not in atuais}
    pendentes = [(h, n) for h, n in atuais.items()
                 if manifesto["textos"].get(h, {}).get("receita") != RECEITAS[n["idioma"]]["id"]]

    print(f"[audio] {len(atuais)} texto(s) público(s); {len(pendentes)} para gerar; {len(orfaos)} saindo do manifesto.")
    for _, n in pendentes:
        print(f"  gerar  {n['idioma']}/{n['slug']}")
    if a.simular:
        return

    if a.so_local:
        if not pendentes:
            return
        a.so_local.mkdir(parents=True, exist_ok=True)
        garante_modelo(a.modelos)
        from kokoro_onnx import Kokoro

        kokoro = Kokoro(str(a.modelos / "kokoro-v1.0.onnx"), str(a.modelos / "voices-v1.0.bin"))
        for _, n in pendentes:
            amostras, taxa = sintetiza(kokoro, RECEITAS[n["idioma"]], frases_para_fala(n["idioma"], n["titulo"], n["conteudo"]))
            destino = a.so_local / f"{n['idioma']}-{n['slug']}.mp3"
            destino.write_bytes(para_mp3(amostras, taxa, n["titulo"]))
            print(f"  ok     {destino} ({len(amostras) / taxa:.1f} s)")
        return

    s3 = cliente_s3() if (pendentes or (orfaos and a.apagar_orfaos)) else None
    bucket = os.environ.get("JARDIM_AUDIO_BUCKET", "")

    for h in orfaos:
        del manifesto["textos"][h]
    salva_manifesto(a.manifesto, manifesto)

    if pendentes:
        garante_modelo(a.modelos)
        from kokoro_onnx import Kokoro

        kokoro = Kokoro(str(a.modelos / "kokoro-v1.0.onnx"), str(a.modelos / "voices-v1.0.bin"))
        for h, n in pendentes:
            receita = RECEITAS[n["idioma"]]
            amostras, taxa = sintetiza(kokoro, receita, frases_para_fala(n["idioma"], n["titulo"], n["conteudo"]))
            mp3 = para_mp3(amostras, taxa, n["titulo"])
            sha = hashlib.sha256(mp3).hexdigest()
            chave = f"textos/{sha}.mp3"
            envia(s3, bucket, chave, mp3)
            manifesto["textos"][h] = {
                "objeto": chave, "sha256": sha, "bytes": len(mp3),
                "duracao": round(len(amostras) / taxa, 1), "voz": nome_da_voz(receita), "receita": receita["id"],
            }
            salva_manifesto(a.manifesto, manifesto)  # a cada nota: progresso não se perde
            print(f"  ok     {n['idioma']}/{n['slug']} ({manifesto['textos'][h]['duracao']} s)")

    if orfaos and a.apagar_orfaos:
        em_uso = {e["objeto"] for e in manifesto["textos"].values()}
        for e in orfaos.values():
            if e["objeto"] not in em_uso:
                s3.delete_object(Bucket=bucket, Key=e["objeto"])
                print(f"  apagado {e['objeto']}")

    print("[audio] pronto. Agora: `pnpm build` e commit de conteudo/audio/manifesto.json.")


if __name__ == "__main__":
    main()
