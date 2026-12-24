'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { wake } from './pulse';

/** First-person inspection. Drag to look around, W A S D or the arrow keys to move, Q and E for height. */
export function Walk() {
  const { camera, controls } = useThree(); const keys = useRef(new Set<string>());
  useEffect(() => {
    const c = controls as unknown as { target: THREE.Vector3; minDistance: number; rotateSpeed: number; enableZoom: boolean; enablePan: boolean; update: () => void } | null;
    if (!c) return;
    const old = { min: c.minDistance, speed: c.rotateSpeed, zoom: c.enableZoom, pan: c.enablePan };
    const dir = camera.getWorldDirection(new THREE.Vector3());
    c.minDistance = 0.01; c.rotateSpeed = -0.35; c.enableZoom = false; c.enablePan = false;
    c.target.copy(camera.position).addScaledVector(dir, 0.05); c.update();
    const down = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest('input,select,textarea')) return; const k = e.key.toLowerCase(); if ('wasdqe'.includes(k) || k.startsWith('arrow')) { keys.current.add(k); wake(300); if (k.startsWith('arrow')) e.preventDefault(); } };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    const held = keys.current;
    return () => {
      window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); held.clear();
      c.minDistance = old.min; c.rotateSpeed = old.speed; c.enableZoom = old.zoom; c.enablePan = old.pan;
      c.target.copy(camera.position).addScaledVector(camera.getWorldDirection(new THREE.Vector3()), 4); c.update();
    };
  }, [camera, controls]);
  useFrame(({ invalidate }, dt) => {
    const k = keys.current; if (!k.size || !controls) return; invalidate();
    const f = camera.getWorldDirection(new THREE.Vector3()); const r = new THREE.Vector3().crossVectors(f, camera.up).normalize(); const v = new THREE.Vector3();
    if (k.has('w') || k.has('arrowup')) v.add(f); if (k.has('s') || k.has('arrowdown')) v.sub(f);
    if (k.has('d') || k.has('arrowright')) v.add(r); if (k.has('a') || k.has('arrowleft')) v.sub(r);
    if (k.has('e')) v.y += 1; if (k.has('q')) v.y -= 1;
    v.multiplyScalar(Math.min(dt, 0.05) * 2.6);
    const next = camera.position.clone().add(v); next.y = Math.max(0.15, next.y);
    if (next.length() > 16) return;
    const d = next.clone().sub(camera.position); camera.position.copy(next);
    (controls as unknown as { target: THREE.Vector3 }).target.add(d);
  });
  return null;
}
