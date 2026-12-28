#!/usr/bin/env python3
"""Generate UBR UI reference document."""

from datetime import date
from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor
from PIL import Image

BASE = Path(__file__).parent
SCREENSHOTS = BASE / "screenshots"
OUTPUT = BASE / "UBR_UI_Inspiration_Reference.docx"

MAX_IMG_WIDTH = Inches(5.8)
MAX_IMG_HEIGHT = Inches(3.6)  # keep heading + image + note on one page

TEXT = RGBColor(0x33, 0x33, 0x33)
MUTED = RGBColor(0x66, 0x66, 0x66)


def add_hyperlink(paragraph, text: str, url: str) -> None:
    part = paragraph.part
    r_id = part.relate_to(
        url,
        "http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink",
        is_external=True,
    )

    hyperlink = OxmlElement("w:hyperlink")
    hyperlink.set(qn("r:id"), r_id)

    run = OxmlElement("w:r")
    r_pr = OxmlElement("w:rPr")

    color = OxmlElement("w:color")
    color.set(qn("w:val"), "0563C1")
    r_pr.append(color)

    underline = OxmlElement("w:u")
    underline.set(qn("w:val"), "single")
    r_pr.append(underline)

    size = OxmlElement("w:sz")
    size.set(qn("w:val"), "20")  # 10pt
    r_pr.append(size)

    run.append(r_pr)
    t = OxmlElement("w:t")
    t.text = text
    run.append(t)
    hyperlink.append(run)
    paragraph._p.append(hyperlink)


def style_doc(doc: Document) -> None:
    normal = doc.styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(10.5)
    normal.font.color.rgb = TEXT
    normal.paragraph_format.space_after = Pt(3)
    normal.paragraph_format.line_spacing = 1.05

    for level, size in [(1, 16), (2, 12)]:
        h = doc.styles[f"Heading {level}"]
        h.font.name = "Calibri"
        h.font.bold = True
        h.font.color.rgb = TEXT
        h.font.size = Pt(size)
        h.paragraph_format.space_before = Pt(14 if level == 1 else 8)
        h.paragraph_format.space_after = Pt(4)
        h.paragraph_format.keep_with_next = True
        h.paragraph_format.page_break_before = False


def picture_size(path: Path) -> tuple:
    """Return width, height in docx units, respecting max bounds."""
    with Image.open(path) as im:
        px_w, px_h = im.size
    aspect = px_h / px_w
    w = MAX_IMG_WIDTH
    h = w * aspect
    if h > MAX_IMG_HEIGHT:
        h = MAX_IMG_HEIGHT
        w = h / aspect
    return w, h


def add_shot(doc: Document, title: str, filename: str, note: str) -> None:
    h = doc.add_heading(title, level=2)

    path = SCREENSHOTS / filename
    if path.exists():
        w, img_h = picture_size(path)
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.keep_with_next = True
        p.add_run().add_picture(str(path), width=w, height=img_h)
    else:
        doc.add_paragraph(f"[missing: {filename}]")

    if note:
        p = doc.add_paragraph(note)
        p.paragraph_format.space_after = Pt(12)
        for run in p.runs:
            run.font.size = Pt(9.5)
            run.font.color.rgb = MUTED


def add_section(doc: Document, title: str, items: list) -> None:
    doc.add_heading(title, level=1)
    for entry in items:
        add_shot(doc, *entry)


def main() -> None:
    doc = Document()
    style_doc(doc)

    # Cover — compact, one page
    for _ in range(6):
        doc.add_paragraph()
    t = doc.add_paragraph()
    t.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = t.add_run("UBR — UI Screenshots")
    r.bold = True
    r.font.size = Pt(22)

    sub = doc.add_paragraph()
    sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    s = sub.add_run("Reference for building our events platform")
    s.font.size = Pt(11)
    s.font.color.rgb = MUTED

    meta = doc.add_paragraph()
    meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
    m = meta.add_run(f"{date.today().strftime('%d %b %Y')}  ·  my.universalbadmintonrating.com")
    m.font.size = Pt(9)
    m.font.color.rgb = MUTED

    byline = doc.add_paragraph()
    byline.alignment = WD_ALIGN_PARAGRAPH.CENTER
    byline.paragraph_format.space_before = Pt(10)
    b = byline.add_run("Prepared by ")
    b.font.size = Pt(10)
    b.font.color.rgb = MUTED
    add_hyperlink(byline, "SreeCharan Desu", "https://sreecharandesu.in")

    doc.add_page_break()

    doc.add_heading("What this is", level=1)
    doc.paragraphs[-1].paragraph_format.keep_with_next = False
    doc.add_paragraph(
        "Screenshots from UBR's live site, logged in as a regular player. "
        "Use these when deciding layout, flows, and what to build first."
    )
    doc.add_paragraph(
        "Ratings (~5500 baseline), event sign-up/check-in, mixer formats, score entry, "
        "player dashboard. Dark nav, white content, tables for lists, cards on dashboard."
    )

    add_section(doc, "Events", [
        ("Upcoming events", "01-events-list.png",
         "Main list. Time + region filters. Date, name, location, organizer, courts, sign-ups, status."),
        ("Past events", "03-past-events.png",
         "Same layout, past-week filter. Final headcount e.g. 35/36."),
        ("Check-in / withdraw", "12-events-checkin-withdraw.png",
         "CHECK IN and WITHDRAW on registered rows. Some events over capacity (79/56)."),
        ("Event detail", "04-event-detail.png",
         "Title, registration status, link to participants."),
        ("Participants (empty)", "05-event-participants.png",
         "List view with back link."),
        ("Participants (live)", "20-event-participants-populated.png",
         "12 checked-in players. Name, rating, green Yes."),
        ("Add event — pick format", "09-add-new-event.png",
         "Six mixer types. Clone from most recent of same type."),
    ])

    add_section(doc, "During an event", [
        ("Round matchups", "19-event-round-matchups.png",
         "Round tabs, court cards with pairings + scores, resting players, standings."),
        ("Results & awards", "21-event-results-batch-entry.png",
         "Champion, Iron Player, Sharpshooter, etc. Batch score grid. Voice input."),
    ])

    add_section(doc, "Player dashboard", [
        ("Overview", "02-dashboard.png",
         "Profile, ratings, achievements, promo. Record a Score + Search Events."),
        ("My events", "15-dashboard-my-events.png",
         "Signed-up events tab."),
        ("Leaderboard", "11-dashboard-leaderboard.png",
         "Friends list, sort by rating/games/record."),
        ("Recent games", "16-dashboard-recent-games.png",
         "Match history. Empty for new accounts."),
        ("Rating adjustments", "17-dashboard-ratings-adjustments.png",
         "+/- rating log per game."),
    ])

    add_section(doc, "Recording scores", [
        ("Singles", "07-record-singles-score.png",
         "Two players, autocomplete, finalize button."),
        ("Doubles", "08-record-doubles-score.png",
         "Team A / B, two names + score each."),
        ("How ratings work", "22-rating-calculation-modal.png",
         "Modal from score form. 1500pt gap = no rating change."),
    ])

    add_section(doc, "Profile & notifications", [
        ("Edit profile", "14-edit-profile-top.png",
         "Name, avatar, club, strings, shoes, experience."),
        ("Messages", "13-notifications-messages.png",
         "Admin announcements via bell icon."),
    ])

    doc.add_heading("Worth copying", level=1)
    doc.paragraphs[-1].paragraph_format.keep_with_next = False

    p = doc.add_paragraph()
    p.add_run("High priority").bold = True
    for item in [
        "Filterable events table (upcoming + past)",
        "Check-in / withdraw on the row",
        "Event detail → participants",
        "Score forms with name autocomplete",
        "Dashboard + ratings chart + my events tab",
        "Live round view with court assignments",
    ]:
        doc.add_paragraph(item, style="List Bullet")

    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(8)
    p.add_run("Nice to have").bold = True
    for item in [
        "Event format picker",
        "Post-event awards",
        "Batch score grid + voice input",
        "Achievements on dashboard",
        "Admin message bell",
    ]:
        doc.add_paragraph(item, style="List Bullet")

    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(8)
    p.add_run("Couldn't capture").bold = True
    for item in [
        "Login page (already logged in)",
        "Create event form (organizer only)",
        "Player stats (site 500 error)",
    ]:
        doc.add_paragraph(item, style="List Bullet")

    doc.save(OUTPUT)
    print(f"Saved: {OUTPUT}")


if __name__ == "__main__":
    main()
