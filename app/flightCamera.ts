import * as T from "three";
import type { CameraMode } from "./cameraModes";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";

export function flightCamera(
  camera: T.PerspectiveCamera,
  controls: OrbitControls,
  body: T.Group,
  turret: T.Group,
  groundHeight: (x: number, z: number) => number,
) {
  let mode: CameraMode = "Orbit";
  let spanScale = 1;
  let time = 0;
  let travel = 0;
  let zoom = 1;
  let desiredZoom = 1;
  let orbitRadius = 20;
  let yaw = 0;
  let depression = .64;
  let scanning = true;
  let pass = -1;
  let eyeHeight = 0;
  const aim = new T.Vector3();
  const saved = new T.PerspectiveCamera();
  let directing = false;
  let orbitAspect = 1;
  function framing(aspect=camera.aspect){
    return spanScale * Math.max(17, 5.4 + 24 / aspect);
  }
  const clamp = T.MathUtils.clamp;

  function reset() {
    time = 0;
    travel = 0;
    pass = -1;
    zoom = desiredZoom = 1;
    scanning = true;
    yaw = 0;
    depression = .64;
    camera.up.set(0, 1, 0);
    if (mode === "Orbit") {
      camera.position.set(-16.4, 2.20, 15.4).setLength(framing());
      orbitAspect = camera.aspect;
      orbitRadius = camera.position.length();
      controls.update();
    }
  }

  function update(dt: number, elapsed: number, distance: number, pad?:T.Vector3) {
    time += dt;
    travel += distance;
    const aspect = camera.aspect;
    zoom = T.MathUtils.damp(zoom, desiredZoom, 12, dt || 1);
    const radius = spanScale * Math.max(21, 4 + 32 / aspect);
    const center = body.position;
    camera.up.set(0, 1, 0);
    if (scanning || mode !== "Sensor") yaw = .82 * Math.sin(elapsed * .35);
    turret.rotation.y = yaw;
    let fov = 39;
    switch (mode) {
      case "Orbit": {
        camera.position.setLength(T.MathUtils.damp(camera.position.length(), orbitRadius, 12, dt || 1));
        controls.maxPolarAngle = Math.acos(-Math.min(.95, 10 / camera.position.length()));
        controls.update();
        // The near wing occupies more of the image in a three-quarter view.
        // Split the angle between the two tips without moving the orbit pivot.
        const {x,z} = camera.position;
        const radius = camera.position.length();
        const half = 10 * spanScale;
        const across = -x * half / Math.max(.001, Math.hypot(x,z));
        const depth = z * half / radius;
        const angle = (Math.atan2(across,radius-depth) - Math.atan2(across,radius+depth))*.5;
        const framingWeight = T.MathUtils.smoothstep(radius/half,1.12,1.86);
        camera.rotateY(-angle * framingWeight * .94);
        break;
      }
      case "Chase":
        camera.position.set(1, .26, 0).setLength(radius).add(center);
        camera.up.set(0, Math.cos(body.rotation.x * .35), Math.sin(body.rotation.x * .35));
        camera.lookAt(-3, center.y + .6, 0);
        break;
      case "Cinematic": {
        const angle = time * .19 + .75;
        const distance = radius * (1.06 + .09 * Math.sin(time * .27));
        camera.position.set(
          -distance * Math.cos(angle),
          distance * (.22 + .29 * Math.sin(time * .32)),
          distance * Math.sin(angle),
        );
        camera.lookAt(center);
        break;
      }
      case "Wing":
        fov = 58;
        camera.position.set(-.68, 1.05, 10 * spanScale);
        body.localToWorld(camera.position);
        camera.up.applyQuaternion(body.quaternion);
        camera.lookAt(aim.set(-.5, .04, 0).add(center));
        break;
      case "Ground": {
        // The terrain moves along +X beneath a fixed aircraft.
        const currentPass = Math.floor(travel / 84);
        const x = travel % 84 - 42;
        if (currentPass !== pass) {
          pass = currentPass;
          eyeHeight = groundHeight(x, 1) + 1.8;
        }
        camera.position.set(x, eyeHeight, 1);
        camera.lookAt(center);
        const distance = camera.position.distanceTo(center);
        fov = T.MathUtils.radToDeg(2 * Math.atan(14 * spanScale / (distance * Math.min(1, aspect))));
        break;
      }
      case "Sensor": {
        fov = 44;
        turret.getWorldPosition(camera.position);
        const direction = aim.set(-Math.cos(depression) * Math.cos(yaw),
          -Math.sin(depression), Math.cos(depression) * Math.sin(yaw));
        camera.position.addScaledVector(direction, .55);
        camera.lookAt(direction.add(camera.position));
        break;
      }
      case "Range": {
        const angle = time*.12+.41;
        const pullback = Math.max(28,23/aspect);
        camera.position.set(Math.cos(angle)*pullback,12,Math.sin(angle)*pullback).add(pad ?? center);
        camera.lookAt(aim.copy(pad ?? center).setY((pad ?? center).y+2));
        break;
      }
      case "First-person":
        fov = 74;
        camera.position.set(-5.8, .18, 0);
        body.localToWorld(camera.position);
        camera.up.applyQuaternion(body.quaternion);
        camera.lookAt(body.localToWorld(aim.set(-45, -8, 0)));
        break;
    }
    const nextFov = clamp(fov * zoom, 8, 105);
    if (camera.fov !== nextFov) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    }
  }

  reset();
  return {
    update, reset,
    select(value: CameraMode) {
      mode = value;
      controls.enabled = mode === "Orbit";
      reset();
    },
    terrainChanged() { pass = -1; },
    resize() {
      if(mode!=="Orbit" || directing)return;
      const ratio = framing(camera.aspect)/framing(orbitAspect);
      orbitAspect = camera.aspect;
      orbitRadius = clamp(orbitRadius*ratio,6,130);
      camera.position.setLength(orbitRadius);
    },
    beginTake(){
      saved.copy(camera);
      directing=true;
      controls.enabled=false;
    },
    endTake(){
      if(!directing)return;
      directing=false;
      const aspect=camera.aspect;
      camera.copy(saved);
      camera.aspect=aspect;
      camera.updateProjectionMatrix();
      controls.enabled=mode==="Orbit";
      if(controls.enabled){
        orbitRadius = clamp(orbitRadius*framing(aspect)/framing(orbitAspect),6,130);
        orbitAspect=aspect;
        camera.position.setLength(orbitRadius);
      }
    },
    extend(extended: boolean) {
      const scale = extended ? 1.2 : 1;
      if (mode === "Orbit") orbitRadius = clamp(orbitRadius * scale / spanScale, 6, 100);
      spanScale = scale;
    },
    zoom(factor: number) {
      if (mode === "Orbit") {
        orbitRadius = clamp(orbitRadius * factor, 6, 100);
      } else {
        desiredZoom = clamp(desiredZoom * factor, .2, 1.4);
      }
    },
    drag(dx: number, dy: number) {
      if (mode !== "Sensor") return;
      scanning = false;
      yaw = clamp(yaw - dx * .005, -1.48, 1.48);
      depression = clamp(depression - dy * .005, .16, 1.53);
    },
  };
}
