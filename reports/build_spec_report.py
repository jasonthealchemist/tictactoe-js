from pathlib import Path
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak

OUT = Path(__file__).with_name("tictactoe-spec-test-report.pdf")
NAVY = colors.HexColor("#13223D")
BLUE = colors.HexColor("#2355A5")
PALE = colors.HexColor("#F1F5FA")
INK = colors.HexColor("#192538")
MUTED = colors.HexColor("#596579")
YELLOW = colors.HexColor("#FFF6D8")
styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name="Big", parent=styles["Title"], fontName="Helvetica-Bold", fontSize=24,
                          leading=29, textColor=NAVY, alignment=TA_LEFT, spaceAfter=8))
styles.add(ParagraphStyle(name="Sub", parent=styles["Normal"], fontSize=9.5, leading=13,
                          textColor=MUTED, spaceAfter=12))
styles.add(ParagraphStyle(name="Head2x", parent=styles["Heading2"], fontName="Helvetica-Bold",
                          fontSize=13, leading=16, textColor=BLUE, spaceBefore=8, spaceAfter=6))
styles.add(ParagraphStyle(name="Bodyx", parent=styles["BodyText"], fontSize=8.7, leading=12,
                          textColor=INK, spaceAfter=5))
styles.add(ParagraphStyle(name="Cellx", parent=styles["BodyText"], fontSize=7.7, leading=9.8,
                          textColor=INK))
styles.add(ParagraphStyle(name="Thx", parent=styles["BodyText"], fontName="Helvetica-Bold",
                          fontSize=7.8, leading=9.5, textColor=colors.white))
styles.add(ParagraphStyle(name="Warn", parent=styles["BodyText"], fontSize=8.8, leading=12,
                          textColor=NAVY, borderColor=colors.HexColor("#E0B525"), borderWidth=1,
                          borderPadding=7, backColor=YELLOW, spaceBefore=4, spaceAfter=7))

def p(t, s="Bodyx"):
    return Paragraph(t, styles[s])

def grid(rows, widths):
    t = Table(rows, colWidths=widths, repeatRows=1, hAlign="LEFT")
    t.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,0), NAVY), ("GRID", (0,0), (-1,-1), .35, colors.HexColor("#D4DCE7")),
        ("VALIGN", (0,0), (-1,-1), "TOP"), ("LEFTPADDING", (0,0), (-1,-1), 5),
        ("RIGHTPADDING", (0,0), (-1,-1), 5), ("TOPPADDING", (0,0), (-1,-1), 4),
        ("BOTTOMPADDING", (0,0), (-1,-1), 4), ("ROWBACKGROUNDS", (0,1), (-1,-1), [colors.white, PALE])
    ]))
    return t

def footer(c, d):
    c.saveState()
    c.setStrokeColor(colors.HexColor("#D7DFEA"))
    c.line(.65*inch, .53*inch, 7.85*inch, .53*inch)
    c.setFont("Helvetica", 8); c.setFillColor(MUTED)
    c.drawString(.68*inch, .34*inch, "Tic-Tac-Toe specification verification")
    c.drawRightString(7.82*inch, .34*inch, "Page " + str(d.page))
    c.restoreState()

doc = SimpleDocTemplate(str(OUT), pagesize=letter, leftMargin=.68*inch, rightMargin=.68*inch,
                        topMargin=.62*inch, bottomMargin=.72*inch,
                        title="Tic-Tac-Toe Specification Test Report", author="Codex")
s = [
    p("Tic-Tac-Toe<br/>Specification Test Report", "Big"),
    p("Backend service and frontend | Run date: 20 December 2026 | Supplied Software Ventures International specification", "Sub"),
    p("Executive summary", "Head2x"),
    p("<b>Build: PASS.</b> Offline Maven clean package produced the WAR. "
      "<b>Backend: PASS.</b> 30 executable assertions passed. "
      "<b>Frontend: PASS.</b> 6 Node tests passed. "
      "<b>HTTP integration: NOT VERIFIED.</b> Payara endpoints on localhost timed out in this environment.", "Bodyx"),
    grid([
        [p("Area","Thx"),p("Result","Thx"),p("Evidence","Thx")],
        [p("WAR build","Cellx"),p("PASS","Cellx"),p("mvnw clean package -o; Java 11; WAR assembled.","Cellx")],
        [p("Backend checks","Cellx"),p("PASS","Cellx"),p("30 assertions via SpecificationChecks.","Cellx")],
        [p("Frontend checks","Cellx"),p("PASS","Cellx"),p("6 tests via node --test tests/spec.test.mjs.","Cellx")],
        [p("Live HTTP","Cellx"),p("NOT VERIFIED","Cellx"),p("Payara HTTP requests timed out; deployed behavior not certified.","Cellx")],
    ], [1.2*inch, 1.0*inch, 4.75*inch]),
    p("Coverage", "Head2x"),
    grid([
        [p("Backend - 30 assertions","Thx"),p("Frontend - 6 tests","Thx")],
        [p("Exact five request fields; UUID valid/invalid and short cases; X/O and unknown symbol; location annotation bounds 0-8; valid/invalid strict dates; five-column move files; player index de-duplication; move append and chronological ordering; fallback names; occupied-cell rejection; missing-file exception; path traversal rejection.","Cellx"),
         p("POST method/path/content type; only five fields sent; selected-player ID path; game detail sorting; server and malformed error messages; timestamp formatting; all eight win lines, draw, empty board and turn selection.","Cellx")],
    ], [3.45*inch, 3.5*inch]),
    Spacer(1, 7),
    p("The backend checks are a plain Java runner compiled by Maven test compilation and invoked separately. Surefire itself does not discover this runner as a JUnit test. PowerShell blocked the npm shim; tests were run directly with Node.", "Sub"),
    PageBreak(),
    p("Specification conformance review", "Big"),
    p("Code comparison findings. These are distinct from live HTTP verification.", "Sub"),
    grid([
        [p("Requirement","Thx"),p("Current source","Thx"),p("Assessment","Thx")],
        [p("Save request has exactly gameid, playerid, symbol, location, datesave.","Cellx"),p("DTO and frontend payload contain five fields. Game file line has five comma-delimited values.","Cellx"),p("PASS in code","Cellx")],
        [p("Player file stores game IDs; each game file stores moves.","Cellx"),p("Repositories append these records and de-duplicate player game IDs.","Cellx"),p("PASS in code","Cellx")],
        [p("POST /game/save","Cellx"),p("Current path: POST /api/v1/games/save (plural, versioned, application base /api).","Cellx"),p("PATH MISMATCH","Cellx")],
        [p("GET /player/{playerid}/games","Cellx"),p("Current path: GET /api/v1/players/{playerid}/games. Singular alias was removed at user's request.","Cellx"),p("PATH MISMATCH","Cellx")],
        [p("GET /game/{gameid}","Cellx"),p("Backend singular alias exists at /api/v1/game/{id}; frontend currently calls plural /api/v1/games/{id}.","Cellx"),p("PARTIAL","Cellx")],
        [p("Only two record file types.","Cellx"),p("Extra .profile files store player names for the requested named-player UI.","Cellx"),p("UI EXTENSION","Cellx")],
        [p("Move detail response matches specified fields.","Cellx"),p("Response also includes playerName to support the requested frontend display.","Cellx"),p("UI EXTENSION","Cellx")],
        [p("Specified 200/400/404/500 JSON bodies.","Cellx"),p("Mappers and DTOs implement the message bodies; no live HTTP verification was possible.","Cellx"),p("CODE REVIEW ONLY","Cellx")],
    ], [1.62*inch, 3.75*inch, 1.58*inch]),
    p("Integration limitation", "Head2x"),
    p("Payara did not answer HTTP requests in this run. The report therefore cannot confirm deployed route discovery, CORS, Bean Validation, exception mapping, or filesystem permissions on the user's Payara installation.", "Warn"),
    p("For a full pass: start Payara and run endpoint requests against the deployed WAR; decide whether to keep the existing /api/v1 plural routes or add the PDF's singular /rest routes; confirm whether the player-name profile files and extra playerName response property remain as UI extensions.", "Bodyx"),
]
doc.build(s, onFirstPage=footer, onLaterPages=footer)
print(OUT)
