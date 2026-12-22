# Deploying to Vercel

This project is a Vite single-page application. Vercel builds it to static files in
`dist/`; the repository's `vercel.json` supplies the build configuration, SPA fallback,
security headers, and a default `VITE_STELLAR_NETWORK` for deployments.

## Before you deploy

1. Make sure the production API and Stellar contracts are deployed and reachable.
2. Choose the correct network and matching RPC URL, Horizon URL, passphrase, and
   contract IDs. Production should use `mainnet`; previews should use testnet or
   futurenet.
3. Configure the `VITE_*` variables in **Project Settings → Environment Variables**.
   Set values separately for Production, Preview, and Development as appropriate.
   See [Environment Variables](ENVIRONMENT.md) for the full list and
   [Deployment Guide](DEPLOYMENT.md) for the production checklist.

Vite embeds `VITE_*` values into the JavaScript during the build. They are public to
anyone who can load the site, so never put private keys, seed phrases, or other
credentials in them. Changing a variable requires a new deployment.

## Import and configure the project

1. In Vercel, choose **Add New → Project** and import the repository.
2. Use the repository root as the project root.
3. Confirm these build settings (they are also the Vite defaults):
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm ci`
4. Add the environment variables for each deployment environment. Do not rely on the
   `FUTURENET` default in `vercel.json` for production; explicitly set the production
   network and its matching endpoints and contract IDs.
5. Deploy. Vercel creates preview deployments for branches and pull requests, and
   production deployments for the configured production branch (normally `main`).

## Deploy from the command line

Install and authenticate the Vercel CLI, then link the local checkout to the Vercel
project:

```bash
npm install --global vercel
vercel login
vercel link
```

Deploy a preview, or explicitly promote a deployment to production:

```bash
./scripts/deploy.sh vercel
./scripts/deploy.sh vercel --prod
```

The script requires the Vercel CLI and a linked project. The CLI uses the environment
variables configured for that Vercel project and deployment target.

## Verify and roll back

- Open the deployment URL and confirm that the app loads and client-side routes work
  when refreshed.
- Connect a wallet on the intended network and check a read-only API request and
  contract interaction.
- Confirm production monitoring reports to the expected Sentry/LogRocket project.
- To roll back, open **Deployments**, choose the last known-good deployment, and
  promote it to production. See [Deployment Guide](DEPLOYMENT.md#rollback-procedures)
  for the broader rollback checklist.

## Troubleshooting

- **Wrong Stellar network or stale API URL:** verify the Vercel environment variable
  scope and redeploy; values are fixed into the build.
- **Deep links return 404:** keep the SPA rewrite in `vercel.json` and confirm the
  project is building from the repository root.
- **Build fails:** check the deployment build log and reproduce locally with
  `npm ci && npm run build` using the same public `VITE_*` configuration.
