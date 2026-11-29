import random


BOARD_ROWS = 20
BOARD_COLS = 20

INITIAL_DIRECTION = 'right'


def create_snake():

    return [
        {'row': 10, 'col': 10},
        {'row': 10, 'col': 9},
        {'row': 10, 'col': 8}
    ]


def create_food(snake):

    available_positions = [
        {'row': row, 'col': col}
        for row in range(BOARD_ROWS)
        for col in range(BOARD_COLS)
        if {'row': row, 'col': col} not in snake
    ]

    if not available_positions:
        return None

    return random.choice(available_positions)


def create_game():

    snake = create_snake()

    return {
        'rows': BOARD_ROWS,
        'cols': BOARD_COLS,
        'snake': snake,
        'food': create_food(snake),
        'direction': INITIAL_DIRECTION,
        'score': 0,
        'game_over': False
    }