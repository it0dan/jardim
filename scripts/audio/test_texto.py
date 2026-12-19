"""Testes do texto falado e do hash (python3 -m unittest discover -s scripts/audio). Só biblioteca padrão."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from texto import frases_para_fala, hash_do_texto  # noqa: E402


class TestHash(unittest.TestCase):
    def test_estavel_e_sensivel(self):
        h = hash_do_texto("pt", "Título", "Corpo.")
        self.assertRegex(h, r"^[0-9a-f]{64}$")
        self.assertEqual(h, hash_do_texto("pt", "Título", "Corpo."))
        self.assertNotEqual(h, hash_do_texto("es", "Título", "Corpo."))
        self.assertNotEqual(h, hash_do_texto("pt", "Título", "Corpo!"))
        self.assertNotEqual(h, hash_do_texto("pt", "Títul", "oCorpo."))

    def test_valor_fixo(self):
        # O mesmo valor está em tests/entrega/audio.spec.ts para o hashDoTexto do build (TypeScript).
        self.assertEqual(
            hash_do_texto("pt", "Toda arquitetura é uma decisão", "Primeira frase.\n\nSegunda, com ação."),
            "679e806baec8d41b684667b6be6e81aba73822d5fc2b3ee39654f10d07f1abe6",
        )


class TestFala(unittest.TestCase):
    def test_titulo_primeiro_e_frases(self):
        f = frases_para_fala("pt", "Um título", "Primeira frase. Segunda frase!\n\nOutro parágrafo")
        self.assertEqual(f, ["Um título.", "Primeira frase.", "Segunda frase!", "Outro parágrafo."])

    def test_sem_codigo_url_nem_marcacao(self):
        md = (
            "## Seção\n\nLeia [o guia](https://exemplo.com/x) e `pnpm build`, **sem** pressa _nenhuma_.\n\n"
            "```sh\nrm -rf /\n```\n\n![imagem](a.png)\n\nVeja https://daniloamaral.me/pt/ agora.\n\n"
            "- item um\n- item dois;\n\n> citação\n\n| a | b |\n|---|---|\n\n---\n\n<span>html</span> fim[^1]"
        )
        f = frases_para_fala("pt", "T", md)
        texto = " ".join(f)
        for proibido in ["https", "rm -rf", "```", "**", "`", "](", "|", "<span>", "[^1]", "imagem", "exemplo.com"]:
            self.assertNotIn(proibido, texto)
        self.assertEqual(
            f,
            ["T.", "Seção.", "Leia o guia e pnpm build, sem pressa nenhuma.", "Veja agora.",
             "item um.", "item dois;", "citação.", "html fim."],
        )

    def test_nome_com_sublinhado_fica(self):
        self.assertEqual(frases_para_fala("pt", "T", "use snake_case aqui")[1], "use snake_case aqui.")

    def test_frase_so_com_pontuacao_some(self):
        self.assertEqual(frases_para_fala("es", "T", "...\n\n- \n\n"), ["T."])


if __name__ == "__main__":
    unittest.main()
