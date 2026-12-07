# Changelog

All notable changes to HackHub are recorded in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and HackHub uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html). How to add entries and cut a release is in
[CONTRIBUTING.md](CONTRIBUTING.md#changelog-and-releases).

## [Unreleased]

### Changed

- Results can only be published once every judge has scored every submitted team on every criterion. Before, a missing
  score counted as 0 and the ranking could be published with it, and publishing can't be undone. The event overview and
  the ranking preview say how many scorecards are missing, and the preview marks each team some judge hasn't finished
  as "Partial".

## [0.2.0] - 2026-11-30

### Added

- This changelog, and a release workflow that publishes a GitHub release with these notes when a `vX.Y.Z` tag is
  pushed.
- Unit test coverage is reported to Codecov from CI.

### Changed

- Joining a team accepts an invite code written with spaces or hyphens, such as `abc-234`, so a pasted code no longer
  needs editing first.

### Fixed

- Creating or joining a team now locks the user row and re-checks the role inside the transaction, so a user made a
  judge at the same moment can no longer end up on a team.

## [0.1.0] - 2026-11-09

First release.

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
[0.2.0]: https://github.com/nodirbek2209/HackHub/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/nodirbek2209/HackHub/releases/tag/v0.1.0
