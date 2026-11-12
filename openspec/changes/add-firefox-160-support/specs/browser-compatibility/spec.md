# Spec Delta

## Purpose

Ensures the TubeStack extension loads and operates in both Chrome and Firefox 160 from a single Manifest V3 package, using extension APIs that behave consistently across both browsers.

## ADDED Requirements

### Requirement: Single cross-browser manifest

The extension SHALL ship one Manifest V3 manifest that declares a background context supported by both Chrome and Firefox 160.

#### Scenario: Chrome loads the manifest
- **WHEN** the extension is loaded in Chrome 121 or newer
- **THEN** Chrome starts the background service worker declared by `background.service_worker` and ignores the Firefox-specific `background.scripts` entry

#### Scenario: Firefox 160 loads the manifest
- **WHEN** the extension is loaded temporarily in Firefox 160
- **THEN** Firefox starts the module background event page declared by `background.scripts` with `background.type` set to `module`

#### Scenario: Manifest declares Firefox minimum version
- **WHEN** the manifest is inspected by Firefox
- **THEN** `browser_specific_settings.gecko.strict_min_version` requires at least Firefox 160

### Requirement: Awaited storage access in the background

Background code SHALL read and write extension storage through an API that resolves a value when awaited in both Chrome and Firefox.

#### Scenario: Background reads storage
- **WHEN** background code awaits a local or sync storage read
- **THEN** it receives the stored values in both Chrome and Firefox instead of a callback-style `undefined`

#### Scenario: Background writes storage
- **WHEN** background code awaits a local storage write
- **THEN** the write completes in both Chrome and Firefox before dependent logic continues

#### Scenario: Stored data format is unchanged
- **WHEN** the extension upgrades from a Chrome-only build to the cross-browser build
- **THEN** existing stored groups, feeds, and settings remain readable without migration

### Requirement: Awaited tab queries in the popup

Popup code SHALL query browser tabs through an API that resolves results when awaited in both Chrome and Firefox.

#### Scenario: Popup finds the active YouTube tab
- **WHEN** the popup opens while a YouTube tab is active and YouTube host permission is granted
- **THEN** the awaited tab query resolves the matching tab in both Chrome and Firefox

#### Scenario: Tab query permission is unavailable
- **WHEN** the popup queries tabs without granted YouTube host permission
- **THEN** the query resolves without throwing and the popup continues to render

### Requirement: Content-script messaging remains cross-browser

Content scripts SHALL continue to use callback-based runtime messaging that works in both browsers.

#### Scenario: Content script sends a message
- **WHEN** a content script sends a runtime message and supplies a response callback
- **THEN** the callback receives the background response in both Chrome and Firefox

#### Scenario: Content script observes storage changes
- **WHEN** extension storage changes while a YouTube page is open
- **THEN** the content script's storage change listener runs in both Chrome and Firefox
