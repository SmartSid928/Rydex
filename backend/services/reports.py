from collections import Counter
from io import BytesIO
import logging
import os
from urllib.error import HTTPError, URLError
from urllib.request import urlopen

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Image, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


def build_pdf(payload):
    buffer = BytesIO()
    document = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=42, leftMargin=42, topMargin=42, bottomMargin=42)
    styles = getSampleStyleSheet()
    detections = payload["detections"]
    severity_counts = Counter(row.severity for row in detections)
    story = [
        Paragraph("<font color='#2563EB'><b>RYDEX</b></font> &nbsp; Road Intelligence", styles["Title"]),
        Paragraph("Drive Smarter. Detect Faster.", styles["Normal"]),
        Spacer(1, 18),
        Paragraph("Road condition summary", styles["Heading2"]),
        Paragraph(f"Videos analyzed: {len(payload['videos'])} &nbsp;&nbsp; Detections: {len(detections)} &nbsp;&nbsp; Road Health Score: {payload['health_score']['score'] if payload['health_score']['score'] is not None else 'Awaiting data'}{'/100' if payload['health_score']['score'] is not None else ''} ({payload['health_score']['label']})", styles["BodyText"]),
        Spacer(1, 12),
        Paragraph("Severity distribution", styles["Heading2"]),
        Table([["Severity", "Detections"], ["High", severity_counts["high"]], ["Medium", severity_counts["medium"]], ["Low", severity_counts["low"]]], style=TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#17243a")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#dce3ed")),
            ("PADDING", (0, 0), (-1, -1), 7),
        ])),
        Spacer(1, 12),
        Paragraph("Mapped detection overview", styles["Heading2"]),
        Paragraph("Coordinate plot of detected road issues (GPS coordinates attached to uploaded footage).", styles["BodyText"]),
    ]
    coordinates = [(row.longitude, row.latitude) for row in detections if row.latitude is not None and row.longitude is not None]
    if coordinates:
        xs, ys = [point[0] for point in coordinates], [point[1] for point in coordinates]
        min_x, max_x = min(xs), max(xs)
        min_y, max_y = min(ys), max(ys)
        plot = Table([[" " for _ in range(24)] for _ in range(8)], colWidths=19, rowHeights=13)
        commands = [("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#eef3f8")), ("GRID", (0, 0), (-1, -1), 0.25, colors.white)]
        for row in detections:
            if row.latitude is None or row.longitude is None:
                continue
            x = round((row.longitude - min_x) / (max_x - min_x or 1) * 23)
            y = round((row.latitude - min_y) / (max_y - min_y or 1) * 7)
            color = "#ef5d68" if row.severity == "high" else "#f5b942" if row.severity == "medium" else "#10b981"
            commands.append(("BACKGROUND", (x, 7 - y), (x, 7 - y), colors.HexColor(color)))
        plot.setStyle(TableStyle(commands))
        story.extend([Spacer(1, 8), plot])
    else:
        story.append(Paragraph("No geolocated detections are available yet.", styles["BodyText"]))
    story.extend([Spacer(1, 14), Paragraph("Detection details", styles["Heading2"])])
    detail_rows = [["Type", "Severity", "Confidence", "Coordinates"]]
    for row in detections[:35]:
        coords = f"{row.latitude:.5f}, {row.longitude:.5f}" if row.latitude is not None else "Not attached"
        detail_rows.append([row.damage_type, row.severity.title(), f"{row.confidence:.0%}", coords])
    if len(detail_rows) == 1:
        detail_rows.append(["No detections recorded", "—", "—", "—"])
    details = Table(detail_rows, repeatRows=1, colWidths=[110, 75, 75, 210])
    details.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#17243a")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#dce3ed")),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("PADDING", (0, 0), (-1, -1), 6),
    ]))
    story.extend([details, Spacer(1, 14), Paragraph("Recommendations", styles["Heading2"])])
    story.extend(Paragraph(f"- {recommendation}", styles["BodyText"]) for recommendation in payload["recommendations"])
    snapshot_name = next((row.image_path for row in detections if row.image_path), None)
    snapshot = None
    if snapshot_name and snapshot_name.startswith("https://"):
        try:
            with urlopen(snapshot_name, timeout=10) as response:
                snapshot = BytesIO(response.read())
        except (HTTPError, URLError, TimeoutError):
            logging.getLogger(__name__).warning("Could not fetch the stored detection snapshot for the PDF report.", exc_info=True)
            snapshot = None
    elif snapshot_name:
        snapshot = os.path.join(payload["snapshot_folder"], os.path.basename(snapshot_name))
    if snapshot:
        story.extend([Spacer(1, 10), Paragraph("Sample detection snapshot", styles["Heading2"]), Image(snapshot, width=220, height=125, kind="proportional")])
    document.build(story)
    buffer.seek(0)
    return buffer
