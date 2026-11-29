class SnakeEffects {

    constructor(canvas, gridSize = 20) {

        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');

        this.gridSize = gridSize;
        this.size = 400;
        this.cellSize = this.size / gridSize;

        this.particles = [];
        this.floatingTexts = [];
        this.energyWaves = [];
        this.growthTime = -Infinity;

        this.reducedMotion = window.matchMedia(
            '(prefers-reduced-motion: reduce)'
        ).matches;

        this.resize();

        window.addEventListener('resize', () => {
            this.resize();
        });

    }

    resize() {

        const rect = this.canvas.getBoundingClientRect();

        const dpr = Math.min(
            window.devicePixelRatio || 1,
            2
        );

        this.canvas.width = Math.max(
            1, Math.round(rect.width * dpr)
        );

        this.canvas.height = Math.max(
            1, Math.round(rect.height * dpr)
        );

        this.ctx.setTransform(
            this.canvas.width / this.size,
            0,
            0,
            this.canvas.height / this.size,
            0,
            0
        );

    }

    getCenter(position) {

        return {
            x: (position.x + 0.5) * this.cellSize,
            y: (position.y + 0.5) * this.cellSize
        };

    }

    // Blueprint grid

    drawGrid() {

        const ctx = this.ctx;

        ctx.fillStyle = '#0f1923';

        ctx.fillRect(
            0, 0, this.size, this.size
        );

        ctx.save();

        for (let i = 0; i <= this.gridSize; i++) {

            const position = i * this.cellSize;

            ctx.strokeStyle = i % 5 === 0
                ? 'rgba(64, 196, 255, 0.18)'
                : 'rgba(226, 241, 255, 0.07)';

            ctx.lineWidth = 1;

            ctx.beginPath();

            ctx.moveTo(position, 0);
            ctx.lineTo(position, this.size);

            ctx.moveTo(0, position);
            ctx.lineTo(this.size, position);

            ctx.stroke();

        }

        ctx.restore();

    }

    // Create the animated Shield Node
    drawShieldNode(food, now) {

        const ctx = this.ctx;

        const { x, y } = this.getCenter(food);

        const radius = this.cellSize * 0.42;

        const pulse = this.reducedMotion
            ? 0.5
            : (Math.sin(now * 0.006) + 1) / 2;

        ctx.save();

        ctx.translate(x, y);

        // Green energy glow

        const glow = ctx.createRadialGradient(
            0, 0, 0,
            0, 0, radius * 3
        );

        glow.addColorStop(0, '#6ee7b7');
        glow.addColorStop(0.3, '#10b98188');
        glow.addColorStop(1, '#10b98100');

        ctx.fillStyle = glow;

        ctx.beginPath();

        ctx.arc(
            0, 0,
            radius * 3,
            0, Math.PI * 2
        );

        ctx.fill();

        // Rotating protective ring

        ctx.save();

        if (!this.reducedMotion) {
            ctx.rotate(now * 0.002);
        }

        ctx.strokeStyle = '#34d399';

        ctx.setLineDash([3, 4]);

        ctx.lineWidth = 1.5;

        ctx.beginPath();

        ctx.arc(
            0, 0,
            radius * (1.5 + pulse * 0.3),
            0, Math.PI * 2
        );

        ctx.stroke();

        ctx.restore();

        // Shield symbol

        ctx.shadowColor = '#34d399';
        ctx.shadowBlur = 12;

        ctx.fillStyle = '#10b981';
        ctx.strokeStyle = '#a7f3d0';

        ctx.beginPath();

        ctx.moveTo(0, -radius);

        ctx.lineTo(radius * 0.85, -radius * 0.6);

        ctx.lineTo(radius * 0.85, radius * 0.2);

        ctx.quadraticCurveTo(
            radius * 0.7, radius * 0.8,
            0, radius
        );

        ctx.quadraticCurveTo(
            -radius * 0.7, radius * 0.8,
            -radius * 0.85, radius * 0.2
        );

        ctx.lineTo(-radius * 0.85, -radius * 0.6);

        ctx.closePath();

        ctx.fill();
        ctx.stroke();

        // Checkmark

        ctx.shadowBlur = 0;

        ctx.strokeStyle = '#ffffff';

        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';

        ctx.beginPath();

        ctx.moveTo(-radius * 0.4, 0);
        ctx.lineTo(-radius * 0.1, radius * 0.35);
        ctx.lineTo(radius * 0.45, -radius * 0.35);

        ctx.stroke();

        ctx.restore();

    }

    onShieldBreak(position, now) {

        this.createBurst(

            position,

            [
                '#34d399',
                '#6ee7b7',
                '#a7f3d0',
                '#ffffff'
            ],

            50,

            now

        );

        const center = this.getCenter(position);

        this.floatingTexts.push({

            text: 'SAVED!',

            x: center.x,

            y: center.y,

            color: '#6ee7b7',

            start: now,

            duration: 1000

        });

    }

    // Glowing animated food
    drawFood(food, now) {

        if (!food) return;

        if (food.type === 'shield') {

            this.drawShieldNode(food, now);

            return;

        }

        const ctx = this.ctx;

        const { x, y } = this.getCenter(food);

        const isSpecial = food.type === 'prism';

        const color = isSpecial
            ? '#c084fc'
            : '#ffd740';

        const coreColor = isSpecial
            ? '#f3e8ff'
            : '#fff8c5';

        const pulse = this.reducedMotion
            ? 0.5
            : (Math.sin(now * 0.006) + 1) / 2;

        const radius = this.cellSize * 0.4;

        ctx.save();

        // Energy glow

        const glow = ctx.createRadialGradient(
            x, y, 0,
            x, y, radius * 2.5
        );

        glow.addColorStop(0, coreColor);
        glow.addColorStop(0.3, color);
        glow.addColorStop(1, `${color}00`);

        ctx.fillStyle = glow;

        ctx.beginPath();

        ctx.arc(
            x, y,
            radius * (1.8 + pulse * 0.6),
            0, Math.PI * 2
        );

        ctx.fill();

        // Pulsing energy ring

        ctx.strokeStyle = color;

        ctx.globalAlpha = 0.8 - pulse * 0.5;

        ctx.lineWidth = 1.5;

        ctx.beginPath();

        ctx.arc(
            x, y,
            radius * (1 + pulse * 0.65),
            0, Math.PI * 2
        );

        ctx.stroke();

        ctx.globalAlpha = 1;


        if (isSpecial) {

            ctx.translate(x, y);

            if (!this.reducedMotion) {
                ctx.rotate(now * 0.002);
            }

            // Rotating outer ring

            ctx.strokeStyle = '#c084fc';

            ctx.setLineDash([4, 5]);

            ctx.beginPath();

            ctx.arc(
                0, 0,
                radius * 1.9,
                0, Math.PI * 2
            );

            ctx.stroke();

            ctx.setLineDash([]);


            // Crystal-shaped energy core

            ctx.shadowColor = '#c084fc';
            ctx.shadowBlur = 12;

            ctx.fillStyle = '#c084fc';
            ctx.strokeStyle = '#f3e8ff';

            ctx.beginPath();

            ctx.moveTo(0, -radius);
            ctx.lineTo(radius * 0.75, 0);
            ctx.lineTo(0, radius);
            ctx.lineTo(-radius * 0.75, 0);

            ctx.closePath();

            ctx.fill();
            ctx.stroke();

        } else {

            // Regular energy core

            ctx.fillStyle = coreColor;

            ctx.beginPath();

            ctx.arc(
                x, y,
                radius * 0.45,
                0, Math.PI * 2
            );

            ctx.fill();

        }

        ctx.restore();

    }

    // Smooth interpolation between grid positions

    interpolateSnake(snake, previousSnake, progress) {

        const alpha = Math.max(
            0, Math.min(1, progress)
        );

        return snake.map((segment, index) => {

            const previous =
                previousSnake[index] ||
                previousSnake[previousSnake.length - 1] ||
                segment;

            return this.getCenter({

                x: previous.x +
                    (segment.x - previous.x) * alpha,

                y: previous.y +
                    (segment.y - previous.y) * alpha

            });

        });

    }

    // Continuous curved body

    drawBodyPath(points) {

        const ctx = this.ctx;

        ctx.beginPath();

        ctx.moveTo(
            points[0].x,
            points[0].y
        );

        for (let i = 1; i < points.length - 1; i++) {

            const middleX =
                (points[i].x + points[i + 1].x) / 2;

            const middleY =
                (points[i].y + points[i + 1].y) / 2;

            ctx.quadraticCurveTo(
                points[i].x,
                points[i].y,
                middleX,
                middleY
            );

        }

        const tail = points[points.length - 1];

        ctx.lineTo(tail.x, tail.y);

    }

    getComboColors(combo, gameOver) {

        if (gameOver) {
            return {
                tail: '#991b1b',
                body: '#ef4444',
                head: '#ff5252',
                glow: '#ff5252'
            };
        }

        if (combo === 3) {
            return {
                tail: '#b45309',
                body: '#fff3b0',
                head: '#ffd740',
                glow: '#ffd740'
            };
        }

        if (combo === 2) {
            return {
                tail: '#6d28d9',
                body: '#e9d5ff',
                head: '#c084fc',
                glow: '#a855f7'
            };
        }

        return {
            tail: '#285c91',
            body: '#7dd3fc',
            head: '#40c4ff',
            glow: '#40c4ff'
        };

    }

    drawShieldAura(points, now) {

        const ctx = this.ctx;

        const head = points[0];

        const pulse = this.reducedMotion
            ? 0.5
            : (Math.sin(now * 0.006) + 1) / 2;

        ctx.save();

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Outer energy glow

        ctx.shadowColor = '#34d399';

        ctx.shadowBlur = 15 + pulse * 12;

        ctx.strokeStyle = 'rgba(52, 211, 153, 0.25)';

        ctx.lineWidth = this.cellSize * 2;

        this.drawBodyPath(points);

        ctx.stroke();


        // Solid protective outline

        ctx.shadowBlur = 8;

        ctx.strokeStyle = '#6ee7b7';

        ctx.lineWidth = this.cellSize * 1.65;

        this.drawBodyPath(points);

        ctx.stroke();


        // Transparent-looking inner shield

        ctx.shadowBlur = 0;

        ctx.strokeStyle = '#174438';

        ctx.lineWidth = this.cellSize * 1.45;

        this.drawBodyPath(points);

        ctx.stroke();


        // Moving electrical energy

        ctx.strokeStyle = '#a7f3d0';

        ctx.globalAlpha = 0.35 + pulse * 0.35;

        ctx.lineWidth = this.cellSize * 1.3;

        ctx.setLineDash([3, 7]);

        ctx.lineDashOffset = this.reducedMotion
            ? 0
            : -now * 0.035;

        this.drawBodyPath(points);

        ctx.stroke();

        ctx.setLineDash([]);

        ctx.globalAlpha = 1;


        // Inner barrier separation

        ctx.strokeStyle = '#174438';

        ctx.lineWidth = this.cellSize * 1.05;

        this.drawBodyPath(points);

        ctx.stroke();


        // Protective bubble around the head

        ctx.shadowColor = '#34d399';

        ctx.shadowBlur = 15;

        ctx.fillStyle = 'rgba(52, 211, 153, 0.12)';

        ctx.strokeStyle = '#a7f3d0';

        ctx.lineWidth = 1.8;

        ctx.beginPath();

        ctx.arc(
            head.x,
            head.y,
            this.cellSize * (0.95 + pulse * 0.08),
            0,
            Math.PI * 2
        );

        ctx.fill();
        ctx.stroke();

        ctx.restore();

    }

    drawSnake(
        snake,
        previousSnake,
        progress,
        direction,
        now,
        gameOver,
        combo = 1,
        shieldActive = false
    ) {

        if (!snake.length) return;

        const ctx = this.ctx;

        const colors = this.getComboColors(
            combo,
            gameOver
        );

        const points = this.interpolateSnake(
            snake,
            previousSnake,
            progress
        );

        const head = points[0];

        const tail = points[points.length - 1];

        const bodyWidth = this.cellSize * 0.72;

        // Smooth tail extension

        const growthAge = now - this.growthTime;

        if (
            growthAge < 280 &&
            points.length > 1 &&
            !this.reducedMotion
        ) {

            const previousTail = points[points.length - 2];

            const t = Math.max(0, growthAge / 280);

            const spring =
                1 - Math.pow(1 - t, 3);

            tail.x = previousTail.x +
                (tail.x - previousTail.x) * spring;

            tail.y = previousTail.y +
                (tail.y - previousTail.y) * spring;

        }

        if (shieldActive && !gameOver) {

            this.drawShieldAura(points, now);

        }

        ctx.save();

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Soft outer glow

        ctx.shadowColor = colors.glow;

        ctx.shadowBlur = this.reducedMotion
            ? 10
            : 16 + (combo - 1) * 8 +
            Math.sin(now * 0.008) * 4;

        ctx.strokeStyle = colors.head;

        ctx.lineWidth = bodyWidth;

        this.drawBodyPath(points);

        ctx.stroke();

        // Gradient body

        ctx.shadowBlur = 0;

        const gradient = ctx.createLinearGradient(
            tail.x, tail.y,
            head.x, head.y
        );

        gradient.addColorStop(0, colors.tail);

        gradient.addColorStop(0.5, colors.body);

        gradient.addColorStop(1, colors.head);

        ctx.strokeStyle = gradient;

        // ctx.strokeStyle = gameOver
        //     ? '#ef4444'
        //     : gradient;

        ctx.lineWidth = bodyWidth;

        this.drawBodyPath(points);

        ctx.stroke();

        // Reflective inner ink line

        ctx.strokeStyle = 'rgba(255,255,255,0.22)';

        ctx.lineWidth = bodyWidth * 0.25;

        this.drawBodyPath(points);

        ctx.stroke();

        ctx.restore();


        this.drawEnergyWaves(points, now);

        this.drawHead(
            head,
            direction,
            now,
            gameOver,
            combo
        );

    }

    // Snake personality and blinking eyes

    drawHead(head, direction, now, gameOver, combo = 1) {

        const ctx = this.ctx;

        const colors = this.getComboColors(
            combo,
            gameOver
        );

        const angles = {
            RIGHT: 0,
            DOWN: Math.PI / 2,
            LEFT: Math.PI,
            UP: -Math.PI / 2
        };

        const radius = this.cellSize * 0.46;

        ctx.save();

        ctx.translate(head.x, head.y);

        ctx.rotate(angles[direction] || 0);
        ctx.shadowColor = colors.glow;

        ctx.shadowBlur = 12 + (combo - 1) * 6;

        ctx.fillStyle = colors.head;

        ctx.beginPath();

        ctx.ellipse(
            0, 0,
            radius * 1.15,
            radius,
            0, 0, Math.PI * 2
        );

        ctx.fill();

        ctx.shadowBlur = 0;


        const blinking =
            !this.reducedMotion &&
            now % 4200 < 130;

        const eyeHeight = blinking ? 0.7 : 2.3;

        ctx.fillStyle = '#091017';

        [-3.5, 3.5].forEach((eyeY) => {

            ctx.beginPath();

            ctx.ellipse(
                3,
                eyeY,
                2.1,
                eyeHeight,
                0,
                0,
                Math.PI * 2
            );

            ctx.fill();

        });

        ctx.restore();

    }


    // Golden energy travels from head to tail

    drawEnergyWaves(points, now) {

        const ctx = this.ctx;

        this.energyWaves = this.energyWaves.filter(
            wave => now - wave.start < wave.duration
        );

        ctx.save();

        this.energyWaves.forEach(wave => {

            const progress =
                (now - wave.start) / wave.duration;

            const wavePosition =
                progress * Math.max(0, points.length - 1);

            points.forEach((point, index) => {

                const distance =
                    Math.abs(index - wavePosition);

                const strength =
                    Math.max(0, 1 - distance / 2);

                if (strength === 0) return;

                ctx.globalAlpha = strength;

                ctx.shadowColor = wave.color;
                ctx.shadowBlur = 15;

                ctx.fillStyle = wave.color;

                ctx.beginPath();

                ctx.arc(
                    point.x,
                    point.y,
                    this.cellSize * 0.28 * strength,
                    0,
                    Math.PI * 2
                );

                ctx.fill();

                ctx.strokeStyle = wave.highlight;

                ctx.lineWidth = 1.5;

                ctx.beginPath();

                ctx.arc(
                    point.x,
                    point.y,
                    this.cellSize * (0.4 + strength * 0.2),
                    0,
                    Math.PI * 2
                );

                ctx.stroke();

            });

        });

        ctx.restore();

    }

    // Particle creation

    createBurst(position, colors, count, now) {

        if (this.reducedMotion) return;

        const { x, y } = this.getCenter(position);

        for (let i = 0; i < count; i++) {

            const angle =
                Math.random() * Math.PI * 2;

            const speed =
                35 + Math.random() * 120;

            this.particles.push({

                x,
                y,

                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,

                color: colors[i % colors.length],

                radius: 1 + Math.random() * 2.5,

                start: now,

                duration: 350 + Math.random() * 400

            });

        }

    }

    // Eating and growing animation

    onEat(position, length, now = performance.now(), points = 1) {
        const isSpecial = position.type === 'prism';

        const colors = isSpecial
            ? ['#c084fc', '#a855f7', '#f3e8ff', '#ffffff']
            : ['#ffd740', '#40c4ff', '#ffffff', '#fff3b0'];

        if (!this.reducedMotion) {
            this.energyWaves.push({

                start: now,

                color: isSpecial ? '#c084fc' : '#ffd740',

                highlight: isSpecial ? '#f3e8ff' : '#fff3b0',

                duration: Math.min(
                    1000,
                    300 + length * 25
                )

            });

        }

        this.growthTime = now;

        this.createBurst(
            position,
            colors,
            isSpecial ? 45 : 24,
            now
        );

        const center = this.getCenter(position);

        this.floatingTexts.push({

            text: `+${points}`,

            x: center.x,

            y: center.y,

            color: isSpecial ? '#c084fc' : '#ffd740',

            start: now,

            duration: 800

        });

    }

    // Collision explosion

    onCollision(position, now = performance.now()) {

        this.createBurst(

            position,

            [
                '#ff5252',
                '#ff984b',
                '#ffd740',
                '#ffffff'
            ],

            40,

            now

        );

    }

    drawParticles(now) {

        const ctx = this.ctx;

        this.particles = this.particles.filter(
            particle => now - particle.start < particle.duration
        );

        ctx.save();

        this.particles.forEach(particle => {

            const age = now - particle.start;

            const seconds = age / 1000;

            const progress = age / particle.duration;

            const x = particle.x + particle.vx * seconds;

            const y = particle.y +
                particle.vy * seconds +
                25 * seconds * seconds;

            ctx.globalAlpha = 1 - progress;

            ctx.fillStyle = particle.color;

            ctx.shadowColor = particle.color;

            ctx.shadowBlur = 6;

            ctx.beginPath();

            ctx.arc(
                x,
                y,
                particle.radius * (1 - progress * 0.7),
                0,
                Math.PI * 2
            );

            ctx.fill();

        });

        ctx.restore();

    }


    drawFloatingTexts(now) {

        const ctx = this.ctx;

        this.floatingTexts = this.floatingTexts.filter(
            item => now - item.start < item.duration
        );

        ctx.save();

        ctx.font = 'bold 20px "Patrick Hand", cursive';

        ctx.textAlign = 'center';

        this.floatingTexts.forEach(item => {

            const progress =
                (now - item.start) / item.duration;

            ctx.globalAlpha = 1 - progress;

            ctx.fillStyle = item.color;

            ctx.fillText(
                item.text,
                item.x,
                item.y - (
                    this.reducedMotion ? 0 : progress * 35
                )
            );

        });

        ctx.restore();

    }


    reset() {

        this.particles = [];

        this.floatingTexts = [];

        this.energyWaves = [];

        this.growthTime = -Infinity;

    }


    // Render one animation frame

    render(state, now) {

        this.drawGrid();

        this.drawFood(state.food, now);

        this.drawSnake(
            state.snake,
            state.previousSnake,
            state.progress,
            state.direction,
            now,
            state.gameOver,
            state.combo,
            state.shieldActive
        );

        this.drawParticles(now);

        this.drawFloatingTexts(now);

    }

}