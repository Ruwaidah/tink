from flask import (
    Blueprint,
    render_template,
    request,
    jsonify
)

from games.tictactoe import (
    create_board,
    check_winner,
    get_winning_positions,
    is_draw,
    is_valid_move
)

tictactoe_bp = Blueprint(
    'tictactoe',
    __name__
)


@tictactoe_bp.route('/games/tictactoe')
def tictactoe():

    board = create_board()

    return render_template(
        'tictactoe.html',
        board=board
    )


@tictactoe_bp.route(
    '/api/games/tictactoe/move',
    methods=['POST']
)
def make_move():

    data = request.get_json()

    board = data.get('board')
    position = data.get('position')
    player = data.get('player')


    if not isinstance(board, list):
        return jsonify({
            'error': 'Invalid board.'
        }), 400


    if len(board) != 9:
        return jsonify({
            'error': 'Invalid board.'
        }), 400


    if not isinstance(position, int):
        return jsonify({
            'error': 'Invalid position.'
        }), 400


    if player not in ['X', 'O']:
        return jsonify({
            'error': 'Invalid player.'
        }), 400


    if not is_valid_move(
        board,
        position
    ):
        return jsonify({
            'error': 'Invalid move.'
        }), 400


    board[position] = player


    winner = check_winner(board)
    winning_positions = get_winning_positions(board)

    draw = is_draw(board)


    return jsonify({
    'board': board,
    'winner': winner,
    'winning_positions': winning_positions,
    'draw': draw
    })