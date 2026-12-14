const ENFOCADOR_HIDDEN_ATTRIBUTE = "data-enfocador-hidden";
let enfocadorSiteRules = {};
let enfocadorExtensionEnabled = true;
let enfocadorPomodoro = { active: false, phase: "study", endTimestamp: null };
let enfocadorHiddenElements = new Map();
let enfocadorContentObserver;

function enfocadorObtenerSitioActual() {
    const host = window.location.hostname.toLowerCase();
    const sites = Object.values(enfocadorSiteRules);
    return sites.find(function (site) {
        return host === site.domain || host.endsWith(`.${site.domain}`);
    }) || null;
}

function enfocadorEsBloqueoActivo() {
    return enfocadorExtensionEnabled && enfocadorPomodoro.active &&
        enfocadorPomodoro.phase === "study";
}

function enfocadorActualizarPagina() {
    const site = enfocadorObtenerSitioActual();
    const studyActive = enfocadorEsBloqueoActivo();
    const shouldBlockSite = Boolean(site && site.blockDuringStudy && studyActive);

    if (shouldBlockSite) {
        enfocadorMostrarBloqueo(
            enfocadorFormatearTiempo((enfocadorPomodoro.endTimestamp || Date.now()) - Date.now())
        );
    } else {
        enfocadorQuitarBloqueo();
    }

    const activeRules = site && enfocadorExtensionEnabled
        ? (site.filters || []).filter(function (rule) {
            return rule.enabled && (rule.when === "always" || (rule.when === "study" && studyActive));
        })
        : [];
    const matched = new Set();

    activeRules.forEach(function (rule) {
        try {
            document.querySelectorAll(rule.selector).forEach(function (element) {
                matched.add(element);
                enfocadorOcultarElemento(element);
            });
        } catch (error) {
            console.error(`Enfocador 3000: selector inválido para "${rule.name}".`, error);
        }
    });

    enfocadorHiddenElements.forEach(function (original, element) {
        if (!element.isConnected || !matched.has(element)) {
            enfocadorRestaurarElemento(element, original);
            enfocadorHiddenElements.delete(element);
        }
    });
}

function enfocadorOcultarElemento(element) {
    if (enfocadorHiddenElements.has(element)) return;
    enfocadorHiddenElements.set(element, {
        display: element.style.getPropertyValue("display"),
        priority: element.style.getPropertyPriority("display")
    });
    element.setAttribute(ENFOCADOR_HIDDEN_ATTRIBUTE, "");
    element.style.setProperty("display", "none", "important");
}

function enfocadorRestaurarElemento(element, original) {
    element.removeAttribute(ENFOCADOR_HIDDEN_ATTRIBUTE);
    if (original.display) {
        element.style.setProperty("display", original.display, original.priority);
    } else {
        element.style.removeProperty("display");
    }
}

function enfocadorCargarConfiguracion() {
    chrome.storage.sync.get(
        {
            extensionEnabled: true,
            siteRules: {},
            hideShorts: true,
            hideReels: true,
            hideFReels: true,
            pomodoro: { active: false, phase: "study", endTimestamp: null }
        },
        function (data) {
            enfocadorExtensionEnabled = data.extensionEnabled;
            enfocadorSiteRules = data.siteRules || {};
            enfocadorPomodoro = data.pomodoro || { active: false, phase: "study" };

            const preset = enfocadorPresetParaHost(window.location.hostname.toLowerCase());
            if (preset && !enfocadorSiteRules[preset.domain]) {
                enfocadorSiteRules[preset.domain] = {
                    domain: preset.domain,
                    blockDuringStudy: true,
                    filters: enfocadorCrearReglasPredeterminadas(preset, data[preset.legacyKey] !== false)
                };
            }
            enfocadorActualizarPagina();
        }
    );
}

enfocadorCargarConfiguracion();

chrome.storage.onChanged.addListener(function (changes, area) {
    if (area !== "sync") return;
    if (changes.extensionEnabled) enfocadorExtensionEnabled = changes.extensionEnabled.newValue;
    if (changes.siteRules) enfocadorSiteRules = changes.siteRules.newValue || {};
    if (changes.pomodoro) enfocadorPomodoro = changes.pomodoro.newValue || {};
    enfocadorActualizarPagina();
});

enfocadorContentObserver = new MutationObserver(function () {
    requestAnimationFrame(enfocadorActualizarPagina);
});

function enfocadorIniciarObserver() {
    if (!document.body) {
        document.addEventListener("DOMContentLoaded", enfocadorIniciarObserver, { once: true });
        return;
    }
    enfocadorContentObserver.observe(document.body, { childList: true, subtree: true });
}

enfocadorIniciarObserver();
document.addEventListener("DOMContentLoaded", enfocadorActualizarPagina, { once: true });
setInterval(function () {
    if (!enfocadorEsBloqueoActivo()) return;
    const timer = document.getElementById("enfocador3000-timer");
    if (timer) {
        timer.textContent = enfocadorFormatearTiempo(
            (enfocadorPomodoro.endTimestamp || Date.now()) - Date.now()
        );
    }
}, 1000);
