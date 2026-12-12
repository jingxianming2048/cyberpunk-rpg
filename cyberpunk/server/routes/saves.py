"""存档路由（需认证）"""
import json
import time
from flask import Blueprint, request, jsonify, g
from auth import require_auth
from models import db, Save

saves_bp = Blueprint('saves', __name__)


@saves_bp.route('/saves', methods=['GET'])
@require_auth
def list_saves():
    saves = db.session.query(Save).filter_by(
        user_id=g.user.id
    ).order_by(Save.slot).all()
    return jsonify([{
        'slot': s.slot,
        'name': s.name,
        'timestamp': s.timestamp,
        'summary': json.loads(s.summary_json) if s.summary_json else None
    } for s in saves])


@saves_bp.route('/saves/<int:slot>', methods=['GET'])
@require_auth
def get_save(slot):
    save = db.session.query(Save).filter_by(
        user_id=g.user.id, slot=slot
    ).first()
    if not save:
        return jsonify({'error': '存档为空'}), 404
    return jsonify({
        'slot': save.slot,
        'name': save.name,
        'timestamp': save.timestamp,
        'summary': json.loads(save.summary_json) if save.summary_json else None,
        'data': json.loads(save.data_json)
    })


@saves_bp.route('/saves/<int:slot>', methods=['POST'])
@require_auth
def upsert_save(slot):
    data = request.get_json(silent=True)
    if not data or 'data' not in data:
        return jsonify({'error': '缺少存档数据'}), 400

    save = db.session.query(Save).filter_by(
        user_id=g.user.id, slot=slot
    ).first()
    if not save:
        save = Save(user_id=g.user.id, slot=slot)
        db.session.add(save)

    save.name = data.get('name', f'存档 {slot + 1}')
    save.timestamp = data.get('timestamp', int(time.time() * 1000))
    save.summary_json = json.dumps(
        data.get('summary', {}), ensure_ascii=False
    )
    save.data_json = json.dumps(data['data'], ensure_ascii=False)
    db.session.commit()
    return jsonify({'ok': True})


@saves_bp.route('/saves/<int:slot>', methods=['DELETE'])
@require_auth
def delete_save(slot):
    save = db.session.query(Save).filter_by(
        user_id=g.user.id, slot=slot
    ).first()
    if save:
        db.session.delete(save)
        db.session.commit()
    return jsonify({'ok': True})
