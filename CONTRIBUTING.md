# Contributing

Thanks for your interest! Bug reports, ideas and pull requests are welcome.

## Getting Started

You need Node.js 22, npm and Docker.

```bash
npm install
cp .env.example .env     # fill in AUTH_SECRET and SEED_ORGANIZER_*
docker compose up -d
npx prisma migrate dev
npx prisma db seed
npm run db:seed:demo     # optional demo events and accounts (set SEED_DEMO_* in .env first)
npm run dev              # http://localhost:3000
```

The full steps are in [Setup and deployment](docs/04-setup-and-deployment.md). Where code goes, the form pattern and
the per-route guards are in [System design](docs/07-system-design.md).

## Before Opening a Pull Request

CI runs these on every pull request:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e   # needs the local database and demo seed (docs/04)
```

CI also applies the migrations to an empty PostgreSQL 18 and fails if `prisma/schema.prisma` has a change without a
migration, builds the Docker image, audits production dependencies and runs CodeQL. See
[docs/04](docs/04-setup-and-deployment.md#continuous-integration-and-deployment).

- Keep changes focused; one topic per pull request.
- Add or update tests when behaviour changes: unit tests sit next to the code as `*.test.ts`, end-to-end specs in
  `e2e/`.
- Schema changes need a Prisma migration (`npx prisma migrate dev --name <change>`), committed with the change.
- New settings go in `.env.example` with a comment, and in the setup docs.
- Use shadcn components and theme tokens, and check new screens at phone width.
- Write commit messages as a short sentence about the user-visible change, like the existing history.
- Pull requests target `master` and are squash-merged. Each one is tested by someone other than its author.
- Merging doesn't deploy by itself; production is redeployed from `master` afterwards. List anything the server
  needs (new environment variables, a manual step) in the pull request.


## Releases

HackHub uses [Semantic Versioning](https://semver.org/) and keeps a [CHANGELOG](CHANGELOG.md). While the version is
0.x, a breaking change bumps the minor number and everything else bumps the patch number; from 1.0.0 a breaking
change bumps major, a new feature minor and a fix patch.

- Add a line under `[Unreleased]` in `CHANGELOG.md` in every pull request that users or operators would notice.
- To release, in a pull request: rename `[Unreleased]` to the new version and date, add a fresh empty `[Unreleased]`,
  update the compare links, and run `npm version <patch|minor|major> --no-git-tag-version`.
- After it is merged, tag the merge commit on `master`: `git tag -a vX.Y.Z -m "vX.Y.Z"` and `git push origin vX.Y.Z`.
## Changelog and Releases

HackHub keeps a [changelog](CHANGELOG.md) in the [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format and
uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

**In every pull request** with a user-visible change, add a line under `## [Unreleased]` in `CHANGELOG.md`, in the
matching group: `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed` or `Security`. Write it for the people who use
HackHub, not as a commit message. Internal-only changes (refactors, test-only changes) don't need an entry.

**Picking the version.** While HackHub is below 1.0.0, bump:

- MINOR (`0.1.0` → `0.2.0`) for new features and for breaking changes: a migration that needs manual steps, a renamed
  or new required environment variable, a removed feature or route.
- PATCH (`0.1.0` → `0.1.1`) for bug fixes and small changes that need nothing from whoever deploys.

From 1.0.0 on, breaking changes bump MAJOR, new features MINOR and fixes PATCH.

**Cutting a release** (a maintainer, from an up-to-date `master`):

1. In `CHANGELOG.md`, rename `## [Unreleased]` to `## [X.Y.Z] - YYYY-MM-DD`, add a fresh empty `## [Unreleased]`
   above it, and update the compare links at the bottom.
2. Run `npm version X.Y.Z --no-git-tag-version` to set the version in `package.json` and `package-lock.json`.
3. Commit as `Release X.Y.Z` through a pull request, as usual.
4. After it is merged, tag the merge commit and push the tag:

   ```bash
   git checkout master && git pull
   git tag -a vX.Y.Z -m "vX.Y.Z"
   git push origin vX.Y.Z
   ```

The [Release workflow](.github/workflows/release.yml) then checks the tag matches `package.json` and publishes a
GitHub release with that version's changelog section as its notes. Production is still redeployed by hand.

## Questions and Security

Ask questions in an [issue](https://github.com/ollayorbek0833/HackHub/issues). Report vulnerabilities privately as
described in [`SECURITY.md`](SECURITY.md).

By participating you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
