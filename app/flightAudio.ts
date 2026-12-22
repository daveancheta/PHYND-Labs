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

  // Short, synthesized sound effects. Reuse the samples for every showing.
  // Their cues are dispatched by the animation clock, not browser timeouts.
  function cueBuffer(impact: boolean) {
    const rate = ctx.sampleRate;
    const sample = ctx.createBuffer(1, Math.floor(rate * (impact ? 3.1 : 1.35)), rate);
    const channel = sample.getChannelData(0);
    let low = 0, mid = 0;
    for (let i = 0; i < channel.length; i++) {
      const t = i / rate;
      const n = samples[i];
      low += (n - low) * .021;
      mid += (n - mid) * .23;
      const attack = Math.min(1, t * 210);
      if (impact) {
        const sub = Math.sin(2*Math.PI*(42*t + 5*(1-Math.exp(-t*14))));
        const echo = i > rate*.24 ? channel[i-Math.floor(rate*.24)] * .25 : 0;
        channel[i] = attack * Math.tanh(
          (n*.65 + mid*.9)*Math.exp(-t*18) + sub*.83*Math.exp(-t*6)
          + low*4.7*Math.exp(-t*1.8) + mid*.46*Math.exp(-t*3.5) + echo,
        );
      } else {
        channel[i] = attack * Math.tanh((mid+low*3+n*.16)*Math.exp(-t*3.5) +
          .2*Math.sin(2*Math.PI*(260*t-66*t*t))*Math.exp(-t*5));
      }
    }
    return sample;
  }
  const drop=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.32),ctx.sampleRate);
  const dropSamples=drop.getChannelData(0);
  for(let i=0;i<dropSamples.length;i++){
    const t=i/ctx.sampleRate;
    dropSamples[i]=.4*Math.exp(-28*t)*(Math.sin(1370*t)+Math.sin(3700*t))+
      (t>.055?.3*Math.exp(-34*(t-.055))*Math.sin(740*(t-.055)):0);
  }
  const impact=cueBuffer(true);
  const cues = { launch: cueBuffer(false), drop, impact, heavy:impact };
  const effects = gain(master, .77);
  const voices = new Set<AudioBufferSourceNode>();
  function clearCues(){
    for (const voice of voices) {
      voice.stop();
      voice.disconnect();
    }
    voices.clear();
  }
  function cue(key: keyof typeof cues, replay:boolean) {
    if (ctx.state !== "running") return;
    const voice = ctx.createBufferSource();
    voice.buffer = cues[key];
    voice.playbackRate.value = (replay ? .76 : 1)*(key==="heavy"?.78:1);
    voice.connect(effects);
    voices.add(voice);
    voice.onended = () => { voice.disconnect(); voices.delete(voice); };
    voice.start();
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
    if (!value) { lastGear = undefined; clearCues(); }
  }
  function update(camera: PerspectiveCamera, throttle: number, speed: number,
    gear: number, time: number) {
    if (ctx.state !== "running") {
      clearCues();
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
    smooth(breeze, 305, .45);
    smooth(ambience.gain, (.09 + (1 - proximity) * .12) * gust, .3);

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
  return { active, update, cue, clearCues, dispose() { load.abort(); clearCues(); } };
}
