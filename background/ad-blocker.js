const ENFOCADOR_AD_RULES = [
    "doubleclick.net",
    "googlesyndication.com",
    "googleadservices.com",
    "adservice.google.com",
    "googletagservices.com",
    "amazon-adsystem.com",
    "adnxs.com",
    "adsrvr.org",
    "taboola.com",
    "outbrain.com",
    "criteo.com",
    "rubiconproject.com",
    "pubmatic.com",
    "openx.net",
    "adform.net",
    "smartadserver.com",
    "casalemedia.com"
].map(function (domain, index) {
    return {
        id: 1000 + index,
        priority: 1,
        action: { type: "block" },
        condition: {
            urlFilter: `||${domain}^`,
            resourceTypes: ["script", "image", "xmlhttprequest", "sub_frame", "media", "other", "ping"]
        }
    };
});

function enfocadorSincronizarBloqueoAnuncios() {
    chrome.storage.sync.get({
        extensionEnabled: true,
        adBlocker: { enabled: true, when: "always" },
        pomodoro: { active: false, phase: "study" }
    }, function (data) {
        const adBlocker = data.adBlocker || {};
        const studyActive = data.pomodoro &&
            data.pomodoro.active &&
            data.pomodoro.phase === "study";
        const shouldBlock = data.extensionEnabled !== false &&
            adBlocker.enabled !== false &&
            (adBlocker.when !== "study" || studyActive);

        chrome.declarativeNetRequest.updateDynamicRules({
            removeRuleIds: ENFOCADOR_AD_RULES.map(function (rule) {
                return rule.id;
            }),
            addRules: shouldBlock ? ENFOCADOR_AD_RULES : []
        }, function () {
            if (chrome.runtime.lastError) {
                console.error(
                    "Enfocador 3000: no se pudieron actualizar las reglas para anuncios.",
                    chrome.runtime.lastError.message
                );
            }
        });
    });
}
