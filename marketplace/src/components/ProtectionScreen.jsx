import { useEffect, useState } from 'react';
import { RATE_LIMIT_EVENT } from './RateLimitGuard';
import './ProtectionScreen.css';

/**
 * Envuelve toda la app. Cuando el backend responde 429 (demasiadas solicitudes),
 * reemplaza la página por una pantalla de "GAME OVER": el comprador quedó K.O.
 * frente a SERVIDÓN, el boss que cuida el servidor. Hay una cuenta regresiva
 * ("CONTINUE?") y una barra de vida que se recarga. Al terminar, vuelve la app.
 */

// Genera los puntos de una estrella (para los mareos y el globo "K.O.")
const starPoints = (cx, cy, outer, inner, points = 5) => {
    let coords = [];
    for (let i = 0; i < points * 2; i++) {
        const radius = i % 2 === 0 ? outer : inner;
        const angle = (Math.PI / points) * i - Math.PI / 2;
        const point = `${(cx + radius * Math.cos(angle)).toFixed(1)},${(cy + radius * Math.sin(angle)).toFixed(1)}`;
        coords = [...coords, point];
    }
    return coords.join(' ');
};

const BossScene = () => (
    <svg
        className="boss-scene"
        viewBox="0 0 400 360"
        preserveAspectRatio="xMidYMax meet"
        aria-hidden="true"
    >
        {/* ---------- SERVIDÓN (el boss) ---------- */}
        <ellipse cx="265" cy="303" rx="95" ry="9" fill="black" opacity="0.35" />

        <g className="boss-body">
            {/* Piernas */}
            <rect x="215" y="262" width="30" height="40" fill="black" />
            <rect x="285" y="262" width="30" height="40" fill="black" />

            {/* Brazos con los puños en alto */}
            <g className="boss-fist-left">
                <polyline points="195,175 160,150 150,112" fill="none" stroke="black" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="150" cy="100" r="18" fill="white" stroke="black" strokeWidth="6" />
                <line x1="140" y1="96" x2="160" y2="96" stroke="black" strokeWidth="3" />
            </g>
            <g className="boss-fist-right">
                <polyline points="335,175 368,150 372,112" fill="none" stroke="black" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="372" cy="100" r="18" fill="white" stroke="black" strokeWidth="6" />
                <line x1="362" y1="96" x2="382" y2="96" stroke="black" strokeWidth="3" />
            </g>

            {/* Cuerpo: un gabinete de servidor */}
            <rect x="195" y="50" width="140" height="220" rx="10" fill="white" stroke="black" strokeWidth="6" />

            {/* Cejas enojadas */}
            <line x1="222" y1="80" x2="256" y2="94" stroke="black" strokeWidth="8" strokeLinecap="round" />
            <line x1="308" y1="80" x2="274" y2="94" stroke="black" strokeWidth="8" strokeLinecap="round" />

            {/* Ojos */}
            <circle cx="243" cy="106" r="11" fill="white" stroke="black" strokeWidth="5" />
            <circle cx="246" cy="108" r="5" fill="black" />
            <circle cx="287" cy="106" r="11" fill="white" stroke="black" strokeWidth="5" />
            <circle cx="284" cy="108" r="5" fill="black" />

            {/* Boca con dientes */}
            <rect x="232" y="126" width="66" height="22" fill="black" />
            <polygon points="232,126 240,137 248,126 256,137 264,126 272,137 280,126 288,137 298,126" fill="white" stroke="black" strokeWidth="2" strokeLinejoin="round" />

            {/* Bahías del rack con sus luces */}
            {[166, 196, 226].map((y) => (
                <g key={y}>
                    <rect x="213" y={y} width="104" height="20" fill="white" stroke="black" strokeWidth="4" />
                    <line x1="222" y1={y + 10} x2="270" y2={y + 10} stroke="black" strokeWidth="3" />
                    <circle className="boss-led" cx="303" cy={y + 10} r="4.5" fill="black" />
                </g>
            ))}
        </g>

        {/* ---------- EL COMPRADOR (K.O.) ---------- */}
        <ellipse cx="120" cy="338" rx="105" ry="8" fill="black" opacity="0.35" />

        <g className="hero-body">
            {/* Bolsa de compras que se le cayó */}
            <g transform="rotate(-14 22 320)">
                <rect x="8" y="306" width="28" height="28" fill="white" stroke="black" strokeWidth="4" />
                <path d="M15 306 Q22 292 29 306" fill="none" stroke="black" strokeWidth="4" />
            </g>

            {/* Piernas y zapatillas */}
            <line x1="172" y1="314" x2="214" y2="300" stroke="black" strokeWidth="10" strokeLinecap="round" />
            <line x1="172" y1="326" x2="218" y2="332" stroke="black" strokeWidth="10" strokeLinecap="round" />
            <ellipse cx="220" cy="297" rx="9" ry="6" fill="white" stroke="black" strokeWidth="4" />
            <ellipse cx="224" cy="332" rx="9" ry="6" fill="white" stroke="black" strokeWidth="4" />

            {/* Torso acostado */}
            <rect x="92" y="303" width="84" height="32" rx="12" fill="white" stroke="black" strokeWidth="5" />
            <line x1="120" y1="303" x2="120" y2="335" stroke="black" strokeWidth="3" />

            {/* Brazo flojo levantado */}
            <g className="hero-arm">
                <line x1="138" y1="305" x2="150" y2="278" stroke="black" strokeWidth="8" strokeLinecap="round" />
                <circle cx="151" cy="273" r="7" fill="white" stroke="black" strokeWidth="4" />
            </g>

            {/* Cabeza */}
            <circle cx="68" cy="312" r="27" fill="white" stroke="black" strokeWidth="5" />
            <polygon points="42,306 44,288 54,298 60,282 70,295 80,283 86,296 95,300 92,290 80,280 60,278 46,286" fill="black" />

            {/* Ojos en X y boca abierta */}
            <line x1="52" y1="306" x2="62" y2="316" stroke="black" strokeWidth="4" strokeLinecap="round" />
            <line x1="62" y1="306" x2="52" y2="316" stroke="black" strokeWidth="4" strokeLinecap="round" />
            <line x1="74" y1="306" x2="84" y2="316" stroke="black" strokeWidth="4" strokeLinecap="round" />
            <line x1="84" y1="306" x2="74" y2="316" stroke="black" strokeWidth="4" strokeLinecap="round" />
            <ellipse cx="68" cy="327" rx="6" ry="4" fill="black" />
        </g>

        {/* Estrellitas de mareo girando sobre la cabeza */}
        <g className="hero-stars">
            <polygon points={starPoints(46, 262, 9, 4)} fill="white" stroke="black" strokeWidth="3" />
            <polygon points={starPoints(90, 262, 9, 4)} fill="white" stroke="black" strokeWidth="3" />
            <polygon points={starPoints(68, 244, 9, 4)} fill="white" stroke="black" strokeWidth="3" />
            <polygon points={starPoints(68, 280, 7, 3)} fill="white" stroke="black" strokeWidth="3" />
        </g>

        {/* Globo "K.O." */}
        <g className="ko-burst">
            <polygon points={starPoints(150, 215, 42, 28, 12)} fill="black" stroke="white" strokeWidth="4" />
            <text x="150" y="225" textAnchor="middle" className="ko-text">K.O.</text>
        </g>
    </svg>
);

const ProtectionScreen = ({ children }) => {
    const [remaining, setRemaining] = useState(0);
    const [total, setTotal] = useState(0);

    // Escucha el aviso que dispara RateLimitGuard al recibir un 429
    useEffect(() => {
        const onRateLimit = (e) => {
            const seconds = e.detail.seconds;
            setRemaining((r) => Math.max(r, seconds));
            setTotal((t) => Math.max(t, seconds));
        };
        window.addEventListener(RATE_LIMIT_EVENT, onRateLimit);
        return () => window.removeEventListener(RATE_LIMIT_EVENT, onRateLimit);
    }, []);

    // Cuenta regresiva de a un segundo
    useEffect(() => {
        if (remaining <= 0) return;
        const timer = setTimeout(() => setRemaining((r) => r - 1), 1000);
        return () => clearTimeout(timer);
    }, [remaining]);

    if (remaining <= 0) return children;

    // La vida se recarga a medida que pasa el tiempo
    const life = total > 0 ? ((total - remaining) / total) * 100 : 0;

    return (
        <section className="protection-wrapper halftone-bg" role="alert" aria-live="polite">
            <div className="protection-container">

                {/* --- PANEL IZQUIERDO: mensaje --- */}
                <div className="protection-left">
                    <span className="protection-tag">Game over</span>

                    <h1 className="protection-title">
                        <span className="text-solid">¡Te derrotó</span>
                        <span className="text-outline">el boss!</span>
                    </h1>

                    <div className="protection-text-box">
                        Hiciste demasiadas solicitudes en muy poco tiempo y despertaste
                        a <strong className="boss-name">Servidón</strong>, el guardián del servidor.
                        Recuperá energía unos segundos y volvés a la carga.
                    </div>

                    {/* Barra de vida que se recarga */}
                    <div className="protection-life">
                        <span className="protection-life-label">Vida</span>
                        <div className="protection-bar" aria-hidden="true">
                            <div className="protection-bar-fill" style={{ width: `${life}%` }} />
                        </div>
                    </div>

                    {/* Cuenta regresiva estilo arcade */}
                    <div className="protection-continue">
                        <span className="protection-continue-label">Continue?</span>
                        <span className="protection-number" key={remaining}>{remaining}</span>
                    </div>
                </div>

                {/* --- PANEL DERECHO: la escena --- */}
                <div className="protection-right action-lines-bg">
                    <div className="boss-bubble">
                        ¡Demasiadas solicitudes!
                        <div className="boss-bubble-tail" />
                    </div>

                    <div className="protection-symbols" aria-hidden="true">
                        <span>ゴ</span>
                        <span>ゴ</span>
                        <span>ゴ</span>
                    </div>

                    <BossScene />
                </div>

            </div>
        </section>
    );
};

export default ProtectionScreen;
