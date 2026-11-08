document.addEventListener('DOMContentLoaded', () => {

    const boardElement = document.querySelector('.tictactoe-board');
    const cells = document.querySelectorAll('.tictactoe-cell');
    const statusElement = document.getElementById('game-status');
    const resetButton = document.getElementById('reset-button');

    const moveUrl = boardElement.dataset.moveUrl;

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
    let gameOver = false;
    let isProcessingMove = false;


    async function handleCellClick(event) {

        if (gameOver || isProcessingMove) {
            return;
        }


        const cell = event.currentTarget;

        const position = Number(
            cell.dataset.position
        );


        if (board[position] !== '') {
            return;
        }


        isProcessingMove = true;


        try {

            const response = await fetch(
                moveUrl,
                {
                    method: 'POST',

                    headers: {
                        'Content-Type': 'application/json'
                    },

                    body: JSON.stringify({
                        board: board,
                        position: position,
                        player: currentPlayer
                    })
                }
            );


            const data = await response.json();


            if (!response.ok) {

                statusElement.textContent =
                    data.error || 'Unable to make move.';

                return;
            }


            board = data.board;

            updateBoard();


            if (
                typeof sound !== 'undefined'
            ) {
                sound.playClick();
            }


            if (data.winner) {

                statusElement.textContent =
                    `Player ${data.winner} wins! 🎉`;

                data.winning_positions.forEach((position) => {

                    cells[position].classList.add(
                        'winner'
                    );

                });

                gameOver = true;

                disableBoard();

                if (
                    typeof sound !== 'undefined'
                ) {
                    sound.playWin();
                }

                return;
            }


            if (data.draw) {

                statusElement.textContent =
                    'It is a draw!';

                gameOver = true;

                disableBoard();

                return;
            }


            currentPlayer =
                currentPlayer === 'X'
                    ? 'O'
                    : 'X';


            statusElement.textContent =
                `Player ${currentPlayer}'s turn`;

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


    function updateBoard() {

        cells.forEach((cell, index) => {

            cell.textContent =
                board[index];


            cell.classList.remove(
                'x-mark',
                'o-mark'
            );


            if (board[index] === 'X') {
                cell.classList.add(
                    'x-mark'
                );
            }


            if (board[index] === 'O') {
                cell.classList.add(
                    'o-mark'
                );
            }


            cell.disabled =
                board[index] !== '';

        });

    }


    function disableBoard() {

        cells.forEach((cell) => {

            cell.disabled = true;

        });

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


        statusElement.textContent =
            "Player X's turn";


        cells.forEach((cell) => {

            cell.textContent = '';
            cell.disabled = false;
            cell.classList.remove(
                'x-mark',
                'o-mark',
                'winner'
            );

        });


        if (
            typeof sound !== 'undefined'
        ) {
            sound.playTink(1000);
        }



    }


    cells.forEach((cell) => {

        cell.addEventListener(
            'click',
            handleCellClick
        );

    });


    resetButton.addEventListener(
        'click',
        resetGame
    );

});