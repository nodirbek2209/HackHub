# Changelog

All notable changes to HackHub are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.1] - 2026-11-30

### Added

- Pull request template now has sections for change type, test steps, screenshots and deployment notes.
- CI uploads unit test coverage to Codecov.
- This changelog.

### Fixed

- Creating or joining a team locks the user row, so concurrent requests can no longer put one user in two teams.

## [0.1.0] - 2026-11-09

### Added

- Initial release: registration and profiles, events, teams with invite codes, project submissions, weighted
  judging by criteria and a published ranking.

[Unreleased]: https://github.com/ollayorbek0833/HackHub/compare/v0.1.1...HEAD
[0.1.1]: https://github.com/ollayorbek0833/HackHub/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/ollayorbek0833/HackHub/releases/tag/v0.1.0
