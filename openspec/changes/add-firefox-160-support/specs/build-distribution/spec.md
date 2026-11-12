# Spec Delta

## Purpose

Defines a cross-platform build that produces a single installable package for Chrome and Firefox 160, together with documentation for loading that package locally in Firefox.

## ADDED Requirements

### Requirement: Cross-platform build

The project SHALL build from a clean checkout on Windows, Linux, and macOS using the same commands.

#### Scenario: Build runs on Windows
- **WHEN** a developer runs the production build command on Windows
- **THEN** the build completes without Unix-only shell syntax such as environment variable prefixes, `cp`, or `/dev/null` redirection

#### Scenario: Build runs on Linux or macOS
- **WHEN** a developer runs the production build command on Linux or macOS
- **THEN** the build completes with the same output as on Windows

### Requirement: Single cross-browser package

The build SHALL produce one `dist/` directory and one release ZIP containing a manifest that loads in either Chrome or Firefox 160.

#### Scenario: Package loads in Chrome
- **WHEN** the packaged `dist/` directory is loaded as an unpacked extension in Chrome 121 or newer
- **THEN** the extension starts and its background logic runs

#### Scenario: Package loads in Firefox 160
- **WHEN** the packaged `dist/` directory is loaded as a temporary add-on in Firefox 160
- **THEN** the extension starts and its background logic runs

#### Scenario: Package contains required assets
- **WHEN** the release ZIP is produced
- **THEN** it includes `manifest.json`, `LICENSE`, the built `dist/` output, and the icon assets referenced by the manifest

### Requirement: Firefox local installation is documented

The project documentation SHALL explain how to build and load the extension temporarily in Firefox 160.

#### Scenario: Developer follows Firefox instructions
- **WHEN** a developer reads the README and follows the Firefox steps
- **THEN** the steps direct them to `about:debugging` and loading the built `manifest.json` as a temporary add-on

#### Scenario: Temporary add-on removal is explained
- **WHEN** a developer reads the Firefox installation notes
- **THEN** the documentation states that temporary add-ons are removed when Firefox restarts and must be reloaded

### Requirement: Chrome support is preserved

The change SHALL NOT regress existing Chrome behavior or require separate Chrome packaging.

#### Scenario: Chrome release workflow
- **WHEN** the release workflow runs after the change
- **THEN** it verifies the cross-browser manifest and publishes the single package without producing a Chrome-only variant

#### Scenario: Existing Chrome users upgrade
- **WHEN** an existing Chrome user replaces the previous build with the cross-browser build
- **THEN** previously stored data and existing extension behavior continue to work
