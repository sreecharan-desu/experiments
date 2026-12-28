'use client';
import { cn } from '@/lib/utils';
import { useTheme } from 'next-themes';
import React, { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import * as THREE from 'three';

type DottedSurfaceProps = Omit<React.ComponentProps<'div'>, 'ref'> & { layoutView?: string };

export function DottedSurface({ className, layoutView, ...props }: DottedSurfaceProps) {
  const { theme, resolvedTheme } = useTheme();
  const pathname = usePathname();

  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef: any = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    particles: THREE.Points[];
    animationId: number;
    count: number;
  } | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    // Skip decorative WebGL on resume / print contexts and when GL is unavailable
    if (pathname?.startsWith('/resume')) return;

    const SEPARATION = 150;
    const AMOUNTX = 40;
    const AMOUNTY = 60;

    // Scene setup
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xffffff, 2000, 10000);

    const camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      1,
      10000
    );
    camera.position.set(0, 355, 1220);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
      });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(scene.fog.color, 0);

    containerRef.current.appendChild(renderer.domElement);

    // Create particles
    const particles: THREE.Points[] = [];
    const positions: number[] = [];
    const colors: number[] = [];

    // Create geometry for all particles
    const geometry = new THREE.BufferGeometry();

    const currentTheme = resolvedTheme || theme;
    // Check if we are in a visual context (dark background expected)
    const isVisualContext =
      (pathname === '/' && layoutView === 'visual') || pathname?.startsWith('/visual');
    // Force light dots if in visual context, otherwise follow theme
    const shouldUseLightDots = currentTheme === 'dark' || isVisualContext;

    for (let ix = 0; ix < AMOUNTX; ix++) {
      for (let iy = 0; iy < AMOUNTY; iy++) {
        const x = ix * SEPARATION - (AMOUNTX * SEPARATION) / 2;
        const y = 0; // Will be animated
        const z = iy * SEPARATION - (AMOUNTY * SEPARATION) / 2;

        positions.push(x, y, z);
        if (shouldUseLightDots) {
          colors.push(0.8, 0.8, 0.8); // Light Gray
        } else {
          colors.push(0, 0, 0); // Black
        }
      }
    }

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    // Create shader material
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(shouldUseLightDots ? 0xcccccc : 0x000000) },
      },
      vertexShader: `
				uniform float uTime;
				void main() {
					vec3 pos = position;
					float ix = pos.x / 150.0;
					float iy = pos.z / 150.0;
					
					pos.y = sin((ix + uTime) * 0.3) * 50.0 + sin((iy + uTime) * 0.5) * 50.0;
					
					gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
					gl_PointSize = 8.0 * (1000.0 / length(modelViewMatrix * vec4(pos, 1.0)));
				}
			`,
      fragmentShader: `
				uniform vec3 uColor;
				void main() {
					vec2 coord = gl_PointCoord - vec2(0.5);
					if(length(coord) > 0.5) discard;
					gl_FragColor = vec4(uColor, 0.8);
				}
			`,
      transparent: true,
    });

    // Create points object
    const points = new THREE.Points(geometry, material);
    scene.add(points);

    let animationId: number = 0;
    const clock = new THREE.Clock();

    // Animation function
    const animate = () => {
      animationId = requestAnimationFrame(animate);
      material.uniforms.uTime.value = clock.getElapsedTime();
      renderer.render(scene, camera);
    };

    // Handle window resize
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('resize', handleResize);

    // Start animation
    animate();

    // Store references
    sceneRef.current = {
      scene,
      camera,
      renderer,
      animationId,
    };

    // Cleanup function
    return () => {
      window.removeEventListener('resize', handleResize);

      if (sceneRef.current) {
        cancelAnimationFrame(sceneRef.current.animationId);

        // Clean up Three.js objects
        sceneRef.current.scene.traverse((object: any) => {
          if (object instanceof THREE.Points) {
            object.geometry.dispose();
            if (Array.isArray(object.material)) {
              object.material.forEach((material) => material.dispose());
            } else {
              object.material.dispose();
            }
          }
        });

        sceneRef.current.renderer.dispose();

        if (containerRef.current && sceneRef.current.renderer.domElement) {
          containerRef.current.removeChild(sceneRef.current.renderer.domElement);
        }
      }
    };
  }, [theme, resolvedTheme, pathname, layoutView]);

  return (
    <div
      ref={containerRef}
      className={cn('pointer-events-none fixed inset-0 z-[0]', className)}
      {...props}
    />
  );
}
