from datetime import datetime
from extensions import db

class Score(db.Model):
    id=db.Column(
        db.Integer, primary_key=True
    )

    user_id=db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)

    game = db.Column(
        db.String(30),
        nullable=False,
        default='minesweeper'
    )

    difficulty = db.Column(
        db.String(20),
        nullable=False
    )

    score = db.Column(
        db.Integer,
        nullable=False
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )