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
  // Taxi recording from the 178th Wing, DVIDS 916915. Fetch only after sound is enabled.
  const recording = ctx.createBufferSource();
  recording.loop = true;
  const fade = gain(power);
  recording.connect(fade);
  const load = new AbortController();
  fetch("/mq9-engine.wav", { signal: load.signal })
    .then(response => {
      if (!response.ok) throw new Error("Engine audio unavailable");
      return response.arrayBuffer();
    })
    .then(bytes => ctx.decodeAudioData(bytes))
    .then(decoded => {
      if (load.signal.aborted || ctx.state === "closed") return;
      recording.buffer = decoded;
      recording.start();
      smooth(fade.gain, .68, .15);
    })
    .catch(error => {
      if (load.signal.aborted || ctx.state === "closed") return;
      console.warn("Using backup engine audio", error);
      tone(power, .08, "triangle").value = 91;
      noise(gain(power, .21), "lowpass", 450);
    });
  const wind = gain(master);
  const rush = noise(wind, "bandpass", 500);
  const ambience = gain(master);
  const breeze = noise(ambience, "lowpass", 340);
  const traffic = gain(master);
  noise(traffic, "bandpass", 170);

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
    smooth(recording.playbackRate, .84 + .25 * throttle, .38);
    smooth(power.gain, .43 + throttle * .57, .25);
    const proximity = 1 / (1 + camera.position.length() / 18);
    smooth(wind.gain, (.026 + speed * speed * .21) * proximity);
    smooth(rush, 300 + speed * 920 + 55 * Math.sin(time * 1.9));
    const gust = .75 + .25 * Math.sin(time * .81);
    smooth(breeze, [520, 245, 380, 440][terrain], .45);
    smooth(ambience.gain, (.09 + (1 - proximity) * .12) * gust, .3);
    smooth(traffic.gain, [.035,.075,.13,.055][terrain] * gust, .45);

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
  return { active, update, dispose: () => load.abort() };
}
