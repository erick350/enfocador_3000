const ENFOCADOR_OVERLAY_ID = "enfocador3000-overlay";

function enfocadorMostrarBloqueo(minutosRestantesTexto) {
    if (document.getElementById(ENFOCADOR_OVERLAY_ID)) return; // ya está puesto

    const overlay = document.createElement("div");
    overlay.id = ENFOCADOR_OVERLAY_ID;
    overlay.style.cssText = `
        position: fixed;
        inset: 0;
        z-index: 2147483647;
        background: #0f0f0f;
        color: #ffffff;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        font-family: Arial, sans-serif;
        text-align: center;
        padding: 20px;
    `;
    const icon = document.createElement("div");
    icon.textContent = "🎯";
    icon.style.cssText = "font-size:48px; margin-bottom:10px;";

    const title = document.createElement("h1");
    title.textContent = "Modo estudio activo";
    title.style.cssText = "font-size:26px; margin:0 0 10px;";

    const message = document.createElement("p");
    message.textContent = "Esta página está bloqueada mientras dure tu sesión de concentración.";
    message.style.cssText = "color:#aaaaaa; font-size:15px; max-width:320px;";

    const timer = document.createElement("p");
    timer.id = "enfocador3000-timer";
    timer.textContent = minutosRestantesTexto || "";
    timer.style.cssText = "margin-top:20px; font-size:32px; font-weight:bold; letter-spacing:1px;";

    overlay.append(icon, title, message, timer);

    // Evita que el resto de la página reciba scroll o interacciones
    document.documentElement.style.overflow = "hidden";
    (document.body || document.documentElement).appendChild(overlay);
}

function enfocadorQuitarBloqueo() {
    const overlay = document.getElementById(ENFOCADOR_OVERLAY_ID);
    if (overlay) overlay.remove();
    document.documentElement.style.overflow = "";
}

function enfocadorFormatearTiempo(ms) {
    const totalSeg = Math.max(0, Math.floor(ms / 1000));
    const min = Math.floor(totalSeg / 60);
    const seg = totalSeg % 60;
    return `${min}:${seg.toString().padStart(2, "0")}`;
}
