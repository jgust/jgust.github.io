/**
 * Audio Manager
 * Priority order when Host clicks Play:
 *   1. Local files loaded on device (iPhone/Android multi-file picker or Mac)
 *   2. Private Supabase Storage bucket (`quiz-audio`, Host-only signed URL)
 *   3. Built-in Web Audio API demo synth fallback (great for testing!)
 */

class QuizAudioManager {
  constructor() {
    this.localFiles = new Map(); // lowercase filename OR stem -> ObjectURL
    this.cloudFiles = new Map(); // lowercase filename OR stem -> exact bucket filename
    this.htmlAudio = new Audio();
    this.htmlAudio.playsInline = true;
    this.isPlaying = false;
    this.onStateChange = null;

    // Demo synth state
    this.audioCtx = null;
    this.synthTimer = null;
    this.synthProgressTimer = null;
    this.synthStart = 0;
    this.synthDuration = 8;

    this.htmlAudio.addEventListener("timeupdate", () => {
      if (this.onStateChange && this.htmlAudio.duration) {
        this.onStateChange({
          playing: !this.htmlAudio.paused,
          progress: this.htmlAudio.currentTime / this.htmlAudio.duration,
          currentTime: this.htmlAudio.currentTime,
          duration: this.htmlAudio.duration
        });
      }
    });

    this.htmlAudio.addEventListener("ended", () => {
      this.isPlaying = false;
      this._emit({
        playing: false,
        progress: 1,
        currentTime: this.htmlAudio.duration || 0,
        duration: this.htmlAudio.duration || 0
      });
    });
  }

  _stem(filename) {
    return String(filename || "").toLowerCase().replace(/\.[^.]+$/, "");
  }

  setCloudFiles(filenames) {
    this.cloudFiles.clear();
    (filenames || []).forEach((name) => {
      const lower = name.toLowerCase();
      this.cloudFiles.set(lower, name);
      this.cloudFiles.set(this._stem(lower), name);
    });
  }

  loadLocalFiles(fileList) {
    for (const url of new Set(this.localFiles.values())) {
      URL.revokeObjectURL(url);
    }
    this.localFiles.clear();

    let count = 0;
    for (const file of fileList) {
      if (/\.(mp3|m4a|wav|ogg|aac)$/i.test(file.name)) {
        const url = URL.createObjectURL(file);
        const lower = file.name.toLowerCase();
        this.localFiles.set(lower, url);
        this.localFiles.set(this._stem(lower), url);
        count++;
      }
    }
    return count;
  }

  _findLocalUrl(filename) {
    if (!filename) return null;
    const lower = filename.toLowerCase();
    return this.localFiles.get(lower) || this.localFiles.get(this._stem(lower)) || null;
  }

  _findCloudName(filename) {
    if (!filename) return null;
    const lower = filename.toLowerCase();
    return this.cloudFiles.get(lower) || this.cloudFiles.get(this._stem(lower)) || null;
  }

  getSourceType(filename) {
    if (!filename) return "demo";
    if (this._findLocalUrl(filename)) return "local";
    if (this._findCloudName(filename)) return "cloud";
    return "demo";
  }

  stop() {
    this.isPlaying = false;
    this.htmlAudio.pause();
    this.htmlAudio.currentTime = 0;
    if (this.synthTimer) {
      clearTimeout(this.synthTimer);
      this.synthTimer = null;
    }
    if (this.synthProgressTimer) {
      clearInterval(this.synthProgressTimer);
      this.synthProgressTimer = null;
    }
    this._emit({ playing: false, progress: 0, currentTime: 0, duration: this.synthDuration });
  }

  async toggle(question, clipOverride) {
    const targetFile = clipOverride?.file || question.audioFile;
    if (this.isPlaying && this.currentFile === targetFile) {
      this.stop();
      return;
    }
    await this.play(question, clipOverride);
  }

  async play(question, clipOverride) {
    this.stop();

    const filename = clipOverride?.file || question.audioFile;
    const demoTrack = clipOverride?.demoTrack || question.demoTrack || "disco";
    this.currentFile = filename;

    const localUrl = this._findLocalUrl(filename);

    if (localUrl) {
      await this._playUrl(localUrl);
      return;
    }

    const cloudName = this._findCloudName(filename);
    if (cloudName && window.quizBackend) {
      const signedUrl = await window.quizBackend.getSignedAudioUrl(cloudName);
      if (signedUrl) {
        await this._playUrl(signedUrl);
        return;
      }
    }

    // Fallback: built-in Web Audio API demo melody
    this._playDemoSynth(demoTrack);
  }

  async _playUrl(url) {
    try {
      this.htmlAudio.src = url;
      await this.htmlAudio.play();
      this.isPlaying = true;
      this._emit({
        playing: true,
        progress: 0,
        currentTime: 0,
        duration: this.htmlAudio.duration || 10
      });
    } catch {
      this.isPlaying = false;
    }
  }

  _playDemoSynth(style) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.audioCtx) this.audioCtx = new AudioCtx();
    if (this.audioCtx.state === "suspended") this.audioCtx.resume();

    const melodies = {
      disco: [261.63, 329.63, 392.00, 440.00, 392.00, 329.63, 523.25, 493.88, 392.00, 440.00, 392.00, 329.63],
      synthwave: [220.00, 220.00, 329.63, 293.66, 261.63, 246.94, 220.00, 329.63, 392.00, 329.63, 293.66, 261.63],
      retro: [349.23, 392.00, 440.00, 523.25, 440.00, 392.00, 349.23, 329.63, 293.66, 329.63, 349.23, 392.00],
      rock: [196.00, 246.94, 293.66, 392.00, 392.00, 349.23, 329.63, 293.66, 246.94, 293.66, 329.63, 392.00]
    };

    const notes = melodies[style] || melodies.disco;
    const step = 0.36;
    const totalDuration = notes.length * step;
    this.synthDuration = totalDuration;
    this.synthStart = performance.now();
    this.isPlaying = true;

    const now = this.audioCtx.currentTime;
    notes.forEach((freq, idx) => {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = style === "synthwave" ? "sawtooth" : style === "rock" ? "square" : "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * step);

      gain.gain.setValueAtTime(0.001, now + idx * step);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * step + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (idx + 0.9) * step);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(now + idx * step);
      osc.stop(now + (idx + 0.95) * step);
    });

    this.synthProgressTimer = setInterval(() => {
      const elapsed = (performance.now() - this.synthStart) / 1000;
      const progress = Math.min(1, elapsed / totalDuration);
      this._emit({ playing: true, progress, currentTime: elapsed, duration: totalDuration });
    }, 80);

    this.synthTimer = setTimeout(() => {
      this.stop();
    }, totalDuration * 1000 + 80);
  }

  _emit(state) {
    if (this.onStateChange) this.onStateChange(state);
  }
}

window.quizAudio = new QuizAudioManager();
