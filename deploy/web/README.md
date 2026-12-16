# Falkram Plane: deploy notes

The stack on Contabo is stock Plane v1.4.3 (`makeplane/*` images) in `/opt/plane`. Only the
`web` service is ours: an nginx image (`plane-frontend-linear:<commit>`) built from this repo's
`apps/web`, selected by `/opt/plane/docker-compose.override.yml`.

## Deploy

```bash
deploy/web/deploy-web.sh staging
deploy/web/deploy-web.sh production
```

Commit first. The image tag is the commit hash. Production takes a `pg_dump` to
`/opt/backups/plane` before it switches.

**Rollback:** edit the tag in the stack's `docker-compose.override.yml` back to the previous one
(the script leaves a `.bak-<time>` copy), then `docker compose up -d web`.

## Staging

`/opt/plane-staging` (compose project `plane-staging`) is a copy of production restored from a
backup, on `127.0.0.1:8095`, with `worker` and `beat-worker` at zero replicas, so nothing it does
sends mail or runs scheduled jobs. Reach it with:

```bash
ssh -f -N -L 8095:127.0.0.1:8095 contabo
```

Local dev against staging: `PLANE_DEV_PROXY=http://localhost:8095 pnpm --dir apps/web exec react-router dev --port 3200`.

## Database changes made for the Linear setup (already applied)

- `projects`: `page_view=false`, `module_view`, `cycle_view`, `issue_views_view`, `intake_view` = true.
- `project_user_properties`: rows with no grouping set to list, grouped by state, ordered by priority.
- Trigger `falkram_default_display_filters` on `project_user_properties` (before insert) gives new
  members the same default. To remove it:
  `drop trigger falkram_default_display_filters on project_user_properties;`
