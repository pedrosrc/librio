<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/librio-stacked-dark.svg">
    <img src="docs/brand/librio-stacked.svg" alt="Librio" width="200">
  </picture>
</p>

<p align="center">
  Leitura digital confortável, personalizável e sem distrações, a partir dos seus PDFs.
</p>

---

## Sobre o projeto

O **Librio** transforma livros em PDF em uma experiência de leitura pensada para telas. Em vez de exibir páginas fixas, ele extrai o texto do PDF e o reorganiza em parágrafos e capítulos que se ajustam ao tamanho da tela e às preferências de quem lê.

O projeto é **inteiramente frontend**: os livros são processados no navegador e ficam salvos localmente no IndexedDB. Não há servidor, conta ou sincronização em nuvem — seus arquivos não saem do seu dispositivo.

A identidade visual segue uma linha editorial: tipografia em primeiro plano, espaço em branco, tons neutros e quentes e interações discretas. Detalhes da marca estão em [`docs/brand`](docs/brand/README.md).

### Funcionalidades

Já implementado:

- Processamento de PDFs com extração de metadados, capa e sumário.
- Reorganização do texto em parágrafos e capítulos (incluindo capitulares, numeração de capítulos e hifenização).
- Armazenamento local dos livros e arquivos no IndexedDB.

Em desenvolvimento:

- Importação de PDFs pela interface, biblioteca e página de detalhes do livro.
- Leitor com texto refluído e configurações de leitura (fonte, tamanho, espaçamento, tema).
- Leitura no formato original do PDF.
- Sumário, marcadores, destaques, notas e busca.

### Tecnologias

- [Next.js](https://nextjs.org) (App Router) e [React](https://react.dev)
- [TypeScript](https://www.typescriptlang.org)
- [Tailwind CSS](https://tailwindcss.com)
- [PDF.js](https://mozilla.github.io/pdf.js/) para renderização e extração de texto
- [IndexedDB](https://developer.mozilla.org/pt-BR/docs/Web/API/IndexedDB_API) (via [`idb`](https://github.com/jakearchibald/idb)) para persistência local
- [Vitest](https://vitest.dev) e [Testing Library](https://testing-library.com) para testes

## Como rodar

### Pré-requisitos

- [Node.js](https://nodejs.org) 20.9 ou superior
- npm (instalado junto com o Node.js)

### Instalação

```bash
git clone https://github.com/pedrosrc/librio.git
cd librio
npm install
```

### Desenvolvimento

```bash
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000) no navegador.

### Scripts disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento |
| `npm run build` | Gera a build de produção |
| `npm run start` | Serve a build de produção (rode `npm run build` antes) |
| `npm run lint` | Executa o ESLint |
| `npm test` | Executa os testes uma vez |
| `npm run test:watch` | Executa os testes em modo observação |
| `npx tsc --noEmit` | Verifica os tipos do TypeScript |

### Variáveis de ambiente

| Variável | Descrição |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | URL pública do app (ex.: `https://librio.app`), usada para montar URLs absolutas das metatags, do `sitemap.xml` e do `robots.txt`. Na Vercel, se ausente, usa o domínio de produção do projeto; localmente, `http://localhost:3000`. |

### Estrutura

```
app/          Rotas e layouts (App Router)
components/   Componentes de interface (ui/) e de layout (layout/)
lib/          Lógica de domínio: pdf, text-reflow, books e storage
docs/brand/   Logo, variações da marca e guia de uso
```

## Como colaborar

Contribuições são bem-vindas. Antes de começar, leia o [`CLAUDE.md`](CLAUDE.md), que descreve os princípios, convenções de código e o fluxo de trabalho do projeto.

1. **Abra ou escolha uma issue** descrevendo o problema ou a melhoria. Para mudanças maiores, discuta a proposta antes de implementar.
2. **Crie uma branch** a partir da `main`, com um prefixo que indique o tipo da mudança:
   - `feat/` — nova funcionalidade (ex.: `feat/reading-settings`)
   - `fix/` — correção de bug (ex.: `fix/reading-progress`)
   - `refactor/` — refatoração sem mudança de comportamento
   - `docs/` — documentação
   - `test/` — testes
3. **Implemente em passos pequenos**, seguindo as convenções do projeto:
   - Nomes descritivos (nada de `b`, `item` ou `data` quando há um nome melhor).
   - TypeScript estrito, sem `any`.
   - Lógica de PDF separada dos componentes de apresentação.
   - Textos da interface em português (pt-BR).
   - HTML semântico, navegação por teclado e foco visível.
4. **Valide antes de enviar**:
   ```bash
   npm run lint
   npx tsc --noEmit
   npm test
   ```
5. **Faça commits** no padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/) (ex.: `feat: add reading settings panel`).
6. **Abra um Pull Request** para a `main` com uma descrição clara do objetivo, da implementação e de como foi testado. Mantenha cada PR focado em um único objetivo.

Todo PR passa por revisão e precisa de aprovação antes do merge. Nunca envie alterações diretamente para a `main`.
