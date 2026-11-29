// =========================================================
// PROTECCIÓN CONTRA EXCESO DE SOLICITUDES — interceptor
// Se instala UNA sola vez (en main.jsx), así no hay que tocar
// ninguno de los slices de Redux ni los componentes.
// Si el backend responde 429 (Too Many Requests), avisa a
// <ProtectionScreen> con un evento para que muestre la pantalla.
// =========================================================
import axios from 'axios';

const URL = 'http://localhost:8080';

export const RATE_LIMIT_EVENT = 'gogogo:rate-limit';

// Lee cuántos segundos hay que esperar (header Retry-After o el JSON del backend)
const getWaitSeconds = (headerValue, body) => {
    const fromHeader = Number(headerValue);
    if (fromHeader > 0) return fromHeader;
    if (body && Number(body.segundosEspera) > 0) return Number(body.segundosEspera);
    return 10;
};

// Dispara el aviso que escucha ProtectionScreen
const notifyRateLimit = (seconds) => {
    window.dispatchEvent(new CustomEvent(RATE_LIMIT_EVENT, { detail: { seconds } }));
};

export function installRateLimitGuard() {
    // Evita instalarlo dos veces (recarga en caliente de Vite)
    if (window.__rateLimitGuardInstalled) return;
    window.__rateLimitGuardInstalled = true;

    // 1) AXIOS: lo que usan todos los slices de Redux
    axios.interceptors.response.use(
        (response) => response,
        (error) => {
            const response = error.response;
            if (response && response.status === 429) {
                notifyRateLimit(getWaitSeconds(response.headers['retry-after'], response.data));
            }
            // Se rechaza igual, así cada slice maneja su error como ya lo hace
            return Promise.reject(error);
        }
    );

    // 2) FETCH: por si algún componente todavía usa fetch directo
    const originalFetch = window.fetch.bind(window);
    window.fetch = async (input, init) => {
        const response = await originalFetch(input, init);
        const requestUrl = typeof input === 'string' ? input : input?.url ?? '';
        if (response.status === 429 && requestUrl.startsWith(URL)) {
            // Si la respuesta no es JSON, seguimos sin cuerpo
            const body = await response.clone().json().catch(() => null);
            notifyRateLimit(getWaitSeconds(response.headers.get('Retry-After'), body));
        }
        return response;
    };
}
