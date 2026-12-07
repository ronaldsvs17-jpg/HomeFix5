"""
Envío de correos electrónicos.

Soporta tres transportes:
  1. SendGrid (API HTTPS)  -> recomendado en Railway.
  2. Resend   (API HTTPS)  -> alternativa recomendada por Railway.
  3. SMTP                  -> desarrollo local o Railway Pro.

Railway bloquea el SMTP saliente en los planes Free/Trial/Hobby, por eso las
APIs HTTPS son el camino por defecto en producción. El código de seguridad
nunca se guarda en claro: en la base de datos solo queda su hash.
"""
from __future__ import annotations

import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from html import escape
from typing import Optional, Tuple

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)


def _from_header() -> str:
    return f"{settings.EMAIL_FROM_NAME} <{settings.EMAIL_FROM}>"


def _build_code_message(
    code: str, nombre: str = "", expire_minutes: Optional[int] = None
) -> Tuple[str, str, str]:
    """Devuelve (asunto, texto plano, html) del correo con el código."""
    expire = expire_minutes or settings.VERIFICATION_TOKEN_EXPIRE_MINUTES
    saludo = f"Hola {nombre}," if nombre else "Hola,"
    saludo_html = escape(saludo)
    subject = f"HomeFix – Tu código de seguridad: {code}"

    body_text = (
        f"{saludo}\n\n"
        f"Tu código de seguridad para HomeFix es:\n\n"
        f"    {code}\n\n"
        f"Caduca en {expire} minutos y solo se puede usar una vez.\n"
        f"Si no solicitaste este código, ignora este correo.\n\n"
        f"— El equipo de HomeFix"
    )

    body_html = f"""
    <html>
      <body style="margin:0;padding:0;background:#F1F6F3;font-family:Arial,Helvetica,sans-serif;color:#0A1F18;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F1F6F3;padding:28px 12px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0"
                     style="max-width:520px;background:#ffffff;border-radius:18px;overflow:hidden;
                            box-shadow:0 8px 30px rgba(10,31,24,.12);">
                <tr>
                  <td style="background:linear-gradient(135deg,#0A1F18,#078055);padding:22px 28px;color:#fff;">
                    <div style="font-size:20px;font-weight:700;">HomeFix</div>
                    <div style="font-size:13px;opacity:.8;margin-top:2px;">Servicios del hogar</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:30px 28px;">
                    <p style="margin:0 0 14px;font-size:16px;">{saludo_html}</p>
                    <p style="margin:0 0 18px;font-size:15px;line-height:1.5;">
                      Usa este código de seguridad para continuar con tu registro:
                    </p>
                    <div style="text-align:center;margin:26px 0;">
                      <div style="display:inline-block;background:#EEFAF4;border:1.5px dashed #10B981;
                                  border-radius:14px;padding:16px 26px;color:#066544;font-size:34px;
                                  font-weight:700;letter-spacing:10px;font-family:Consolas,monospace;">
                        {code}
                      </div>
                    </div>
                    <p style="margin:0 0 10px;font-size:13px;color:#4F645B;">
                      El código caduca en <strong>{expire} minutos</strong> y solo se puede usar una vez.
                    </p>
                    <p style="margin:0;font-size:13px;color:#7A8E85;">
                      Si no solicitaste este código, ignora este correo.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 28px;background:#F8FBF9;border-top:1px solid #DCE7E1;
                             font-size:12px;color:#7A8E85;text-align:center;">
                    — El equipo de HomeFix
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
    """
    return subject, body_text, body_html


def _send_via_sendgrid(
    to_email: str, subject: str, body_text: str, body_html: str
) -> bool:
    api_key = settings.SENDGRID_API_KEY or settings.SMTP_PASSWORD
    if not api_key:
        logger.error("SENDGRID_API_KEY/SMTP_PASSWORD no configurada.")
        return False

    payload = {
        "personalizations": [{"to": [{"email": to_email}]}],
        "from": {"email": settings.EMAIL_FROM, "name": settings.EMAIL_FROM_NAME},
        "subject": subject,
        "content": [
            {"type": "text/plain", "value": body_text},
            {"type": "text/html", "value": body_html},
        ],
    }
    if settings.EMAIL_REPLY_TO:
        payload["reply_to"] = {"email": settings.EMAIL_REPLY_TO}

    try:
        response = httpx.post(
            "https://api.sendgrid.com/v3/mail/send",
            json=payload,
            headers={"Authorization": f"Bearer {api_key}"},
            timeout=20,
        )
        if response.status_code >= 300:
            logger.error(
                "SendGrid rechazó el correo a %s (HTTP %s): %s",
                to_email,
                response.status_code,
                response.text[:500],
            )
            return False
        logger.info("Correo enviado con SendGrid a %s", to_email)
        return True
    except Exception as exc:  # noqa: BLE001
        logger.exception("Error enviando correo con SendGrid a %s: %s", to_email, exc)
        return False


def _send_via_resend(
    to_email: str, subject: str, body_text: str, body_html: str
) -> bool:
    if not settings.RESEND_API_KEY:
        logger.error("RESEND_API_KEY no configurada.")
        return False

    payload = {
        "from": _from_header(),
        "to": [to_email],
        "subject": subject,
        "text": body_text,
        "html": body_html,
    }
    if settings.EMAIL_REPLY_TO:
        payload["reply_to"] = settings.EMAIL_REPLY_TO

    try:
        response = httpx.post(
            "https://api.resend.com/emails",
            json=payload,
            headers={"Authorization": f"Bearer {settings.RESEND_API_KEY}"},
            timeout=20,
        )
        if response.status_code >= 300:
            logger.error(
                "Resend rechazó el correo a %s (HTTP %s): %s",
                to_email,
                response.status_code,
                response.text[:500],
            )
            return False
        logger.info("Correo enviado con Resend a %s", to_email)
        return True
    except Exception as exc:  # noqa: BLE001
        logger.exception("Error enviando correo con Resend a %s: %s", to_email, exc)
        return False


def _send_via_smtp(
    to_email: str, subject: str, body_text: str, body_html: str
) -> bool:
    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = _from_header()
        msg["To"] = to_email
        if settings.EMAIL_REPLY_TO:
            msg["Reply-To"] = settings.EMAIL_REPLY_TO
        msg.attach(MIMEText(body_text, "plain", "utf-8"))
        msg.attach(MIMEText(body_html, "html", "utf-8"))

        use_ssl = settings.SMTP_USE_SSL or settings.SMTP_PORT == 465
        smtp_class = smtplib.SMTP_SSL if use_ssl else smtplib.SMTP
        with smtp_class(settings.SMTP_HOST, settings.SMTP_PORT, timeout=30) as server:
            if not use_ssl:
                server.starttls()
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.sendmail(settings.EMAIL_FROM, [to_email], msg.as_string())

        logger.info("Correo enviado por SMTP a %s", to_email)
        return True
    except Exception as exc:  # noqa: BLE001
        logger.exception("Error enviando correo por SMTP a %s: %s", to_email, exc)
        return False


def send_email(
    to_email: str, subject: str, body_text: str, body_html: str
) -> bool:
    """Envía un correo usando el proveedor configurado."""
    provider = settings.email_provider
    if provider == "none" or not settings.email_configured:
        logger.error(
            "Correo no configurado (EMAIL_PROVIDER=%s, EMAIL_FROM=%s). "
            "No se pudo enviar a %s.",
            provider,
            settings.EMAIL_FROM,
            to_email,
        )
        return False

    if provider == "sendgrid":
        return _send_via_sendgrid(to_email, subject, body_text, body_html)
    if provider == "resend":
        return _send_via_resend(to_email, subject, body_text, body_html)
    if provider == "smtp":
        return _send_via_smtp(to_email, subject, body_text, body_html)

    logger.error("Proveedor de correo desconocido: %s", provider)
    return False


def send_verification_code_email(
    to_email: str, code: str, nombre: str = ""
) -> bool:
    """
    Envía el código de seguridad de 6 dígitos al correo del usuario.
    Devuelve True si el correo se envió; False si falló.
    """
    subject, body_text, body_html = _build_code_message(code, nombre)
    sent = send_email(to_email, subject, body_text, body_html)

    if not sent and not settings.email_configured:
        # Modo desarrollo: mostrar el código en los logs para poder probar.
        logger.warning(
            "[DEV] Código de verificación para %s: %s (correo no configurado)",
            to_email,
            code,
        )
        print(f"[DEV] Código de verificación para {to_email}: {code}")

    return sent
