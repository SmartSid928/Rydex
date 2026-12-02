from datetime import datetime, timezone

from backend.database.extensions import db


class Video(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    file_name = db.Column(db.String(255), nullable=False)
    stored_name = db.Column(db.String(255), nullable=False, unique=True)
    upload_date = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))
    health_score = db.Column(db.Integer, nullable=True)
    status = db.Column(db.String(32), nullable=False, default="processing")
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)
    detections = db.relationship("Detection", backref="video", cascade="all, delete-orphan")
