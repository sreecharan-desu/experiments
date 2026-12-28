import type { ReactNode } from "react";

function Wood({ children, dark }: { children?: ReactNode; dark?: boolean }) {
  return (
    <meshPhysicalMaterial
      color={dark ? "#2a2420" : "#f6f0e6"}
      roughness={0.32}
      metalness={0.08}
      clearcoat={0.28}
      clearcoatRoughness={0.45}
    >
      {children}
    </meshPhysicalMaterial>
  );
}

export function Pawn({
  position,
  dark,
}: {
  position: [number, number, number];
  dark?: boolean;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.06, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.24, 0.1, 18]} />
        <Wood dark={dark} />
      </mesh>
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.16, 0.22, 18]} />
        <Wood dark={dark} />
      </mesh>
      <mesh position={[0, 0.38, 0]} castShadow>
        <sphereGeometry args={[0.13, 18, 14]} />
        <Wood dark={dark} />
      </mesh>
    </group>
  );
}

export function Rook({
  position,
  dark,
}: {
  position: [number, number, number];
  dark?: boolean;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.07, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.28, 0.12, 8]} />
        <Wood dark={dark} />
      </mesh>
      <mesh position={[0, 0.28, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.2, 0.32, 8]} />
        <Wood dark={dark} />
      </mesh>
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.22, 0.12, 8]} />
        <Wood dark={dark} />
      </mesh>
      {[-0.12, 0.12].map((x) =>
        [-0.12, 0.12].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.6, z]} castShadow>
            <boxGeometry args={[0.1, 0.1, 0.1]} />
            <Wood dark={dark} />
          </mesh>
        )),
      )}
    </group>
  );
}

export function Knight({
  position,
  dark,
}: {
  position: [number, number, number];
  dark?: boolean;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.07, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.26, 0.12, 16]} />
        <Wood dark={dark} />
      </mesh>
      <mesh position={[0, 0.26, 0]} castShadow>
        <boxGeometry args={[0.2, 0.28, 0.28]} />
        <Wood dark={dark} />
      </mesh>
      <mesh position={[0.04, 0.48, 0.02]} rotation={[0.15, 0.4, 0.15]} castShadow>
        <boxGeometry args={[0.16, 0.28, 0.34]} />
        <Wood dark={dark} />
      </mesh>
      <mesh position={[0.12, 0.62, 0.1]} castShadow>
        <sphereGeometry args={[0.08, 12, 10]} />
        <Wood dark={dark} />
      </mesh>
    </group>
  );
}

export function King({
  position,
  dark,
}: {
  position: [number, number, number];
  dark?: boolean;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.08, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.3, 0.14, 16]} />
        <Wood dark={dark} />
      </mesh>
      <mesh position={[0, 0.36, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.22, 0.42, 16]} />
        <Wood dark={dark} />
      </mesh>
      <mesh position={[0, 0.62, 0]} castShadow>
        <sphereGeometry args={[0.14, 16, 12]} />
        <Wood dark={dark} />
      </mesh>
      <mesh position={[0, 0.82, 0]} castShadow>
        <boxGeometry args={[0.06, 0.2, 0.06]} />
        <Wood dark={dark} />
      </mesh>
      <mesh position={[0, 0.84, 0]} castShadow>
        <boxGeometry args={[0.16, 0.06, 0.06]} />
        <Wood dark={dark} />
      </mesh>
    </group>
  );
}

export function Bishop({
  position,
  dark,
}: {
  position: [number, number, number];
  dark?: boolean;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.07, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.26, 0.12, 16]} />
        <Wood dark={dark} />
      </mesh>
      <mesh position={[0, 0.32, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.18, 0.36, 16]} />
        <Wood dark={dark} />
      </mesh>
      <mesh position={[0, 0.58, 0]} castShadow>
        <sphereGeometry args={[0.13, 16, 12]} />
        <Wood dark={dark} />
      </mesh>
      <mesh position={[0, 0.74, 0]} castShadow>
        <coneGeometry args={[0.08, 0.16, 12]} />
        <Wood dark={dark} />
      </mesh>
    </group>
  );
}

export function Queen({
  position,
  dark,
}: {
  position: [number, number, number];
  dark?: boolean;
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.08, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.3, 0.14, 16]} />
        <Wood dark={dark} />
      </mesh>
      <mesh position={[0, 0.34, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.22, 0.38, 16]} />
        <Wood dark={dark} />
      </mesh>
      <mesh position={[0, 0.6, 0]} castShadow>
        <sphereGeometry args={[0.16, 16, 12]} />
        <Wood dark={dark} />
      </mesh>
      {[-0.1, 0, 0.1].map((x) => (
        <mesh key={x} position={[x, 0.78, 0]} castShadow>
          <sphereGeometry args={[0.045, 10, 8]} />
          <Wood dark={dark} />
        </mesh>
      ))}
    </group>
  );
}
