# Thematic — Chrome Extension

Save and manage your favorite Chrome themes from a handy toolbar popup.

[https://chromewebstore.google.com/detail/thematic/fnplmaliioehdjobgiljdkpbeadeihma](https://chromewebstore.google.com/detail/thematic/fnplmaliioehdjobgiljdkpbeadeihma)

## Features

- **See your active theme** at a glance in the popup
- **One-click save** — star your current theme to favorites instantly
- **Smart status badges** — shows if a favorited theme is Installed, Active, or not yet installed
- **Apply installed themes** directly from the popup (no store visit needed)
- **Open uninstalled themes** in the Chrome Web Store with one click
- **Favorites sync** across your Chrome devices via `chrome.storage.sync`

## Installation (Developer Mode)

1. Open Chrome and go to `chrome://extensions`
2. Enable **Developer mode** (toggle in the top right)
3. Click **Load unpacked**
4. Select the `theme-favorites` folder
5. The ◈ icon will appear in your toolbar

## How to Use

1. **Install any theme** from the Chrome Web Store as usual
2. Click the **◈ toolbar icon** to open the popup
3. Your active theme appears at the top — click **★** to save it to favorites
4. Repeat for any themes you want to collect
5. Later, use the favorites list to:
   - Click **▶** to apply an already-installed theme
   - Click **↗** to open an uninstalled theme in the Web Store
   - Click **✕** to remove a theme from your favorites

## Permissions Used

| Permission | Why |
|---|---|
| `management` | Read installed extensions/themes and enable them |
| `storage` | Save your favorites list (synced across devices) |

## Notes

- The default Chrome theme (no extension) cannot be saved to favorites
- `chrome.management.setEnabled()` may show a confirmation prompt in some Chrome versions — this is normal Chrome security behavior
- Favorites are stored in `chrome.storage.sync` — they'll follow you across signed-in Chrome profiles
