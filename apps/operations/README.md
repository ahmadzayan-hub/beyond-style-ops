# Beyond Operations · React + Vite

Mobile-first Arabic/English workspace for Beyond Style and Beyond Connect. React 19.3.1, Vite 8.4.4, private cloud API, durable records, uploads and exact-revision approvals. New workspaces start with synthetic data. The owner’s private hosted workspace can display sanitized, dated master snapshots, the original Beyond Style logo and internal follow-up bots. No customer messages, publishing, payments or store/price changes are executed.

Private hosted site: https://beyond-operations-zaian.zo698.chatgpt.site

Source location in the existing repository: `apps/operations`. Existing Python verification, OIDC roles and Sheets integrity rules remain separate and unchanged. This app is an operational register; packing and dispatch require the existing Verified verification flow and explicit approval.

## Local development

Node.js 24 LTS is recommended. Node 22.13+ supports the SQLite runtime used here.

```sh
git clone https://github.com/ahmadzayan-hub/beyond-style-ops.git
cd beyond-style-ops/apps/operations
npm ci
npm start
```

Open the loopback URL shown by Vite. On Windows, `scripts/Start-Beyond.ps1` starts the app after Node is installed. Local SQLite and files are in ignored `.runtime/`; keep this directory to retain local records. Do not expose the development server publicly.

`npm run dev` is used by the managed preview. `npm run check`, `npm test`, `npm run build` and `npm run validate` check JSX/server syntax, workflow/API regressions and the production Worker.

## Storage and synchronization

Hosted browser clients share D1 records and R2 files through same-origin API requests protected by the owner's private Sites access. A stale revision is rejected, and operation IDs make identical request retries idempotent. The server records its own audit and ignores imported audit entries. Imported approvals are cleared.

A local standalone server has a separate SQLite database. It does not synchronize business records with the cloud in this release. Use the hosted URL on both devices for one shared workspace. Source changes can be pulled with `node scripts/sync-code.mjs`; it requires a clean tree and only fast-forwards. GitHub source changes do not automatically deploy Sites. Publish through the authorized Sites source/build/deployment workflow.

## AI and integrations

Hermes/Ollama is the preferred future execution path. OpenAI setup awaits the secure credential decision. No model execution or live provider failover is active in this release; the interface reports disconnected status. Never put secrets in a `VITE_` variable, source code, GitHub, browser storage or chat. Internal follow-up, data-quality and reconciliation bots use deterministic rules to prepare unapproved drafts. External messaging accounts are not active; Noon and Shopify records come from the dated master, not live APIs. See [source sync and bot contract](docs/SOURCE_SYNC.md).

Files up to 20 MB can be stored and downloaded. Supported formats: PDF, PNG/JPEG/WebP, DOCX/XLSX, TXT/MD/CSV/JSON. Files are not automatically analyzed or shared with AI. Import/export uses the prior version-1 JSON schema. The previous browser-local copy can be downloaded from Data & channels when found on the same browser/origin.

See [architecture and scope](docs/ARCHITECTURE_AR.md) and [mobile acceptance](docs/MOBILE_ACCEPTANCE.md). Bundled Noto Sans Arabic is licensed under the included SIL Open Font License.
