def co_op_header(get_response):
    """Middleware that adds the Cross-Origin-Opener-Policy header.
    Allows Google sign‑in popup to close without COOP warnings.
    """
    def middleware(request):
        response = get_response(request)
        response["Cross-Origin-Opener-Policy"] = "same-origin-allow-popups"
        return response
    return middleware
