document.addEventListener('DOMContentLoaded', () => {

    const board = document.getElementById('linkBoard');

    const boardFrame =
        document.getElementById('linkBoardFrame');

    const status =
        document.getElementById('linkStatus');

    const startOverlay =
        document.getElementById('linkStartOverlay');

    const startBtn =
        document.getElementById('linkStartBtn');

    const restartBtn =
        document.getElementById('linkRestartBtn');

    const pauseBtn =
        document.getElementById('linkPauseBtn');

    const difficultyButtons =
        document.querySelectorAll('.link-difficulty-btn');

    const movesCounter =
        document.getElementById('movesCounter');

    const matchesCounter =
        document.getElementById('matchesCounter');

    const scoreCounter =
        document.getElementById('scoreCounter');

    const timeCounter =
        document.getElementById('timeCounter');

    const victoryOverlay =
        document.getElementById('linkVictoryOverlay');

    const playAgainBtn =
        document.getElementById('linkPlayAgainBtn');

    const finalScore =
        document.getElementById('finalScore');

    const finalMoves =
        document.getElementById('finalMoves');

    const finalTime =
        document.getElementById('finalTime');

    const scoreSaveMessage =
        document.getElementById('scoreSaveMessage');

    const pauseOverlay =
        document.getElementById('linkPauseOverlay');

    const resumeBtn =
        document.getElementById('linkResumeBtn');

    const pauseIcon =
        document.getElementById('linkPauseIcon');

    const pauseLabel =
        document.getElementById('linkPauseLabel');

    const comboPanel =
        document.getElementById('linkComboPanel');

    const comboCounter =
        document.getElementById('comboCounter');

    const audio = window.linkMatchAudio;

    const effects = new LinkMatchEffects();


    // Game state

    let difficulty = 'easy';

    let rows = 4;
    let cols = 4;
    let totalPairs = 8;

    let cards = [];

    let isShuffling = false;
    let hasStarted = false;

    let firstCard = null;
    let secondCard = null;

    let moves = 0;
    let matches = 0;
    let score = 0;

    let isResolving = false;
    let gameWon = false;

    let timerId = null;
    let startedAt = 0;
    let elapsedSeconds = 0;

    let roundId = 0;

    let isPaused = false;
    let pausedAt = 0;
    let previousStatus = '';

    let combo = 0;

    let victoryFinalized = false;

    const MAX_COMBO = 3;
    const BASE_MATCH_SCORE = 20;


    const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
    ).matches;

    const SYMBOL_COLORS = {

        gear: '#ffd740',
        bolt: '#40c4ff',
        magnet: '#fb7185',
        rocket: '#fb923c',
        lightbulb: '#fef08a',
        compass: '#818cf8',
        key: '#fbbf24',
        gem: '#c084fc',
        atom: '#34d399',
        flask: '#2dd4bf',
        robot: '#94a3b8',
        microchip: '#a3e635',
        satellite: '#60a5fa',
        wrench: '#cbd5e1',
        anchor: '#38bdf8',
        hourglass: '#fdba74',
        'battery-full': '#6ee7b7',
        fingerprint: '#f472b6'

    };


    function wait(ms) {

        return new Promise(resolve =>
            setTimeout(resolve, reducedMotion ? 0 : ms)
        );

    }

    function getCardSize() {

        const gap = 2;

        return {
            width: (100 - (cols - 1) * gap) / cols,
            height: (100 - (rows - 1) * gap) / rows
        };

    }

    function getCardPosition(index) {

        const size = getCardSize();

        const gap = 2;

        return {

            x: (index % cols) *
                (size.width + gap),

            y: Math.floor(index / cols) *
                (size.height + gap)

        };

    }


    function moveCard(
        card,
        x,
        y,
        rotation = 0,
        scale = 1
    ) {

        const size = getCardSize();

        card.element.style.transform = `
        translate(
            ${x / size.width * 100}%,
            ${y / size.height * 100}%
        )
        rotate(${rotation}deg)
        scale(${scale})
    `;

    }


    function positionCard(card, index) {

        const position = getCardPosition(index);

        moveCard(
            card,
            position.x,
            position.y
        );

    }

    function formatTime(seconds) {

        const minutes = Math.floor(seconds / 60);
        const remaining = seconds % 60;

        return `${String(minutes).padStart(2, '0')}:${String(remaining).padStart(2, '0')
            }`;

    }


    function updateTimer() {

        elapsedSeconds = Math.floor(
            (performance.now() - startedAt) / 1000
        );

        timeCounter.textContent =
            formatTime(elapsedSeconds);

    }


    function startTimer() {

        stopTimer();

        startedAt = performance.now();

        timerId = setInterval(updateTimer, 200);

    }


    function stopTimer() {

        clearInterval(timerId);

        timerId = null;

    }

    function updatePauseButton() {

        pauseIcon.className = isPaused
            ? 'fa-solid fa-play'
            : 'fa-solid fa-pause';

        pauseLabel.textContent = isPaused
            ? 'Resume'
            : 'Pause';

    }


    function pauseGame() {

        if (
            !hasStarted ||
            isShuffling ||
            isResolving ||
            isPaused ||
            gameWon
        ) {
            return;
        }

        updateTimer();

        pausedAt = performance.now();

        isPaused = true;

        stopTimer();

        previousStatus = status.textContent;

        status.textContent = 'Blueprint paused.';

        pauseOverlay.hidden = false;

        updatePauseButton();

        updateCardButtons();

        window.sound?.playClick();

    }


    function resumeGame() {

        if (!isPaused) return;

        // Exclude paused time from the game timer.

        startedAt += performance.now() - pausedAt;

        pausedAt = 0;

        isPaused = false;

        pauseOverlay.hidden = true;

        status.textContent = previousStatus;

        timerId = setInterval(updateTimer, 200);

        updateTimer();

        updatePauseButton();

        updateCardButtons();

        window.sound?.playClick();

    }


    function togglePause() {

        if (isPaused) {

            resumeGame();

        } else {

            pauseGame();

        }

    }

    function updateCombo() {

        const multiplier = Math.max(
            1,
            Math.min(combo, MAX_COMBO)
        );

        comboCounter.textContent = `×${multiplier}`;

        comboPanel.dataset.combo = multiplier;

    }

    function updateHUD() {

        movesCounter.textContent =
            String(moves).padStart(3, '0');

        matchesCounter.textContent =
            `${matches}/${totalPairs}`;

        scoreCounter.textContent =
            String(score).padStart(3, '0');

        updateCombo();

    }


    function updateCardButtons() {

        cards.forEach(card => {

            card.element.disabled =
                !hasStarted ||
                isShuffling ||
                isResolving ||
                isPaused ||
                gameWon ||
                card.matched ||
                card.flipped;

        });

        pauseBtn.disabled =
            !hasStarted ||
            isShuffling ||
            isResolving ||
            gameWon;

    }


    function flipCard(card) {

        card.flipped = true;

        card.element.classList.add('is-flipped');

        card.element.setAttribute(
            'aria-label',
            `Revealed ${card.symbol}`
        );

        audio.playFlip();

    }


    function hideCard(card) {

        card.flipped = false;

        card.element.classList.remove(
            'is-flipped',
            'is-wrong'
        );

        card.element.setAttribute(
            'aria-label',
            `Hidden card ${card.id + 1}`
        );

    }


    function markMatched(card) {

        card.matched = true;

        card.element.classList.add('is-matched');

        card.element.setAttribute(
            'aria-label',
            `Matched ${card.symbol}`
        );

    }

    async function selectCard(card) {

        if (
            !hasStarted ||
            isShuffling ||
            isResolving ||
            isPaused ||
            gameWon ||
            card.matched ||
            card.flipped
        ) {
            return;
        }

        const currentRound = roundId;

        flipCard(card);

        // First selected card

        if (!firstCard) {

            firstCard = card;

            status.textContent =
                'Find its matching symbol!';

            updateCardButtons();

            return;

        }

        // Second selected card

        secondCard = card;

        isResolving = true;

        moves++;

        updateHUD();

        updateCardButtons();

        // Allow the flip animation to finish

        await new Promise(resolve =>
            setTimeout(resolve, 450)
        );

        if (currentRound !== roundId) return;


        if (firstCard.symbol === secondCard.symbol) {

            markMatched(firstCard);
            markMatched(secondCard);
            matches++;

            combo++;

            const multiplier = Math.min(
                combo,
                MAX_COMBO
            );

            const earnedPoints =
                BASE_MATCH_SCORE * multiplier;

            score += earnedPoints;

            audio.playMatch();

            effects.connect(
                firstCard.element,
                secondCard.element,
                earnedPoints,
                multiplier
            );

            status.textContent = multiplier > 1
                ? `Combo ×${multiplier}! +${earnedPoints}`
                : `Perfect Match! +${earnedPoints}`;

            updateHUD();

            if (matches === totalPairs) {

                gameWon = true;

                updateTimer();
                stopTimer();

                await wait(950);

                if (currentRound !== roundId) return;

                finishGame();

            }

        } else {

            firstCard.element.classList.add('is-wrong');

            secondCard.element.classList.add('is-wrong');

            audio.playMismatch();

            combo = 0;

            updateCombo();

            status.textContent =
                'Not quite! Try another pair.';

            await new Promise(resolve =>
                setTimeout(resolve, 700)
            );

            if (currentRound !== roundId) return;

            hideCard(firstCard);
            hideCard(secondCard);

            await wait(450);

            if (currentRound !== roundId) return;

        }

        firstCard = null;
        secondCard = null;

        isResolving = false;

        updateCardButtons();

    }


    function createCards(boardData) {

        board.replaceChildren();

        cards = [];

        const size = getCardSize();

        boardData.forEach((item, index) => {

            const element =
                document.createElement('button');

            element.type = 'button';

            element.className = 'link-card';

            element.dataset.id = item.id;

            element.disabled = true;

            element.setAttribute(
                'aria-label',
                `Hidden card ${index + 1}`
            );

            element.style.width = `${size.width}%`;

            element.style.height = `${size.height}%`;


            const inner =
                document.createElement('span');

            inner.className = 'link-card-inner';


            const back =
                document.createElement('span');

            back.className =
                'link-card-face link-card-back';

            back.textContent = '?';


            const front =
                document.createElement('span');

            front.className =
                'link-card-face link-card-front';

            front.style.setProperty(
                '--symbol-color',
                SYMBOL_COLORS[item.symbol] || '#ffd740'
            );


            const icon =
                document.createElement('i');

            icon.className =
                `fa-solid fa-${item.symbol}`;

            icon.setAttribute('aria-hidden', 'true');

            front.appendChild(icon);

            inner.appendChild(back);

            inner.appendChild(front);

            element.appendChild(inner);

            board.appendChild(element);


            const card = {

                id: item.id,

                symbol: item.symbol,

                matched: false,

                flipped: false,

                element: element

            };


            cards.push(card);

            element.addEventListener('click', () => {

                selectCard(card);

            });

            positionCard(card, index);

        });

    }

    async function animateShuffle() {

        board.classList.add('is-shuffling');

        const size = getCardSize();

        const centerX = (100 - size.width) / 2;

        const centerY = (100 - size.height) / 2;

        // Reduced motion accessibility

        if (reducedMotion) {

            cards.forEach((card, index) => {

                positionCard(card, index);

            });

            board.classList.remove('is-shuffling');

            return;

        }


        // Stage 1: Gather the cards

        status.textContent =
            'Gathering the blueprint deck...';

        audio.playGather();

        cards.forEach((card, index) => {

            card.element.style.zIndex = index + 1;

            moveCard(

                card,

                centerX + (index % 3) * 0.5,

                centerY + (index % 4) * 0.5,

                (index - cards.length / 2) * 2,

                0.85

            );

        });

        await wait(750);


        // Stage 2: Circular shuffle

        status.textContent =
            'Mixing the energy cards...';

        for (let round = 0; round < 2; round++) {

            audio.playShuffle();

            cards.forEach((card, index) => {

                const angle =
                    index / cards.length *
                    Math.PI * 2 + round * 1.8;

                const radiusX = centerX * 0.75;

                const radiusY = centerY * 0.75;

                moveCard(

                    card,

                    centerX + Math.cos(angle) * radiusX,

                    centerY + Math.sin(angle) * radiusY,

                    Math.sin(angle) * 40,

                    0.75

                );

            });

            await wait(700);


            // Gather again

            audio.playGather();

            cards.forEach((card, index) => {

                moveCard(

                    card,
                    centerX,
                    centerY,

                    (index % 9 - 4) * 8,

                    0.9

                );

            });

            await wait(700);

        }

        // Stage 3: Deal into final positions

        status.textContent =
            'Dealing your new blueprint...';
        for (let index = 0; index < cards.length; index++) {

            positionCard(cards[index], index);

            audio.playDeal();

            await wait(65);

        }

        await wait(700);


        // Stage 4: Board ready

        cards.forEach(card => {

            card.element.style.zIndex = '';

        });

        board.classList.remove('is-shuffling');

        boardFrame.classList.remove('board-ready');

        void boardFrame.offsetWidth;

        boardFrame.classList.add('board-ready');

        audio.playReady();

    }

    function calculateEfficiencyBonus() {

        const extraMoves = Math.max(
            0,
            moves - totalPairs
        );

        const maximumBonus = totalPairs * 20;

        return Math.max(
            0,
            maximumBonus - extraMoves * 5
        );

    }


    function calculateTimeBonus() {

        const targetTime = totalPairs * 15;

        return Math.max(
            0,
            targetTime - elapsedSeconds
        );

    }

    async function saveScore() {

        const currentRound = roundId;

        const isAuthenticated =
            scoreSaveMessage.dataset.authenticated === 'true';

        scoreSaveMessage.removeAttribute('data-status');

        if (!isAuthenticated) {

            scoreSaveMessage.textContent =
                'Log in to save your scores.';

            return;

        }

        scoreSaveMessage.textContent =
            'Saving your score...';

        try {

            const response = await fetch('/api/scores', {

                method: 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify({

                    game: 'link_match',

                    difficulty: difficulty,

                    score: score

                })

            });

            if (currentRound !== roundId) return;

            if (response.status === 401) {

                scoreSaveMessage.textContent =
                    'Log in to save your scores.';

                return;

            }

            if (!response.ok) {

                throw new Error('Unable to save score.');

            }

            scoreSaveMessage.textContent =
                '✓ Score saved successfully!';

            scoreSaveMessage.dataset.status = 'success';

        } catch (error) {

            if (currentRound !== roundId) return;

            console.error('Link Match score error:', error);

            scoreSaveMessage.textContent =
                'Unable to confirm score was saved.';

            scoreSaveMessage.dataset.status = 'error';

        }

    }

    function finishGame() {

        if (victoryFinalized) return;

        victoryFinalized = true;

        stopTimer();

        const matchPoints = score;

        const efficiencyBonus =
            calculateEfficiencyBonus();

        const timeBonus =
            calculateTimeBonus();

        score = matchPoints
            + efficiencyBonus
            + timeBonus;

        updateHUD();

        updateCardButtons();

        // Final score

        finalScore.textContent =
            String(score).padStart(3, '0');

        finalMoves.textContent = moves;

        finalTime.textContent =
            formatTime(elapsedSeconds);


        // Score breakdown

        document.getElementById(
            'finalMatchPoints'
        ).textContent = `+${matchPoints}`;

        document.getElementById(
            'finalEfficiencyBonus'
        ).textContent = `+${efficiencyBonus}`;

        document.getElementById(
            'finalTimeBonus'
        ).textContent = `+${timeBonus}`;

        // Victory

        status.textContent = 'Blueprint Complete!';

        victoryOverlay.hidden = false;

        effects.celebrate(victoryOverlay);

        window.sound?.playWin();

        saveScore();

    }

    async function startGame() {

        if (isShuffling) return;

        roundId++;

        effects.clear();

        stopTimer();

        firstCard = null;
        secondCard = null;

        moves = 0;
        matches = 0;
        score = 0;

        elapsedSeconds = 0;

        isResolving = false;
        gameWon = false;

        victoryOverlay.hidden = true;
        victoryFinalized = false;

        scoreSaveMessage.textContent = '';

        scoreSaveMessage.removeAttribute('data-status');

        isPaused = false;
        pausedAt = 0;
        previousStatus = '';

        combo = 0;

        pauseOverlay.hidden = true;

        comboPanel.hidden = true;

        updatePauseButton();

        updateCombo();

        cards.forEach(card => {

            card.element.disabled = true;

        });

        audio.init();

        isShuffling = true;

        hasStarted = false;

        startBtn.disabled = true;

        restartBtn.disabled = true;

        pauseBtn.disabled = true;

        difficultyButtons.forEach(button => {

            button.disabled = true;

        });

        status.textContent =
            'Preparing your blueprint...';

        try {

            const response = await fetch(
                `/api/games/link-match/new_board?difficulty=${difficulty}`,
                {
                    cache: 'no-store'
                }
            );

            if (!response.ok) {

                throw new Error(
                    'Unable to generate board.'
                );

            }

            const data = await response.json();

            rows = data.rows;

            cols = data.cols;

            totalPairs = data.total_pairs;

            movesCounter.textContent = '000';

            scoreCounter.textContent = '000';

            timeCounter.textContent = '00:00';

            matchesCounter.textContent =
                `0/${totalPairs}`;

            createCards(data.board);

            startOverlay.hidden = true;

            // Let the browser render the initial positions

            await wait(100);

            comboPanel.hidden = false;

            // Run the full shuffle animation

            await animateShuffle();

            hasStarted = true;

            restartBtn.disabled = false;

            startTimer();

            status.textContent =
                'Blueprint ready — find the matching pairs!';


        } catch (error) {

            console.error(
                'Link Match error:',
                error
            );

            board.replaceChildren();

            cards = [];

            startOverlay.hidden = false;

            comboPanel.hidden = true;

            status.textContent =
                'Unable to load the board. Please try again.';


        } finally {

            isShuffling = false;

            updateCardButtons();

            startBtn.disabled = false;

            board.classList.remove('is-shuffling');

            difficultyButtons.forEach(button => {

                button.disabled = false;

            });

        }

    }

    // Difficulty controls

    difficultyButtons.forEach(button => {

        button.addEventListener('click', () => {

            if (isShuffling) return;

            if (difficulty === button.dataset.difficulty) {
                return;
            }

            difficulty = button.dataset.difficulty;

            difficultyButtons.forEach(item => {

                item.classList.remove('active');

                item.setAttribute(
                    'aria-pressed',
                    'false'
                );

            });

            button.classList.add('active');

            button.setAttribute(
                'aria-pressed',
                'true'
            );


            if (hasStarted) {

                startGame();

            } else {

                const pairCounts = {

                    easy: 8,

                    medium: 12,

                    hard: 18

                };

                matchesCounter.textContent =
                    `0/${pairCounts[difficulty]}`;

            }

            window.sound?.playClick();

        });

    });


    // Start and restart

    startBtn.addEventListener(
        'click',
        startGame
    );

    restartBtn.addEventListener(
        'click',
        startGame
    );

    playAgainBtn.addEventListener(
        'click',
        startGame
    );

    // Pause and resume
    pauseBtn.addEventListener('click', togglePause);

    resumeBtn.addEventListener('click', resumeGame);

    document.addEventListener('keydown', event => {

        if (
            event.code !== 'Space' ||
            !hasStarted ||
            gameWon ||
            isShuffling
        ) {
            return;
        }

        if (
            event.target.closest(
                'input, textarea, select, [contenteditable="true"]'
            )
        ) {
            return;
        }

        event.preventDefault();

        if (event.repeat) return;

        togglePause();

    });

});