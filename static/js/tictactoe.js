document.addEventListener('DOMContentLoaded', () => {

    const boardElement =
        document.querySelector('.tictactoe-board');

    const cells =
        document.querySelectorAll('.tictactoe-cell');

    const statusElement =
        document.getElementById('game-status');

    const resetButton =
        document.getElementById('reset-button');

    const modeButtons =
        document.querySelectorAll('.game-mode-btn');

    const playerScoreElement =
        document.getElementById('player-score');

    const drawScoreElement =
        document.getElementById('draw-score');

    const computerScoreElement =
        document.getElementById('computer-score');

    const leftScoreLabel =
        document.getElementById(
            'left-score-label'
        );

    const rightScoreLabel =
        document.getElementById(
            'right-score-label'
        );

    const playAgainButton =
        document.getElementById(
            'play-again-button'
        );

    const roundCounter =
        document.getElementById(
            'round-counter'
        );

    let roundNumber = 1;


    let playerScore = 0;
    let drawScore = 0;
    let computerScore = 0;

    const moveUrl =
        boardElement.dataset.moveUrl;

    const scoreUrl =
        boardElement.dataset.scoreUrl;

    const isLoggedIn =
        boardElement.dataset.loggedIn === 'true';


    let board = [
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        ''
    ];


    let currentPlayer = 'X';

    let gameMode = 'single';

    let gameOver = false;

    let isProcessingMove = false;


    async function saveTicTacToeWin() {

        if (!isLoggedIn) {
            return;
        }


        try {

            const response = await fetch(
                scoreUrl,
                {
                    method: 'POST',

                    headers: {
                        'Content-Type':
                            'application/json'
                    },

                    body: JSON.stringify({
                        game: 'tictactoe',
                        difficulty: 'single',
                        score: 1
                    })
                }
            );


            const data =
                await response.json();


            if (!response.ok) {

                console.error(
                    'Score save error:',
                    data.error
                );

            }

        } catch (error) {

            console.error(
                'Unable to save Tic-Tac-Toe score:',
                error
            );

        }

    }


    async function sendMove(
        position,
        player
    ) {

        const response = await fetch(
            moveUrl,
            {
                method: 'POST',

                headers: {
                    'Content-Type':
                        'application/json'
                },

                body: JSON.stringify({
                    board: board,
                    position: position,
                    player: player
                })
            }
        );


        const data =
            await response.json();

        if (!response.ok) {

            throw new Error(
                data.error ||
                'Unable to make move.'
            );

        }

        board = data.board;

        updateBoard();

        if (
            typeof sound !== 'undefined'
        ) {
            sound.playClick();
        }

        if (data.winner) {

            if (data.winner === 'X') {

                playerScore++;


                if (gameMode === 'single') {
                    await saveTicTacToeWin();
                }

            }

            if (data.winner === 'O') {
                computerScore++;
            }

            updateScoreboard();

            statusElement.textContent =
                `Player ${data.winner} wins! 🎉`;

            data.winning_positions.forEach(
                (position) => {

                    cells[
                        position
                    ].classList.add(
                        'winner'
                    );

                }
            );

            gameOver = true;

            disableBoard();

            if (
                typeof sound !==
                'undefined'
            ) {
                sound.playWin();
            }
            playAgainButton.hidden = false;

            return true;
        }

        if (data.draw) {

            drawScore++;

            updateScoreboard();

            statusElement.textContent =
                'It is a draw!';

            gameOver = true;

            disableBoard();

            playAgainButton.hidden = false;

            return true;
        }

        return false;
    }


    async function handleCellClick(event) {

        if (
            gameOver ||
            isProcessingMove
        ) {
            return;
        }

        if (
            gameMode === 'single' &&
            currentPlayer !== 'X'
        ) {
            return;
        }

        const cell =
            event.currentTarget;

        const position =
            Number(
                cell.dataset.position
            );

        if (
            board[position] !== ''
        ) {
            return;
        }

        isProcessingMove = true;

        try {

            const gameFinished =
                await sendMove(
                    position,
                    currentPlayer
                );

            if (gameFinished) {
                return;
            }

            if (
                gameMode === 'single'
            ) {

                currentPlayer = 'O';

                statusElement.textContent =
                    "Computer's turn...";


                await computerMove();

            } else {

                currentPlayer =
                    currentPlayer === 'X'
                        ? 'O'
                        : 'X';

                statusElement.textContent =
                    `Player ${currentPlayer}'s turn`;

            }

        } catch (error) {

            console.error(
                'Tic-Tac-Toe move error:',
                error
            );

            statusElement.textContent =
                'Unable to make move.';

        } finally {

            isProcessingMove = false;

        }

    }


    async function computerMove() {

        await new Promise(
            (resolve) =>
                setTimeout(
                    resolve,
                    500
                )
        );

        const winningCombinations = [
            [0, 1, 2],
            [3, 4, 5],
            [6, 7, 8],

            [0, 3, 6],
            [1, 4, 7],
            [2, 5, 8],

            [0, 4, 8],
            [2, 4, 6]
        ];

        function findWinningMove(player) {

            for (const combination of winningCombinations) {

                const [a, b, c] = combination;

                const values = [
                    board[a],
                    board[b],
                    board[c]
                ];

                const playerCount =
                    values.filter(
                        (value) =>
                            value === player
                    ).length;

                const emptyCount =
                    values.filter(
                        (value) =>
                            value === ''
                    ).length;


                if (
                    playerCount === 2 &&
                    emptyCount === 1
                ) {

                    if (board[a] === '') {
                        return a;
                    }

                    if (board[b] === '') {
                        return b;
                    }

                    if (board[c] === '') {
                        return c;
                    }

                }

            }

            return null;
        }

        let position =
            findWinningMove('O');

        if (position === null) {

            position =
                findWinningMove('X');

        }

        if (
            position === null &&
            board[4] === ''
        ) {

            position = 4;

        }

        if (position === null) {

            const corners = [
                0,
                2,
                6,
                8
            ];

            const availableCorners =
                corners.filter(
                    (index) =>
                        board[index] === ''
                );

            if (
                availableCorners.length > 0
            ) {

                const randomCorner =
                    Math.floor(
                        Math.random() *
                        availableCorners.length
                    );

                position =
                    availableCorners[
                    randomCorner
                    ];

            }

        }

        if (position === null) {

            const availablePositions = [];

            board.forEach(
                (value, index) => {

                    if (value === '') {

                        availablePositions.push(
                            index
                        );

                    }

                }
            );

            if (
                availablePositions.length === 0
            ) {
                return;
            }

            const randomIndex =
                Math.floor(
                    Math.random() *
                    availablePositions.length
                );

            position =
                availablePositions[
                randomIndex
                ];

        }

        const gameFinished =
            await sendMove(
                position,
                'O'
            );

        if (gameFinished) {
            return;
        }

        currentPlayer = 'X';

        statusElement.textContent =
            "Player X's turn";

    }


    function updateBoard() {

        cells.forEach(
            (cell, index) => {

                cell.textContent =
                    board[index];

                cell.classList.remove(
                    'x-mark',
                    'o-mark'
                );

                if (
                    board[index] === 'X'
                ) {
                    cell.classList.add(
                        'x-mark'
                    );
                }

                if (
                    board[index] === 'O'
                ) {
                    cell.classList.add(
                        'o-mark'
                    );
                }

                cell.disabled =
                    board[index] !== '';

            }
        );

    }


    function disableBoard() {

        cells.forEach(
            (cell) => {

                cell.disabled = true;

            }
        );

    }

    function updateScoreboard() {

        playerScoreElement.textContent =
            playerScore;

        drawScoreElement.textContent =
            drawScore;

        computerScoreElement.textContent =
            computerScore;

    }


    function resetGame() {

        board = [
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            ''
        ];

        currentPlayer = 'X';

        gameOver = false;

        isProcessingMove = false;
        playAgainButton.hidden = true;

        statusElement.textContent =
            "Player X's turn";

        cells.forEach(
            (cell) => {

                cell.textContent = '';

                cell.disabled = false;

                cell.classList.remove(
                    'x-mark',
                    'o-mark',
                    'winner'
                );

            }
        );

        if (
            typeof sound !== 'undefined'
        ) {
            sound.playTink(1000);
        }

        roundCounter.textContent =
            `Round ${roundNumber}`;

    }


    modeButtons.forEach(
        (button) => {

            button.addEventListener(
                'click',
                () => {

                    gameMode =
                        button.dataset.mode;

                    if (gameMode === 'single') {

                        leftScoreLabel.textContent =
                            'You';

                        rightScoreLabel.textContent =
                            'Computer';

                    } else {

                        leftScoreLabel.textContent =
                            'Player X';

                        rightScoreLabel.textContent =
                            'Player O';

                    }

                    modeButtons.forEach(
                        (modeButton) => {

                            modeButton.classList.remove(
                                'active'
                            );

                        }
                    );

                    button.classList.add(
                        'active'
                    );

                    playerScore = 0;
                    drawScore = 0;
                    computerScore = 0;

                    updateScoreboard();

                    resetGame();
                    roundNumber = 1;

                }
            );

        }
    );


    cells.forEach(
        (cell) => {

            cell.addEventListener(
                'click',
                handleCellClick
            );

        }
    );


    resetButton.addEventListener(
        'click',
        resetGame
    );

    playAgainButton.addEventListener(
        'click',
        () => {

            roundNumber++;

            resetGame();

        }
    );

});
