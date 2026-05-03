// ============================================
// BATTLE ROYALE - PROCEDURAL SOUND EFFECTS SYSTEM
// Web Audio API based - no audio files needed
// ============================================

/** Weapon-specific sound profiles for gunshot variation */
interface WeaponSoundProfile {
  /** Duration of the initial noise burst in ms */
  burstDuration: number;
  /** Frequency of the initial noise sweep start */
  sweepStart: number;
  /** Frequency of the noise sweep end */
  sweepEnd: number;
  /** Reverb tail duration in ms */
  reverbDuration: number;
  /** Overall volume 0-1 */
  volume: number;
  /** Noise filter frequency */
  filterFreq: number;
}

const WEAPON_PROFILES: Record<string, WeaponSoundProfile> = {
  pistol: {
    burstDuration: 60,
    sweepStart: 3000,
    sweepEnd: 800,
    reverbDuration: 100,
    volume: 0.35,
    filterFreq: 4000,
  },
  smg: {
    burstDuration: 50,
    sweepStart: 3500,
    sweepEnd: 600,
    reverbDuration: 80,
    volume: 0.3,
    filterFreq: 5000,
  },
  ar: {
    burstDuration: 80,
    sweepStart: 4000,
    sweepEnd: 500,
    reverbDuration: 150,
    volume: 0.4,
    filterFreq: 4500,
  },
  shotgun: {
    burstDuration: 120,
    sweepStart: 2500,
    sweepEnd: 300,
    reverbDuration: 200,
    volume: 0.55,
    filterFreq: 3000,
  },
  sniper: {
    burstDuration: 150,
    sweepStart: 5000,
    sweepEnd: 200,
    reverbDuration: 400,
    volume: 0.6,
    filterFreq: 6000,
  },
  dmr: {
    burstDuration: 100,
    sweepStart: 4500,
    sweepEnd: 400,
    reverbDuration: 250,
    volume: 0.45,
    filterFreq: 5000,
  },
  lmg: {
    burstDuration: 70,
    sweepStart: 3800,
    sweepEnd: 500,
    reverbDuration: 120,
    volume: 0.38,
    filterFreq: 4500,
  },
};

const DEFAULT_WEAPON_PROFILE: WeaponSoundProfile = WEAPON_PROFILES.pistol;

class GameSounds {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private vehicleOsc: OscillatorNode | null = null;
  private vehicleGain: GainNode | null = null;
  private parachuteSource: AudioBufferSourceNode | null = null;
  private parachuteGain: GainNode | null = null;
  private zoneWarningInterval: ReturnType<typeof setInterval> | null = null;

  /** Initialize AudioContext - must be called from a user gesture (click/keypress) */
  init(): void {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.6;
    this.masterGain.connect(this.ctx.destination);
  }

  /** Ensure context is running (resumes suspended state) */
  private ensureContext(): AudioContext {
    if (!this.ctx) {
      this.init();
    }
    if (this.ctx!.state === 'suspended') {
      this.ctx!.resume();
    }
    return this.ctx!;
  }

  /** Create a white noise buffer of given duration in seconds */
  private createNoiseBuffer(duration: number): AudioBuffer {
    const ctx = this.ensureContext();
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  // ========================
  // GUNSHOT - White noise burst with frequency sweep
  // ========================
  playGunshot(weaponType: string): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const profile = WEAPON_PROFILES[weaponType] ?? DEFAULT_WEAPON_PROFILE;

    // White noise burst
    const noiseBuffer = this.createNoiseBuffer(profile.burstDuration / 1000 + 0.05);
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;

    // Bandpass filter for tonal character
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(profile.filterFreq, now);
    filter.frequency.exponentialRampToValueAtTime(profile.sweepEnd, now + profile.burstDuration / 1000);
    filter.Q.value = 1.5;

    // Gain envelope
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(profile.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + profile.burstDuration / 1000);

    noiseSource.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain!);

    noiseSource.start(now);
    noiseSource.stop(now + profile.burstDuration / 1000 + 0.01);

    // Low-frequency thump for impact
    const thumpOsc = ctx.createOscillator();
    thumpOsc.type = 'sine';
    thumpOsc.frequency.setValueAtTime(profile.sweepStart * 0.3, now);
    thumpOsc.frequency.exponentialRampToValueAtTime(60, now + profile.burstDuration / 1000);

    const thumpGain = ctx.createGain();
    thumpGain.gain.setValueAtTime(profile.volume * 0.6, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + profile.burstDuration / 1000 + 0.02);

    thumpOsc.connect(thumpGain);
    thumpGain.connect(this.masterGain!);

    thumpOsc.start(now);
    thumpOsc.stop(now + profile.burstDuration / 1000 + 0.05);

    // Reverb tail (for heavier weapons)
    if (profile.reverbDuration > 100) {
      const reverbNoise = this.createNoiseBuffer(profile.reverbDuration / 1000);
      const reverbSource = ctx.createBufferSource();
      reverbSource.buffer = reverbNoise;

      const reverbFilter = ctx.createBiquadFilter();
      reverbFilter.type = 'lowpass';
      reverbFilter.frequency.value = 800;

      const reverbGain = ctx.createGain();
      reverbGain.gain.setValueAtTime(profile.volume * 0.15, now + profile.burstDuration / 1000);
      reverbGain.gain.exponentialRampToValueAtTime(
        0.001,
        now + profile.burstDuration / 1000 + profile.reverbDuration / 1000
      );

      reverbSource.connect(reverbFilter);
      reverbFilter.connect(reverbGain);
      reverbGain.connect(this.masterGain!);

      reverbSource.start(now + profile.burstDuration / 1000);
      reverbSource.stop(now + profile.burstDuration / 1000 + profile.reverbDuration / 1000);
    }
  }

  // ========================
  // FOOTSTEP - Low frequency thump with quick decay
  // ========================
  playFootstep(): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150 + Math.random() * 50, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.08);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.masterGain!);

    osc.start(now);
    osc.stop(now + 0.12);
  }

  // ========================
  // SPRINT FOOTSTEP - Faster, lighter version
  // ========================
  playSprintFootstep(): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180 + Math.random() * 60, now);
    osc.frequency.exponentialRampToValueAtTime(100, now + 0.06);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.masterGain!);

    osc.start(now);
    osc.stop(now + 0.1);
  }

  // ========================
  // RELOAD - Two quick metallic clicks (square wave)
  // ========================
  playReload(): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    // First click - magazine out
    const click1 = ctx.createOscillator();
    click1.type = 'square';
    click1.frequency.setValueAtTime(1200, now);
    click1.frequency.exponentialRampToValueAtTime(400, now + 0.04);

    const click1Gain = ctx.createGain();
    click1Gain.gain.setValueAtTime(0.2, now);
    click1Gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    click1.connect(click1Gain);
    click1Gain.connect(this.masterGain!);

    click1.start(now);
    click1.stop(now + 0.08);

    // Second click - magazine in / bolt release
    const click2 = ctx.createOscillator();
    click2.type = 'square';
    click2.frequency.setValueAtTime(900, now + 0.15);
    click2.frequency.exponentialRampToValueAtTime(300, now + 0.19);

    const click2Gain = ctx.createGain();
    click2Gain.gain.setValueAtTime(0.25, now + 0.15);
    click2Gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);

    click2.connect(click2Gain);
    click2Gain.connect(this.masterGain!);

    click2.start(now + 0.15);
    click2.stop(now + 0.25);
  }

  // ========================
  // HIT - Short high-frequency blip (when hitting an enemy)
  // ========================
  playHit(): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1800, now);
    osc.frequency.exponentialRampToValueAtTime(1200, now + 0.05);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.masterGain!);

    osc.start(now);
    osc.stop(now + 0.1);
  }

  // ========================
  // KILL - Two-tone rising chime (satisfying confirmation)
  // ========================
  playKill(): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    // First tone
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(800, now);

    const gain1 = ctx.createGain();
    gain1.gain.setValueAtTime(0.3, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc1.connect(gain1);
    gain1.connect(this.masterGain!);

    osc1.start(now);
    osc1.stop(now + 0.18);

    // Second tone - higher pitch for satisfaction
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1200, now + 0.1);

    const gain2 = ctx.createGain();
    gain2.gain.setValueAtTime(0.001, now);
    gain2.gain.setValueAtTime(0.35, now + 0.1);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc2.connect(gain2);
    gain2.connect(this.masterGain!);

    osc2.start(now + 0.1);
    osc2.stop(now + 0.35);
  }

  // ========================
  // DAMAGE - Low rumble when taking damage
  // ========================
  playDamage(): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(100, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.2);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 200;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain!);

    osc.start(now);
    osc.stop(now + 0.3);
  }

  // ========================
  // ZONE WARNING - Ominous pulsing sine wave
  // ========================
  playZoneWarning(): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.setValueAtTime(250, now + 0.2);
    osc.frequency.setValueAtTime(200, now + 0.4);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.1);
    gain.gain.linearRampToValueAtTime(0.001, now + 0.5);

    osc.connect(gain);
    gain.connect(this.masterGain!);

    osc.start(now);
    osc.stop(now + 0.55);
  }

  // ========================
  // GRENADE THROW - Quick whoosh (noise with rising pitch)
  // ========================
  playGrenadeThrow(): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    const noiseBuffer = this.createNoiseBuffer(0.3);
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(500, now);
    filter.frequency.exponentialRampToValueAtTime(2000, now + 0.15);
    filter.Q.value = 2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    noiseSource.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain!);

    noiseSource.start(now);
    noiseSource.stop(now + 0.25);
  }

  // ========================
  // EXPLOSION - Long noise burst with low frequency rumble
  // ========================
  playExplosion(): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    // Main explosion noise
    const noiseBuffer = this.createNoiseBuffer(0.6);
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(3000, now);
    noiseFilter.frequency.exponentialRampToValueAtTime(200, now + 0.4);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.55, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterGain!);

    noiseSource.start(now);
    noiseSource.stop(now + 0.6);

    // Low rumble
    const rumbleOsc = ctx.createOscillator();
    rumbleOsc.type = 'sine';
    rumbleOsc.frequency.setValueAtTime(60, now);
    rumbleOsc.frequency.exponentialRampToValueAtTime(20, now + 0.4);

    const rumbleGain = ctx.createGain();
    rumbleGain.gain.setValueAtTime(0.4, now);
    rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    rumbleOsc.connect(rumbleGain);
    rumbleGain.connect(this.masterGain!);

    rumbleOsc.start(now);
    rumbleOsc.stop(now + 0.5);
  }

  // ========================
  // PICKUP - Quick ascending chime
  // ========================
  playPickup(): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(1400, now + 0.1);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(this.masterGain!);

    osc.start(now);
    osc.stop(now + 0.18);
  }

  // ========================
  // VEHICLE ENGINE - Oscillating frequency based on speed
  // ========================
  playVehicleEngine(speed: number): void {
    const ctx = this.ensureContext();

    // If already playing, update frequency
    if (this.vehicleOsc && this.vehicleGain) {
      const baseFreq = 40 + speed * 2;
      this.vehicleOsc.frequency.setTargetAtTime(baseFreq, ctx.currentTime, 0.1);
      this.vehicleGain.gain.setTargetAtTime(0.08 + speed * 0.003, ctx.currentTime, 0.1);
      return;
    }

    const now = ctx.currentTime;
    const baseFreq = 40 + speed * 2;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(baseFreq, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 300 + speed * 5;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08 + speed * 0.003, now);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain!);

    osc.start(now);

    this.vehicleOsc = osc;
    this.vehicleGain = gain;
  }

  /** Stop the vehicle engine loop */
  stopVehicleEngine(): void {
    if (this.vehicleOsc) {
      this.vehicleOsc.stop();
      this.vehicleOsc.disconnect();
      this.vehicleOsc = null;
    }
    if (this.vehicleGain) {
      this.vehicleGain.disconnect();
      this.vehicleGain = null;
    }
  }

  // ========================
  // PARACHUTE - Filtered white noise (wind rush loop)
  // ========================
  playParachute(): void {
    const ctx = this.ensureContext();

    // If already playing, don't restart
    if (this.parachuteSource) return;

    const now = ctx.currentTime;
    const noiseBuffer = this.createNoiseBuffer(2.0); // 2 second looping buffer
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 800;
    filter.Q.value = 0.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.5);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain!);

    source.start(now);

    this.parachuteSource = source;
    this.parachuteGain = gain;
  }

  /** Stop the parachute wind sound */
  stopParachute(): void {
    if (this.parachuteGain && this.ctx) {
      this.parachuteGain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.5);
    }
    if (this.parachuteSource) {
      try {
        this.parachuteSource.stop(this.ctx!.currentTime + 0.6);
      } catch {
        // Already stopped
      }
      this.parachuteSource.disconnect();
      this.parachuteSource = null;
    }
    if (this.parachuteGain) {
      this.parachuteGain.disconnect();
      this.parachuteGain = null;
    }
  }

  // ========================
  // SUPPLY DROP - High pitched descending tone
  // ========================
  playSupplyDrop(): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    // Descending tone (airplane passing)
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2000, now);
    osc.frequency.exponentialRampToValueAtTime(400, now + 0.5);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

    osc.connect(gain);
    gain.connect(this.masterGain!);

    osc.start(now);
    osc.stop(now + 0.65);

    // Crate landing thud
    const thudOsc = ctx.createOscillator();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(200, now + 0.5);
    thudOsc.frequency.exponentialRampToValueAtTime(40, now + 0.7);

    const thudGain = ctx.createGain();
    thudGain.gain.setValueAtTime(0.3, now + 0.5);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);

    thudOsc.connect(thudGain);
    thudGain.connect(this.masterGain!);

    thudOsc.start(now + 0.5);
    thudOsc.stop(now + 0.8);
  }

  // ========================
  // ZONE WARNING LOOP - Starts periodic zone warning pulses
  // ========================
  startZoneWarningLoop(): void {
    if (this.zoneWarningInterval) return;
    this.playZoneWarning();
    this.zoneWarningInterval = setInterval(() => {
      this.playZoneWarning();
    }, 1500);
  }

  /** Stop the zone warning loop */
  stopZoneWarningLoop(): void {
    if (this.zoneWarningInterval) {
      clearInterval(this.zoneWarningInterval);
      this.zoneWarningInterval = null;
    }
  }

  // ========================
  // CLEANUP - Stop all ongoing sounds
  // ========================
  stopAll(): void {
    this.stopVehicleEngine();
    this.stopParachute();
    this.stopZoneWarningLoop();
  }
}

export const gameSounds = new GameSounds();
