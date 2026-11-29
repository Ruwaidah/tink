from datetime import datetime, timezone
from zoneinfo import ZoneInfo
from extensions import db


class Score(db.Model):

    id = db.Column(
        db.Integer,
        primary_key=True
    )

    user_id = db.Column(
        db.Integer,
        db.ForeignKey('user.id'),
        nullable=False
    )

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


    @property
    def local_created_at(self):

        if self.created_at is None:
            return None

        utc_time = self.created_at

        if utc_time.tzinfo is None:

            utc_time = utc_time.replace(
                tzinfo=timezone.utc
            )

        return utc_time.astimezone(
            ZoneInfo('America/Chicago')
        )