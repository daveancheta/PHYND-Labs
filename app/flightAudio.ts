import type { PerspectiveCamera } from "three";
import { Vector3 } from "three";

export type FlightAudio = ReturnType<typeof createFlightAudio>;

export function createFlightAudio(ctx: AudioContext) {
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 7, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  function gain(out: AudioNode, volume = 0) {
    const node = ctx.createGain();
    node.gain.value = volume;
    node.connect(out);
    return node;
  }
  function noise(out: AudioNode, type: BiquadFilterType, frequency: number) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = .8;
    source.connect(filter).connect(out);
    source.start(0, Math.random() * 6);
    return filter.frequency;
  }
  function tone(out: AudioNode, volume: number, type: OscillatorType = "sine") {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.connect(gain(out, volume));
    osc.start();
    return osc.frequency;
  }
  function smooth(param: AudioParam, value: number, tau = .06) {
    param.setTargetAtTime(value, ctx.currentTime, tau);
  }

  const position = new Vector3();
  function spatial(x: number, y: number) {
    const stereo = ctx.createStereoPanner();
    stereo.connect(master);
    const filter = ctx.createBiquadFilter();
    filter.connect(stereo);
    const input = gain(filter);
    return {
      input,
      move(camera: PerspectiveCamera) {
        position.set(x, y, 0).applyMatrix4(camera.matrixWorldInverse);
        const distance = Math.max(1, position.length());
        smooth(stereo.pan, Math.tanh(2 * position.x / distance));
        smooth(input.gain, 1 / (1 + distance / 24));
        smooth(filter.frequency, 7800 / (1 + distance / 13));
      },
    };
  }

  const engine = spatial(4.2, .1);
  const power = gain(engine.input);
  const shaft = tone(power, .085, "triangle");
  const blades = tone(power, .125);
  const harmonic = tone(power, .045);
  const turbine = tone(power, .012);
  const exhaust = noise(gain(power, .27), "lowpass", 480);
  const wind = gain(master);
  const rush = noise(wind, "bandpass", 500);
  const ambience = gain(master);
  const breeze = noise(ambience, "lowpass", 340);
  const surf = gain(master);
  noise(surf, "bandpass", 1400);

  const bay = spatial(-.7, -.5);
  const hydraulics = gain(bay.input);
  const motor = tone(hydraulics, .05, "triangle");
  noise(gain(hydraulics, .19), "bandpass", 1600);
  const latch = gain(bay.input);
  noise(latch, "lowpass", 1150);
  tone(latch, .25, "triangle").value = 93;
  let lastGear: number | undefined;
  let audible = false;
  function active(value: boolean) {
    if (value === audible) return;
    audible = value;
    smooth(master.gain, value ? .72 : 0, .015);
    if (!value) lastGear = undefined;
  }
  function update(camera: PerspectiveCamera, throttle: number, speed: number,
    gear: number, terrain: number, time: number) {
    if (ctx.state !== "running") {
      lastGear = undefined;
      return;
    }
    active(true);
    camera.updateMatrixWorld();
    engine.move(camera);
    bay.move(camera);
    const rpmHz = 17 + 22 * throttle + .12 * Math.sin(time * 3);
    smooth(shaft, rpmHz, .23);
    smooth(blades, rpmHz * 3, .23);
    smooth(harmonic, rpmHz * 6, .23);
    smooth(turbine, 680 + throttle * 940, .35);
    smooth(power.gain, .38 + throttle * .62, .16);
    smooth(exhaust, 230 + throttle * 590);
    const proximity = 1 / (1 + camera.position.length() / 18);
    smooth(wind.gain, (.026 + speed * speed * .21) * proximity);
    smooth(rush, 300 + speed * 920 + 55 * Math.sin(time * 1.9));
    const gust = .75 + .25 * Math.sin(time * .81);
    smooth(breeze, [520, 245, 380][terrain], .45);
    smooth(ambience.gain, (.09 + (1 - proximity) * .12) * gust, .3);
    smooth(surf.gain, terrain === 2 ? .13 * gust * gust : 0, .45);

    const previous = lastGear ?? gear;
    const moving = gear > 0 && gear < 1;
    smooth(hydraulics.gain, moving ? 1 : 0, .025);
    smooth(motor, 210 + gear * 150);
    if (previous !== gear && (previous === 0 || previous === 1 || !moving)) {
      latch.gain.setValueAtTime(.68, ctx.currentTime);
      latch.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + .19);
    }
    lastGear = gear;
  }
  return { active, update };
}
