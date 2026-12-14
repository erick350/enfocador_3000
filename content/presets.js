const ENFOCADOR_PRESETS = [
    {
        domain: "youtube.com",
        name: "YouTube",
        legacyKey: "hideShorts",
        legacyDefault: true,
        filters: [{
            id: "shorts",
            name: "YouTube Shorts",
            selector: 'a[href^="/shorts/"], ytd-reel-shelf-renderer, [title="Shorts"]'
        }]
    },
    {
        domain: "instagram.com",
        name: "Instagram",
        legacyKey: "hideReels",
        legacyDefault: true,
        filters: [{
            id: "reels",
            name: "Reels",
            selector: 'a[href^="/reels/"], a[href^="/reel/"]'
        }]
    },
    {
        domain: "facebook.com",
        name: "Facebook",
        legacyKey: "hideFReels",
        legacyDefault: true,
        filters: [{
            id: "reels",
            name: "Reels",
            selector: 'a[href^="/reels/"], a[href^="/reel/"]'
        }]
    }
];

function enfocadorPresetParaHost(host) {
    return ENFOCADOR_PRESETS.find(function (preset) {
        return host === preset.domain || host.endsWith(`.${preset.domain}`);
    });
}

function enfocadorCrearReglasPredeterminadas(preset, enabled) {
    return preset.filters.map(function (filter) {
        return {
            ...filter,
            enabled,
            when: "always"
        };
    });
}
