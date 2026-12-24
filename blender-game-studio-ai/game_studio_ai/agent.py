"""Optional file-free, local agent inbox: explicit opt-in and manual application."""
import secrets
import hmac
from .commands import validate

class AgentInbox:
    def __init__(self):
        self.disable()
    def enable(self):
        self._token = secrets.token_urlsafe(32)
        self._pending = None
        return self._token
    def disable(self):
        self._token = None
        self._pending = None
    def submit(self, token, plan):
        if not self._token or not isinstance(token, str) or not hmac.compare_digest(token, self._token):
            raise PermissionError("Agenten-Schnittstelle deaktiviert oder Token ungültig")
        validate(plan)
        if self._pending is not None: raise RuntimeError("Anforderung wartet bereits auf Freigabe")
        self._pending = plan
    def take(self):
        if not self._token: raise PermissionError("Agent nicht aktiviert")
        plan, self._pending = self._pending, None
        return plan
INBOX = AgentInbox()
