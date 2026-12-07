from __future__ import annotations

import logging
import os
import smtplib
from abc import ABC, abstractmethod
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

logger = logging.getLogger("vsocenter.email")


class EmailSender(ABC):
    @abstractmethod
    def send(self, to: str, subject: str, html_body: str) -> None: ...


class ConsoleEmailSender(EmailSender):
    def send(self, to: str, subject: str, html_body: str) -> None:
        logger.info("=== EMAIL (no SMTP_HOST configured, logging instead) ===")
        logger.info("To: %s", to)
        logger.info("Subject: %s", subject)
        logger.info("Body:\n%s", html_body)
        logger.info("=== end email ===")


class SMTPEmailSender(EmailSender):
    def __init__(self, host: str, port: int, user: str | None, password: str | None, from_addr: str):
        self.host = host
        self.port = port
        self.user = user
        self.password = password
        self.from_addr = from_addr

    def send(self, to: str, subject: str, html_body: str) -> None:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = self.from_addr
        msg["To"] = to
        msg.attach(MIMEText(html_body, "html"))

        with smtplib.SMTP(self.host, self.port, timeout=10) as server:
            server.starttls()
            if self.user and self.password:
                server.login(self.user, self.password)
            server.sendmail(self.from_addr, [to], msg.as_string())


def get_email_sender() -> EmailSender:
    host = os.environ.get("SMTP_HOST")
    if not host:
        return ConsoleEmailSender()
    return SMTPEmailSender(
        host=host,
        port=int(os.environ.get("SMTP_PORT", "587")),
        user=os.environ.get("SMTP_USER"),
        password=os.environ.get("SMTP_PASSWORD"),
        from_addr=os.environ.get("SMTP_FROM", "nao-responda@supercenter.local"),
    )


def reset_password_email_html(user_name: str, reset_url: str) -> str:
    return f"""
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h2 style="color: #0086FF;">Super Center</h2>
      <p>Olá, {user_name},</p>
      <p>Recebemos um pedido para redefinir sua senha. Clique no botão abaixo para escolher uma nova senha:</p>
      <p style="margin: 24px 0;">
        <a href="{reset_url}" style="background: #0086FF; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none;">
          Redefinir senha
        </a>
      </p>
      <p style="color: #666; font-size: 13px;">Se você não pediu essa redefinição, pode ignorar este e-mail com segurança. O link expira em 1 hora.</p>
    </div>
    """
