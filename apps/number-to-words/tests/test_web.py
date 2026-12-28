import json
import threading
import unittest
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer

from numwords.web import MAX_BODY_BYTES, Handler


class Web(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def request(self, method, path, body=None, headers=None):
        connection = HTTPConnection("127.0.0.1", self.server.server_port, timeout=5)
        self.addCleanup(connection.close)
        connection.request(method, path, body, headers or {})
        response = connection.getresponse()
        return response, response.read()

    def post(self, payload):
        body = payload if isinstance(payload, str) else json.dumps(payload)
        response, data = self.request("POST", "/api/convert", body)
        return response.status, json.loads(data)

    def test_static_files(self):
        for path in ("/", "/app.js", "/style.css"):
            with self.subTest(path=path):
                response, data = self.request("GET", path)
                self.assertEqual(response.status, 200)
                self.assertTrue(data)
                self.assertIn(
                    "default-src 'self'",
                    response.headers["Content-Security-Policy"],
                )

    def test_unknown_paths(self):
        for path in ("/nope", "/../web.py", "/static/index.html"):
            with self.subTest(path=path):
                self.assertEqual(self.request("GET", path)[0].status, 404)

    def test_convert(self):
        status, data = self.post({"value": "100,000"})
        self.assertEqual(status, 200)
        self.assertEqual(data["words"], "one hundred thousand")
        self.assertIn("words: one hundred thousand", data["report"])

    def test_ambiguous(self):
        status, data = self.post({"value": "100000", "system": "auto"})
        self.assertEqual((status, data["code"]), (422, "ambiguous"))
        self.assertEqual(data["choices"]["indian"], "1,00,000")

    def test_invalid_number(self):
        status, data = self.post({"value": "1,00"})
        self.assertEqual((status, data["code"]), (422, "invalid"))

    def test_bad_requests(self):
        for payload in ("not json", "[]", "{}", {"value": 5}, "[" * 50000):
            with self.subTest(payload=str(payload)[:20]):
                self.assertEqual(self.post(payload)[0], 400)

    def test_too_large(self):
        headers = {"Content-Length": str(MAX_BODY_BYTES + 1)}
        response, _ = self.request("POST", "/api/convert", None, headers)
        self.assertEqual(response.status, 413)


if __name__ == "__main__":
    unittest.main()
