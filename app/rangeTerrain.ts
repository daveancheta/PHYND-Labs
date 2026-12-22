import * as T from "three";
import { ImprovedNoise } from "three/addons/math/ImprovedNoise.js";
import { period } from "./rangeLayout";

const noise = new ImprovedNoise();
const { smoothstep, lerp } = T.MathUtils;
const half = period / 2;

// Cross-fade the two edges, including their slopes. Only the outer shoulders
// are blended so the floor doesn't turn into a straight repeating seam.
function field(x: number, z: number, scale: number, seed: number) {
  const base = noise.noise(x / scale, z / scale, seed);
  if (Math.abs(x) < half - 86) return base;
  const opposite = noise.noise((x - Math.sign(x) * period) / scale, z / scale, seed);
  return lerp(base, opposite, .5 * smoothstep(Math.abs(x), half - 86, half));
}

export function elevation(x: number, z: number) {
  const distance = Math.abs(z);
  if (distance < 48) return 0;
  // Broad, folded hills give way to dry gullies and a few hard strata.
  const warp = field(x, z, 112, 2.8) * 42;
  const shoulder = smoothstep(distance, 48, 118);
  const mountain = smoothstep(distance + warp, 95, 436);
  let relief = 0;
  for (let k = 0, size = 166; k < 6; k++, size *= .5) {
    const ridge = 1 - Math.abs(field(x, z + warp, size, 4.1 + k));
    relief += size * (ridge * ridge - .46);
  }
  const mesa = smoothstep(field(x,z,92,1.7) + .001 * distance, .35,.73);
  const slopes = 4.7 + 4 * field(x,z,48,8.6) + .053 * relief;
  const crests = 44 + .37 * relief + 26 * mesa;
  return shoulder * (slopes + mountain * crests);
}

function terrainGeometry() {
  // Dense triangles near the flight line, larger steps on the far ridges.
  const rows = [0];
  for (let d = 2; d <= 640; d += d < 124 ? 2 : d < 320 ? 4 : 8) rows.push(d);
  rows.unshift(...rows.slice(1).reverse().map(v => -v));
  const columns = 288;
  const geometry = new T.PlaneGeometry(period, 1, columns, rows.length - 1);
  const { position, uv } = geometry.attributes;
  const colors = new Float32Array(position.count * 3);
  const paint = new T.Color(), cliff = new T.Color(0x965e40);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = rows[Math.floor(i / (columns + 1))];
    const y = elevation(x, z);
    position.setXYZ(i, x, y, z);
    uv.setXY(i, x, z);
    const wash = field(x, z, 53, 12.4);
    const grit = field(x, z, 9, 7.2);
    const fold = .69 * y + .058 * z + wash;
    const band = .5 + .32 * Math.sin(fold) + .18 * Math.sin(fold * 2.2);
    const rock = smoothstep(y + 18 * wash, 4, 42);
    const silt = smoothstep(Math.abs(wash + .21 * grit),0,.28);
    paint.setHex(0xc8a67d).lerp(cliff, rock * (.65 + .35 * band));
    paint.multiplyScalar(.91 + wash * .47 + grit * .15 + .12 * silt);
    paint.toArray(colors, i * 3);
  }
  geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const normal = geometry.attributes.normal;
  const left = new T.Vector3(), right = new T.Vector3();
  for (let row = 0; row < rows.length; row++) {
    const start = row * (columns + 1);
    left.fromBufferAttribute(normal, start);
    right.fromBufferAttribute(normal, start + columns);
    left.add(right).normalize();
    for (const j of [start, start + columns]) normal.setXYZ(j, left.x, left.y, left.z);
  }
  // Creases and shaded gullies retain less bounced light. Bake local
  // occlusion into the vertex colors once, including across the tile seam.
  for (let i = 0; i < position.count; i++) {
    const x = i % (columns + 1), row = Math.floor(i / (columns + 1));
    if (Math.abs(rows[row]) < 48) continue;
    let cavity = 0;
    for (let k = 1; k <= 8; k *= 2) {
      const north = Math.min(rows.length-1,row+k), south = Math.max(0,row-k);
      const east = i-x+(x+k)%columns, west = i-x+(x-k+columns)%columns;
      const dx = (position.getY(east) + position.getY(west) - 2 * position.getY(i)) /
        (2*k*period/columns);
      const dz = (position.getY(north*(columns+1)+x) + position.getY(south*(columns+1)+x) -
        2 * position.getY(i)) / (rows[north]-rows[south]);
      cavity += Math.max(0, dx + dz);
    }
    const factor = (.56 + .44 * smoothstep(normal.getY(i), .36, .99)) *
      (1 - .51 * smoothstep(cavity,0,2.4));
    for (let c = 0; c < 3; c++) colors[i * 3 + c] *= factor;
  }
  return geometry;
}

// A single material covers both the mountain slopes and the range floor.
// Mapping the roads in the soil shader prevents flicker over uneven ground.
export function createTerrain(contact: T.Texture) {
  const loader = new T.TextureLoader();
  function soilTexture(file: string) {
    const texture = loader.load("/range/" + file + ".webp");
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.anisotropy = 4;
    return texture;
  }
  const map = soilTexture("trail");
  map.colorSpace = T.SRGBColorSpace;
  const normalMap = soilTexture("trail-n");
  normalMap.repeat.set(1 / 8, -1 / 8);
  const material = new T.MeshStandardMaterial({
    map, normalMap, vertexColors: true, roughness: 1,
    normalScale: new T.Vector2(.49, .49),
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.contact = { value: contact };
    shader.fragmentShader = "uniform sampler2D contact;\n" + shader.fragmentShader.replace(
      "#include <map_fragment>",
      `
        vec2 earth = vMapUv;
        vec3 pebbles = texture2D(map, earth / 8.).rgb;
        vec3 deposits = texture2D(map, earth / 96.).rgb;
        float sand = clamp(.27 + pebbles.r * 2.1 + deposits.g * 1.9, .36, 1.45);
        float weather = texture2D(map, earth / 256. + .13).g;
        sand *= .74 + 1.74 * weather;
        sand *= .87 + texture2D(map, earth / 32. + deposits.g * .23).r * .63;
        float gravel = (pebbles.r - .23) * 1.6;
        float a = earth.x * 6.2831853 / ${period}.;
        float mainRoad = abs(earth.y + 22. - 9.*sin(3.*a) - 4.*cos(7.*a));
        float sideRoad = abs(earth.x + 49. - earth.y * .42 - sin(earth.y * .07) * 4.);
        float path = min(mainRoad, sideRoad * 1.36) + gravel;
        float tracks = 1. - smoothstep(.15, .45, abs(path - 1.07));
        float edge = smoothstep(1.97, 2.5, path) * (1. - smoothstep(2.5, 3.7, path));
        float fade = 1. - smoothstep(45., 105., abs(earth.y));
        float road = (1. - smoothstep(2., 3.5, path)) * fade;
        diffuseColor.rgb *= sand * (1. - .25 * edge * fade);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.22,1.21,1.16) *
          (.93 + gravel - .30 * tracks), road);
        float shadow = texture2D(contact, earth / vec2(${period}.,384.) + .5).r;
        diffuseColor.rgb *= 1. - shadow * .82;
      `
    );
  };
  const ground = new T.Mesh(terrainGeometry(), material);
  ground.receiveShadow = true;
  return ground;
}
