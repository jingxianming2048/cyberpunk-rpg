"""赛博朋克 RPG 后端 — Flask + SQLAlchemy + MySQL"""

import os, sys
sys.path.insert(0, os.path.dirname(__file__))

from flask import Flask, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), '.env'))

from config import DATABASE_URL, SECRET_KEY  # noqa: E402
from models import db  # noqa: E402
from routes.turn import turn_bp  # noqa: E402
from auth import auth_bp  # noqa: E402
from routes.saves import saves_bp  # noqa: E402


def create_app() -> Flask:
    app = Flask(__name__)
    CORS(app)

    app.config['SECRET_KEY'] = SECRET_KEY
    app.config['SQLALCHEMY_DATABASE_URI'] = DATABASE_URL
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

    db.init_app(app)

    # 注册 Blueprint
    app.register_blueprint(turn_bp, url_prefix='/api')
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(saves_bp, url_prefix='/api')

    # 首次启动自动建表
    with app.app_context():
        db.create_all()

    @app.route('/api/health')
    def health():
        return jsonify({'status': 'ok'})

    return app


if __name__ == '__main__':
    app = create_app()
    port = int(os.getenv('PORT', 3001))
    app.run(host='0.0.0.0', port=port, debug=True)
