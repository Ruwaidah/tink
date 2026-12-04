from flask import (
    Blueprint,
    request,
    jsonify,
    session,
    render_template,
    redirect,
    url_for
)
from models.user import User
from extensions import db
from models.score import Score
from sqlalchemy import func


score_bp = Blueprint('score', __name__)


@score_bp.route('/api/scores', methods=['POST'])
def save_score():

    if 'user_id' not in session:
        return jsonify({
            'error': 'You must be logged in to save a score.'
        }), 401

    data = request.get_json() or {}

    game = data.get('game', 'minesweeper')

    difficulty = data.get('difficulty')

    score_value = data.get('score')


    # Supported games and difficulty levels

    valid_games = {
    'minesweeper': ['easy', 'medium', 'hard'],
    'tictactoe': ['single', 'two'],
    'snake': ['classic'],
    'link_match': ['easy', 'medium', 'hard']
    }


    # Validate game

    if not isinstance(game, str) or game not in valid_games:
        return jsonify({
            'error': 'Invalid game.'
        }), 400


    # Validate difficulty or game mode

    if difficulty not in valid_games[game]:
        return jsonify({
            'error': 'Invalid difficulty or game mode.'
        }), 400


    # Validate score

    if type(score_value) is not int or score_value < 0:
        return jsonify({
            'error': 'Invalid score.'
        }), 400

    if game == 'link_match':

        maximum_scores = {
            'easy': 700,
            'medium': 1080,
            'hard': 1650
        }

        if score_value > maximum_scores[difficulty]:
            return jsonify({
                'error': 'Invalid Link Match score.'
            }), 400

    # Create score record

    score = Score(
        user_id=session['user_id'],
        game=game,
        difficulty=difficulty,
        score=score_value
    )


    db.session.add(score)

    db.session.commit()


    return jsonify({
        'message': 'Score saved successfully!',
        'game': game,
        'difficulty': difficulty,
        'score': score_value
    }), 201

@score_bp.route('/scores')
def scores():

    if 'user_id' not in session:
        return redirect(url_for('auth.login'))

    user_scores = Score.query.filter_by(
        user_id=session['user_id']
    ).order_by(
        Score.created_at.desc()
    ).all()

    # Minesweeper statistics

    easy_scores = [
        score.score
        for score in user_scores
        if score.game == 'minesweeper'
        and score.difficulty == 'easy'
    ]

    medium_scores = [
        score.score
        for score in user_scores
        if score.game == 'minesweeper'
        and score.difficulty == 'medium'
    ]

    hard_scores = [
        score.score
        for score in user_scores
        if score.game == 'minesweeper'
        and score.difficulty == 'hard'
    ]

    best_scores = {
        'easy': max(easy_scores) if easy_scores else None,
        'medium': max(medium_scores) if medium_scores else None,
        'hard': max(hard_scores) if hard_scores else None
    }


    # Tic-Tac-Toe statistics

    tictactoe_scores = [
        score
        for score in user_scores
        if score.game == 'tictactoe'
    ]

    tictactoe_wins = sum(
        score.score
        for score in tictactoe_scores
    )


    # Snake Sketch statistics

    snake_scores = [
        score.score
        for score in user_scores
        if score.game == 'snake'
        and score.difficulty == 'classic'
    ]

    snake_best = (
        max(snake_scores)
        if snake_scores else 0
    )

    snake_games_played = len(snake_scores)

    snake_average = (
        round(sum(snake_scores) / len(snake_scores), 1)
        if snake_scores else 0
    )

        # Link Match statistics

    link_match_results = [
        result for result in user_scores
        if result.game == 'link_match'
    ]

    link_match_best = {}

    for difficulty in ['easy', 'medium', 'hard']:

        difficulty_scores = [
            result.score
            for result in link_match_results
            if result.difficulty == difficulty
        ]

        link_match_best[difficulty] = max(
            difficulty_scores,
            default=None
        )


    link_match_games_played = len(link_match_results)

    link_match_average = (
        round(
            sum(result.score for result in link_match_results)
            / link_match_games_played,
            1
        )
        if link_match_games_played > 0
        else 0
    )


    # Render My Scores page

    return render_template(
        'scores.html',
        scores=user_scores,
        best_scores=best_scores,
        tictactoe_wins=tictactoe_wins,
        snake_best=snake_best,
        snake_games_played=snake_games_played,
        snake_average=snake_average,
        link_match_best=link_match_best,
        link_match_games_played=link_match_games_played,
        link_match_average=link_match_average,
    )

@score_bp.route('/leaderboard')
def leaderboard():

    def get_top_scores(difficulty, game='minesweeper'):

        results = (
            db.session.query(Score, User)
            .join(
                User,
                Score.user_id == User.id
            )
            .filter(
                Score.game == game,
                Score.difficulty == difficulty
            )
            .order_by(
                Score.score.desc()
            )
            .all()
        )


        top_scores = []

        seen_users = set()


        for score, user in results:

            if user.id in seen_users:
                continue


            seen_users.add(user.id)

            top_scores.append(
                (score, user)
            )


            if len(top_scores) == 10:
                break


        return top_scores

    easy_scores = get_top_scores(
        'easy'
    )

    medium_scores = get_top_scores(
        'medium'
    )

    hard_scores = get_top_scores(
        'hard'
    )

    snake_scores = get_top_scores(
    'classic',
    'snake'
    )

    tictactoe_scores = (
        db.session.query(
            User,
            func.sum(Score.score).label(
                'wins'
            )
        )
        .join(
            Score,
            Score.user_id == User.id
        )
        .filter(
            Score.game == 'tictactoe'
        )
        .group_by(
            User.id
        )
        .order_by(
            func.sum(Score.score).desc()
        )
        .limit(10)
        .all()
    )

    link_match_easy_scores = get_top_scores(
    'easy',
    'link_match'
    )

    link_match_medium_scores = get_top_scores(
        'medium',
        'link_match'
    )

    link_match_hard_scores = get_top_scores(
        'hard',
        'link_match'
    )

    return render_template(
        'leaderboard.html',
        easy_scores=easy_scores,
        medium_scores=medium_scores,
        hard_scores=hard_scores,
        tictactoe_scores=tictactoe_scores,
        snake_scores=snake_scores,
        link_match_easy_scores=link_match_easy_scores,
        link_match_medium_scores=link_match_medium_scores,
        link_match_hard_scores=link_match_hard_scores,
    )