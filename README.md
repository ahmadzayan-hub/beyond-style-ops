# Beyond Style Order Verification Agent

A starter project for verifying Beyond Style UAE orders before packing and courier
handover. It is built on a 3-layer architecture so the business rules stay consistent
and reliable instead of being re-checked by hand each time.

<p align="center"><img src="docs/assets/hero.jpg" alt="Concept image (AI-generated). Not a product screenshot." width="100%"><br><sub><em>Concept image (AI-generated). Not a product screenshot.</em></sub></p>

## What it does

Give it an order with the 13 standard fields and it returns an eight-section result:
what is present and valid, what is missing or risky, a ready-to-send WhatsApp message,
the operational status, the risk level, the next action, what to record, and whether
to escalate to the owner. The order checks (phone format, delivery fee, total,
payment rule) are deterministic Python, so the answer is identical every time.

## How it is organised

- `directives/`  -  the rules in plain English. Start with `verify_order.md`.
- `execution/`   -  the Python scripts that do the work.
- `data/`        -  the editable business data: delivery fees, products, message
  templates. This is where you change fees or add products.
- `tests/`       -  proof that the logic works, using three real order cases.
- `CLAUDE.md` / `AGENTS.md` / `GEMINI.md`  -  the agent's instructions (same content,
  three names so any AI tool picks it up).

## Quick start (in Claude Code)

1. Open this folder in Claude Code. It will read `CLAUDE.md` automatically.
2. Ask it: "Verify this order" and paste an order, or just say "run the tests".
3. To run the tests yourself in a terminal:

   ```bash
   python3 tests/test_verification.py
   ```

   You should see `RESULT: 3/3 cases passed`.

4. To see a single demo order verified:

   ```bash
   python3 execution/verify_order.py
   ```

## Editing the business rules (no coding needed)

- **Change a delivery fee:** open `data/delivery_fees.json` and edit the number.
- **Add a product:** open `data/product_catalogue.json` and add a new entry with its
  name, price, and colours.
- **Change a customer message:** open `data/whatsapp_templates.json` and edit the
  wording. Keep the words in `{curly_braces}`; those get filled in automatically.

After any change, run the tests again to make sure nothing broke.

## Important note on the data

Two delivery fees are confirmed from real orders: Dubai JVC (AED 15) and Sharjah Al
Taawun (AED 20). The other emirate fees are **placeholders** and are clearly marked as
such. Confirm and edit them before relying on them. The same applies to the product
catalogue, which currently holds the two products from the test cases.

## What to build next

- Add the full product catalogue and confirmed delivery fees.
- Add an execution script to write verified orders to a Google Sheet.
- Add a script to send the drafted WhatsApp message through your provider.
- Each new task gets its own directive in `directives/` and its own script in
  `execution/`.

## Requirements

Python 3.9 or newer. The core verification uses only the Python standard library, so
there is nothing to install to run the tests. The `requirements.txt` lists packages
you will need only when you add API integrations later.

## Dashboard access

The Streamlit operations dashboard requires verified OIDC sign-in and an explicit
owner-configured subject-to-role map. Visitors cannot select their own role.
Unconfigured or unmapped accounts cannot read operational data, and writes are
checked again at the Sheets boundary. See [setup and rollout checklist](docs/OPS_AUTH_SETUP.md)
before enabling it with real customer data. The offline verification scripts do
not require dashboard sign-in.

Dashboard saves also validate delivery/closeout evidence and submit changes in one
atomic workbook batch, including Payments and Master Orders together. See
[order integrity requirements and limits](docs/OPS_ORDER_INTEGRITY.md) before rollout.

## CI and hosting

GitHub Actions runs the Python verification and dashboard regression suites in
the `tests` job. The dashboard entry point is `ops_app.py`, which runs with
Streamlit; this repository does not provide a Vercel Python Functions entry point.

The legacy Vercel projects `beyond-style-ops` and `beyond-style-ops-vgt1` try to
build this repository and fail with `PYTHON_ENTRYPOINT_NOT_FOUND`. These external
deployment checks are separate from the Python CI result. `vercel.json` disables
automatic Git deployments for all branches using Vercel's documented
[`git.deploymentEnabled` setting](https://vercel.com/docs/project-configuration/git-configuration#turning-off-all-automatic-deployments).
Historical failed deployment statuses remain on earlier commits.

Keep this opt-out until a supported Vercel application is deliberately added, or
disconnect the legacy projects in Vercel. Deploy the Streamlit dashboard only to
an approved host after completing the authentication and integrity acceptance
steps linked above.


## Mobile operations workspace · React + Vite

The bilingual mobile-first workspace is in [apps/operations](apps/operations). It adds private cloud records, uploads, follow-ups and revision-specific approvals without modifying the existing Python verification engine, OIDC role policy or Sheets integrations.

[Private hosted workspace](https://beyond-operations-zaian.zo698.chatgpt.site) · [Architecture and current limits](apps/operations/docs/ARCHITECTURE_AR.md).

Start locally with Node.js 24: `cd apps/operations`, `npm ci`, `npm start`. Local SQLite is separate from hosted D1. For one shared record set across phone and desktop, open the hosted URL on both. Model execution and external messaging/commerce integrations are not connected in this release.
