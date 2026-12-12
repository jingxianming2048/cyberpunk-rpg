from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import Text

db = SQLAlchemy()


class User(db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=False)
    token = db.Column(db.String(64), unique=True, nullable=True)
    created_at = db.Column(db.DateTime, server_default=db.func.now())
    saves = db.relationship('Save', backref='user', lazy=True,
                            cascade='all, delete-orphan')


class Save(db.Model):
    __tablename__ = 'saves'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    slot = db.Column(db.SmallInteger, nullable=False, default=0)
    name = db.Column(db.String(100), nullable=False, default='')
    timestamp = db.Column(db.BigInteger, nullable=False)
    summary_json = db.Column(db.Text)
    data_json = db.Column(Text(length=4294967295), nullable=False)

    __table_args__ = (
        db.UniqueConstraint('user_id', 'slot', name='uk_user_slot'),
    )
