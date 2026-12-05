# Marca Librio

## Conceito

**Página que vira.** Um L em que uma página se ergue: a inicial de Librio e um livro aberto na mesma forma. A página afina ao subir, sugerindo movimento sem recorrer a efeitos. O símbolo usa só retângulos e um arco, sem gradientes nem sombras.

## Arquivos

| Arquivo | Uso |
| --- | --- |
| `librio-symbol.svg` | Símbolo principal (a partir de 32 px) |
| `librio-symbol-small.svg` | Corte para tamanhos pequenos (16–32 px): traços mais grossos, aberturas maiores |
| `librio-horizontal*.svg` | Assinatura horizontal (preferencial) |
| `librio-stacked*.svg` | Assinatura empilhada, para formatos quadrados |
| `librio-wordmark*.svg` | Só o nome, quando o símbolo já aparece por perto |
| `librio-symbol-app-icon.svg`, `librio-favicon-tile.svg` | Símbolo em branco sobre bloco oliva |

Sufixos: sem sufixo = cores do tema claro; `-dark` = cores do tema escuro; `-black` / `-white` = uma cor.

No app: `app/favicon.ico` (bloco oliva, 16/32/48 px), `app/icon.svg` (símbolo transparente que alterna a cor com `prefers-color-scheme`) e `app/apple-icon.png` (180 px). No cabeçalho, `components/layout/librio-logo.tsx` usa o corte pequeno com `currentColor`.

Para compartilhamento e instalação: `app/opengraph-image.png` (1200 × 630, assinatura horizontal com o slogan em Newsreader itálico, usada também no cartão do X/Twitter) e `public/icons/` (ícones 192/512 px e a versão `maskable` do manifesto, com o símbolo dentro da zona segura de 80%).

## Cores

| Papel | Tema claro | Tema escuro |
| --- | --- | --- |
| Símbolo | `#6f7758` (`--primary`) | `#a6b18a` (`--primary` escuro) |
| Nome | `#25241f` (`--on-surface`) | `#eae8e1` (`--on-surface` escuro) |
| Fundo | `#f7f5f0` (`--background`) | `#171815` (`--background` escuro) |

As cores são os tokens de `app/globals.css`; se os tokens mudarem, atualize os SVGs.

## Tipografia

O nome é Newsreader (peso 500, tamanho óptico 72), convertida em contornos; os SVGs não dependem da fonte instalada. Newsreader é distribuída sob a SIL Open Font License, que permite uso em logotipo.

## Construção

- Grade de 256 unidades; o símbolo ocupa a área 48–208.
- Haste e pé do L: 32 unidades. A página tem 32 unidades na base e 16 no topo, com 16 unidades de afastamento do L.
- Assinatura horizontal: altura das maiúsculas = 100/160 da altura do símbolo; espaço entre símbolo e nome = 1,5 × a espessura da haste. A linha de base do nome alinha com a base do símbolo.

## Área de proteção e tamanho mínimo

- Mantenha livre em volta da marca, no mínimo, a espessura da haste do L (1/5 da altura do símbolo).
- Símbolo: mínimo de 16 px (use `librio-symbol-small.svg` abaixo de 32 px).
- Assinatura horizontal: mínimo de 80 px de largura.

## Não fazer

- Não distorcer, girar nem espelhar o símbolo.
- Não aplicar gradientes, sombras ou contornos.
- Não trocar a fonte do nome nem recompor a assinatura com outra proporção.
- Não usar o símbolo oliva sobre fundos de baixo contraste; nesses casos use `-white` ou `-black`.

## Observações

Não foi feita busca de anterioridade de marca. Antes de registrar a marca, recomenda-se uma busca profissional (INPI e busca reversa de imagens).
