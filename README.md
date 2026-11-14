<div align="center">
  <img src="assets/icons/icon128.png" alt="TubeStack Icon" />
  <h1>TubeStack</h1>
</div>

## Features

TubeStack transforms your YouTube experience by allowing you to organize your subscriptions into manageable, custom groups.

### 1. Seamless YouTube Sidebar Integration
TubeStack is beautifully integrated right into your YouTube sidebar. You can easily view and access your customized subscription groups natively without interrupting your flow.

<p align="center">
  <img src="assets/screenshots/youtube_home_guide_menu_groups_display.png" alt="YouTube Home Guide Menu Groups Display" />
</p>

### 2. Dedicated Group Feeds
Clicking on a group instantly brings up a dedicated feed containing all the latest videos specifically from the channels within that group.

<p align="center">
  <img src="assets/screenshots/Group_feed.png" alt="Group Feed" />
</p>

### 3. Customizable Settings Dashboard
Take full control over the extension's behavior through the comprehensive and intuitive settings dashboard. Customize aspects such as:
- **Sidebar Position:** Choose exactly where the TubeStack groups appear within the YouTube sidebar menu.
- **Feed Customization:** Adjust the number of videos loaded per feed to fit your viewing preferences.

<p align="center">
  <img src="assets/screenshots/dashboard_settings.png" alt="Dashboard Settings" />
</p>

### 4. Import & Export Flexibility
Easily backup your categorized groups and channels, or import your backups across different devices to sync your personalized setup.

<p align="center">
  <img src="assets/screenshots/dashboard_importexport.png" alt="Dashboard Import/Export" />
</p>

### 5. Advanced Group Management
Create, edit, and organize multiple groups directly from the dashboard to curate your viewing habits exactly how you want. Add a personal note to any group to remember what it curates, and the note appears in the group's feed header.

<p align="center">
  <img src="assets/screenshots/dashboard_groups.png" alt="Dashboard Groups" />
</p>

### 6. Channel Organization
Assign specific YouTube channels to your distinct groups with a few simple clicks inside the dashboard interface.

<p align="center">
  <img src="assets/screenshots/dashboard_channels.png" alt="Dashboard Channels" />
</p>

To populate your channel list from your existing subscriptions, open `https://www.youtube.com/feed/channels`, open the TubeStack Dashboard, go to **Channels**, and click **Refresh Details**. TubeStack imports the subscription channels currently rendered on the page, including their names, avatars, and descriptions, then refreshes their details. YouTube lazy-loads long subscription lists, so scroll down to load more channels before clicking **Refresh Details** again. Use the **Add to Group** control on each channel row to assign an imported channel to your groups without leaving the Dashboard.

## Setup and Installation

TubeStack requires **Chrome 121 or newer** or **Firefox 160 or newer**.

### Firefox: install the signed XPI

Firefox builds are distributed as a signed, unlisted XPI. The add-on declares the permanent ID `tubestack@tubestack.dev`, so Firefox treats every install as the same add-on and keeps its stored groups, channel assignments, notes, and settings across restarts.

1. Obtain the signed `.xpi` for the version you want. It is the file in `web-ext-artifacts/` after signing (see [Signing the Firefox XPI](#signing-the-firefox-xpi)), or the file your distributor provides.
2. In Firefox, open `about:addons`.
3. Click the gear icon and choose **Install Add-on From File…**.
4. Select the `.xpi` file and confirm the install.
5. TubeStack appears in the add-on list as a normal, permanently installed extension.

Do not use `about:debugging` or a release ZIP for a permanent Firefox install. Those load a temporary add-on that Firefox removes when it restarts.

#### Updating

Unlisted add-ons do not update automatically. There is no `update_url`, so Firefox never checks for a new version. For each new TubeStack version, sign the new build and install the new signed `.xpi` from file the same way. Because the add-on ID stays `tubestack@tubestack.dev`, Firefox replaces the old version in place and keeps your data.

#### Migrating from the temporary add-on

Firefox deletes a temporary add-on's storage when it unloads, so export your data before switching:

1. In the temporary TubeStack add-on, open the TubeStack dashboard.
2. Use **Export Backup** to download a JSON backup of your groups and channels.
3. Install the signed `.xpi` as described above.
4. Open the dashboard in the installed add-on, use **Import Backup**, and select the JSON file.

Settings that are not part of the backup can be re-applied in the dashboard.

### Chrome: quick install (loading the ZIP)

The release ZIP contains `manifest.json`, `LICENSE`, `dist/`, and `assets/icons/`.

1. Download the latest compiled `.zip` file from the repository releases.
2. Extract the contents of the ZIP file to a folder on your computer.
3. Open `chrome://extensions/` (or your Chromium browser's extensions page).
4. Enable **Developer mode** (usually found in the top right corner).
5. Click **Load unpacked** and select the extracted folder.
6. TubeStack is now installed and ready to be set up!

The release ZIP is not a signed Firefox install. For Firefox, use the signed XPI flow above.

### Build from source

If you wish to build the extension yourself from its source files, ensure you have [Node.js](https://nodejs.org/) and `npm` installed.

1. Clone or download this project's source code to your local machine.
2. Open a terminal and navigate to the root directory of the project:
   ```bash
   cd TubeStack
   ```
3. Install the necessary build dependencies using npm:
   ```bash
   npm install
   ```
4. Build the application for production:
   ```bash
   npm run build
   ```
   *This command generates one cross-browser `dist` directory containing `content-bundle.js`, `content-bundle.css`, `background.js`, `popup.html`, `popup.js`, and the copied `assets/` folder. The same build loads in Chrome 121+ and Firefox 160+.*
5. Open your browser and navigate to the extensions page (e.g., `chrome://extensions/`).
6. Enable **Developer mode**.
7. Click **Load unpacked** and select the project root directory (the folder containing `manifest.json` and `dist/`).

For a permanent Firefox install, sign the build and install the resulting XPI as described below. Firefox runs Manifest V3 background code as an event page declared by `background.scripts`, so the shared build works there without a separate package.

### Signing the Firefox XPI

Signing uploads the staged package to addons.mozilla.org (AMO) on the unlisted channel and downloads a signed XPI. You need a free AMO developer account and API credentials from <https://addons.mozilla.org/developers/addon/api/key/>.

1. Install dependencies:
   ```bash
   npm install
   ```
2. Put the AMO API issuer and secret in environment variables. Keep them out of tracked files.

   PowerShell:
   ```powershell
   $env:WEB_EXT_API_KEY = "<issuer>"
   $env:WEB_EXT_API_SECRET = "<secret>"
   ```

   Bash:
   ```bash
   export WEB_EXT_API_KEY="<issuer>"
   export WEB_EXT_API_SECRET="<secret>"
   ```
3. Bump the version identically in `package.json` and `manifest.json`. It must be higher than the last signed version.
4. Sign and package:
   ```bash
   npm run firefox:sign
   ```

The command rebuilds the extension, stages the Firefox package, runs `web-ext sign --channel=unlisted`, and writes the signed `.xpi` to `web-ext-artifacts/`; AMO chooses the exact filename. Both `.firefox-package/` and `web-ext-artifacts/` are ignored by git; never commit credentials or signed artifacts.

Related commands:

- `npm run firefox:package` builds and stages only the runtime files in `.firefox-package/`: `manifest.json`, `LICENSE`, `dist/`, and `assets/icons/`. Repository-only screenshots are excluded.
- `npm run firefox:lint` packages and validates the result. It should report 0 errors; warnings, including one about the Chrome-only `background.service_worker` key, may remain.

#### If AMO requests source code

The build is unminified (`minify: false` in `vite.config.js`), so AMO can usually review the bundle directly. If a reviewer requests human-readable source, attach an archive of the repository (or at least `src/`, `scripts/`, `manifest.json`, `package.json`, `package-lock.json`, and `vite.config.js`) and note that `npm install && npm run build` reproduces `dist/`. To attach it during signing, pass `--upload-source-code <archive>` to `web-ext sign`.

### Development: temporary add-on in Firefox

For local development only, you can load the unpacked extension temporarily:

1. Run `npm run build`.
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on…** and select the `manifest.json` file in the project root.
4. TubeStack loads immediately.

Firefox removes temporary add-ons and their storage when the browser restarts, so repeat these steps after each restart. This path is for development, not for installing TubeStack for normal use.

#### Code quality

The project uses [Biome](https://biomejs.dev/) for formatting and linting. Run these commands from the project root:

- `npm run lint` — check JavaScript, JSX, and JSON for lint diagnostics.
- `npm run format` — rewrite in-scope files with the configured formatting.
- `npm run format:check` — verify formatting without writing changes.
- `npm run verify` — check formatting and linting in a single pass.

`npm run verify` should pass before committing.

