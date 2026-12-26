# app/utils/pdf_generator.py
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

def generate_pdf_report(filename: str, content: str):
    c = canvas.Canvas(filename, pagesize=letter)
    c.drawString(100, 750, "GBR Tracker Report")
    c.drawString(100, 700, content)
    c.save()