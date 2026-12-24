"""Opt-in Text API. Keys only read from environment; no network on import."""
import json
import urllib.request
import urllib.parse
import os
from .commands import system_prompt, validate

DEFAULTS = {
    "OPENAI": ("https://api.openai.com/v1/chat/completions", "OPENAI_API_KEY"),
    "CLAUDE": ("https://api.anthropic.com/v1/messages", "ANTHROPIC_API_KEY"),
    "GEMINI": ("https://generativelanguage.googleapis.com/v1beta/models/", "GEMINI_API_KEY"),
    "OLLAMA": ("http://127.0.0.1:11434/api/chat", ""),
    "CUSTOM": ("", "GAME_STUDIO_API_KEY"),
}
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def request_plan(provider, model, prompt, custom_url="", transport=None):
    if provider not in DEFAULTS or not model or len(model)>128 or not prompt.strip() or len(prompt)>8000:
        raise ValueError("Provider, Modell oder Anforderung ungültig")
    url, env = DEFAULTS[provider]
    if provider == "CUSTOM":
        url = custom_url
        parsed = urllib.parse.urlsplit(url)
        if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password or parsed.fragment:
            raise ValueError("Eigener Endpunkt muss eine HTTPS-URL ohne Zugangsdaten sein")
    key = os.environ.get(env, "") if env else ""
    if provider in ("OPENAI", "CLAUDE", "GEMINI") and not key:
        raise ValueError("API-Schlüssel fehlt: " + env)
    messages = [{"role":"system","content":system_prompt()}, {"role":"user","content":prompt}]
    headers = {"Content-Type":"application/json"}
    if provider == "CLAUDE":
        headers.update({"x-api-key":key,"anthropic-version":"2023-06-01"})
        body = {"model":model,"max_tokens":4096,"system":system_prompt(),"messages":[messages[1]]}
    elif provider == "GEMINI":
        url += urllib.parse.quote(model, safe="") + ":generateContent"
        headers["x-goog-api-key"] = key
        body = {"systemInstruction":{"parts":[{"text":system_prompt()}]},"contents":[{"parts":[{"text":prompt}]}],"generationConfig":{"maxOutputTokens":4096,"responseMimeType":"application/json"}}
    else:
        if key: headers["Authorization"] = "Bearer " + key
        body = {"model":model,"messages":messages}
        if provider == "OLLAMA": body.update({"stream":False,"format":"json","options":{"num_predict":4096}})
        else: body["max_tokens"] = 4096
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers=headers, method="POST")
    try:
        opener = transport or urllib.request.build_opener(NoRedirect()).open
        with opener(req, timeout=45) as response:
            raw = response.read(262145)
        if len(raw)>262144: raise ValueError("Antwort zu gross")
        result = json.loads(raw)
        if provider == "CLAUDE": plan = result["content"][0]["text"]
        elif provider == "GEMINI": plan = result["candidates"][0]["content"]["parts"][0]["text"]
        elif provider == "OLLAMA": plan = result["message"]["content"]
        else: plan = result["choices"][0]["message"]["content"]
    except Exception as exc:
        # Never report response bodies, URLs with tokens or headers.
        raise RuntimeError("KI-Anfrage fehlgeschlagen: " + type(exc).__name__) from None
    validate(plan)
    return plan
