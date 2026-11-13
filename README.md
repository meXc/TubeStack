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

### Option 1: Quick Install (Loading the ZIP)

TubeStack requires **Chrome 121 or newer** or **Firefox 160 or newer**. The release ZIP contains `manifest.json`, `LICENSE`, `dist/`, and `assets/icons/`; the same extracted folder works in both browsers.

1. Download the latest compiled `.zip` file from the repository releases.
2. Extract the contents of the ZIP file to a folder on your computer.
3. Open your browser and navigate to the extensions page (e.g., `chrome://extensions/` for Chrome/Brave).
4. Enable **Developer mode** (usually found in the top right corner).
5. Click **Load unpacked** and select the extracted folder.
6. TubeStack is now installed and ready to be set up!

For Firefox, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…**, and select the `manifest.json` file in the extracted folder. Temporary add-ons are removed when Firefox restarts, so repeat this step after each restart.

### Option 2: Clean Install from Source 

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

#### Loading in Firefox 160+

Firefox runs Manifest V3 background code as an event page declared by `background.scripts`, so the same build works there without a separate package.

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…**.
3. Select the `manifest.json` file in the project root (or in the root of the extracted release ZIP).
4. TubeStack loads immediately.

Firefox removes temporary add-ons when the browser restarts, so repeat these steps after each restart.

#### Code quality

The project uses [Biome](https://biomejs.dev/) for formatting and linting. Run these commands from the project root:

- `npm run lint` — check JavaScript, JSX, and JSON for lint diagnostics.
- `npm run format` — rewrite in-scope files with the configured formatting.
- `npm run format:check` — verify formatting without writing changes.
- `npm run verify` — check formatting and linting in a single pass.

`npm run verify` should pass before committing.

