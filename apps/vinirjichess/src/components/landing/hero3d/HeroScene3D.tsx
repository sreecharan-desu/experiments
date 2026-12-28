"use client";

import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Billboard, ContactShadows, Float, Sparkles } from "@react-three/drei";
import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { CanvasTexture, Group, SRGBColorSpace, TextureLoader } from "three";
import { Bishop, King, Knight, Pawn, Queen, Rook } from "./pieces";

function checkerTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const cell = size / 8;
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      ctx.fillStyle = (x + y) % 2 === 0 ? "#f0d9b5" : "#b58863";
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  return canvas;
}

function Aim() {
  const camera = useThree((state) => state.camera);
  useLayoutEffect(() => {
    camera.lookAt(0.05, 0.72, 0.1);
  }, [camera]);
  return null;
}

/** Center of a square. File 0 = a (−X), rank 0 = 1 (near, +Z). */
function square(file: number, rank: number): [number, number, number] {
  return [(file - 3.5) * 0.5, 0.14, (3.5 - rank) * 0.5];
}

function Sway({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (!ref.current) return;
    ref.current.rotation.y = Math.sin(t * 0.18) * 0.03;
    ref.current.position.y = Math.sin(t * 0.45) * 0.012;
  });
  return <group ref={ref}>{children}</group>;
}

function Board() {
  const map = useMemo(() => {
    const texture = new CanvasTexture(checkerTexture());
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }, []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]} receiveShadow>
        <boxGeometry args={[4.7, 4.7, 0.18]} />
        <meshStandardMaterial color="#3d2a1c" roughness={0.62} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} receiveShadow>
        <boxGeometry args={[4.45, 4.45, 0.12]} />
        <meshStandardMaterial color="#c9a227" roughness={0.35} metalness={0.22} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.14, 0]} receiveShadow>
        <planeGeometry args={[4, 4]} />
        <meshStandardMaterial map={map} roughness={0.5} />
      </mesh>
    </group>
  );
}

function Hills() {
  return (
    <group>
      <mesh position={[-3.1, -0.45, -2.4]} receiveShadow>
        <sphereGeometry args={[2.6, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#c5ddb0" roughness={0.92} />
      </mesh>
      <mesh position={[2.9, -0.6, -2.8]} receiveShadow>
        <sphereGeometry args={[3, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#a8cd90" roughness={0.92} />
      </mesh>
      <mesh position={[0.1, -0.78, -1.6]} receiveShadow>
        <sphereGeometry args={[3.6, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#8fbe78" roughness={0.94} />
      </mesh>
    </group>
  );
}

function Cloud({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.46, 14, 12]} />
        <meshStandardMaterial color="#ffffff" roughness={1} />
      </mesh>
      <mesh position={[0.38, 0.04, 0.04]}>
        <sphereGeometry args={[0.34, 14, 12]} />
        <meshStandardMaterial color="#fbfefc" roughness={1} />
      </mesh>
      <mesh position={[-0.34, 0.02, -0.04]}>
        <sphereGeometry args={[0.3, 14, 12]} />
        <meshStandardMaterial color="#f3faf4" roughness={1} />
      </mesh>
    </group>
  );
}

function Sun() {
  return (
    <mesh position={[3.4, 3.6, -3.2]}>
      <sphereGeometry args={[0.55, 20, 16]} />
      <meshBasicMaterial color="#d9f99d" />
    </mesh>
  );
}

function Mascot() { return null; }

function Scene() {
  return (
    <>
      <Aim />
      <color attach="background" args={["#dcefff"]} />
      <fog attach="fog" args={["#e8f4c8", 8, 22]} />
      <hemisphereLight args={["#fff6c4", "#7fb36a", 0.95]} />
      <ambientLight intensity={0.48} />
      <directionalLight
        position={[4.2, 6.4, 3.2]}
        intensity={1.55}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={18}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
      />
      <directionalLight position={[-3.5, 2.4, -2]} intensity={0.35} color="#9ecbff" />
      <pointLight position={[0.2, 2.1, 1.2]} intensity={0.45} color="#22c55e" distance={6} />
      <Sun />
      <Cloud position={[-2.6, 3.15, -3.1]} scale={1.15} />
      <Cloud position={[2.8, 3.4, -3.6]} scale={0.9} />
      <Cloud position={[0.4, 3.7, -4.2]} scale={0.7} />
      <Sparkles count={28} scale={[7, 4, 5]} size={5} speed={0.35} color="#22c55e" opacity={0.55} />
      <Sway>
        <Hills />
        <Board />
        <Rook position={square(0, 0)} />
        <Knight position={square(1, 0)} />
        <Bishop position={square(2, 0)} />
        <Pawn position={square(0, 1)} />
        <Pawn position={square(2, 1)} />
        <Queen position={square(3, 7)} dark />
        <King position={square(4, 7)} dark />
        <Pawn position={square(4, 6)} dark />
        {/* brand character removed */}
      </Sway>
      <ContactShadows position={[0, 0, 0]} opacity={0.32} scale={9} blur={2.4} far={3.4} />
    </>
  );
}

export default function HeroScene3D() {
  return (
    <Canvas
      camera={{ position: [2.55, 2.85, 4.15], fov: 32, near: 0.1, far: 40 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      shadows
      className="absolute inset-0 h-full w-full"
    >
      <Scene />
    </Canvas>
  );
}
