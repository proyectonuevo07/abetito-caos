import * as THREE from 'three';

let starGeo: THREE.ExtrudeGeometry | null = null;

/** Estrella de 5 picos extruida (copete y adornos). */
export function getStarGeometry(): THREE.ExtrudeGeometry {
  if (starGeo) return starGeo;
  const shape = new THREE.Shape();
  const outer = 0.44;
  const inner = 0.2;
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.13,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 1,
  });
  geo.center();
  starGeo = geo;
  return geo;
}

let heartGeo: THREE.ExtrudeGeometry | null = null;

/** Corazón extruido y centrado (copete). */
export function getHeartGeometry(): THREE.ExtrudeGeometry {
  if (heartGeo) return heartGeo;
  const s = new THREE.Shape();
  s.moveTo(0, -0.52);
  s.bezierCurveTo(0.12, -0.4, 0.58, -0.08, 0.58, 0.24);
  s.bezierCurveTo(0.58, 0.54, 0.22, 0.64, 0, 0.38);
  s.bezierCurveTo(-0.22, 0.64, -0.58, 0.54, -0.58, 0.24);
  s.bezierCurveTo(-0.58, -0.08, -0.12, -0.4, 0, -0.52);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.center();
  heartGeo = geo;
  return geo;
}
