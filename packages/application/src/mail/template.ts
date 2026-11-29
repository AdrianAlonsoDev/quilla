const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** Only a plain hex colour reaches the markup. */
const accentFor = (accent: string) =>
  /^#[0-9a-f]{6}$/i.test(accent) ? accent : "#111111";

/** A small, table-based HTML email that every client renders the same way.
 * The plain-text body is sent alongside it. */
export function renderNoticeEmail(notice: {
  brandName: string;
  accent: string;
  subject: string;
  body: string;
}) {
  const paragraphs = notice.body
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map(
      (block) =>
        `<p style="margin:0 0 16px;font-size:16px;line-height:1.55;color:#111111;">${escapeHtml(block).replace(/\n/g, "<br>")}</p>`,
    )
    .join("");
  const brand = escapeHtml(notice.brandName);
  const html = `<!doctype html>
<html lang="es">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(notice.subject)}</title></head>
<body style="margin:0;padding:0;background:#f5f5f3;font-family:Helvetica,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f3;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e3e3e0;">
<tr><td style="padding:20px 28px;border-top:4px solid ${accentFor(notice.accent)};border-bottom:1px solid #e3e3e0;font-size:18px;font-weight:700;color:#111111;">${brand}</td></tr>
<tr><td style="padding:28px;">
<h1 style="margin:0 0 20px;font-size:20px;line-height:1.3;color:#111111;">${escapeHtml(notice.subject)}</h1>
${paragraphs}
</td></tr>
<tr><td style="padding:16px 28px;border-top:1px solid #e3e3e0;font-size:13px;line-height:1.5;color:#5e5e5a;">Aviso automático de ${brand}. Puedes responder desde tu área de cliente.</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
  const text = `${notice.body.trim()}\n\n— ${notice.brandName}`;
  return { html, text };
}
