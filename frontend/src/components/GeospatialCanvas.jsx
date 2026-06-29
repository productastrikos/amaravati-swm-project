// src/components/GeospatialCanvas.jsx
import React, { useState, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import * as THREE from 'three';

// CAMERA INTERPOLATION ENGINE (SMOOTH FLY-TO)
function CameraDirector({ targetPosition, targetLookAt }) {
  const { camera } = useThree();
  const currentLookAt = useRef(new THREE.Vector3(0, 0, 0));

  useFrame((state, delta) => {
    camera.position.lerp(new THREE.Vector3(...targetPosition), 3 * delta);
    const desiredLookAt = new THREE.Vector3(...targetLookAt);
    currentLookAt.current.lerp(desiredLookAt, 3 * delta);
    camera.lookAt(currentLookAt.current);
  });

  return null;
}

// PROCEDURAL ATMOSPHERIC LIGHTNING NODES
function LightningBolt({ position }) {
  const lineRef = useRef();
  
  useFrame(({ clock }) => {
    if (!lineRef.current) return;
    const time = clock.getElapsedTime();
    const flash = Math.sin(time * 45) > 0.7 || Math.random() > 0.93;
    lineRef.current.material.opacity = flash ? 1.0 : 0.15;
  });

  const points = [];
  points.push(new THREE.Vector3(position[0], position[1] + 12, position[2]));
  points.push(new THREE.Vector3(position[0] + (Math.random() - 0.5) * 2, position[1] + 6, position[2] + (Math.random() - 0.5) * 2));
  points.push(new THREE.Vector3(position[0] + (Math.random() - 0.5) * 1, position[1] + 3, position[2] + (Math.random() - 0.5) * 1));
  points.push(new THREE.Vector3(position[0], position[1], position[2]));

  const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);

  return (
    <line ref={lineRef}>
      <bufferGeometry attach="geometry" {...lineGeometry} />
      <lineBasicMaterial attach="material" color="#f59e0b" linewidth={3} transparent={true} />
    </line>
  );
}

// GEOSPATIAL 3D GRAPHICS DATA LAYERS
export default function GeospatialCanvas() {
  const [viewState, setViewState] = useState('AP'); 
  
  const [camConfig, setCamConfig] = useState({
    pos: [0, 20, 25],
    look: [0, 0, 0]
  });

  const handleStateClick = () => {
    setViewState('AMARAVATI');
    setCamConfig({ pos: [0, 8, 12], look: [0, 1, 0] });
  };

  return (
    <div className="canvas-3d-viewport" style={{ width: '100%', height: '500px', background: '#020617', borderRadius: '8px', overflow: 'hidden', position: 'relative' }}>
      <Canvas camera={{ fov: 60 }}>
        <ambientLight intensity={0.4} />
        <pointLight position={[10, 30, 10]} intensity={1.5} color="#f59e0b" />
        <directionalLight position={[-10, 20, -5]} intensity={0.6} color="#38bdf8" />

        <CameraDirector targetPosition={camConfig.pos} targetLookAt={camConfig.look} />

        {/* STAGE A: ANDHRA PRADESH CONTINENTAL PLANE */}
        {viewState === 'AP' && (
          <group onClick={handleStateClick}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]}>
              <planeGeometry args={[26, 18]} />
              <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.8} side={THREE.DoubleSide} />
            </mesh>
            <Text position={[0, 1, 0]} rotation={[-Math.PI / 3, 0, 0]} fontSize={1.4} color="#38bdf8">
              ANDHRA PRADESH
            </Text>
            <Text position={[0, -0.2, 4]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.6} color="#f59e0b">
              [ Click Map to Descend to Amaravati ]
            </Text>
            <LightningBolt position={[0, 0, 0]} />
          </group>
        )}

        {/* STAGE B: AMARAVATI URBAN VECTOR DISTRICTS */}
        {viewState === 'AMARAVATI' && (
          <group>
            <gridHelper args={[30, 30, '#334155', '#1e293b']} position={[0, 0, 0]} />

            {/* Area Node Alpha */}
            <group position={[-4, 0, -2]}>
              <mesh position={[0, 2, 0]}>
                <boxGeometry args={[2, 4, 2]} />
                <meshStandardMaterial color="#1e293b" emissive="#f59e0b" emissiveIntensity={0.2} metalness={0.9} roughness={0.1} />
              </mesh>
              <Text position={[0, 4.5, 0]} fontSize={0.4} color="#f8fafc">Zone Alpha SEZ</Text>
              <LightningBolt position={[-4, 4, -2]} />
            </group>

            {/* Area Node Beta */}
            <group position={[4, 0, -4]}>
              <mesh position={[0, 3, 0]}>
                <boxGeometry args={[3, 6, 2.5]} />
                <meshStandardMaterial color="#0f172a" emissive="#10b981" emissiveIntensity={0.1} metalness={0.9} roughness={0.1} />
              </mesh>
              <Text position={[0, 6.5, 0]} fontSize={0.4} color="#f8fafc">Zone Beta Command</Text>
              <LightningBolt position={[4, 6, -4]} />
            </group>

            {/* Area Node Gamma */}
            <group position={[1, 0, 4]}>
              <mesh position={[0, 1.5, 0]}>
                <cylinderGeometry args={[1.5, 2, 3, 6]} />
                <meshStandardMaterial color="#1e293b" emissive="#a855f7" emissiveIntensity={0.1} metalness={0.7} roughness={0.2} />
              </mesh>
              <Text position={[0, 3.5, 0]} fontSize={0.4} color="#f8fafc">Zone Gamma Facility</Text>
              <LightningBolt position={[1, 3, 4]} />
            </group>

            <LightningBolt position={[-8, 0, -6]} />
            <LightningBolt position={[7, 0, 5]} />
          </group>
        )}

        <OrbitControls enableDamping dampingFactor={0.05} maxPolarAngle={Math.PI / 2 - 0.05} />
      </Canvas>
      
      {viewState === 'AMARAVATI' && (
        <div className="canvas-telemetry-overlay" style={{ position: 'absolute', top: '15px', left: '15px', padding: '10px', background: 'rgba(15,23,42,0.85)', borderRadius: '4px', border: '1px solid #334155' }}>
          <h3 style={{ margin: 0, fontSize: '12px', color: '#f59e0b' }}>AMARAVATI URBAN VIEWPORT</h3>
          <p style={{ margin: '4px 0 0 0', fontSize: '11px', color: '#94a3b8' }}>3D Node Mesh Telemetry Engaged</p>
        </div>
      )}
    </div>
  );
}