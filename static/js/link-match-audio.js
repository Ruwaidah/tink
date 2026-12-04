class LinkMatchAudio {

    constructor() {

        this.context = null;

    }


    init() {

        if (window.sound?.enabled === false) {
            return null;
        }

        const AudioContext =
            window.AudioContext ||
            window.webkitAudioContext;

        if (!AudioContext) return null;

        if (!this.context) {

            this.context = new AudioContext();

        }

        if (this.context.state === 'suspended') {

            this.context.resume().catch(() => { });

        }

        return this.context;

    }


    playNoise(
        duration,
        frequency,
        endFrequency,
        volume,
        delay = 0
    ) {

        const ctx = this.init();

        if (!ctx) return;

        const start = ctx.currentTime + delay;

        const buffer = ctx.createBuffer(
            1,
            Math.ceil(ctx.sampleRate * duration),
            ctx.sampleRate
        );

        const data = buffer.getChannelData(0);

        for (let i = 0; i < data.length; i++) {

            data[i] = Math.random() * 2 - 1;

        }

        const source = ctx.createBufferSource();

        source.buffer = buffer;

        const filter = ctx.createBiquadFilter();

        filter.type = 'bandpass';

        filter.frequency.setValueAtTime(
            frequency,
            start
        );

        filter.frequency.exponentialRampToValueAtTime(
            endFrequency,
            start + duration
        );

        filter.Q.value = 0.8;

        const gain = ctx.createGain();

        gain.gain.setValueAtTime(
            0.001,
            start
        );

        gain.gain.linearRampToValueAtTime(
            volume,
            start + duration * 0.15
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            start + duration
        );

        source.connect(filter);

        filter.connect(gain);

        gain.connect(ctx.destination);

        source.start(start);

        source.stop(start + duration);

    }


    // Cards sliding together

    playGather() {

        for (let i = 0; i < 6; i++) {

            this.playNoise(
                0.06,
                1400,
                450,
                0.08,
                i * 0.06
            );

        }

    }

    // Rapid card shuffling

    playShuffle() {

        for (let i = 0; i < 14; i++) {

            this.playNoise(
                0.065,
                1100 + Math.random() * 400,
                350,
                0.045,
                i * 0.045
            );

        }

    }


    // Individual card landing

    playDeal() {

        // Soft card landing

        this.playNoise(
            0.065,
            550,
            180,
            0.07
        );

        // Gentle paper contact

        this.playNoise(
            0.025,
            1400,
            500,
            0.025
        );

    }

    playFlip() {

        this.playNoise(
            0.09,
            850,
            250,
            0.045
        );

    }

    playMatch() {

        const ctx = this.init();

        if (!ctx) return;

        const notes = [659.25, 880];

        notes.forEach((frequency, index) => {

            const oscillator =
                ctx.createOscillator();

            const gain = ctx.createGain();

            const start =
                ctx.currentTime + index * 0.08;

            oscillator.type = 'sine';

            oscillator.frequency.value = frequency;

            gain.gain.setValueAtTime(0.001, start);

            gain.gain.linearRampToValueAtTime(
                0.045,
                start + 0.015
            );

            gain.gain.exponentialRampToValueAtTime(
                0.001,
                start + 0.25
            );

            oscillator.connect(gain);

            gain.connect(ctx.destination);

            oscillator.start(start);

            oscillator.stop(start + 0.25);

        });

    }

    playMismatch() {

        this.playNoise(
            0.12,
            400,
            140,
            0.035
        );

    }


    // Board ready chime

    playReady() {

        const ctx = this.init();

        if (!ctx) return;

        const notes = [523.25, 659.25, 783.99];

        notes.forEach((frequency, index) => {

            const oscillator =
                ctx.createOscillator();

            const gain = ctx.createGain();

            const start =
                ctx.currentTime + index * 0.09;

            oscillator.type = 'sine';

            oscillator.frequency.value = frequency;

            gain.gain.setValueAtTime(
                0.06,
                start
            );

            gain.gain.exponentialRampToValueAtTime(
                0.001,
                start + 0.3
            );

            oscillator.connect(gain);

            gain.connect(ctx.destination);

            oscillator.start(start);

            oscillator.stop(start + 0.3);

        });

    }

}


window.linkMatchAudio = new LinkMatchAudio();