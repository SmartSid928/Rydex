# YOLO model configuration

RYDEX uses the Ultralytics YOLO API when a compatible model file is configured:

```powershell
$env:RYDEX_YOLO_MODEL = "D:\models\road-damage.pt"
```

Install the base API requirements and then the optional YOLO requirements:

```powershell
pip install -r backend\requirements.txt
pip install -r backend\requirements-yolo.txt
```

The model must expose class names containing `pothole`, `crack`, or `damage`.
Without a configured model, video uploads are sampled and persisted, but no
damage detections are fabricated. Use a model trained and licensed for your
deployment and validate its classes/confidence thresholds before production.
