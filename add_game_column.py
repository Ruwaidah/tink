from sqlalchemy import text

from app import app
from extensions import db


with app.app_context():

    db.session.execute(
        text(
            """
            ALTER TABLE score
            ADD COLUMN game VARCHAR(30)
            NOT NULL DEFAULT 'minesweeper'
            """
        )
    )

    db.session.commit()

    print('Game column added successfully.')