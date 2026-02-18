import React, { Suspense, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

import { Canvas } from "@react-three/fiber";
import { OrbitControls, Environment, useGLTF } from "@react-three/drei";

const ZONES = {
    front: [
        { id: "cuello", label: "Cuello" },
        { id: "hombro_der", label: "Hombro der." },
        { id: "hombro_izq", label: "Hombro izq." },
        { id: "pecho", label: "Pecho" },
        { id: "abdomen", label: "Abdomen" },
        { id: "biceps_der", label: "Bíceps der." },
        { id: "biceps_izq", label: "Bíceps izq." },
        { id: "antebrazo_der", label: "Antebrazo der." },
        { id: "antebrazo_izq", label: "Antebrazo izq." },
        { id: "muslo_der", label: "Muslo der." },
        { id: "muslo_izq", label: "Muslo izq." },
        { id: "rodilla_der", label: "Rodilla der." },
        { id: "rodilla_izq", label: "Rodilla izq." },
        { id: "tibia_der", label: "Pierna der." },
        { id: "tibia_izq", label: "Pierna izq." },
    ],
    back: [
        { id: "trapecio", label: "Trapecio" },
        { id: "hombro_der_b", label: "Hombro der." },
        { id: "hombro_izq_b", label: "Hombro izq." },
        { id: "dorsal", label: "Dorsal" },
        { id: "lumbar", label: "Lumbar" },
        { id: "gluteo_der", label: "Glúteo der." },
        { id: "gluteo_izq", label: "Glúteo izq." },
        { id: "isquio_der", label: "Isquio der." },
        { id: "isquio_izq", label: "Isquio izq." },
        { id: "pantorrilla_der", label: "Pantorrilla der." },
        { id: "pantorrilla_izq", label: "Pantorrilla izq." },
    ],
};

function toggle(arr, id) {
    return arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];
}

export default function BodyPainMap({
    value = { front: [], back: [] },
    onChange,
    accent = "rgba(61,194,213,.55)", // turquesa logo
}) {
    const [view, setView] = useState("front");
    const [mode, setMode] = useState("3d"); // "2d" | "3d"

    const selectedLabels = useMemo(() => {
        const map = new Map();
        for (const v of ["front", "back"]) {
            for (const z of ZONES[v]) map.set(z.id, z.label);
        }
        return [...(value.front || []), ...(value.back || [])].map((id) => map.get(id) || id);
    }, [value]);

    function setZone(zoneId) {
        const next = {
            front: [...(value.front || [])],
            back: [...(value.back || [])],
        };
        next[view] = toggle(next[view], zoneId);
        onChange?.(next);
    }

    function clearAll() {
        onChange?.({ front: [], back: [] });
    }

    const isOn = (id) => (value[view] || []).includes(id);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-[420px_1fr] gap-4">
            <div className="rounded-2xl border border-[color:var(--border)] bg-white/70 p-4">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <div className="text-sm font-extrabold text-[color:var(--text)]">Mapa corporal</div>
                        <div className="text-xs text-[color:var(--muted2)]">
                            Marca dolor en el cuerpo.
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <Button
                            variant={mode === "2d" ? "primary" : "soft"}
                            className="px-3"
                            onClick={() => setMode("2d")}
                        >
                            2D
                        </Button>
                        <Button
                            variant={mode === "3d" ? "primary" : "soft"}
                            className="px-3"
                            onClick={() => setMode("3d")}
                        >
                            3D
                        </Button>
                    </div>
                </div>

                <div className="mt-3 flex gap-2">
                    <Button
                        variant={view === "front" ? "primary" : "soft"}
                        className="px-3"
                        onClick={() => setView("front")}
                    >
                        Frente
                    </Button>
                    <Button
                        variant={view === "back" ? "primary" : "soft"}
                        className="px-3"
                        onClick={() => setView("back")}
                    >
                        Espalda
                    </Button>
                </div>

                <div className="mt-4">
                    {mode === "2d" ? (
                        view === "front" ? (
                            <FrontSVG accent={accent} isOn={isOn} onPick={setZone} />
                        ) : (
                            <BackSVG accent={accent} isOn={isOn} onPick={setZone} />
                        )
                    ) : (
                        <div className="h-[420px] w-full overflow-hidden rounded-2xl border border-[color:var(--border2)] bg-white/50">
                            <BodyModelViewer view={view} />
                        </div>
                    )}
                </div>

                {mode === "3d" && (
                    <div className="mt-2 text-xs text-[color:var(--muted2)]">
                        Tip: arrastra para rotar, rueda para zoom.
                    </div>
                )}
            </div>

            <div className="rounded-2xl border border-[color:var(--border)] bg-white/70 p-4">
                <div className="flex items-center justify-between">
                    <div>
                        <div className="text-sm font-extrabold text-[color:var(--text)]">Zonas seleccionadas</div>
                        <div className="text-xs text-[color:var(--muted2)]">
                            Esto queda guardado por consulta, no por paciente.
                        </div>
                    </div>
                    <Button variant="soft" onClick={clearAll}>
                        Limpiar
                    </Button>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                    {selectedLabels.length === 0 ? (
                        <div className="text-sm text-[color:var(--muted2)]">Sin zonas seleccionadas.</div>
                    ) : (
                        selectedLabels.map((txt, i) => (
                            <Badge key={`${txt}-${i}`} tone="info">
                                {txt}
                            </Badge>
                        ))
                    )}
                </div>

            </div>
        </div>
    );
}

/* =========================
   3D Viewer (GLB)
   ========================= */

function MaleFullBodyModel(props) {
    // Carga desde /public
    const { scene } = useGLTF("/male_full_body_ecorche.glb");
    return <primitive object={scene} {...props} />;
}

// Precarga (opcional, mejora UX)
useGLTF.preload("/male_full_body_ecorche.glb");

function BodyModelViewer({ view }) {
    // “Frente” mira desde +Z, “Espalda” desde -Z
    const cameraPos = view === "front" ? [0, 1.35, 2.8] : [0, 1.35, -2.8];

    return (
        <Canvas
            camera={{ position: cameraPos, fov: 35 }}
            dpr={[1, 2]}
        >
            {/* Luces simples (suficientes para empezar) */}
            <ambientLight intensity={0.8} />
            <directionalLight position={[5, 6, 4]} intensity={1.2} />
            <directionalLight position={[-5, 3, -4]} intensity={0.6} />

            <Suspense fallback={null}>
                {/* Un poco hacia abajo para centrar el cuerpo en cámara */}
                <group position={[0, 10, 0]} scale={1}>
                    <MaleFullBodyModel />
                </group>

                {/* Ambiente bonito sin complicarte */}
                <Environment preset="city" />
            </Suspense>

            <OrbitControls
                enablePan={false}
                minDistance={20}
                maxDistance={100}
                // Esto ayuda a que rote “alrededor” del torso
                target={[0, 1.1, 0]}
            />
        </Canvas>
    );
}

/* =========================
   SVG 2D (tu implementación)
   ========================= */

function Region({ id, d, onPick, isOn, accent }) {
    return (
        <path
            d={d}
            onClick={() => onPick(id)}
            className="cursor-pointer"
            fill={isOn(id) ? accent : "rgba(15,23,42,.06)"}
            stroke={isOn(id) ? "rgba(61,194,213,.85)" : "rgba(15,23,42,.12)"}
            strokeWidth="1.2"
        />
    );
}

function FrontSVG({ onPick, isOn, accent }) {
    return (
        <svg viewBox="0 0 220 420" className="w-full h-auto">
            <path
                d="M110 35c18 0 28 14 28 28s-10 28-28 28-28-14-28-28 10-28 28-28z"
                fill="rgba(15,23,42,.05)"
                stroke="rgba(15,23,42,.12)"
            />
            <path
                d="M70 95c10-10 25-16 40-16s30 6 40 16c15 15 18 40 18 70v40c0 20-10 30-18 40-10 14-12 30-14 50l-4 50H88l-4-50c-2-20-4-36-14-50-8-10-18-20-18-40v-40c0-30 3-55 18-70z"
                fill="rgba(15,23,42,.04)"
                stroke="rgba(15,23,42,.10)"
            />

            <Region id="cuello" accent={accent} isOn={isOn} onPick={onPick} d="M95 92h30v18H95z" />
            <Region id="hombro_izq" accent={accent} isOn={isOn} onPick={onPick} d="M62 104h35v26H62z" />
            <Region id="hombro_der" accent={accent} isOn={isOn} onPick={onPick} d="M123 104h35v26h-35z" />
            <Region id="pecho" accent={accent} isOn={isOn} onPick={onPick} d="M85 120h70v45H85z" />
            <Region id="abdomen" accent={accent} isOn={isOn} onPick={onPick} d="M88 168h64v52H88z" />

            <Region id="biceps_izq" accent={accent} isOn={isOn} onPick={onPick} d="M45 140h30v55H45z" />
            <Region id="biceps_der" accent={accent} isOn={isOn} onPick={onPick} d="M145 140h30v55h-30z" />
            <Region id="antebrazo_izq" accent={accent} isOn={isOn} onPick={onPick} d="M40 195h34v65H40z" />
            <Region id="antebrazo_der" accent={accent} isOn={isOn} onPick={onPick} d="M146 195h34v65h-34z" />

            <Region id="muslo_izq" accent={accent} isOn={isOn} onPick={onPick} d="M80 224h36v70H80z" />
            <Region id="muslo_der" accent={accent} isOn={isOn} onPick={onPick} d="M104 224h36v70h-36z" />
            <Region id="rodilla_izq" accent={accent} isOn={isOn} onPick={onPick} d="M80 296h36v22H80z" />
            <Region id="rodilla_der" accent={accent} isOn={isOn} onPick={onPick} d="M104 296h36v22h-36z" />
            <Region id="tibia_izq" accent={accent} isOn={isOn} onPick={onPick} d="M80 320h36v70H80z" />
            <Region id="tibia_der" accent={accent} isOn={isOn} onPick={onPick} d="M104 320h36v70h-36z" />

            <text x="10" y="410" fontSize="10" fill="rgba(100,116,139,.9)">
                Haz clic para marcar dolor
            </text>
        </svg>
    );
}

function BackSVG({ onPick, isOn, accent }) {
    return (
        <svg viewBox="0 0 220 420" className="w-full h-auto">
            <path
                d="M110 35c18 0 28 14 28 28s-10 28-28 28-28-14-28-28 10-28 28-28z"
                fill="rgba(15,23,42,.05)"
                stroke="rgba(15,23,42,.12)"
            />
            <path
                d="M70 95c10-10 25-16 40-16s30 6 40 16c15 15 18 40 18 70v40c0 20-10 30-18 40-10 14-12 30-14 50l-4 50H88l-4-50c-2-20-4-36-14-50-8-10-18-20-18-40v-40c0-30 3-55 18-70z"
                fill="rgba(15,23,42,.04)"
                stroke="rgba(15,23,42,.10)"
            />

            <Region id="trapecio" accent={accent} isOn={isOn} onPick={onPick} d="M85 105h70v25H85z" />
            <Region id="hombro_izq_b" accent={accent} isOn={isOn} onPick={onPick} d="M62 104h35v26H62z" />
            <Region id="hombro_der_b" accent={accent} isOn={isOn} onPick={onPick} d="M123 104h35v26h-35z" />
            <Region id="dorsal" accent={accent} isOn={isOn} onPick={onPick} d="M82 132h76v70H82z" />
            <Region id="lumbar" accent={accent} isOn={isOn} onPick={onPick} d="M88 205h64v40H88z" />
            <Region id="gluteo_izq" accent={accent} isOn={isOn} onPick={onPick} d="M80 246h36v35H80z" />
            <Region id="gluteo_der" accent={accent} isOn={isOn} onPick={onPick} d="M104 246h36v35h-36z" />
            <Region id="isquio_izq" accent={accent} isOn={isOn} onPick={onPick} d="M80 282h36v50H80z" />
            <Region id="isquio_der" accent={accent} isOn={isOn} onPick={onPick} d="M104 282h36v50h-36z" />
            <Region id="pantorrilla_izq" accent={accent} isOn={isOn} onPick={onPick} d="M80 334h36v56H80z" />
            <Region id="pantorrilla_der" accent={accent} isOn={isOn} onPick={onPick} d="M104 334h36v56h-36z" />

            <text x="10" y="410" fontSize="10" fill="rgba(100,116,139,.9)">
                Haz clic para marcar dolor
            </text>
        </svg>
    );
}
