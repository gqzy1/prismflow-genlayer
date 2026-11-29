export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface PrismFacet {
  indices: [number, number, number];
  tint: [number, number, number];
  refractWeight: number;
}

export interface PrismModel {
  vertices: Vec3[];
  facets: PrismFacet[];
  edges: Array<[number, number]>;
}

/**
 * Sculptural 3D faceted cut crystal diamond-pyramid prism inspired by the PRISMFLOW
 * museum gallery concept art: crisp upper crown pyramid + faceted octagonal girdle + lower pavilion.
 */
export function buildCutCrystalPrism(): PrismModel {
  const vertices: Vec3[] = [];

  // 0: Top sharp apex
  vertices.push({ x: 0, y: -1.18, z: 0 });

  // 1..6: Upper shoulder ring (hexagonal asymmetric cut for rich internal reflections)
  const upperR = 0.62;
  const upperY = -0.26;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.18;
    vertices.push({
      x: Math.cos(a) * upperR,
      y: upperY,
      z: Math.sin(a) * upperR,
    });
  }

  // 7..12: Main faceted girdle ring (wider, rotated half-step for classic gem cut)
  const girdleR = 1.04;
  const girdleY = 0.24;
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) / 6) * Math.PI * 2 + 0.18;
    vertices.push({
      x: Math.cos(a) * girdleR,
      y: girdleY,
      z: Math.sin(a) * girdleR,
    });
  }

  // 13: Bottom pavilion apex
  vertices.push({ x: 0, y: 0.96, z: 0 });

  // Subtle chromatic dispersion tints baked per facet for museum crystal brilliance
  const facetTints: Array<[number, number, number]> = [
    [255, 250, 242],
    [232, 244, 255],
    [255, 236, 224],
    [234, 252, 245],
    [245, 238, 255],
    [255, 246, 226],
  ];

  const facets: PrismFacet[] = [];

  // Crown triangles: apex (0) -> upper ring (1..6)
  for (let i = 0; i < 6; i++) {
    const u1 = 1 + i;
    const u2 = 1 + ((i + 1) % 6);
    facets.push({
      indices: [0, u2, u1],
      tint: facetTints[i % facetTints.length],
      refractWeight: 0.85,
    });
  }

  // Upper bezel triangles: upper ring -> girdle ring
  for (let i = 0; i < 6; i++) {
    const u1 = 1 + i;
    const u2 = 1 + ((i + 1) % 6);
    const g1 = 7 + i;
    const gPrev = 7 + ((i + 5) % 6);

    facets.push({
      indices: [u1, u2, g1],
      tint: facetTints[(i + 2) % facetTints.length],
      refractWeight: 1.0,
    });
    facets.push({
      indices: [u1, g1, gPrev],
      tint: facetTints[(i + 4) % facetTints.length],
      refractWeight: 0.92,
    });
  }

  // Lower pavilion triangles: girdle ring -> bottom apex (13)
  for (let i = 0; i < 6; i++) {
    const g1 = 7 + i;
    const g2 = 7 + ((i + 1) % 6);
    facets.push({
      indices: [g1, g2, 13],
      tint: facetTints[(i + 1) % facetTints.length],
      refractWeight: 0.78,
    });
  }

  // Unique edges for crisp white crystal bevel strokes
  const edgeSet = new Set<string>();
  const edges: Array<[number, number]> = [];
  facets.forEach((f) => {
    const pairs: Array<[number, number]> = [
      [f.indices[0], f.indices[1]],
      [f.indices[1], f.indices[2]],
      [f.indices[2], f.indices[0]],
    ];
    pairs.forEach(([a, b]) => {
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      const key = `${lo}-${hi}`;
      if (!edgeSet.has(key)) {
        edgeSet.add(key);
        edges.push([lo, hi]);
      }
    });
  });

  return { vertices, facets, edges };
}

export function rotateVec3(p: Vec3, rotY: number, rotX: number, rotZ: number): Vec3 {
  // Z tilt
  const cz = Math.cos(rotZ);
  const sz = Math.sin(rotZ);
  const xz = p.x * cz - p.y * sz;
  const yz = p.x * sz + p.y * cz;
  const zz = p.z;

  // Y spin
  const cy = Math.cos(rotY);
  const sy = Math.sin(rotY);
  const xy = xz * cy + zz * sy;
  const zy = -xz * sy + zz * cy;

  // X pitch
  const cx = Math.cos(rotX);
  const sx = Math.sin(rotX);
  const yx = yz * cx - zy * sx;
  const zx = yz * sx + zy * cx;

  return { x: xy, y: yx, z: zx };
}

export function normalizeVec3(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

export function crossVec3(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function dotVec3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function subVec3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}
