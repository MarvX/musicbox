export type NavaAudioGraph = {
  context: AudioContext;
  source: MediaElementAudioSourceNode;
  analyser: AnalyserNode;
  gain: GainNode;
  element: HTMLAudioElement;
};

/** One media-element source and analyser per audio element, created only after a user gesture. */
export function ensureAudioGraph(
  element: HTMLAudioElement,
  existing: NavaAudioGraph | null,
): NavaAudioGraph | null {
  if (existing?.element === element) return existing;
  const AudioContextConstructor = window.AudioContext;
  if (!AudioContextConstructor) return null;
  const context = new AudioContextConstructor();
  const source = context.createMediaElementSource(element);
  const analyser = context.createAnalyser();
  const gain = context.createGain();
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.78;
  gain.gain.value = 1;
  source.connect(analyser);
  analyser.connect(gain);
  gain.connect(context.destination);
  return { context, source, analyser, gain, element };
}