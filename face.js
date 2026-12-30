// The buyer on screen. The person shares the browser tab their AI is talking in, and this file moves the buyer's
// mouth to that sound.
//
// Two open-source libraries do the hard part: TalkingHead draws the character, HeadAudio turns sound into mouth
// shapes. Reading a sound takes a moment, so when this page is the one playing the voice it plays it slightly late.
// If the voice is still coming out of the other tab, nothing is played here, or you'd hear it twice.
//
// The sound stays in this page. Nothing is stored, nothing is uploaded, and the shared picture is ignored.
import { TalkingHead } from './face/talkinghead/talkinghead.mjs';
import { HeadAudio } from './face/headaudio/headaudio.min.mjs';

const VOICE_LATE_BY = 0.1; // seconds
const STAND = 'straight';  // the library's calmest pose; the others sway out of the picture
const here = name => new URL('./face/' + name, import.meta.url).href;

class Buyer {
  constructor(box) {
    this.audio = new AudioContext({ latencyHint: 'interactive' });
    this.ear = this.audio.createGain(); // everything the buyer "says" passes through here
    this.gauge = this.audio.createAnalyser();
    this.samples = new Float32Array(this.gauge.fftSize);
    this.ear.connect(this.gauge);
    // Feed the ear constant zeros, otherwise the lip reader gets no signal between words and leaves the mouth open.
    const zeros = this.audio.createConstantSource();
    zeros.offset.value = 0;
    zeros.connect(this.ear);
    zeros.start();

    this.figure = new TalkingHead(box, {
      lipsyncModules: ['en'],
      audioCtx: this.audio,
      cameraRotateEnable: false,
      cameraView: 'upper',
      cameraDistance: -0.8,
      lightAmbientIntensity: 0.9,
      lightDirectIntensity: 15,
      lightDirectColor: '#fff6ea',
      modelPixelRatio: 1 / Math.max(1, devicePixelRatio / 1.5),
    });
    this.shared = null;
    this.quietSince = 0;
  }

  async load() {
    const { figure } = this;
    for (const move of figure.animMoods.neutral.anims) {
      if (move.name === 'pose') move.alt = [{ vs: { pose: [STAND] }, delay: 20000 }];
    }
    figure.poseCurrentTemplate = figure.poseTemplates[STAND];
    figure.poseName = STAND;
    await figure.showAvatar({
      url: here('buyer.glb'),
      body: 'M',
      lipsyncLang: 'en',
      avatarMood: 'neutral',
      avatarSpeakingEyeContact: 0.8,
      avatarIdleEyeContact: 0.7,
      // The library lowers the eyelids a little by default, which makes this character look sleepy.
      baseline: { eyeBlinkRight: 0, eyeBlinkLeft: 0 },
    });

    await this.audio.audioWorklet.addModule(here('headaudio/headworklet.min.mjs'));
    const reader = new HeadAudio(this.audio);
    await reader.loadModel(here('headaudio/model-en-mixed.bin'));
    this.ear.connect(reader);
    reader.onvalue = (shape, amount) => {
      const muscle = figure.mtAvatar[shape];
      if (!muscle) return;
      muscle.newvalue = amount;
      muscle.needsUpdate = true;
    };
    reader.onended = () => { this.quietSince = performance.now(); };
    reader.onstarted = () => { if (performance.now() - this.quietSince > 400) figure.lookAtCamera(700); };
    figure.opt.update = elapsed => reader.update(elapsed);
    return this;
  }

  /** Opens the browser's "pick a tab" window, so call it from a click. `whenOver` runs if the sharing stops. */
  async connect(whenOver) {
    this.hangUp();
    this.audio.resume();
    const stream = await navigator.mediaDevices.getDisplayMedia(whatToShare());
    const [voice] = stream.getAudioTracks();
    if (!voice) {
      for (const track of stream.getTracks()) track.stop();
      const problem = new Error('Shared without sound');
      problem.name = 'NoSound';
      throw problem;
    }
    const tap = this.audio.createMediaStreamSource(new MediaStream([voice]));
    tap.connect(this.ear);
    let speaker = null;
    if (voice.getSettings().suppressLocalAudioPlayback) {
      speaker = this.audio.createDelay();
      speaker.delayTime.value = VOICE_LATE_BY;
      tap.connect(speaker);
      speaker.connect(this.audio.destination);
    }
    this.shared = { stream, tap, speaker };
    for (const track of stream.getTracks()) track.onended = () => { this.hangUp(); whenOver(); };
  }

  hangUp() {
    if (!this.shared) return;
    const { stream, tap, speaker } = this.shared;
    this.shared = null;
    for (const track of stream.getTracks()) { track.onended = null; track.stop(); }
    tap.disconnect();
    if (speaker) speaker.disconnect();
  }

  /** The loudest sample heard right now, 0 to 1. */
  level() {
    this.gauge.getFloatTimeDomainData(this.samples);
    return this.samples.reduce((top, s) => Math.max(top, Math.abs(s)), 0);
  }
}

function whatToShare() {
  const ask = {
    audio: { suppressLocalAudioPlayback: true, noiseSuppression: false, echoCancellation: false, autoGainControl: false },
    video: { frameRate: 1, displaySurface: 'browser' },
    systemAudio: 'include',
    surfaceSwitching: 'exclude',
    selfBrowserSurface: 'exclude',
  };
  // Without this, Chrome jumps to the tab that was picked. The name of the setting changed between versions.
  if (window.CaptureController && CaptureController.prototype.setFocusBehavior) {
    ask.controller = new CaptureController();
    try { ask.controller.setFocusBehavior('focus-capturing-application'); } catch {
      try { ask.controller.setFocusBehavior('no-focus-change'); } catch { /* Chrome jumps; the steps on the page say so */ }
    }
  }
  return ask;
}

export function createFace(box) {
  return new Buyer(box).load();
}
