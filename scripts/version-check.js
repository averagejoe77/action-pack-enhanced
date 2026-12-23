const MODULE_ID = "action-pack-enhanced";
// Dedicated update-check endpoint that returns only the latest version number,
// avoiding the GitHub API rate limits a raw.githubusercontent.com manifest fetch
// would eventually hit.
const VERSION_CHECK_URL = "https://www.dungeonsandderps.com/foundry-modules/update-check.php?module=action-pack-enhanced";
const FETCH_TIMEOUT_MS = 5000;
const CHANGELOG_URL = "https://github.com/averagejoe77/action-pack-enhanced/blob/main/CHANGELOG.md";

class VersionCheck {
    constructor() {
        this.installedVersion = null;
        this.latestVersion = null;
        this.hasUpdate = false;
        this.checked = false;
    }

    /**
     * Fetches the latest published version and compares against the installed
     * version. Only does real work once per session. Never throws - any failure
     * (offline, endpoint unreachable, unexpected format) just leaves hasUpdate
     * false so the badge quietly shows nothing new rather than breaking the tray.
     */
    async check() {
        if (this.checked) return;
        this.checked = true;

        const module = game.modules.get(MODULE_ID);
        this.installedVersion = module?.version ?? null;
        if (!this.installedVersion) return;

        try {
            const versionRes = await fetch(VERSION_CHECK_URL, { cache: "no-store", signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
            if (!versionRes.ok) return;
            const versionData = await versionRes.json();
            this.latestVersion = versionData.version ?? null;
            if (!this.latestVersion) return;

            this.hasUpdate = foundry.utils.isNewerVersion(this.latestVersion, this.installedVersion);
        } catch (e) {
            console.warn(`${MODULE_ID} | version check failed`, e);
        }
    }

    /**
     * Whispers the GMs about a new version, once for each version in a world. Never throws.
     */
    async announce() {
        // The announced version is a world setting, which an assistant GM may not be allowed to change
        if (!this.hasUpdate || !game.user.can("SETTINGS_MODIFY")) return;
        if (game.settings.get(MODULE_ID, "announced-version") === this.latestVersion) return;

        const text = (key, data) => foundry.utils.escapeHTML(game.i18n.format(`${MODULE_ID}.version.${key}`, data));
        try {
            // Saved first, so that another GM loading the world does not announce it as well
            await game.settings.set(MODULE_ID, "announced-version", this.latestVersion);
            await ChatMessage.implementation.create({
                speaker: { alias: game.modules.get(MODULE_ID).title },
                whisper: game.users.filter(u => u.isGM).map(u => u.id),
                content: `
                    <div class="ape-update-card">
                        <h3>${text("update-title")}</h3>
                        <p class="ape-update-versions">
                            <span>v${foundry.utils.escapeHTML(this.installedVersion)}</span>
                            <i class="fas fa-arrow-right" inert></i>
                            <strong>v${foundry.utils.escapeHTML(this.latestVersion)}</strong>
                        </p>
                        <p>${text("update-hint")}</p>
                        <a class="ape-update-link" href="${CHANGELOG_URL}" target="_blank" rel="noopener">${text("whats-new")}</a>
                    </div>`
            });
        } catch (e) {
            console.warn(`${MODULE_ID} | could not announce the new version`, e);
        }
    }
}

export const versionCheck = new VersionCheck();
