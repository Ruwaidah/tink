class SnakeAudio {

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

        if (!AudioContext) {
            return null;
        }

        if (!this.context) {
            this.context = new AudioContext();
        }

        if (this.context.state === 'suspended') {
            this.context.resume().catch(() => { });
        }

        return this.context;
    }


    playTone(frequency, endFrequency, duration, volume, type, delay = 0) {

        const context = this.init();

        if (!context) return;

        const now = context.currentTime + delay;

        const oscillator = context.createOscillator();
        const gain = context.createGain();

        oscillator.type = type;

        oscillator.frequency.setValueAtTime(
            frequency,
            now
        );

        oscillator.frequency.exponentialRampToValueAtTime(
            endFrequency,
            now + duration
        );

        gain.gain.setValueAtTime(0.001, now);

        gain.gain.linearRampToValueAtTime(
            volume,
            now + 0.01
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            now + duration
        );

        oscillator.connect(gain);
        gain.connect(context.destination);

        oscillator.start(now);
        oscillator.stop(now + duration);
    }


    // Energy node collection

    playEat() {

        this.playTone(
            520,
            880,
            0.1,
            0.16,
            'triangle'
        );

    }

    playPrism() {

        const notes = [
            440,
            660,
            880,
            1320
        ];

        notes.forEach((frequency, index) => {

            this.playTone(
                frequency,
                frequency * 1.15,
                0.20,
                0.10,
                'sine',
                index * 0.08
            );

        });

    }


    // Growing snake melody

    playGrow(length) {

        const baseFrequency =
            587.33 + Math.min(length * 8, 220);

        const notes = [
            baseFrequency,
            baseFrequency * 1.25,
            baseFrequency * 1.5
        ];

        notes.forEach((frequency, index) => {

            this.playTone(
                frequency,
                frequency,
                0.16,
                0.10,
                'sine',
                0.055 + index * 0.055
            );

        });

    }


    // New personal best

    playHighScore() {

        const notes = [
            523.25,
            659.25,
            783.99,
            1046.50
        ];

        notes.forEach((frequency, index) => {

            this.playTone(
                frequency,
                frequency,
                0.22,
                0.10,
                'sine',
                index * 0.12
            );

        });

    }

    playOverdrive() {

        const notes = [
            330,
            440,
            660,
            880,
            1320
        ];

        notes.forEach((frequency, index) => {

            this.playTone(
                frequency,
                frequency * 1.2,
                0.25,
                0.08,
                'triangle',
                index * 0.07
            );

        });

        this.playTone(
            110,
            220,
            0.4,
            0.07,
            'sine'
        );
    }

    playShield() {

        [440, 660, 880].forEach((frequency, index) => {

            this.playTone(
                frequency,
                frequency * 1.25,
                0.3,
                0.10,
                'sine',
                index * 0.09
            );

        });

    }


    playShieldBreak() {

        this.playTone(
            880,
            220,
            0.35,
            0.12,
            'triangle'
        );

        this.playTone(
            440,
            110,
            0.4,
            0.08,
            'sine',
            0.08
        );

    }

    // Collision explosion

    playGameOver() {

        const context = this.init();

        if (!context) return;

        const now = context.currentTime;
        const duration = 0.55;

        const bufferSize = Math.floor(
            context.sampleRate * duration
        );

        const noiseBuffer = context.createBuffer(
            1,
            bufferSize,
            context.sampleRate
        );

        const data = noiseBuffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {

            data[i] =
                (Math.random() * 2 - 1) *
                Math.pow(1 - i / bufferSize, 1.4);

        }

        const noise = context.createBufferSource();

        noise.buffer = noiseBuffer;

        const lowpass = context.createBiquadFilter();

        lowpass.type = 'lowpass';

        lowpass.frequency.setValueAtTime(
            680,
            now
        );

        lowpass.frequency.exponentialRampToValueAtTime(
            48,
            now + duration
        );

        const gain = context.createGain();

        gain.gain.setValueAtTime(0.28, now);

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            now + duration
        );

        noise.connect(lowpass);
        lowpass.connect(gain);
        gain.connect(context.destination);

        noise.start(now);
        noise.stop(now + duration);


        // Deep bass impact

        this.playTone(
            135,
            34,
            0.35,
            0.16,
            'sawtooth'
        );

    }


    // Game start and restart

    playStart() {

        this.playTone(
            440,
            660,
            0.12,
            0.10,
            'triangle'
        );

        this.playTone(
            660,
            880,
            0.16,
            0.10,
            'sine',
            0.10
        );

    }


    // Pause and resume

    playPause() {

        this.playTone(
            500,
            300,
            0.12,
            0.08,
            'triangle'
        );

    }

}


window.snakeAudio = new SnakeAudio();