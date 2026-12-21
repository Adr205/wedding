"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { createEnvelopeTextures } from "./textures";

export type EnvelopeSceneProps = {
  /** Avance del scroll de la apertura, de 0 a 1. Se lee en cada cuadro sin re-render. */
  progress: RefObject<number>;
  names: string;
  date: string;
  initials: string;
  /** Color del papel del sobre */
  paper: string;
  fontFamily: string;
  /** false cuando la apertura no está en pantalla: la escena deja de dibujar. */
  active: boolean;
  /** Texto pequeño arriba de los nombres en la tarjeta. Por defecto "Nos casamos". */
  headline?: string;
  /** Color de la cera del sello. */
  sealColor?: string;
  /** Se llama cuando la escena ya dibujó su primer cuadro. */
  onReady?: () => void;
};

// Medidas del sobre (unidades de three.js)
const W = 3.2;
const H = 2.1;
const DEPTH = 0.04;
const FLAP = H * 0.56;
const SEAL = "#b08a4e"; // dorado, como el sello real de las invitaciones

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Avance suavizado de p dentro del tramo [a, b]. */
const stage = (p: number, a: number, b: number) => {
  const t = clamp01((p - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function Envelope({ progress, names, date, initials, paper, fontFamily, headline, sealColor = SEAL }: Omit<EnvelopeSceneProps, "active" | "onReady">) {
  const root = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const flap = useRef<THREE.Group>(null);
  const seal = useRef<THREE.Group>(null);
  const sealMat = useRef<THREE.MeshStandardMaterial>(null);
  const card = useRef<THREE.Group>(null);
  const { viewport, pointer } = useThree();

  const textures = useMemo(() => createEnvelopeTextures(), []);

  useEffect(() => () => textures.dispose(), [textures]);

  // Redibuja la tarjeta y el sello cuando cambian los datos (esperando a que cargue la fuente).
  useEffect(() => {
    let cancelled = false;
    const draw = () => {
      if (!cancelled) textures.write({ names, date, initials, fontFamily, headline });
    };
    draw();
    document.fonts?.load(`500 80px ${fontFamily}`).then(draw).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [names, date, initials, fontFamily, headline, textures]);

  useEffect(() => textures.paint(paper), [paper, textures]);
  const flapColor = useMemo(() => "#" + new THREE.Color(paper).offsetHSL(0, 0, 0.03).getHexString(), [paper]);

  const flapShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-W / 2, 0);
    s.lineTo(W / 2, 0);
    s.lineTo(0.08, -FLAP + 0.05);
    s.quadraticCurveTo(0, -FLAP - 0.02, -0.08, -FLAP + 0.05);
    s.closePath();
    return s;
  }, []);

  useFrame((state, delta) => {
    const p = progress.current ?? 0;
    const t = state.clock.elapsedTime;
    const ease = 1 - Math.exp(-delta * 6);

    // Inclinación suave con el puntero y flotación en reposo
    if (tilt.current) {
      const calm = 1 - stage(p, 0.55, 0.9);
      tilt.current.rotation.y += (pointer.x * 0.22 * calm - tilt.current.rotation.y) * ease;
      tilt.current.rotation.x += (-pointer.y * 0.14 * calm - tilt.current.rotation.x) * ease;
      tilt.current.position.y = Math.sin(t * 0.9) * 0.035 * calm;
    }

    // 1. El sello se despega (0.08 → 0.26)
    const sealT = stage(p, 0.08, 0.26);
    if (seal.current && sealMat.current) {
      seal.current.position.z = DEPTH / 2 + 0.035 + sealT * 1.4;
      seal.current.position.y = -FLAP + 0.12 + sealT * 0.5;
      seal.current.rotation.z = sealT * 0.9;
      seal.current.scale.setScalar(1 - sealT * 0.35);
      sealMat.current.opacity = 1 - stage(p, 0.16, 0.28);
      seal.current.visible = sealMat.current.opacity > 0.01;
    }

    // 2. La solapa se abre (0.22 → 0.46)
    if (flap.current) flap.current.rotation.x = -Math.PI * 1.08 * stage(p, 0.22, 0.46);

    // 3. La tarjeta sale del sobre (0.44 → 0.72) y 4. el sobre baja y la tarjeta queda al centro (0.7 → 1)
    const rise = stage(p, 0.44, 0.72);
    const come = stage(p, 0.7, 1);
    const fill = viewport.aspect < 1 ? 0.9 : 0.72; // en vertical, el sobre ocupa más ancho
    const k = Math.min(1, (viewport.width * fill) / W, (viewport.height * 0.52) / H);
    const DROP = 2.6; // cuánto baja el sobre al final, en unidades del sobre
    if (card.current) {
      // Se queda detrás de la cara frontal mientras sale: sin inclinación hasta que está fuera.
      card.current.position.y = rise * H * 0.9 + come * (DROP + 0.45 - H * 0.9);
      card.current.position.z = -0.004 + come * 1.25;
      card.current.rotation.x = 0.06 * come * (1 - come);
    }

    if (root.current) {
      root.current.scale.setScalar(k);
      root.current.position.y = (-0.45 * rise - DROP * come) * k;
      root.current.rotation.x = -0.04 * (1 - come);
    }
  });

  return (
    <group ref={root}>
      <group ref={tilt}>
        {/* Cuerpo del sobre */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[W, H, DEPTH]} />
          <meshStandardMaterial attach="material-0" color={paper} roughness={0.9} />
          <meshStandardMaterial attach="material-1" color={paper} roughness={0.9} />
          <meshStandardMaterial attach="material-2" color={paper} roughness={0.9} />
          <meshStandardMaterial attach="material-3" color={paper} roughness={0.9} />
          <meshStandardMaterial
            attach="material-4"
            map={textures.body}
            bumpMap={textures.grain}
            bumpScale={0.6}
            roughness={0.88}
          />
          <meshStandardMaterial attach="material-5" color={paper} roughness={0.9} />
        </mesh>

        {/* Tarjeta: empieza dentro del sobre */}
        <group ref={card}>
          <mesh castShadow>
            <planeGeometry args={[W * 0.92, H * 0.86]} />
            <meshStandardMaterial map={textures.cardTex} bumpMap={textures.grain} bumpScale={0.25} roughness={0.85} />
          </mesh>
        </group>

        {/* Solapa con bisagra en el borde superior */}
        <group ref={flap} position={[0, H / 2, DEPTH / 2 + 0.002]}>
          <mesh castShadow receiveShadow>
            <shapeGeometry args={[flapShape]} />
            <meshStandardMaterial color={flapColor} bumpMap={textures.grain} bumpScale={0.6} roughness={0.88} side={THREE.FrontSide} />
          </mesh>
          <mesh>
            <shapeGeometry args={[flapShape]} />
            <meshStandardMaterial map={textures.liner} roughness={0.8} side={THREE.BackSide} />
          </mesh>

          {/* Sello de cera en la punta de la solapa */}
          <group ref={seal} position={[0, -FLAP + 0.12, DEPTH / 2 + 0.035]}>
            <mesh castShadow rotation={[Math.PI / 2, Math.PI / 2, 0]}>
              <cylinderGeometry args={[0.36, 0.38, 0.07, 64]} />
              <meshStandardMaterial
                ref={sealMat}
                color={sealColor}
                roughness={0.32}
                metalness={0.15}
                bumpMap={textures.sealTex}
                bumpScale={4}
                transparent
              />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}

/** Pared detrás del sobre que recibe su sombra: da la sensación de que flota. */
function ShadowWall() {
  return (
    <mesh position={[0, -0.15, -0.6]} receiveShadow>
      <planeGeometry args={[30, 20]} />
      <shadowMaterial opacity={0.07} />
    </mesh>
  );
}

export default function EnvelopeScene({ active, onReady, ...props }: EnvelopeSceneProps) {
  return (
    <Canvas
      shadows="soft"
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 0, 6.4], fov: 30 }}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping, powerPreference: "high-performance" }}
      aria-hidden
      onCreated={() => requestAnimationFrame(() => onReady?.())}
    >
      <ambientLight intensity={0.55} />
      <hemisphereLight args={["#fff6e8", "#d9c9ad", 0.6]} />
      <directionalLight
        position={[1.2, 2.4, 6]}
        intensity={2.1}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-bias={-0.0004}
        shadow-radius={6}
      />
      <directionalLight position={[-4, 1, 2]} intensity={0.35} color="#ffe9cc" />
      <Envelope {...props} />
      <ShadowWall />
    </Canvas>
  );
}
