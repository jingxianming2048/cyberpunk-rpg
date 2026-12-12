"""认证路由 + require_auth 装饰器"""
import secrets
from functools import wraps
from flask import Blueprint, request, jsonify, g
from werkzeug.security import generate_password_hash, check_password_hash
from models import db, User

auth_bp = Blueprint('auth', __name__)


def require_auth(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        header = request.headers.get('Authorization', '')
        token = header.removeprefix('Bearer ')
        if not token:
            return jsonify({'error': '未登录'}), 401
        user = db.session.query(User).filter_by(token=token).first()
        if not user:
            return jsonify({'error': '登录已过期'}), 401
        g.user = user
        return f(*args, **kwargs)
    return decorated


@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json(silent=True)
    if not data:
        return jsonify({'error': '无效请求'}), 400
    username = data.get('username', '').strip()
    password = data.get('password', '')
    if not username or not password:
        return jsonify({'error': '用户名和密码不能为空'}), 400
    if len(username) < 2 or len(username) > 50:
        return jsonify({'error': '用户名 2~50 字符'}), 400
    if db.session.query(User).filter_by(username=username).first():
        return jsonify({'error': '用户名已存在'}), 409

    user = User(
        username=username,
        password=generate_password_hash(password),
        token=secrets.token_hex(32)
    )
    db.session.add(user)
    db.session.commit()
    return jsonify({
        'token': user.token,
        'user': {'id': user.id, 'username': user.username}
    }), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json(silent=True)
    if not data:
        return jsonify({'error': '无效请求'}), 400
    user = db.session.query(User).filter_by(
        username=data.get('username', '').strip()
    ).first()
    if not user or not check_password_hash(
        user.password, data.get('password', '')
    ):
        return jsonify({'error': '用户名或密码错误'}), 401
    user.token = secrets.token_hex(32)
    db.session.commit()
    return jsonify({
        'token': user.token,
        'user': {'id': user.id, 'username': user.username}
    })


@auth_bp.route('/logout', methods=['POST'])
@require_auth
def logout():
    g.user.token = None
    db.session.commit()
    return jsonify({'ok': True})


@auth_bp.route('/me', methods=['GET'])
@require_auth
def me():
    return jsonify({
        'user': {'id': g.user.id, 'username': g.user.username}
    })
