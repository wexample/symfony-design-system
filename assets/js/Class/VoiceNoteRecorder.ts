// A voice recorded as one file — a voice note, joined to a message as any
// file —, from the microphone, until stopped or its longest (`maxMs`): one
// forgotten does not record for ever. The browser asks for the microphone
// once, on a page served securely (https, or the machine's own); the
// recording ends with the microphone released.
//
// `start()` begins it — asking for the microphone —, `stop()` ends it and
// gives the file; reached its longest, it stops on its own and hands the
// file to `onLimit`. `onTick` is told the time recorded, every second. The
// file says it is a voice note (`VoiceNoteRecorder.isVoiceNote()`): what
// sends it may say so, and what shows it show its words instead.
export default class VoiceNoteRecorder {
  private recorder: MediaRecorder | null = null;

  private stream: MediaStream | null = null;

  private chunks: Blob[] = [];

  private startedAt: number = 0;

  private timer: number | null = null;

  private stopping: Promise<File> | null = null;

  private readonly options: {
    maxMs: number;
    onTick?: (elapsedMs: number) => void;
    onLimit?: (file: File) => void;
  };

  constructor(options: VoiceNoteRecorder['options']) {
    this.options = options;
  }

  // The files recorded here, as long as they live.
  private static readonly voiceNotes: WeakSet<File> = new WeakSet();

  // Whether a file is a voice recorded here, not one picked.
  public static isVoiceNote(file: File): boolean {
    return VoiceNoteRecorder.voiceNotes.has(file);
  }

  // Whether this browser records at all, and lets this page do it.
  public static isSupported(): boolean {
    return typeof window !== 'undefined'
      && window.isSecureContext
      && typeof MediaRecorder !== 'undefined'
      && Boolean(navigator.mediaDevices?.getUserMedia);
  }

  public isRecording(): boolean {
    return this.recorder !== null && this.stopping === null;
  }

  public async start(): Promise<void> {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.chunks = [];
    this.recorder = new MediaRecorder(this.stream, { mimeType: VoiceNoteRecorder.mimeType() ?? undefined });
    this.recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        this.chunks.push(event.data);
      }
    };
    // A chunk a second: a recording stopped short of one still holds what was said.
    this.recorder.start(1000);
    this.startedAt = Date.now();
    this.timer = window.setInterval(() => this.tick(), 1000);
  }

  // The recording ended, as one file — `voice-<date>.webm` —, the microphone released.
  public stop(): Promise<File> {
    if (this.stopping) {
      return this.stopping;
    }

    const recorder = this.recorder;

    if (!recorder) {
      return Promise.reject(new Error('Not recording.'));
    }

    this.stopping = new Promise<File>((resolve) => {
      // The last chunk is handed after the stop, before `stop` is said.
      recorder.onstop = () => {
        const type = recorder.mimeType || 'audio/webm';
        const extension = type.includes('ogg') ? 'ogg' : type.includes('mp4') ? 'm4a' : 'webm';
        const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');

        const file = new File(this.chunks, `voice-${stamp}.${extension}`, { type: type.split(';')[0] });
        VoiceNoteRecorder.voiceNotes.add(file);
        resolve(file);
        this.release();
      };
    });
    recorder.stop();

    return this.stopping;
  }

  // Stopped and dropped: nothing kept, the microphone released.
  public cancel(): void {
    if (this.recorder && this.recorder.state !== 'inactive') {
      this.recorder.onstop = null;
      this.recorder.stop();
    }

    this.release();
  }

  private async tick(): Promise<void> {
    const elapsed = Date.now() - this.startedAt;
    this.options.onTick?.(elapsed);

    if (elapsed >= this.options.maxMs && !this.stopping) {
      this.options.onLimit?.(await this.stop());
    }
  }

  private release(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }

    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.recorder = null;
    this.stopping = null;
  }

  // What this browser records a voice as, the first it knows: opus, as most do.
  private static mimeType(): string | null {
    return ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4']
      .find((type) => MediaRecorder.isTypeSupported(type)) ?? null;
  }
}
