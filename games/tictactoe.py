# Tic-Tac-Toe game logic

def create_board():
    return [
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        ''
    ]


def check_winner(board):

    winning_combinations = [
        (0, 1, 2),
        (3, 4, 5),
        (6, 7, 8),

        (0, 3, 6),
        (1, 4, 7),
        (2, 5, 8),

        (0, 4, 8),
        (2, 4, 6)
    ]


    for a, b, c in winning_combinations:

        if (
            board[a] != '' and
            board[a] == board[b] and
            board[a] == board[c]
        ):
            return board[a]


    return None

def get_winning_positions(board):

    winning_combinations = [
        (0, 1, 2),
        (3, 4, 5),
        (6, 7, 8),

        (0, 3, 6),
        (1, 4, 7),
        (2, 5, 8),

        (0, 4, 8),
        (2, 4, 6)
    ]


    for a, b, c in winning_combinations:

        if (
            board[a] != '' and
            board[a] == board[b] and
            board[a] == board[c]
        ):
            return [a, b, c]


    return []


def is_draw(board):

    return (
        '' not in board and
        check_winner(board) is None
    )


def is_valid_move(board, position):

    if position < 0 or position > 8:
        return False


    return board[position] == ''