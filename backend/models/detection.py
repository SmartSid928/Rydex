from datetime import datetime, timezone

from backend.database.extensions import db


class Detection(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    video_id = db.Column(db.Integer, db.ForeignKey("video.id"), nullable=False, index=True)
    latitude = db.Column(db.Float, nullable=True, index=True)
    longitude = db.Column(db.Float, nullable=True, index=True)
    damage_type = db.Column(db.String(80), nullable=False)
    severity = db.Column(db.String(16), nullable=False)
    confidence = db.Column(db.Float, nullable=False)
    image_path = db.Column(db.String(500), nullable=True)
    timestamp = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc), index=True)

    def to_dict(self):
        return {
            "id": self.id,
            "video_id": self.video_id,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "damage_type": self.damage_type,
            "severity": self.severity,
            "confidence": self.confidence,
            "image_path": self.image_path,
            "timestamp": self.timestamp.isoformat(),
        }
