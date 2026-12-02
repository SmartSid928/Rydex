import os

from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS

from backend.database.extensions import db
from backend.routes.api import api


def create_app(test_config=None):
    app = Flask(__name__)
    root = os.path.dirname(os.path.abspath(__file__))
    uploads = os.path.join(root, "uploads")
    snapshots = os.path.join(root, "detections")
    os.makedirs(uploads, exist_ok=True)
    os.makedirs(snapshots, exist_ok=True)
    database_url = os.environ.get("RYDEX_DATABASE_URL", f"sqlite:///{os.path.join(root, 'database', 'rydex.db')}")
    if database_url.startswith("postgres://"):
        database_url = database_url.replace("postgres://", "postgresql+psycopg://", 1)
    elif database_url.startswith("postgresql://"):
        database_url = database_url.replace("postgresql://", "postgresql+psycopg://", 1)
    app.config.update(
        SQLALCHEMY_DATABASE_URI=database_url,
        SQLALCHEMY_TRACK_MODIFICATIONS=False,
        SQLALCHEMY_ENGINE_OPTIONS={"pool_pre_ping": True},
        MAX_CONTENT_LENGTH=int(os.environ.get("RYDEX_MAX_UPLOAD_BYTES", str(500 * 1024 * 1024))),
        UPLOAD_FOLDER=uploads,
        SNAPSHOT_FOLDER=snapshots,
    )
    if test_config:
        app.config.update(test_config)
    cors_origins = [
        origin.strip()
        for origin in os.environ.get("RYDEX_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
        if origin.strip()
    ]
    CORS(app, resources={r"/api/*": {"origins": cors_origins}})
    db.init_app(app)
    app.register_blueprint(api)
    with app.app_context():
        database_url = app.config["SQLALCHEMY_DATABASE_URI"]
        if database_url.startswith("sqlite:///") and database_url != "sqlite:///:memory:":
            database_path = database_url[len("sqlite:///"):]
            database_directory = os.path.dirname(database_path)
            if database_directory:
                os.makedirs(database_directory, exist_ok=True)
        db.create_all()

    @app.get("/uploads/<path:filename>")
    def serve_upload(filename):
        return send_from_directory(app.config["UPLOAD_FOLDER"], filename)

    @app.get("/detections/<path:filename>")
    def serve_detection(filename):
        return send_from_directory(app.config["SNAPSHOT_FOLDER"], filename)

    @app.errorhandler(413)
    def file_too_large(_error):
        limit_mb = app.config["MAX_CONTENT_LENGTH"] // (1024 * 1024)
        return jsonify({"error": f"Video exceeds the {limit_mb} MB upload limit."}), 413

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "5000")), debug=os.environ.get("FLASK_DEBUG") == "1")
