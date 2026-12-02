import os
from datetime import datetime, timezone
from functools import lru_cache

import cv2

from backend.database.extensions import db
from backend.models import Detection
from backend.services.storage import upload_object

FRAME_INTERVAL_SECONDS = 1.5
MAX_FRAMES = 240


def _severity(damage_type, confidence):
    if confidence >= 0.8 or damage_type == "pothole":
        return "high"
    if confidence >= 0.55:
        return "medium"
    return "low"


@lru_cache(maxsize=2)
def _load_model(model_path):
    if not model_path:
        return None
    if not os.path.isfile(model_path):
        raise RuntimeError("RYDEX_YOLO_MODEL points to a file that does not exist.")
    try:
        from ultralytics import YOLO
    except ImportError as exc:
        raise RuntimeError("Install the optional 'ultralytics' package to use the configured YOLO model.") from exc
    return YOLO(model_path)


def _get_model():
    return _load_model(os.environ.get("RYDEX_YOLO_MODEL"))


def process_video(video, absolute_path, snapshots_dir):
    """Sample video frames and persist detections when a YOLO model is configured."""
    capture = cv2.VideoCapture(absolute_path)
    if not capture.isOpened():
        raise RuntimeError("OpenCV could not open this video. Check that the file is a supported video.")

    fps = capture.get(cv2.CAP_PROP_FPS) or 0
    frame_count = int(capture.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    frame_step = max(1, int(fps * FRAME_INTERVAL_SECONDS)) if fps else 30
    model = _get_model()
    detected = []
    frame_index = 0
    sampled = 0
    try:
        while sampled < MAX_FRAMES:
            ok, frame = capture.read()
            if not ok:
                break
            if frame_index % frame_step == 0:
                sampled += 1
                if model is not None:
                    for result in model.predict(frame, verbose=False):
                        names = result.names
                        for box in result.boxes:
                            class_id = int(box.cls[0].item())
                            label = str(names[class_id]).strip().lower()
                            if not any(term in label for term in ("pothole", "crack", "damage")):
                                continue
                            damage_type = "pothole" if "pothole" in label else "crack" if "crack" in label else "road damage"
                            confidence = float(box.conf[0].item())
                            x1, y1, x2, y2 = [int(value) for value in box.xyxy[0].tolist()]
                            height, width = frame.shape[:2]
                            crop = frame[max(0, y1):min(height, y2), max(0, x1):min(width, x2)]
                            image_path = None
                            if crop.size:
                                filename = f"video-{video.id}-frame-{frame_index}-{len(detected)}.jpg"
                                if cv2.imwrite(os.path.join(snapshots_dir, filename), crop):
                                    image_path = f"detections/{filename}"
                            detected.append(Detection(
                                video_id=video.id,
                                latitude=video.latitude,
                                longitude=video.longitude,
                                damage_type=damage_type,
                                severity=_severity(damage_type, confidence),
                                confidence=confidence,
                                image_path=image_path,
                                timestamp=datetime.now(timezone.utc),
                            ))
            frame_index += 1
    finally:
        capture.release()

    snapshots_bucket = os.environ.get("RYDEX_SNAPSHOTS_BUCKET", "rydex-detections")
    for detection in detected:
        if detection.image_path:
            local_path = os.path.join(snapshots_dir, os.path.basename(detection.image_path))
            remote_path = upload_object(snapshots_bucket, os.path.basename(detection.image_path), local_path, "image/jpeg", public=True)
            if remote_path:
                detection.image_path = remote_path
                try:
                    os.remove(local_path)
                except FileNotFoundError:
                    pass

    db.session.add_all(detected)
    video.health_score = calculate_health_score(detected)
    video.status = "completed"
    db.session.commit()
    return {
        "sampled_frames": sampled,
        "frame_count": frame_count,
        "detection_count": len(detected),
        "model_configured": model is not None,
    }


def calculate_health_score(detections):
    potholes = sum(item.damage_type == "pothole" for item in detections)
    cracks = sum(item.damage_type == "crack" for item in detections)
    high = sum(item.severity == "high" for item in detections)
    return max(0, min(100, 100 - potholes * 5 - cracks * 3 - high * 10))
