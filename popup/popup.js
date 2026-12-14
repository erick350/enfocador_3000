const masterToggle = document.getElementById("masterToggle");
const masterEstado = document.getElementById("masterEstado");
const adBlockerToggle = document.getElementById("adBlockerToggle");
const adBlockerWhen = document.getElementById("adBlockerWhen");
const studyMinutesInput = document.getElementById("studyMinutes");
const breakMinutesInput = document.getElementById("breakMinutes");
const pomodoroEstado = document.getElementById("pomodoroEstado");
const btnIniciar = document.getElementById("btnIniciar");
const btnDetener = document.getElementById("btnDetener");
const addSiteForm = document.getElementById("addSiteForm");
const siteUrlInput = document.getElementById("siteUrl");
const siteList = document.getElementById("siteList");
const siteMessage = document.getElementById("siteMessage");

let siteRules = {};
let relojInterval = null;
let filterSequence = 0;

function mostrarMensaje(text, isError) {
    siteMessage.textContent = text;
    siteMessage.classList.toggle("error", Boolean(isError));
}

function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

function defaultSiteRules(data) {
    const configured = { ...(data.siteRules || {}) };
    ENFOCADOR_PRESETS.forEach(function (preset) {
        if (!configured[preset.domain]) {
            configured[preset.domain] = {
                domain: preset.domain,
                name: preset.name,
                blockDuringStudy: true,
                filters: enfocadorCrearReglasPredeterminadas(
                    preset,
                    data[preset.legacyKey] !== false
                )
            };
        }
    });
    return configured;
}

function loadConfiguration() {
    chrome.storage.sync.get({
        extensionEnabled: true,
        siteRules: {},
        hideShorts: true,
        hideReels: true,
        hideFReels: true,
        adBlocker: { enabled: true, when: "always" },
        pomodoro: {
            active: false,
            phase: "study",
            studyMinutes: 25,
            breakMinutes: 5,
            endTimestamp: null
        }
    }, function (data) {
        masterToggle.checked = data.extensionEnabled;
        masterEstado.textContent = data.extensionEnabled ? "Activado" : "Desactivado";
        const adBlocker = data.adBlocker || { enabled: true, when: "always" };
        adBlockerToggle.checked = adBlocker.enabled !== false;
        adBlockerWhen.value = adBlocker.when === "study" ? "study" : "always";
        adBlockerWhen.disabled = !adBlockerToggle.checked;
        studyMinutesInput.value = data.pomodoro.studyMinutes;
        breakMinutesInput.value = data.pomodoro.breakMinutes;
        actualizarUIPomodoro(data.pomodoro);

        siteRules = defaultSiteRules(data);
        renderSites();
        if (JSON.stringify(siteRules) !== JSON.stringify(data.siteRules || {})) {
            chrome.storage.sync.set({ siteRules });
        }
    });
}

function renderSites() {
    siteList.replaceChildren();
    Object.keys(siteRules).sort().forEach(function (domain) {
        const site = siteRules[domain];
        const card = createElement("article", "site-card");
        card.dataset.domain = domain;

        const heading = createElement("div", "site-heading");
        const title = createElement("div", "site-title");
        title.append(
            createElement("h3", "", site.name || domain),
            createElement("p", "domain-label", domain)
        );
        heading.appendChild(title);

        if (!enfocadorPresetParaHost(domain)) {
            const removeSite = createElement("button", "text-button danger", "Quitar");
            removeSite.type = "button";
            removeSite.dataset.action = "remove-site";
            removeSite.setAttribute("aria-label", `Quitar ${domain}`);
            heading.appendChild(removeSite);
        }
        card.appendChild(heading);

        const siteBlock = createElement("label", "site-block option");
        const blockCopy = createElement("span", "control-copy", "Bloquear el sitio durante el estudio");
        const blockToggle = createElement("input");
        blockToggle.type = "checkbox";
        blockToggle.checked = Boolean(site.blockDuringStudy);
        blockToggle.dataset.action = "site-block";
        siteBlock.append(blockCopy, blockToggle);
        card.appendChild(siteBlock);

        const ruleList = createElement("div", "rule-list");
        (site.filters || []).forEach(function (rule) {
            const ruleRow = createElement("div", "rule-card");
            ruleRow.dataset.ruleId = rule.id;
            const ruleTop = createElement("div", "rule-top");
            const enabledLabel = createElement("label", "rule-enabled");
            const enabled = createElement("input");
            enabled.type = "checkbox";
            enabled.checked = Boolean(rule.enabled);
            enabled.dataset.action = "rule-enabled";
            enabledLabel.append(enabled, createElement("span", "", "Ocultar"));

            const when = createElement("select", "when-select");
            when.dataset.action = "rule-when";
            when.append(
                createOption("always", "Siempre"),
                createOption("study", "Durante el estudio")
            );
            when.value = rule.when === "study" ? "study" : "always";
            ruleTop.append(enabledLabel, when);

            const nameInput = createElement("input", "rule-input");
            nameInput.type = "text";
            nameInput.value = rule.name || "";
            nameInput.placeholder = "Nombre del contenido";
            nameInput.dataset.action = "rule-name";
            const selectorInput = createElement("input", "rule-input selector-input");
            selectorInput.type = "text";
            selectorInput.value = rule.selector || "";
            selectorInput.placeholder = "Selector CSS (ej. .video-card)";
            selectorInput.dataset.action = "rule-selector";

            const removeRule = createElement("button", "text-button", "Eliminar filtro");
            removeRule.type = "button";
            removeRule.dataset.action = "remove-rule";
            ruleRow.append(ruleTop, nameInput, selectorInput, removeRule);
            ruleList.appendChild(ruleRow);
        });
        card.appendChild(ruleList);

        const addRuleForm = createElement("form", "add-rule-form");
        addRuleForm.dataset.action = "add-rule";
        const ruleName = createElement("input", "rule-input");
        ruleName.type = "text";
        ruleName.placeholder = "Qué contenido ocultar";
        ruleName.setAttribute("aria-label", "Nombre del contenido a ocultar");
        ruleName.dataset.field = "name";
        const ruleSelector = createElement("input", "rule-input selector-input");
        ruleSelector.type = "text";
        ruleSelector.placeholder = "Selector CSS (ej. .video-card)";
        ruleSelector.setAttribute("aria-label", "Selector CSS del contenido");
        ruleSelector.dataset.field = "selector";
        const ruleWhen = createElement("select", "when-select");
        ruleWhen.setAttribute("aria-label", "Cuándo ocultar este contenido");
        ruleWhen.append(createOption("always", "Siempre"), createOption("study", "En estudio"));
        ruleWhen.dataset.field = "when";
        const addRule = createElement("button", "text-button add-filter", "+ Agregar filtro");
        addRule.type = "submit";
        addRuleForm.append(ruleName, ruleSelector, ruleWhen, addRule);
        card.appendChild(addRuleForm);
        siteList.appendChild(card);
    });
}

function createOption(value, label) {
    const option = createElement("option", "", label);
    option.value = value;
    return option;
}

function saveSiteRules() {
    chrome.storage.sync.set({ siteRules }, function () {
        if (chrome.runtime.lastError) {
            mostrarMensaje(`No se pudo guardar la configuración: ${chrome.runtime.lastError.message}`, true);
        }
    });
}

function sendRuntimeMessage(message, callback) {
    chrome.runtime.sendMessage(message, function (response) {
        if (chrome.runtime.lastError) {
            callback(chrome.runtime.lastError.message);
            return;
        }
        if (!response || !response.ok) {
            callback(response && response.error ? response.error : "No se pudo completar la operación.");
            return;
        }
        callback(null);
    });
}

function validateSelector(selector) {
    if (!selector.trim()) return false;
    document.querySelector(selector);
    return true;
}

loadConfiguration();

chrome.storage.onChanged.addListener(function (changes, area) {
    if (area !== "sync") return;
    if (changes.pomodoro) actualizarUIPomodoro(changes.pomodoro.newValue);
    if (changes.extensionEnabled) {
        masterToggle.checked = changes.extensionEnabled.newValue;
        masterEstado.textContent = changes.extensionEnabled.newValue ? "Activado" : "Desactivado";
    }
    if (changes.adBlocker) {
        const adBlocker = changes.adBlocker.newValue || {};
        adBlockerToggle.checked = adBlocker.enabled !== false;
        adBlockerWhen.value = adBlocker.when === "study" ? "study" : "always";
        adBlockerWhen.disabled = !adBlockerToggle.checked;
    }
    if (changes.siteRules && JSON.stringify(siteRules) !== JSON.stringify(changes.siteRules.newValue)) {
        siteRules = changes.siteRules.newValue || {};
        renderSites();
    }
});

masterToggle.addEventListener("change", function () {
    chrome.storage.sync.set({ extensionEnabled: masterToggle.checked });
    masterEstado.textContent = masterToggle.checked ? "Activado" : "Desactivado";
});

function guardarConfiguracionAnuncios() {
    adBlockerWhen.disabled = !adBlockerToggle.checked;
    chrome.storage.sync.set({
        adBlocker: {
            enabled: adBlockerToggle.checked,
            when: adBlockerWhen.value
        }
    });
}

adBlockerToggle.addEventListener("change", guardarConfiguracionAnuncios);
adBlockerWhen.addEventListener("change", guardarConfiguracionAnuncios);

addSiteForm.addEventListener("submit", function (event) {
    event.preventDefault();
    let url;
    try {
        url = new URL(siteUrlInput.value.trim());
        if (!["http:", "https:"].includes(url.protocol) || !url.hostname) throw new Error();
    } catch {
        mostrarMensaje("Ingresa una dirección web válida, como https://ejemplo.com.", true);
        return;
    }

    const host = url.hostname.toLowerCase();
    const preset = enfocadorPresetParaHost(host);
    const domain = preset ? preset.domain : host;
    if (siteRules[domain]) {
        mostrarMensaje(`${siteRules[domain].name || domain} ya está en tu lista.`, false);
        return;
    }

    const addSite = function () {
        const site = preset
            ? {
                domain,
                name: preset.name,
                blockDuringStudy: true,
                filters: enfocadorCrearReglasPredeterminadas(preset, true)
            }
            : { domain, name: host, blockDuringStudy: false, filters: [] };
        siteRules[domain] = site;
        saveSiteRules();
        renderSites();
        siteUrlInput.value = "";
        mostrarMensaje(
            preset
                ? `${preset.name} está listo. Puedes configurar sus filtros.`
                : `${host} agregado. Añade filtros usando selectores CSS.`,
            false
        );
    };

    if (preset) {
        addSite();
        return;
    }
    chrome.permissions.request({ origins: [`*://${host}/*`] }, function (granted) {
        if (chrome.runtime.lastError) {
            mostrarMensaje(`No se pudo solicitar permiso: ${chrome.runtime.lastError.message}`, true);
            return;
        }
        if (!granted) {
            mostrarMensaje("Se necesita permiso para leer y ocultar contenido en ese sitio.", true);
            return;
        }
        sendRuntimeMessage({ action: "registerSite", host }, function (error) {
            if (error) {
                mostrarMensaje(`No se pudo activar el sitio: ${error}`, true);
                return;
            }
            addSite();
        });
    });
});

siteList.addEventListener("change", function (event) {
    const control = event.target;
    const card = control.closest(".site-card");
    if (!card) return;
    const site = siteRules[card.dataset.domain];
    if (!site) return;

    if (control.dataset.action === "site-block") {
        site.blockDuringStudy = control.checked;
    } else {
        const ruleRow = control.closest(".rule-card");
        const rule = ruleRow && site.filters.find(function (item) {
            return item.id === ruleRow.dataset.ruleId;
        });
        if (!rule) return;
        if (control.dataset.action === "rule-enabled") rule.enabled = control.checked;
        if (control.dataset.action === "rule-when") rule.when = control.value;
        if (control.dataset.action === "rule-name") rule.name = control.value.trim();
        if (control.dataset.action === "rule-selector") {
            try {
                validateSelector(control.value);
                rule.selector = control.value.trim();
            } catch {
                control.value = rule.selector;
                mostrarMensaje("El selector CSS no es válido. Revísalo e inténtalo de nuevo.", true);
                return;
            }
        }
    }
    saveSiteRules();
});

siteList.addEventListener("submit", function (event) {
    const form = event.target.closest('form[data-action="add-rule"]');
    if (!form) return;
    event.preventDefault();
    const card = form.closest(".site-card");
    const site = siteRules[card.dataset.domain];
    const nameInput = form.querySelector('[data-field="name"]');
    const selectorInput = form.querySelector('[data-field="selector"]');
    const selector = selectorInput.value.trim();
    try {
        validateSelector(selector);
    } catch {
        mostrarMensaje("El selector CSS no es válido. Ejemplo: .video-card o [data-testid='post'].", true);
        return;
    }
    if (!nameInput.value.trim() || !selector) {
        mostrarMensaje("Completa el nombre del contenido y su selector CSS.", true);
        return;
    }
    filterSequence += 1;
    site.filters.push({
        id: `filter-${Date.now()}-${filterSequence}`,
        name: nameInput.value.trim(),
        selector,
        enabled: true,
        when: form.querySelector('[data-field="when"]').value
    });
    saveSiteRules();
    renderSites();
    mostrarMensaje("Filtro agregado.", false);
});

siteList.addEventListener("click", function (event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const card = button.closest(".site-card");
    if (!card) return;
    const domain = card.dataset.domain;

    if (button.dataset.action === "remove-rule") {
        const row = button.closest(".rule-card");
        siteRules[domain].filters = siteRules[domain].filters.filter(function (rule) {
            return rule.id !== row.dataset.ruleId;
        });
        saveSiteRules();
        renderSites();
        return;
    }

    if (button.dataset.action === "remove-site") {
        sendRuntimeMessage({ action: "unregisterSite", host: domain }, function (error) {
            if (error) {
                mostrarMensaje(`No se pudo quitar el sitio: ${error}`, true);
                return;
            }
            chrome.permissions.remove({ origins: [`*://${domain}/*`] }, function () {
                if (chrome.runtime.lastError) {
                    mostrarMensaje(`No se pudo quitar el permiso: ${chrome.runtime.lastError.message}`, true);
                    return;
                }
                delete siteRules[domain];
                saveSiteRules();
                renderSites();
                mostrarMensaje(`${domain} eliminado.`, false);
            });
        });
    }
});

btnIniciar.addEventListener("click", function () {
    const studyMinutes = Math.max(1, parseInt(studyMinutesInput.value, 10) || 25);
    const breakMinutes = Math.max(1, parseInt(breakMinutesInput.value, 10) || 5);
    chrome.storage.sync.set({
        pomodoro: {
            active: false,
            phase: "study",
            studyMinutes,
            breakMinutes,
            endTimestamp: null
        }
    }, function () {
        chrome.runtime.sendMessage({ action: "iniciarPomodoro" });
    });
});

btnDetener.addEventListener("click", function () {
    chrome.runtime.sendMessage({ action: "detenerPomodoro" });
});

function actualizarUIPomodoro(pomodoro) {
    clearInterval(relojInterval);
    if (!pomodoro || !pomodoro.active) {
        pomodoroEstado.textContent = "Inactivo";
        btnIniciar.disabled = false;
        btnDetener.disabled = true;
        return;
    }

    btnIniciar.disabled = true;
    btnDetener.disabled = false;
    function tick() {
        const remaining = Math.max(0, (pomodoro.endTimestamp || Date.now()) - Date.now());
        const minutes = Math.floor(remaining / 60000);
        const seconds = Math.floor((remaining % 60000) / 1000);
        const label = pomodoro.phase === "study" ? "📚 Estudiando" : "☕ Descanso";
        pomodoroEstado.textContent = `${label}: ${minutes}:${seconds.toString().padStart(2, "0")}`;
    }
    tick();
    relojInterval = setInterval(tick, 1000);
}
