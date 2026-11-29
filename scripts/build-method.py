"""Build the Spanish method guide from its Markdown source. No network or database access."""
from pathlib import Path
from hashlib import sha256
import html
import re
import shutil
import os
from datetime import datetime, timezone
from urllib.parse import urljoin

from fontTools.ttLib import TTFont as SourceFont
from fontTools.varLib.instancer import instantiateVariableFont
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate, Frame, PageTemplate, Paragraph, Spacer,
    PageBreak, KeepTogether, Image, Table, TableStyle,
)

ROOT = Path(__file__).resolve().parents[1]
# Stable edition timestamp, rather than ReportLab's invariant year-2000 default.
os.environ.setdefault('SOURCE_DATE_EPOCH', str(int(datetime(2026, 11, 18, tzinfo=timezone.utc).timestamp())))
SOURCE = ROOT / 'docs/metodo/guia.md'
OUT = ROOT / 'output/pdf'
OUT.mkdir(parents=True, exist_ok=True)
FONT_DIR = OUT / 'fonts'
FONT_DIR.mkdir(exist_ok=True)
FONT_SOURCE = ROOT / 'apps/web/node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2'
if not FONT_SOURCE.exists():
    raise SystemExit('Run pnpm install --frozen-lockfile before building the guide.')

for name, weight in [('Quilla', 400), ('QuillaBold', 700)]:
    font = SourceFont(FONT_SOURCE)
    instantiateVariableFont(font, {'wght': weight}, inplace=True)
    # ReportLab caches faces by their PostScript name, not the registration alias.
    # Give the two static instances distinct identities (and respect the OFL).
    face_name = 'QuillaGuide-Bold' if weight == 700 else 'QuillaGuide-Regular'
    for record in font['name'].names:
        if record.nameID in (1, 4, 6):
            record.string = face_name.encode(record.getEncoding())
    font.flavor = None
    destination = FONT_DIR / f'{name}.ttf'
    font.save(destination)
    pdfmetrics.registerFont(TTFont(name, str(destination)))
pdfmetrics.registerFontFamily('Quilla', normal='Quilla', bold='QuillaBold', italic='Quilla', boldItalic='QuillaBold')
assert pdfmetrics.getFont('QuillaBold').face is not pdfmetrics.getFont('Quilla').face

source_bytes = SOURCE.read_bytes()
raw = source_bytes.decode('utf-8')
digest = sha256(source_bytes).hexdigest()
W, H = A4
MARGIN = 53
WIDTH = W - 2 * MARGIN
INK, MUTED, SKY = (colors.HexColor(v) for v in ['#0e0f12', '#555a64', '#0f6bdc'])
PALE, BORDER = colors.HexColor('#cfe0ff'), colors.HexColor('#e2e4e9')
BASE_URL = 'https://github.com/AdrianAlonsoDev/quilla/blob/main/docs/metodo/'

styles = {
    'body': ParagraphStyle('body', fontName='Quilla', fontSize=11, leading=16.5, textColor=INK, spaceAfter=12, splitLongWords=False),
    'title': ParagraphStyle('title', fontName='QuillaBold', fontSize=33, leading=37, textColor=INK, spaceAfter=18),
    'chapter': ParagraphStyle('chapter', fontName='QuillaBold', fontSize=24, leading=29, textColor=INK, spaceAfter=22, keepWithNext=True),
    'caption': ParagraphStyle('caption', fontName='Quilla', fontSize=8.5, leading=12, textColor=MUTED, spaceBefore=5, spaceAfter=12),
    'code': ParagraphStyle('code', fontName='Courier', fontSize=8.5, leading=12, textColor=INK, spaceAfter=0, splitLongWords=False),
    'pill': ParagraphStyle('pill', fontName='QuillaBold', fontSize=9, leading=13, textColor=SKY, spaceBefore=6, spaceAfter=8, keepWithNext=True),
}

def rich(text):
    text = html.escape(text)
    text = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', lambda m: f'<link href="{html.escape(urljoin(BASE_URL, html.unescape(m[2])), quote=True)}" color="#0f6bdc">{m[1]}</link>', text)
    text = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', text)
    text = re.sub(r'`([^`]+)`', r'<font name="Courier">\1</font>', text)
    # DM Sans Latin has no arrow glyph. PDF's standard Symbol encoding supplies it.
    return text.replace('→', '<font name="Symbol">→</font>')

def chrome(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(colors.white)
    canvas.rect(0, 0, W, H, fill=1, stroke=0)
    if doc.page == 1:
        canvas.setFillColor(PALE)
        canvas.roundRect(MARGIN, H-150, WIDTH, 88, 20, fill=1, stroke=0)
        canvas.setFillColor(SKY)
        canvas.setFont('QuillaBold', 16)
        canvas.drawString(MARGIN+22, H-114, 'Quilla / Cuaderno de construcción')
    else:
        canvas.setStrokeColor(BORDER)
        canvas.setLineWidth(1)
        canvas.line(31, 65, 31, H-63)
        canvas.setFillColor(SKY)
        canvas.circle(31, H-92, 4, fill=1, stroke=0)
        canvas.setFont('QuillaBold', 8)
        canvas.setFillColor(MUTED)
        canvas.drawString(MARGIN, H-35, 'QUILLA  /  MÉTODO Y EVIDENCIA')
    canvas.setStrokeColor(BORDER)
    canvas.line(MARGIN, 42, W-MARGIN, 42)
    canvas.setFont('Quilla', 8)
    canvas.setFillColor(MUTED)
    canvas.drawString(MARGIN, 28, 'Edición 02 · Fuente Markdown versionada')
    canvas.drawRightString(W-MARGIN, 28, f'{doc.page:02}')
    canvas.restoreState()

class GuideTemplate(BaseDocTemplate):
    def afterFlowable(self, flowable):
        if isinstance(flowable, Paragraph) and flowable.style.name in ['title', 'chapter']:
            title=flowable.getPlainText()
            key=f'page-{self.page}'
            self.canv.bookmarkPage(key)
            self.canv.addOutlineEntry(title, key, level=0)

pdf = OUT / 'quilla-metodo.pdf'
doc = GuideTemplate(str(pdf), pagesize=A4, leftMargin=MARGIN, rightMargin=MARGIN,
                    topMargin=65, bottomMargin=59, title='Cómo se construyó Quilla',
                    author='Quilla contributors', subject='Método, prompts y evidencia reproducible',
                    creator='Quilla Markdown → PDF', invariant=1, pageCompression=1)
doc.addPageTemplates(PageTemplate(id='guide', frames=[Frame(MARGIN, 59, WIDTH, H-124, leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)], onPage=chrome))
story=[]
lines=raw.splitlines(); i=0
chapters=[line[3:] for line in lines if line.startswith('## ')]
while i < len(lines):
    line=lines[i].strip()
    if not line:
        i+=1; continue
    if line.startswith('# '):
        story.extend([Spacer(1, 135), Paragraph(rich(line[2:]), styles['title'])])
        i+=1; continue
    if line.startswith('## '):
        if line[3:] == chapters[0]:
            story.append(Spacer(1,12))
            story.append(Paragraph('EN ESTE CUADERNO',styles['pill']))
            midpoint=(len(chapters)+1)//2
            contents=[[Paragraph(rich(chapters[n]),styles['caption']),
                       Paragraph(rich(chapters[n+midpoint]) if n+midpoint<len(chapters) else '',styles['caption'])]
                      for n in range(midpoint)]
            story.append(Table(contents,colWidths=[WIDTH/2,WIDTH/2],hAlign='LEFT'))
            story.append(Paragraph('Fuente SHA-256: '+digest[:16]+'… · Huella completa en el colofón.',styles['caption']))
        story.append(PageBreak())
        story.append(Paragraph(rich(line[3:]), styles['chapter']))
        i+=1; continue
    if line.startswith('```'):
        block=[];i+=1
        while i<len(lines) and not lines[i].startswith('```'):
            block.append(lines[i]);i+=1
        if len(block)>30:
            raise ValueError('Split long prompts into explicitly labelled continuations before generating.')
        paragraphs=[Paragraph(html.escape(row).replace(' ', '&nbsp;') or '&nbsp;',styles['code']) for row in block]
        card=Table([[paragraphs]], colWidths=[WIDTH], hAlign='LEFT')
        card.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),colors.HexColor('#f1f2f4')),('BOX',(0,0),(-1,-1),0.5,BORDER),('LEFTPADDING',(0,0),(-1,-1),14),('RIGHTPADDING',(0,0),(-1,-1),14),('TOPPADDING',(0,0),(-1,-1),12),('BOTTOMPADDING',(0,0),(-1,-1),12)]))
        story.extend([KeepTogether([card]),Spacer(1,15)])
        i+=1; continue
    image_match=re.fullmatch(r'!\[([^\]]*)\]\(([^)]+)\)',line)
    if image_match:
        path=(SOURCE.parent/image_match[2]).resolve()
        if not path.is_relative_to(ROOT):
            raise ValueError('Guide images must stay inside the repository.')
        illustration=Image(str(path))
        ratio=min(WIDTH/illustration.imageWidth,280/illustration.imageHeight)
        illustration.drawWidth=illustration.imageWidth*ratio
        illustration.drawHeight=illustration.imageHeight*ratio
        illustration.hAlign='LEFT'
        story.append(KeepTogether([illustration,Paragraph(rich(image_match[1])+'. Vista de conjunto; consulta la guía visual para ampliar.',styles['caption'])]))
        i+=1;continue
    if line.startswith(('- ', '|', '###', '>')):
        raise ValueError('Unsupported Markdown in guide: '+line)
    paragraph=[line];i+=1
    while i<len(lines) and lines[i].strip() and not lines[i].startswith(('#','```','![')):
        if lines[i].strip().startswith(('- ', '|', '>')):
            raise ValueError('Unsupported Markdown in guide: '+lines[i])
        paragraph.append(lines[i].strip());i+=1
    text=' '.join(paragraph)
    if text.startswith(('**PLANTILLA','**PROMPT ORIGINAL','**REVISIÓN DE FUENTE','**EJECUCIÓN')):
        label=re.match(r'\*\*(.+?)\*\*\s*(.*)',text)
        label_width=min(WIDTH,pdfmetrics.stringWidth(label[1],'QuillaBold',9)+24)
        pill=Table([[Paragraph(rich(label[1]),styles['pill'])]],colWidths=[label_width],hAlign='LEFT')
        pill.setStyle(TableStyle([('BOX',(0,0),(-1,-1),0.6,SKY),('LEFTPADDING',(0,0),(-1,-1),10),('RIGHTPADDING',(0,0),(-1,-1),10),('TOPPADDING',(0,0),(-1,-1),4),('BOTTOMPADDING',(0,0),(-1,-1),4)]))
        pill.keepWithNext=True
        story.extend([pill,Spacer(1,12)])
        if label[2]:
            story.append(Paragraph(rich(label[2]),styles['body']))
    else:
        story.append(Paragraph(rich(text),styles['body']))

story.append(Spacer(1,15))
story.append(Paragraph('Colofón · SHA-256 del contenido fuente', styles['pill']))
story.append(Paragraph(digest[:32]+'<br/>'+digest[32:],styles['code']))
story.append(Spacer(1,8))
story.append(Paragraph('Fuente: docs/metodo/guia.md. La versión PDF y la versión Markdown comparten este contenido. Tipografía: DM Sans (OFL); flecha en Symbol. Los informes completos conservan su alcance original.',styles['caption']))
doc.build(story)
published=ROOT/'docs/metodo/quilla-metodo.pdf'
shutil.copy2(pdf,published)
print(f'Built {published.relative_to(ROOT)}')
print(f'Source SHA-256 {digest}')
