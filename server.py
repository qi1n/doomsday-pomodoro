"""末日生存番茄钟 · 本地服务器

静态文件 + /api/proxy（只转发 OpenAI 兼容的 /chat/completions 请求），
用来绕开浏览器对 AI 接口的跨域限制。只监听本机 127.0.0.1。
"""
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PORT = int(os.environ.get("PORT", "8765"))
ROOT = os.path.dirname(os.path.abspath(__file__))
MAX_BODY = 256 * 1024


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def log_message(self, fmt, *args):
        if "/api/" in (self.path or ""):
            sys.stderr.write("[api] " + (fmt % args) + "\n")

    def end_headers(self):
        if self.path.endswith((".js", ".css", ".html", "/")):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def _json(self, code, obj):
        data = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path.split("?")[0] == "/api/ping":
            return self._json(200, {"ok": True})
        return super().do_GET()

    def do_POST(self):
        if self.path.split("?")[0] != "/api/proxy":
            return self._json(404, {"error": "not found"})
        try:
            n = int(self.headers.get("Content-Length") or 0)
            if n <= 0 or n > MAX_BODY:
                return self._json(413, {"error": "请求太大"})
            req = json.loads(self.rfile.read(n).decode("utf-8"))
            url = str(req.get("url", ""))
            u = urllib.parse.urlparse(url)
            local = u.hostname in ("localhost", "127.0.0.1")
            if u.scheme not in ("https", "http") or (u.scheme == "http" and not local):
                return self._json(400, {"error": "只允许 https（或本机 http）地址"})
            if not u.path.rstrip("/").endswith("/chat/completions"):
                return self._json(400, {"error": "只允许转发 /chat/completions"})
            src = req.get("headers") or {}
            headers = {"Content-Type": "application/json"}
            if src.get("Authorization"):
                headers["Authorization"] = str(src["Authorization"])
            body = json.dumps(req.get("body") or {}).encode("utf-8")
            r = urllib.request.Request(url, data=body, headers=headers, method="POST")
            try:
                with urllib.request.urlopen(r, timeout=120) as resp:
                    data, code = resp.read(), resp.status
            except urllib.error.HTTPError as e:
                data, code = e.read(), e.code
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        except Exception as e:  # noqa: BLE001
            self._json(502, {"error": "代理请求失败：" + str(e)})


def main():
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    url = "http://127.0.0.1:%d/" % PORT
    print("末日生存番茄钟 已启动：" + url)
    print("关闭这个窗口即可退出游戏服务器。")
    if "--no-browser" not in sys.argv:
        webbrowser.open(url)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
