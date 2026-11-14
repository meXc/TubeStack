# Spec Delta

## Purpose

Defines a permanent Firefox identity, packaging, and signing path so TubeStack installs from a signed file, survives browser restarts, and keeps its stored data, along with the documentation users need to install, update, and migrate.

## ADDED Requirements

### Requirement: Permanent Firefox add-on identity

The extension SHALL declare a stable add-on ID and a data-collection declaration in its manifest so Firefox treats it as one permanent add-on.

#### Scenario: Manifest declares a permanent identity
- **WHEN** the packaged Firefox extension's `manifest.json` is inspected
- **THEN** `browser_specific_settings.gecko.id` contains a single stable add-on ID and `browser_specific_settings.gecko.data_collection_permissions.required` is present

#### Scenario: Identity is stable across installs
- **WHEN** the signed extension is installed and Firefox is restarted
- **THEN** Firefox recognizes the extension under the same add-on ID rather than assigning a new one

#### Scenario: Data collection is declared honestly
- **WHEN** the manifest's data-collection declaration is read
- **THEN** it states that no user data is collected or transmitted off the device

### Requirement: Signed unlisted Firefox package

The project SHALL produce a signed XPI for unlisted self-distribution that contains only the files the extension needs to run.

#### Scenario: Package contains only runtime files
- **WHEN** the Firefox package is built
- **THEN** it contains `manifest.json`, `LICENSE`, the built `dist/` output, and the icon assets referenced by the manifest, and excludes repository-only assets such as screenshots and source files

#### Scenario: Signing produces an installable XPI
- **WHEN** a developer runs the sign command with valid AMO unlisted credentials
- **THEN** a signed `.xpi` file is produced

#### Scenario: Signing credentials are not committed
- **WHEN** the repository is inspected after signing
- **THEN** no AMO credentials or signed artifacts are tracked by version control

#### Scenario: Package passes add-on validation
- **WHEN** the package is validated with the Firefox add-on linter
- **THEN** it reports no errors that would block signing

### Requirement: Permanent install with persistent data

A signed XPI SHALL install permanently and SHALL retain the extension's stored data across browser restarts.

#### Scenario: Install from file
- **WHEN** a user installs the signed `.xpi` from file in Firefox's add-on manager
- **THEN** the extension is installed, remains enabled after Firefox restarts, and is no longer a temporary add-on

#### Scenario: Stored data survives a restart
- **WHEN** a user creates groups, assigns channels, adds notes, and changes settings, then restarts Firefox
- **THEN** all of that data is still present after the restart

### Requirement: Documented install, update, and migration

The project documentation SHALL explain how to install the signed add-on permanently, how updates work for an unlisted add-on, and how existing temporary-add-on users move their data.

#### Scenario: Permanent install is documented
- **WHEN** a user reads the Firefox installation documentation
- **THEN** it directs them to install the signed `.xpi` from file in the add-on manager

#### Scenario: Update model is documented
- **WHEN** a user reads the Firefox update notes
- **THEN** the documentation states that unlisted add-ons do not update automatically and that each new version must be signed and installed from file

#### Scenario: Migration from the temporary add-on is documented
- **WHEN** an existing temporary-add-on user reads the migration notes
- **THEN** they are instructed to export their groups before switching and import them after installing the signed add-on
