from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import SimpleRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.authentication import JWTAuthentication

from .agent import answer, load_store_data


class AgentThrottle(SimpleRateThrottle):
    scope = "agent"
    rate = "20/min"          # per IP, no settings change needed

    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}


def optional_user(request):
    """Identify the customer if a valid token is sent; otherwise treat as a guest."""
    try:
        res = JWTAuthentication().authenticate(request)
        return res[0] if res else None
    except Exception:
        return None


def clean_history(raw):
    out = []
    if isinstance(raw, list):
        for m in raw[-6:]:
            if isinstance(m, dict) and m.get("role") in ("user", "assistant") and isinstance(m.get("content"), str):
                out.append({"role": m["role"], "content": m["content"][:600]})
    return out


class AgentChatView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [AgentThrottle]

    def post(self, request):
        message = str(request.data.get("message", "")).strip()[:500]
        if not message:
            return Response({"error": "Please type a message"}, status=400)
        data, products = load_store_data(optional_user(request), request)
        return Response(answer(message, clean_history(request.data.get("history")), data, products))
