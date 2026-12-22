# Docker Deployment

The production image is built from `Dockerfile.prod`. It compiles the Vite application
and serves the generated static files with Nginx. The final image does not contain
Node.js or the source tree. Nginx provides SPA route fallback, compressed responses,
static asset caching, and a `/health` endpoint.

## Requirements

- Docker Engine with BuildKit support.
- Production build-time variables configured in `.env.production` before building.
  This file is tracked as a template, so avoid committing deployment-specific edits.
  Vite embeds `VITE_*` values in the browser bundle; setting them with
  `docker run -e` does **not** change an image that has already been built.
- A registry and deployment platform if you intend to publish and run the image.

All `VITE_*` values are public. Do not include private keys, seed phrases, or server
credentials. Use production network endpoints and contract IDs that match the target
network. See [Environment Variables](ENVIRONMENT.md).

## Build and run locally

Build the production image and run it on port 8080:

```bash
docker build --pull -f Dockerfile.prod -t stellar-nebula-frontend:latest .
docker run --rm --name stellar-nebula-frontend -p 8080:80 stellar-nebula-frontend:latest
```

The app is available at <http://localhost:8080>. Check the health endpoint:

```bash
curl --fail http://localhost:8080/health
```

To stop a detached container, use `docker stop stellar-nebula-frontend`.

The repository's Compose service offers the same production image on port 8080:

```bash
docker compose up --build prod
```

The `prod` service is for local verification; its Compose `environment` values are
runtime container variables and cannot override the values baked into the static
bundle.

## Build and publish an image

Authenticate to your container registry first, then build and push a fully qualified
image name. For example:

```bash
docker login ghcr.io
./scripts/deploy.sh docker ghcr.io/your-org/stellar-nebula-frontend:latest
```

The script builds from `Dockerfile.prod` and pushes the requested tag. Publish
versioned tags as well as (or instead of) `latest` so you can identify and roll back
to a specific build.

## Deploy to a container platform

Configure the platform to pull the published image, expose container port `80`, and
provide HTTPS at the edge. Use `/health` for the platform's HTTP health check. Set
resource limits appropriate for your hosting environment and ensure the service
restarts after host or container failures.

Because this is a static client, there is no application server process or runtime
configuration endpoint. A change to the API URL, Stellar network, contract ID, or any
other `VITE_*` setting requires a new image build and deployment.

## Troubleshooting

- **Health check fails:** inspect container logs with
  `docker logs stellar-nebula-frontend` and verify port 80 is exposed by the platform.
- **Nested page refresh returns 404:** retain the `try_files` SPA fallback in
  `nginx.conf`.
- **App connects to the wrong network or API:** check `.env.production` before
  rebuilding; runtime `-e VITE_*` flags do not rewrite static assets.
- **Image push is denied:** confirm the registry login and that the image name uses
  a namespace where your credentials can publish.
