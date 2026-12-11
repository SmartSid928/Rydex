import csv
import io
import os
from datetime import datetime, timedelta, timezone

from flask import Blueprint, current_app, jsonify, request, send_file
from werkzeug.utils import secure_filename

from backend.database.extensions import db
from backend.models import Detection, Video
from backend.services.analyzer import calculate_health_score, process_video
from backend.services.reports import build_pdf
from backend.services.storage import StorageError, upload_object

api = Blueprint("api", __name__, url_prefix="/api")
ALLOWED_EXTENSIONS = {"mp4", "mov", "avi"}


def _serialize_video(video):
    return {
        "id": video.id,
        "file_name": video.file_name,
        "upload_date": video.upload_date.isoformat(),
        "health_score": video.health_score,
        "status": video.status,
        "latitude": video.latitude,
        "longitude": video.longitude,
    }


def _score(detections, has_baseline=True):
    if not has_baseline:
        return {"score": None, "label": "Awaiting data"}
    score = calculate_health_score(detections)
    label = "Excellent" if score >= 90 else "Good" if score >= 70 else "Fair" if score >= 50 else "Poor" if score >= 30 else "Critical"
    return {"score": score, "label": label}


def _recommendations(detections):
    high_count = sum(item.severity == "high" for item in detections)
    potholes = sum(item.damage_type == "pothole" for item in detections)
    recommendations = []
    if high_count >= 3:
        recommendations.append("Road section requires immediate maintenance.")
    if potholes >= 5:
        recommendations.append("High pothole concentration detected.")
    if len(detections) >= 3:
        recommendations.append("Review clustered detections and prioritize a field inspection.")
    if not recommendations:
        recommendations.append("Continue collecting road footage to build a reliable condition baseline.")
    return recommendations


@api.get("/health")
def health():
    return jsonify({"status": "ok", "service": "rydex-api"})


@api.post("/upload-video")
def upload_video():
    uploaded = request.files.get("video")
    if uploaded is None or not uploaded.filename:
        return jsonify({"error": "Select a video file to upload."}), 400
    filename = secure_filename(uploaded.filename)
    extension = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if extension not in ALLOWED_EXTENSIONS:
        return jsonify({"error": "Unsupported video format. Use MP4, MOV, or AVI."}), 415
    try:
        latitude = float(request.form["latitude"]) if request.form.get("latitude") else None
        longitude = float(request.form["longitude"]) if request.form.get("longitude") else None
    except ValueError:
        return jsonify({"error": "Latitude and longitude must be valid numbers."}), 400
    if (latitude is None) != (longitude is None):
        return jsonify({"error": "Provide both latitude and longitude, or neither."}), 400
    if latitude is not None and not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
        return jsonify({"error": "Coordinates are outside valid latitude/longitude ranges."}), 400

    stored_name = f"{datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')}-{os.urandom(8).hex()}.{extension}"
    absolute_path = os.path.join(current_app.config["UPLOAD_FOLDER"], stored_name)
    uploaded.save(absolute_path)
    try:
        stored_object = upload_object(
            os.environ.get("RYDEX_UPLOADS_BUCKET", "rydex-uploads"),
            stored_name,
            absolute_path,
            uploaded.mimetype or "application/octet-stream",
        )
    except StorageError:
        current_app.logger.exception("Could not persist uploaded video to object storage")
        return jsonify({"error": "Could not persist the video to storage. Verify Supabase Storage configuration and try again."}), 502

    video = Video(file_name=filename, stored_name=stored_name, latitude=latitude, longitude=longitude)
    db.session.add(video)
    db.session.commit()
    try:
        result = process_video(video, absolute_path, current_app.config["SNAPSHOT_FOLDER"])
    except Exception:
        video.status = "failed"
        db.session.commit()
        current_app.logger.exception("Video processing failed for video %s", video.id)
        return jsonify({"error": "Video processing failed. Verify the file and AI model configuration, then try again.", "video": _serialize_video(video)}), 500
    finally:
        if stored_object:
            try:
                os.remove(absolute_path)
            except FileNotFoundError:
                pass
    message = "Video analyzed." if result["model_configured"] else "Video sampled. Configure RYDEX_YOLO_MODEL to enable damage inference."
    return jsonify({"message": message, "video": _serialize_video(video), "processing": result}), 201


@api.get("/detections")
def detections():
    query = Detection.query
    if request.args.get("severity") in {"low", "medium", "high"}:
        query = query.filter_by(severity=request.args["severity"])
    if request.args.get("damage_type"):
        query = query.filter(Detection.damage_type.ilike(f"%{request.args['damage_type'][:80]}%"))
    limit = min(max(request.args.get("limit", 500, type=int), 1), 1000)
    rows = query.order_by(Detection.timestamp.desc()).limit(limit).all()
    return jsonify({"detections": [row.to_dict() for row in rows], "total": query.count()})


@api.get("/map-data")
def map_data():
    # Fetch detections that have GPS coordinates
    detection_query = Detection.query.filter(
        Detection.latitude.isnot(None),
        Detection.longitude.isnot(None)
    )

    severity = request.args.get("severity")

    if severity in {"low", "medium", "high"}:
        detection_query = detection_query.filter_by(severity=severity)

    detections = (
        detection_query
        .order_by(Detection.timestamp.desc())
        .limit(5000)
        .all()
    )

    # Fetch uploaded videos that have GPS coordinates
    videos = (
        Video.query
        .filter(
            Video.latitude.isnot(None),
            Video.longitude.isnot(None)
        )
        .order_by(Video.upload_date.desc())
        .limit(5000)
        .all()
    )

    return jsonify({
        "detections": [item.to_dict() for item in detections],
        "videos": [_serialize_video(video) for video in videos]
    })


@api.get("/dashboard")
def dashboard():
    period = request.args.get("period", "7d")
    now = datetime.now(timezone.utc)
    days = 30 if period == "30d" else 7
    if period == "all":
        video_query = Video.query
        detection_query = Detection.query
    else:
        since = now - timedelta(days=days)
        video_query = Video.query.filter(Video.upload_date >= since)
        detection_query = Detection.query.filter(Detection.timestamp >= since)
    video_rows = video_query.all()
    detection_rows = detection_query.all()
    severity_counts = {level: sum(item.severity == level for item in detection_rows) for level in ("high", "medium", "low")}
    types = {}
    for item in detection_rows:
        types[item.damage_type] = types.get(item.damage_type, 0) + 1
    trend = []
    for offset in range(days - 1, -1, -1):
        day = (now - timedelta(days=offset)).date()
        trend.append({"day": day.strftime("%b %d"), "count": sum(item.timestamp.date() == day for item in detection_rows)})
    health_trend = [
        {"day": video.upload_date.strftime("%b %d"), "score": video.health_score}
        for video in sorted(video_rows, key=lambda item: item.upload_date)
        if video.health_score is not None
    ]
    return jsonify({
        "summary": {
            "total_videos": len(video_rows),
            "total_detections": len(detection_rows),
            "potholes": sum(item.damage_type == "pothole" for item in detection_rows),
            "cracks": sum(item.damage_type == "crack" for item in detection_rows),
            "high_severity": severity_counts["high"],
            "medium_severity": severity_counts["medium"],
            "low_severity": severity_counts["low"],
        },
        "health_score": _score(detection_rows, bool(video_rows)),
        "severity_distribution": [{"severity": key, "count": value} for key, value in severity_counts.items()],
        "damage_distribution": [{"damage_type": key, "count": value} for key, value in sorted(types.items())],
        "weekly_trend": trend,
        "health_trend": health_trend,
    })


@api.get("/health-score")
def health_score():
    rows = Detection.query.all()
    return jsonify(_score(rows, Video.query.count() > 0))


@api.get("/reports")
def reports():
    rows = Detection.query.all()
    videos = Video.query.order_by(Video.upload_date.desc()).all()

    return jsonify({
        "summary": {
            "total_videos": len(videos),
            "total_detections": len(rows),
            "potholes": sum(item.damage_type == "pothole" for item in rows),
            "cracks": sum(item.damage_type == "crack" for item in rows),
            "high_severity": sum(item.severity == "high" for item in rows),
            "medium_severity": sum(item.severity == "medium" for item in rows),
            "low_severity": sum(item.severity == "low" for item in rows),
        },

        "health_score": _score(rows, bool(videos)),

        "recommendations": _recommendations(rows),

        "videos": [
            _serialize_video(video) for video in videos
        ],
    })

@api.get("/videos/<int:video_id>/report")
def video_report(video_id):
    video = Video.query.get_or_404(video_id)

    detections = (
        Detection.query
        .filter_by(video_id=video.id)
        .order_by(Detection.timestamp.desc())
        .all()
    )

    return jsonify({
        "video": _serialize_video(video),

        "summary": {
            "total_detections": len(detections),
            "potholes": sum(
                item.damage_type.lower() == "pothole"
                for item in detections
            ),
            "cracks": sum(
                item.damage_type.lower() == "crack"
                for item in detections
            ),
            "high_severity": sum(
                item.severity.lower() == "high"
                for item in detections
            ),
            "medium_severity": sum(
                item.severity.lower() == "medium"
                for item in detections
            ),
            "low_severity": sum(
                item.severity.lower() == "low"
                for item in detections
            )
        },

        "detections": [
            item.to_dict() for item in detections
        ]
    })

@api.get("/videos/<int:video_id>/report")
def video_report(video_id):
    video = Video.query.get_or_404(video_id)

    detections = Detection.query.filter_by(
        video_id=video.id
    ).order_by(Detection.timestamp.desc()).all()

    return jsonify({
        "video": _serialize_video(video),
        "summary": {
            "total_detections": len(detections),
            "potholes": sum(
                item.damage_type == "pothole" for item in detections
            ),
            "cracks": sum(
                item.damage_type == "crack" for item in detections
            ),
            "high_severity": sum(
                item.severity == "high" for item in detections
            ),
            "medium_severity": sum(
                item.severity == "medium" for item in detections
            ),
            "low_severity": sum(
                item.severity == "low" for item in detections
            )
        },
        "detections": [item.to_dict() for item in detections]
    })

@api.get("/reports/csv")
def report_csv():
    rows = Detection.query.order_by(Detection.timestamp.desc()).all()
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["id", "video_id", "damage_type", "severity", "confidence", "latitude", "longitude", "timestamp"])
    for row in rows:
        writer.writerow([row.id, row.video_id, row.damage_type, row.severity, row.confidence, row.latitude, row.longitude, row.timestamp.isoformat()])
    return current_app.response_class(
        output.getvalue(),
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=rydex-detections.csv"},
    )


@api.get("/reports/pdf")
def report_pdf():
    rows = Detection.query.order_by(Detection.timestamp.desc()).all()
    videos = Video.query.all()
    payload = {
        "detections": rows,
        "videos": videos,
        "health_score": _score(rows, bool(videos)),
        "recommendations": _recommendations(rows),
        "snapshot_folder": current_app.config["SNAPSHOT_FOLDER"],
    }
    try:
        buffer = build_pdf(payload)
    except Exception:
        current_app.logger.exception("Could not generate the PDF report")
        return jsonify({"error": "Could not generate the PDF report. Check that stored detection snapshots are available."}), 500
    return send_file(buffer, mimetype="application/pdf", as_attachment=True, download_name="rydex-road-report.pdf")
