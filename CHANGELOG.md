# Changelog

All notable changes to HackHub are recorded in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and HackHub uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html). How to add entries and cut a release is in
[CONTRIBUTING.md](CONTRIBUTING.md#changelog-and-releases).

Each release says what kind of release it is:

- **MAJOR**: breaking changes. Whoever deploys or uses HackHub has to change something.
- **MINOR**: new features that keep working with what was there. Before 1.0.0, breaking changes are MINOR too.
- **PATCH**: bug fixes and small changes, nothing to do when deploying.

## [Unreleased]

### Changed

- Publishing results is refused while a submitted team has no complete scorecard (no judge has scored it on every
  criterion). Before, this was only a note, and the team was published with 0 for the missing criteria.
- The overview, the ranking preview and the publish dialog warn when some teams were fully scored by fewer judges
  than others, and the ranking preview names those teams.

## [0.2.0] - 2026-11-30

**Release type: MINOR.** Adds judge comments. Deploying runs one new database migration, which the migrate step
applies by itself.

### Added

- Judges can leave a written comment on each submitted team (J3). They write it under the scorecard after
  submissions close, and can edit it or clear it until the results are published.
- Teams see their judges' comments on the team page once the results are published, without the judges' names.
- Organizers see every comment, with who wrote it, in the team's panel on the Teams tab.
- This changelog, and a release workflow that publishes a GitHub release with these notes, titled with the release
  type, when a `vX.Y.Z` tag is pushed.
- CI checks migrations against an empty database, builds the Docker image, audits dependencies and runs CodeQL.

### Changed

- Joining a team accepts an invite code written with spaces or hyphens, such as `abc-234`, so a pasted code no longer
  needs editing first.

## [0.1.1] - 2026-11-30

**Release type: PATCH.** A bug fix; nothing to do when deploying.

### Fixed

- Creating or joining a team now locks the user row and re-checks the role inside the transaction, so a user made a
  judge at the same moment can no longer end up on a team.

### Added

- Unit test coverage is reported to Codecov from CI.

## [0.1.0] - 2026-11-09

**Release type: MAJOR** (first release).

### Added

- Registration and sign-in with email and password, and participant profiles with skills.
- Event browsing and event registration for participants.
- Teams: create a team or join one with its invite code.
- Project submissions for teams.
- Organizer tools: set up events, define judging criteria and their weights, and open and close registration and
  submissions.
- Judging: every judge scores every submitted team against the criteria, and HackHub calculates the weighted results.
- Published final ranking.
- Docker setup for production behind nginx.

[Unreleased]: https://github.com/nodirbek2209/HackHub/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/nodirbek2209/HackHub/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/nodirbek2209/HackHub/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/nodirbek2209/HackHub/releases/tag/v0.1.0
