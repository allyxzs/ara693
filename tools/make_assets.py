#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif do ARA 693 com PIL:
mochila escolar aberta, cadernos coloridos saindo por tópico e uma
ficha de revisão virando (frente -> verso) nos quadros do GIF."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
ASSETS = RAIZ / "assets"
SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SERIF_R = "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf"
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
SANS_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

PAPEL = (253, 248, 236)
TINTA = (43, 33, 24)
MOCHILA = (122, 46, 34)
MOCHILA_ESC = (87, 31, 22)
BOLSO = (147, 57, 42)
COURO = (107, 63, 29)
COSTURA = (232, 201, 138)


def fonte(caminho, tamanho):
    return ImageFont.truetype(caminho, tamanho)


def caderno(d, x, y, w, h, cor, rotulo, detalhe):
    d.rounded_rectangle([x, y, x + w, y + h], 10, fill=cor, outline=(0, 0, 0), width=2)
    d.rectangle([x, y, x + 16, y + h], fill=tuple(max(0, c - 55) for c in cor))
    for yy in range(y + 16, y + h - 8, 26):
        d.ellipse([x + 4, yy, x + 13, yy + 9], fill=(243, 229, 195))
    d.rounded_rectangle([x + 26, y + 34, x + w - 12, y + 96], 5, fill=(253, 246, 224),
                        outline=(90, 74, 56), width=2)
    d.text((x + w // 2 + 7, y + 48), rotulo, font=fonte(SERIF, 17), fill=TINTA, anchor="mm")
    d.text((x + w // 2 + 7, y + 76), detalhe, font=fonte(SANS, 13), fill=(90, 74, 56), anchor="mm")


def cena(largura_ficha=1.0, verso=False, nota=None):
    """largura_ficha: 1 = ficha de frente, 0 = de perfil (virando)."""
    W, H = 1200, 800
    img = Image.new("RGB", (W, H), (233, 220, 195))
    d = ImageDraw.Draw(img)
    for y in range(0, H, 48):  # tábuas da mesa
        d.line([0, y, W, y], fill=(226, 210, 178), width=2)
    d.text((W // 2, 44), "ARA 693 · Automações de Estudo", font=fonte(SERIF, 40),
           fill=TINTA, anchor="mm")
    d.text((W // 2, 86), "revisões e materiais entregues na hora certa",
           font=fonte(SERIF_R, 21), fill=(90, 74, 56), anchor="mm")

    # alça de cima
    d.arc([500, 118, 700, 238], 180, 360, fill=COURO, width=20)
    # cadernos saindo da mochila
    caderno(d, 252, 176, 168, 250, (36, 86, 166), "Matemática", "3 na fila")
    caderno(d, 438, 150, 168, 276, (166, 61, 45), "História", "vencido 5d")
    caderno(d, 624, 158, 168, 268, (30, 122, 90), "Biologia", "66,7% dominado")
    caderno(d, 792, 186, 158, 240, (212, 130, 10), "Inglês", "2 na fila")

    # corpo da mochila
    d.rounded_rectangle([220, 360, 980, 730], 64, fill=MOCHILA, outline=MOCHILA_ESC, width=5)
    # zíper aberto
    for x in range(258, 930, 18):
        d.rectangle([x, 402, x + 9, 414], fill=(217, 180, 92))
    d.rounded_rectangle([806, 414, 824, 452], 5, fill=(217, 180, 92), outline=(138, 109, 42), width=2)
    # bolso frontal com costura
    d.rounded_rectangle([330, 470, 870, 640], 24, fill=BOLSO)
    d.rounded_rectangle([342, 482, 858, 628], 20, outline=COSTURA, width=3)
    d.text((600, 522), "Fila de hoje: 9 cartões", font=fonte(SERIF, 30),
           fill=(255, 243, 217), anchor="mm")
    d.text((600, 562), "4 vencidos · 2 de hoje · 3 novos", font=fonte(SANS, 20),
           fill=(255, 243, 217), anchor="mm")
    d.text((600, 594), "sessão das 19:00 às 19:18 · 4/12 dominados",
           font=fonte(SANS, 18), fill=(243, 229, 195), anchor="mm")
    # etiqueta com nome
    d.rounded_rectangle([748, 668, 1006, 716], 8, fill=(253, 246, 224), outline=(179, 155, 98), width=2)
    d.text((877, 692), "nome: ARA 693 · turma 6xx", font=fonte(SANS_B, 15), fill=TINTA, anchor="mm")
    # régua
    d.rounded_rectangle([60, 700, 400, 738], 4, fill=(232, 201, 138), outline=(179, 155, 98), width=2)
    for x in range(80, 390, 20):
        d.line([x, 700, x, 714], fill=(122, 92, 34), width=2)
    # lápis
    d.polygon([(1010, 640), (1062, 592), (1080, 610), (1028, 658)], fill=(192, 57, 43))
    d.polygon([(1010, 640), (990, 666), (1028, 658)], fill=(240, 201, 160))

    # ficha espetada na frente, virando conforme largura_ficha
    fw = max(6, int(300 * abs(largura_ficha)))
    fx, fy = 128 - fw // 2 + 150, 300
    d.rounded_rectangle([fx, fy, fx + fw, fy + 190], 10, fill=(255, 253, 244),
                        outline=(216, 201, 163), width=2)
    for yy in range(fy + 44, fy + 184, 26):
        d.line([fx + 8, yy, fx + fw - 8, yy], fill=(219, 231, 243), width=1)
    if fw > 120:
        topo = "resposta" if verso else "Matemática · mat-01"
        d.rounded_rectangle([fx + 14, fy + 12, fx + 14 + 168, fy + 38], 12, fill=(36, 86, 166))
        d.text((fx + 98, fy + 25), topo, font=fonte(SANS_B, 14), fill=(255, 255, 255), anchor="mm")
        texto = "3x²" if verso else "Derivada de x³?"
        d.text((fx + fw // 2, fy + 92), texto, font=fonte(SERIF, 30), fill=TINTA, anchor="mm")
        rodape = nota or ("nota 5 → volta em 42d" if verso else "vencido há 3d · vire a ficha")
        d.text((fx + fw // 2, fy + 160), rodape, font=fonte(SANS, 15),
               fill=(30, 122, 90) if verso else (138, 109, 58), anchor="mm")
    return img


def main():
    ASSETS.mkdir(exist_ok=True)
    cena(1.0, verso=False).save(ASSETS / "print.png")
    quadros = []
    # frente parada, vira (encolhe), verso aparece, nota, segura
    quadros += [cena(1.0)] * 4
    for w in (0.75, 0.45, 0.15):
        quadros.append(cena(w))
    for w in (0.15, 0.45, 0.75):
        quadros.append(cena(w, verso=True))
    quadros += [cena(1.0, verso=True)] * 5
    quadros[0].save(ASSETS / "demo.gif", save_all=True, append_images=quadros[1:],
                    duration=260, loop=0)
    print(f"print.png e demo.gif ({len(quadros)} quadros) gerados em {ASSETS}")


if __name__ == "__main__":
    main()
