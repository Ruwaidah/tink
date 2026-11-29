from flask import Blueprint, render_template


snake_bp = Blueprint('snake', __name__)


@snake_bp.route('/games/snake')
def snake():

    return render_template(
        'snake.html'
    )