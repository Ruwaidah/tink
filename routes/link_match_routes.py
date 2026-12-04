from flask import (
    Blueprint,
    render_template,
    request,
    jsonify
)

from games.link_match import (
    generate_board,
    DIFFICULTY_SETTINGS
)


link_match_bp = Blueprint(
    'link_match',
    __name__
)


# Link Match game page

@link_match_bp.route('/games/link-match')
def link_match():

    return render_template(
        'link_match.html'
    )


# Generate a new shuffled board

@link_match_bp.route(
    '/api/games/link-match/new_board',
    methods=['GET']
)
def new_board():

    difficulty = request.args.get(
        'difficulty',
        'easy'
    )

    if difficulty not in DIFFICULTY_SETTINGS:

        return jsonify({
            'error': 'Invalid difficulty.'
        }), 400

    game = generate_board(difficulty)

    response = jsonify(game)

    response.headers['Cache-Control'] = 'no-store'

    return response