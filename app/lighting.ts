import * as T from "three";

// Azimuth and elevation of the bright spots in the two sky panoramas.
const skies = [
  { file: "day", sourceAngle: .595, azimuth: 1.48, elevation: .84 },
  { file: "dusk", sourceAngle: .635, azimuth: -.43, elevation: .16 },
] as const;

export function createLighting(scene: T.Scene) {
  const sun = new T.DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.normalBias = .014;
  sun.shadow.bias = -.0001;
  sun.shadow.radius = 2;
  const fill = new T.HemisphereLight();
  scene.add(sun, sun.target, fill);
  const loader = new T.TextureLoader();
  const maps = skies.map(({ file }) => {
    const map = loader.load("/range/" + file + ".webp");
    map.mapping = T.EquirectangularReflectionMapping;
    map.colorSpace = T.SRGBColorSpace;
    return map;
  });
  const direction = new T.Vector3();
  const haze = new T.FogExp2(0xd7d5d1, .00245);
  scene.fog = haze;
  // Draw the panorama at infinity so the low sky can share the terrain's
  // haze. Keep the untouched panorama for specular reflections.
  const sky = new T.Mesh(new T.SphereGeometry(1, 32, 16), new T.ShaderMaterial({
    depthWrite: false, side: T.BackSide,
    uniforms: {
      panorama: { value: maps[0] },
      source: { value: direction },
      haze: { value: haze.color },
      rotation: { value: 0 },
      evening: { value: 0 },
    },
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        vec4 clip = projectionMatrix * viewMatrix * vec4(ray, 0.);
        gl_Position = clip.xyww;
      }`,
    fragmentShader: `
      varying vec3 ray;
      uniform sampler2D panorama;
      uniform float rotation, evening;
      uniform vec3 source, haze;
      void main() {
        vec3 dir = normalize(ray);
        vec2 uv = vec2(fract(.5 + (atan(dir.z,dir.x) + rotation) * .159154943),
                       .5 + asin(clamp(dir.y,-1.,1.)) * .318309886);
        vec3 sky = texture2D(panorama, uv).rgb;
        float sun = max(0., dot(dir,source));
        vec3 warmth = mix(vec3(1.,.92,.76),vec3(1.,.52,.19),evening);
        sky *= mix(1.13, .79, evening);
        sky += warmth * (.13 * pow(sun,16.) + .32 * pow(sun,128.) +
                         .52 * pow(sun,2050.) + 2. * smoothstep(.99991,.999985,sun));
        float altitude = smoothstep(-.012, mix(.27,.19,evening), dir.y);
        vec3 color = mix(haze, sky, altitude);
        gl_FragColor = vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = 1000;
  sky.frustumCulled = false;
  scene.add(sky);
  let closeUp: boolean | undefined;

  // Use a tight moving shadow frustum. Switch to the ground set on the cut,
  // rather than reducing the wing and gear shadows to a few pixels.
  function frame(subject?: T.Vector3) {
    const ground = subject !== undefined;
    if (ground !== closeUp) {
      closeUp = ground;
      const span = ground ? 23 : 13;
      Object.assign(sun.shadow.camera, {
        left: -span, right: span, top: span, bottom: -span, near: 1, far: 96,
      });
      sun.shadow.camera.updateProjectionMatrix();
    }
    if (subject) sun.target.position.copy(subject);
    else sun.target.position.set(0, 0, 0);
    sun.position.copy(sun.target.position).addScaledVector(direction, 46);
  }

  function set(dusk: boolean, desert: boolean) {
    const i = dusk ? 1 : 0;
    const { azimuth, elevation, sourceAngle } = skies[i];
    direction.set(Math.cos(azimuth), Math.tan(elevation), Math.sin(azimuth)).normalize();
    const skyUniforms = sky.material.uniforms;
    skyUniforms.panorama.value = maps[i];
    skyUniforms.evening.value = i;
    scene.environment = maps[i];
    skyUniforms.rotation.value = scene.environmentRotation.y = sourceAngle - azimuth;
    scene.environmentIntensity = dusk ? .49 : .36;
    haze.color.setHex(dusk ? 0xe7af8c : desert ? 0xd7d7d5 : 0xbccedb);
    haze.density = desert ? (dusk ? .00285 : .00253) : .009;
    sun.color.setHex(dusk ? 0xffa766 : 0xfff1df);
    sun.intensity = dusk ? 3.6 : 2.66;
    fill.color.setHex(dusk ? 0x9aaadb : 0xdceaff);
    fill.groundColor.setHex(dusk ? 0xad7259 : desert ? 0xc79d75 : 0x968b7d);
    fill.intensity = dusk ? .81 : .85;
    frame();
  }

  return {
    direction, set, frame,
    dispose() {
      sun.shadow.dispose();
      maps.forEach(map => map.dispose());
    },
  };
}
