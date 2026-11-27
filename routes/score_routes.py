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


    game = data.get(
        'game',
        'minesweeper'
    )

    difficulty = data.get(
        'difficulty'
    )

    score_value = data.get(
        'score'
    )


    if game not in [
        'minesweeper',
        'tictactoe'
    ]:
        return jsonify({
            'error': 'Invalid game.'
        }), 400


    if game == 'minesweeper':

        if difficulty not in [
            'easy',
            'medium',
            'hard'
        ]:
            return jsonify({
                'error': 'Invalid difficulty.'
            }), 400


    if game == 'tictactoe':

        if difficulty not in [
            'single',
            'two'
        ]:
            return jsonify({
                'error': 'Invalid game mode.'
            }), 400


    if not isinstance(
        score_value,
        int
    ):
        return jsonify({
            'error': 'Invalid score.'
        }), 400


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

    easy_scores = [
        score.score
        for score in user_scores
        if score.difficulty == 'easy'
    ]

    medium_scores = [
        score.score
        for score in user_scores
        if score.difficulty == 'medium'
    ]

    hard_scores = [
        score.score
        for score in user_scores
        if score.difficulty == 'hard'
    ]

    best_scores = {
        'easy': max(easy_scores) if easy_scores else None,
        'medium': max(medium_scores) if medium_scores else None,
        'hard': max(hard_scores) if hard_scores else None
    }

    tictactoe_scores = [
    score
    for score in user_scores
    if score.game == 'tictactoe'
    ]

    tictactoe_wins = sum(
        score.score
        for score in tictactoe_scores
    )

    return render_template(
        'scores.html',
        scores=user_scores,
        best_scores=best_scores,
        tictactoe_wins=tictactoe_wins
    )

@score_bp.route('/leaderboard')
def leaderboard():

    def get_top_scores(difficulty):

        results = (
            db.session.query(Score, User)
            .join(
                User,
                Score.user_id == User.id
            )
            .filter(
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

    return render_template(
        'leaderboard.html',
        easy_scores=easy_scores,
        medium_scores=medium_scores,
        hard_scores=hard_scores,
        tictactoe_scores=tictactoe_scores
    )