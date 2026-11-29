document.addEventListener('DOMContentLoaded', () => {

    const GRID_SIZE = 20;
    const BASE_SPEED = 150;
    const MIN_SPEED = 75;
    const BEST_SCORE_KEY = 'tink-snake-best-score';

    const canvas = document.getElementById('snakeCanvas');
    const canvasFrame = document.getElementById('canvasFrame');

    const lengthCounter = document.getElementById('lengthCounter');
    const scoreCounter = document.getElementById('scoreCounter');
    const bestCounter = document.getElementById('bestCounter');

    const statusReadout = document.getElementById('statusReadout');

    const startOverlay = document.getElementById('startOverlay');
    const boardOverlay = document.getElementById('boardOverlay');

    const overlayTitle = document.getElementById('overlayTitle');
    const overlayReason = document.getElementById('overlayReason');
    const overlayScore = document.getElementById('overlayScore');

    const startBtn = document.getElementById('startBtn');
    const pauseBtn = document.getElementById('pauseBtn');
    const restartBtn = document.getElementById('restartBtn');

    const overlayRestartBtn =
        document.getElementById('overlayRestartBtn');

    const pauseIcon = document.getElementById('pauseIcon');
    const pauseLabel = document.getElementById('pauseLabel');

    const directionButtons =
        document.querySelectorAll('[data-dir]');

    const comboPanel =
        document.getElementById('comboPanel');

    const comboLabel =
        document.getElementById('comboLabel');

    const comboMultiplier =
        document.getElementById('comboMultiplier');

    const comboTimer =
        document.getElementById('comboTimer');

    const comboFill =
        document.getElementById('comboFill');

    const SHIELD_DURATION = 10000;

    let shieldUntil = 0;

    const effects = new SnakeEffects(canvas, GRID_SIZE);

    const audio = window.snakeAudio;

    // Direction settings

    const DIRECTIONS = {
        UP: { x: 0, y: -1 },
        DOWN: { x: 0, y: 1 },
        LEFT: { x: -1, y: 0 },
        RIGHT: { x: 1, y: 0 }
    };

    const OPPOSITE = {
        UP: 'DOWN',
        DOWN: 'UP',
        LEFT: 'RIGHT',
        RIGHT: 'LEFT'
    };

    const shieldPanel =
        document.getElementById('shieldPanel');

    const shieldLabel =
        document.getElementById('shieldLabel');

    const shieldDescription =
        document.getElementById('shieldDescription');

    const shieldTimer =
        document.getElementById('shieldTimer');

    const shieldFill =
        document.getElementById('shieldFill');

    const scoreSaveMessage =
        document.getElementById('scoreSaveMessage');

    // Game state

    let snake = [];
    let previousSnake = [];
    let food = null;

    let direction = 'RIGHT';
    let directionQueue = [];

    let score = 0;
    let bestScore = loadBestScore();

    let hasStarted = false;
    let isPaused = false;
    let gameOver = false;
    let gameWon = false;

    let lastStepTime = 0;
    let stepDuration = BASE_SPEED;
    let progress = 1;
    let pauseTime = 0;

    let pendingEat = null;
    let overlayTime = Infinity;
    let celebratedBest = false;

    const COMBO_DURATION = 5000;
    const MAX_COMBO = 3;

    let combo = 1;
    let lastCollectedAt = null;

    let scoreSaved = false;
    let gameRunId = 0;


    function updateCombo(now) {

        const previousCombo = combo;

        if (
            lastCollectedAt !== null &&
            now - lastCollectedAt <= COMBO_DURATION
        ) {

            combo = Math.min(
                combo + 1,
                MAX_COMBO
            );

        } else {

            combo = 1;

        }

        lastCollectedAt = now;

        if (
            combo === MAX_COMBO &&
            previousCombo < MAX_COMBO
        ) {

            audio.playOverdrive();

        }

        updateComboHUD(now);

    }


    function updateComboHUD(now) {

        const currentTime = isPaused
            ? pauseTime
            : now;

        let remaining = lastCollectedAt === null
            ? 0
            : Math.max(
                0,
                COMBO_DURATION -
                (currentTime - lastCollectedAt)
            );

        if (gameOver) {
            remaining = 0;
        }

        if (remaining === 0) {

            combo = 1;
            lastCollectedAt = null;

        }

        const labels = {
            1: 'Energy Combo',
            2: 'Super Combo',
            3: 'Overdrive'
        };

        if (comboPanel.dataset.level !== String(combo)) {

            comboPanel.dataset.level = combo;

            comboLabel.innerHTML =
                `<i class="fa-solid fa-bolt"></i> ${labels[combo]}`;

        }

        comboMultiplier.textContent =
            `×${combo}`;

        comboTimer.textContent =
            `${(remaining / 1000).toFixed(1)}s`;

        comboFill.style.transform =
            `scaleX(${Math.min(1, remaining / COMBO_DURATION)})`;

    }


    // Personal best storage

    function loadBestScore() {

        try {

            const saved = Number(
                localStorage.getItem(BEST_SCORE_KEY)
            );

            return Number.isFinite(saved) && saved >= 0
                ? saved
                : 0;

        } catch {

            return 0;

        }

    }


    function storeBestScore() {

        try {

            localStorage.setItem(
                BEST_SCORE_KEY,
                String(bestScore)
            );

        } catch {
            // Continue playing when storage is unavailable.
        }

    }


    function formatNumber(value) {

        return String(value).padStart(3, '0');

    }


    // Update digital counters

    function updateHUD() {

        lengthCounter.textContent =
            formatNumber(snake.length);

        scoreCounter.textContent =
            formatNumber(score);

        bestCounter.textContent =
            formatNumber(bestScore);

    }


    function animateElement(element, className) {

        element.classList.remove(className);

        void element.offsetWidth;

        element.classList.add(className);

    }


    // Create the starting snake

    function createSnake() {

        return [
            { x: 10, y: 10 },
            { x: 9, y: 10 },
            { x: 8, y: 10 }
        ];

    }


    function copySnake() {

        return snake.map(segment => ({
            ...segment
        }));

    }


    // Generate food in an empty cell

    function spawnFood() {

        const availableCells = [];

        const occupied = new Set(
            snake.map(segment =>
                `${segment.x},${segment.y}`
            )
        );

        for (let y = 0; y < GRID_SIZE; y++) {

            for (let x = 0; x < GRID_SIZE; x++) {

                if (!occupied.has(`${x},${y}`)) {

                    availableCells.push({ x, y });

                }

            }

        }

        if (availableCells.length === 0) {
            return null;
        }

        const randomIndex = Math.floor(
            Math.random() * availableCells.length
        );

        const collectedNodes = snake.length - 3;

        const nextNode = collectedNodes + 1;

        let type = 'normal';
        let points = 1;

        if (nextNode % 5 === 0) {

            type = 'prism';
            points = 3;

        } else if (nextNode % 7 === 0) {

            type = 'shield';

        }

        return {
            ...availableCells[randomIndex],
            type,
            points
        };

    }


    // Increase speed as the snake grows

    function getStepDuration() {

        const collectedNodes = snake.length - 3;

        return Math.max(
            MIN_SPEED,
            BASE_SPEED - collectedNodes * 2.5
        );

    }


    // Start a new game

    function startGame() {

        if (hasStarted || gameOver) return;

        hasStarted = true;
        isPaused = false;

        lastStepTime = performance.now();

        startOverlay.hidden = true;

        pauseBtn.disabled = false;

        statusReadout.textContent =
            'Drafting active — collect glowing energy nodes!';

        canvas.tabIndex = -1;

        canvas.focus({
            preventScroll: true
        });

        audio.playStart();

    }


    // Direction input queue

    function queueDirection(newDirection) {

        if (
            !DIRECTIONS[newDirection] ||
            gameOver ||
            isPaused
        ) {
            return;
        }

        const lastDirection =
            directionQueue.length > 0
                ? directionQueue[directionQueue.length - 1]
                : direction;

        // Prevent reversing into the snake's own body.

        if (
            newDirection === OPPOSITE[lastDirection]
        ) {
            return;
        }

        if (
            newDirection !== lastDirection &&
            directionQueue.length < 2
        ) {

            directionQueue.push(newDirection);

        }

        if (!hasStarted) {
            startGame();
        }

    }

    function hasShield(now = performance.now()) {

        const currentTime = isPaused
            ? pauseTime
            : now;

        return !gameOver && shieldUntil > currentTime;

    }

    function updateShieldHUD(now) {

        const currentTime = isPaused
            ? pauseTime
            : now;

        const active = hasShield(now);

        const remaining = active
            ? Math.max(0, shieldUntil - currentTime)
            : 0;

        const warning =
            active && remaining <= 3000;

        shieldPanel.dataset.active = String(active);

        shieldPanel.dataset.warning = String(warning);

        shieldLabel.textContent = warning
            ? 'Shield Expiring!'
            : active
                ? 'Shield Active'
                : 'Shield Inactive';

        shieldDescription.textContent = active
            ? 'One collision protected'
            : 'Collect a green shield node';

        shieldTimer.textContent =
            `${(remaining / 1000).toFixed(1)}s`;

        shieldFill.style.transform =
            `scaleX(${Math.min(1, remaining / SHIELD_DURATION)})`;

        canvasFrame.classList.toggle(
            'shield-active',
            active
        );

    }


    function activateShield(now) {

        shieldUntil = now + SHIELD_DURATION;

        audio.playShield();

        statusReadout.textContent =
            'Shield activated — you are protected!';

    }

    function getCollision(position) {

        if (
            position.x < 0 ||
            position.x >= GRID_SIZE ||
            position.y < 0 ||
            position.y >= GRID_SIZE
        ) {

            return 'You hit the blueprint border!';

        }

        const willEat =
            food &&
            position.x === food.x &&
            position.y === food.y;

        const bodyToCheck = willEat
            ? snake
            : snake.slice(0, -1);

        const hitBody = bodyToCheck.some(segment =>
            segment.x === position.x &&
            segment.y === position.y
        );

        return hitBody
            ? 'You crossed your own ink trail!'
            : null;

    }


    // Move the snake one cell

    function moveSnake(now) {

        previousSnake = copySnake();

        if (directionQueue.length > 0) {

            direction = directionQueue.shift();

        }

        const head = snake[0];

        function getNextHead(nextDirection) {

            const movement = DIRECTIONS[nextDirection];

            return {
                x: head.x + movement.x,
                y: head.y + movement.y
            };

        }

        let nextHead = getNextHead(direction);

        const collision = getCollision(nextHead);

        if (collision) {

            if (!hasShield(now)) {

                finishGame(collision, now);

                return;

            }

            // Find a safe direction.

            const safeDirection = Object.keys(DIRECTIONS)
                .find(candidate =>

                    candidate !== direction &&
                    candidate !== OPPOSITE[direction] &&
                    !getCollision(getNextHead(candidate))

                );

            if (!safeDirection) {

                finishGame(collision, now);

                return;

            }

            // Consume the shield and redirect the snake.

            shieldUntil = 0;

            direction = safeDirection;

            directionQueue = [];

            nextHead = getNextHead(direction);

            effects.onShieldBreak(head, now);

            audio.playShieldBreak();

            statusReadout.textContent =
                'Shield saved you! Keep moving!';

        }

        const willEat =
            food &&
            nextHead.x === food.x &&
            nextHead.y === food.y;

        snake.unshift(nextHead);

        if (willEat) {

            pendingEat = {
                ...food
            };

            effects.growthTime = now;

        } else {

            snake.pop();

        }

    }

    // Eating, growth, sound and scoring

    function collectFood(now) {

        if (!pendingEat) return;

        const eatenPosition = pendingEat;

        pendingEat = null;

        const basePoints = eatenPosition.points || 1;

        const isSpecial =
            eatenPosition.type === 'prism';

        updateCombo(now);

        const points = basePoints * combo;

        score += points;

        if (eatenPosition.type === 'shield') {

            activateShield(now);

        }


        // Creative eating and growth effects

        effects.onEat(
            eatenPosition,
            snake.length,
            now,
            points
        );

        // Preserve the growth animation's original start time.
        effects.growthTime = lastStepTime;

        if (isSpecial) {

            audio.playPrism();

        } else if (eatenPosition.type !== 'shield') {

            audio.playEat();

        }
        animateElement(
            canvasFrame,
            'snake-eat-glow'
        );

        animateElement(
            scoreCounter.parentElement,
            'snake-score-pop'
        );

        animateElement(
            lengthCounter.parentElement,
            'snake-score-pop'
        );


        // Personal best celebration

        if (score > bestScore) {

            bestScore = score;

            storeBestScore();

            animateElement(
                bestCounter.parentElement,
                'snake-best-glow'
            );

            if (!celebratedBest) {

                audio.playHighScore();

                celebratedBest = true;

            } else {

                audio.playGrow(snake.length);

            }

        } else {

            audio.playGrow(snake.length);

        }


        updateHUD();

        food = spawnFood();


        // The player filled the entire board.

        if (!food) {

            finishGame(
                'Master Tinker! You completed the blueprint!',
                now,
                true
            );

        }

    }


    async function saveSnakeScore() {

        if (scoreSaved) return;

        if (score === 0) {

            scoreSaveMessage.textContent =
                'Earn points to record a score.';

            return;

        }

        const isAuthenticated =
            scoreSaveMessage.dataset.authenticated === 'true';

        if (!isAuthenticated) {

            scoreSaveMessage.textContent =
                'Log in to save your scores!';

            return;

        }

        scoreSaved = true;

        const currentRunId = gameRunId;

        scoreSaveMessage.textContent =
            'Saving your score...';

        try {

            const response = await fetch('/api/scores', {

                method: 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify({

                    game: 'snake',

                    difficulty: 'classic',

                    score: score

                })

            });

            if (!response.ok || response.redirected) {

                throw new Error('Unable to save score');

            }

            if (currentRunId !== gameRunId) return;

            scoreSaveMessage.textContent =
                '✓ Score saved successfully!';

            scoreSaveMessage.dataset.status = 'success';

        } catch (error) {

            if (currentRunId !== gameRunId) return;

            scoreSaveMessage.textContent =
                'Unable to save your score.';

            scoreSaveMessage.dataset.status = 'error';

            console.error('Score saving error:', error);

        }

    }


    // Game over

    function finishGame(reason, now, won = false) {

        if (gameOver) return;

        gameOver = true;
        gameWon = won;

        isPaused = false;
        progress = 1;

        pauseBtn.disabled = true;

        overlayTitle.textContent = won
            ? 'Blueprint Complete!'
            : 'Blueprint Halted!';

        overlayReason.textContent = reason;

        overlayScore.textContent =
            formatNumber(score);

        saveSnakeScore();

        statusReadout.textContent = won
            ? reason
            : `Game Over — ${reason}`;


        if (won) {

            audio.playHighScore();

        } else {

            effects.onCollision(snake[0], now);

            audio.playGameOver();

            animateElement(
                canvasFrame,
                'shake-board'
            );

        }


        // Give the collision animation time to play
        // before displaying the game-over screen.

        overlayTime = now + 500;

    }


    // Pause and resume

    function togglePause() {

        if (!hasStarted || gameOver) return;

        isPaused = !isPaused;

        if (isPaused) {

            pauseTime = performance.now();

            pauseIcon.textContent = '▶';
            pauseLabel.textContent = 'Resume';

            statusReadout.textContent =
                'Blueprint paused — press Space to resume.';

        } else {

            const pausedDuration =
                performance.now() - pauseTime;

            lastStepTime += pausedDuration;

            if (shieldUntil > pauseTime) {

                shieldUntil += pausedDuration;

            }

            if (lastCollectedAt !== null) {

                lastCollectedAt += pausedDuration;

            }

            pauseIcon.textContent = '⏸';
            pauseLabel.textContent = 'Pause';

            statusReadout.textContent =
                'Drafting active — collect glowing energy nodes!';

        }

        audio.playPause();

    }


    // Reset the game

    function resetGame() {

        snake = createSnake();

        shieldUntil = 0;

        previousSnake = copySnake();

        food = spawnFood();

        direction = 'RIGHT';
        directionQueue = [];

        score = 0;
        combo = 1;
        lastCollectedAt = null;

        gameRunId++;

        scoreSaved = false;

        scoreSaveMessage.textContent = '';

        delete scoreSaveMessage.dataset.status;

        updateComboHUD(performance.now());

        hasStarted = false;
        isPaused = false;
        gameOver = false;
        gameWon = false;

        pendingEat = null;
        celebratedBest = false;

        progress = 1;

        stepDuration = BASE_SPEED;

        lastStepTime = performance.now();

        overlayTime = Infinity;

        effects.reset();

        canvasFrame.classList.remove(
            'shake-board',
            'snake-eat-glow'
        );

        startOverlay.hidden = false;
        boardOverlay.hidden = true;

        pauseBtn.disabled = true;

        pauseIcon.textContent = '⏸';
        pauseLabel.textContent = 'Pause';

        statusReadout.textContent =
            'Collect glowing nodes and grow your snake!';

        updateHUD();

    }


    // Keyboard controls

    document.addEventListener('keydown', event => {

        const key = event.key.toLowerCase();

        const keyDirections = {
            arrowup: 'UP',
            w: 'UP',

            arrowdown: 'DOWN',
            s: 'DOWN',

            arrowleft: 'LEFT',
            a: 'LEFT',

            arrowright: 'RIGHT',
            d: 'RIGHT'
        };

        if (
            event.target.matches(
                'input, textarea, select, [contenteditable="true"]'
            )
        ) {
            return;
        }

        if (keyDirections[key]) {

            event.preventDefault();

            queueDirection(keyDirections[key]);

        } else if (key === ' ') {

            // Preserve normal keyboard activation of buttons.
            if (event.target.closest('button, a')) {
                return;
            }

            event.preventDefault();

            if (!event.repeat) {

                if (gameOver) {

                    resetGame();
                    startGame();

                } else if (!hasStarted) {

                    startGame();

                } else {

                    togglePause();

                }

            }

        }

    });


    // On-screen direction controls

    directionButtons.forEach(button => {

        button.addEventListener('click', () => {

            queueDirection(button.dataset.dir);

        });

        button.addEventListener('pointerdown', () => {

            button.classList.add('is-pressed');

        });

        ['pointerup', 'pointerleave', 'pointercancel']
            .forEach(eventName => {

                button.addEventListener(eventName, () => {

                    button.classList.remove('is-pressed');

                });

            });

    });


    // Mobile swipe controls

    let touchStartX = null;
    let touchStartY = null;

    canvas.addEventListener('touchstart', event => {

        if (event.touches.length !== 1) return;

        touchStartX = event.touches[0].clientX;
        touchStartY = event.touches[0].clientY;

    }, { passive: true });


    canvas.addEventListener('touchend', event => {

        if (
            touchStartX === null ||
            touchStartY === null ||
            !event.changedTouches.length
        ) {
            return;
        }

        const dx =
            event.changedTouches[0].clientX - touchStartX;

        const dy =
            event.changedTouches[0].clientY - touchStartY;

        touchStartX = null;
        touchStartY = null;

        if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) {
            return;
        }

        if (Math.abs(dx) > Math.abs(dy)) {

            queueDirection(
                dx > 0 ? 'RIGHT' : 'LEFT'
            );

        } else {

            queueDirection(
                dy > 0 ? 'DOWN' : 'UP'
            );

        }

    }, { passive: true });


    canvas.addEventListener('touchcancel', () => {

        touchStartX = null;
        touchStartY = null;

    });


    // Game buttons

    startBtn.addEventListener('click', startGame);

    pauseBtn.addEventListener('click', () => {

        togglePause();

        canvas.focus({
            preventScroll: true
        });

    });

    restartBtn.addEventListener('click', resetGame);

    overlayRestartBtn.addEventListener('click', () => {

        resetGame();

        startGame();

    });


    // Automatically pause when leaving the browser tab.

    document.addEventListener('visibilitychange', () => {

        if (
            document.hidden &&
            hasStarted &&
            !isPaused &&
            !gameOver
        ) {

            togglePause();

        }

    });


    // Main animation loop

    function renderFrame(now) {

        if (
            hasStarted &&
            !isPaused &&
            !gameOver
        ) {

            const elapsed = now - lastStepTime;

            progress = Math.max(
                0,
                Math.min(1, elapsed / stepDuration)
            );

            if (progress >= 1) {

                // Collect food when the head visually reaches it.

                if (pendingEat) {

                    collectFood(now);

                }

                if (!gameOver) {

                    stepDuration = getStepDuration();

                    lastStepTime = now;

                    moveSnake(now);

                    progress = gameOver ? 1 : 0;

                }

            }

        }

        updateComboHUD(now);
        updateShieldHUD(now);

        effects.render({

            snake: snake,

            previousSnake: previousSnake,

            food: food,

            direction: direction,

            progress: progress,

            gameOver: gameOver && !gameWon,

            combo: combo,

            shieldActive: hasShield(now)

        }, now);

        if (
            gameOver &&
            now >= overlayTime
        ) {

            boardOverlay.hidden = false;

        }


        requestAnimationFrame(renderFrame);

    }


    // Initialize Snake Sketch

    resetGame();

    requestAnimationFrame(renderFrame);

});