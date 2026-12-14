// ===== background.js =====
importScripts("background/ad-blocker.js");

const ALARM_NAME = "enfocador3000_pomodoroTick";

function siteScriptId(host) {
    const encodedHost = host.split("").map(function (character) {
        return character.charCodeAt(0).toString(16);
    }).join("_");
    return `enfocador-site-${encodedHost}`;
}

function iniciarFase(phase) {
    chrome.storage.sync.get(
        { pomodoro: { studyMinutes: 25, breakMinutes: 5 } },
        function (data) {
            const p = data.pomodoro;
            const minutos = phase === "study" ? p.studyMinutes : p.breakMinutes;
            const endTimestamp = Date.now() + minutos * 60000;

            chrome.storage.sync.set({
                pomodoro: {
                    ...p,
                    active: true,
                    phase: phase,
                    endTimestamp: endTimestamp
                }
            });

            chrome.alarms.create(ALARM_NAME, { delayInMinutes: minutos });

            chrome.notifications.create({
                type: "basic",
                iconUrl: "icons/icon128.png",
                title: phase === "study" ? "🎯 Modo estudio activado" : "☕ Descanso",
                message:
                    phase === "study"
                        ? `Las páginas quedarán bloqueadas por ${minutos} min.`
                        : `Disfruta tu descanso: ${minutos} min.`
            });

            actualizarBadge(phase);
        }
    );
}

function detenerPomodoro() {
    chrome.alarms.clear(ALARM_NAME);
    chrome.storage.sync.get({ pomodoro: {} }, function (data) {
        chrome.storage.sync.set({
            pomodoro: {
                ...data.pomodoro,
                active: false,
                endTimestamp: null
            }
        });
    });
    chrome.action.setBadgeText({ text: "" });
}

function actualizarBadge(phase) {
    chrome.action.setBadgeText({ text: phase === "study" ? "📚" : "☕" });
    chrome.action.setBadgeBackgroundColor({
        color: phase === "study" ? "#e74c3c" : "#2ecc71"
    });
}

// Cuando el temporizador termina, cambia de fase automáticamente
chrome.alarms.onAlarm.addListener(function (alarm) {
    if (alarm.name !== ALARM_NAME) return;

    chrome.storage.sync.get({ pomodoro: {} }, function (data) {
        const siguienteFase = data.pomodoro.phase === "study" ? "break" : "study";
        iniciarFase(siguienteFase);
    });
});

chrome.storage.onChanged.addListener(function (changes, area) {
    if (area === "sync" &&
        (changes.adBlocker || changes.pomodoro || changes.extensionEnabled)) {
        enfocadorSincronizarBloqueoAnuncios();
    }
});

chrome.runtime.onInstalled.addListener(enfocadorSincronizarBloqueoAnuncios);

// Mensajes desde el popup
chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
    if (msg.action === "iniciarPomodoro") {
        iniciarFase("study");
        sendResponse({ ok: true });
    }
    if (msg.action === "detenerPomodoro") {
        detenerPomodoro();
        sendResponse({ ok: true });
    }

    if (msg.action === "registerSite" && typeof msg.host === "string") {
        const host = msg.host.toLowerCase();
        if (!/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/.test(host)) {
            sendResponse({ ok: false, error: "El dominio no es válido." });
            return false;
        }

        const id = siteScriptId(host);
        chrome.scripting.getRegisteredContentScripts({ ids: [id] }, function (registered) {
            const register = function () {
                chrome.scripting.registerContentScripts(
                    [{
                        id,
                        matches: [`*://${host}/*`],
                        js: ["content/presets.js", "content/common.js", "content/engine.js"],
                        runAt: "document_start",
                        persistAcrossSessions: true
                    }],
                    function () {
                        if (chrome.runtime.lastError) {
                            sendResponse({ ok: false, error: chrome.runtime.lastError.message });
                            return;
                        }
                        sendResponse({ ok: true });
                    }
                );
            };

            if (registered.length) {
                chrome.scripting.unregisterContentScripts({ ids: [id] }, function () {
                    if (chrome.runtime.lastError) {
                        sendResponse({ ok: false, error: chrome.runtime.lastError.message });
                        return;
                    }
                    register();
                });
            } else {
                register();
            }
        });
        return true;
    }

    if (msg.action === "unregisterSite" && typeof msg.host === "string") {
        const host = msg.host.toLowerCase();
        if (!/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/.test(host)) {
            sendResponse({ ok: false, error: "El dominio no es válido." });
            return false;
        }
        const id = siteScriptId(host);
        chrome.scripting.getRegisteredContentScripts({ ids: [id] }, function (registered) {
            if (!registered.length) {
                sendResponse({ ok: true });
                return;
            }
            chrome.scripting.unregisterContentScripts({ ids: [id] }, function () {
                if (chrome.runtime.lastError) {
                    sendResponse({ ok: false, error: chrome.runtime.lastError.message });
                    return;
                }
                sendResponse({ ok: true });
            });
        });
        return true;
    }

    return true; // permite respuesta asíncrona
});

// Si Chrome se reinicia con un Pomodoro activo, restaura el badge
chrome.runtime.onStartup.addListener(function () {
    enfocadorSincronizarBloqueoAnuncios();
    chrome.storage.sync.get({ pomodoro: { active: false, phase: "study" } }, function (data) {
        if (data.pomodoro.active) {
            actualizarBadge(data.pomodoro.phase);
        }
    });
});
