import random


DIFFICULTY_SETTINGS = {
    'easy': {
        'rows': 4,
        'cols': 4
    },
    'medium': {
        'rows': 4,
        'cols': 6
    },
    'hard': {
        'rows': 6,
        'cols': 6
    }
}

SYMBOLS = [
    'gear',
    'bolt',
    'magnet',
    'rocket',
    'lightbulb',
    'compass',
    'key',
    'gem',
    'atom',
    'flask',
    'robot',
    'microchip',
    'satellite',
    'wrench',
    'anchor',
    'hourglass',
    'battery-full',
    'fingerprint'
]

def generate_board(difficulty='easy'):

    if difficulty not in DIFFICULTY_SETTINGS:
        raise ValueError('Invalid difficulty.')

    settings = DIFFICULTY_SETTINGS[difficulty]

    rows = settings['rows']
    cols = settings['cols']

    total_cards = rows * cols

    total_pairs = total_cards // 2

    selected_symbols = random.sample(
        SYMBOLS,
        total_pairs
    )

    cards = selected_symbols * 2

    random.shuffle(cards)

    board = []

    for index, symbol in enumerate(cards):

        board.append({
            'id': index,
            'symbol': symbol,
            'matched': False,
            'flipped': False
        })

    return {
        'difficulty': difficulty,
        'rows': rows,
        'cols': cols,
        'total_pairs': total_pairs,
        'board': board
    }

if __name__ == '__main__':

    game = generate_board('easy')

    print(game)