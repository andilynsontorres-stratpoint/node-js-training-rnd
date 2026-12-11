# M01 — Hello Node

Public training repo for Module 1: Dev Environment, Git & GitHub.

## Toolchain

- VS Code, Git 2.x, Node through a version manager, Bruno, terminal basics.
- `.nvmrc` pins Node 24 LTS: run `nvm install` then `nvm use` before any lab.

## Setup

```sh
git clone https://github.com/andilynsontorres-stratpoint/m01-hello-node.git
cd m01-hello-node
nvm use
```

## Run

```sh
node hello-node.mjs
```

Expected output: `Hello from Node.js, trainee!`

## Repository hygiene

- `.gitignore` covers `node_modules/`, `.env`, `.env.test`, `*.db`, the generated Prisma client,
  `dist/` and `coverage/`.
- `.env.example` is committed; a real `.env` never is.

## Git workflow used

- Changes are made on feature branches, never directly on `main`.
- Commits use Conventional Commits (`chore:`, `feat:`, `docs:`).
- Changes land through pull requests with review.
- A deliberately planted merge conflict was resolved and the resolution committed before merge.
