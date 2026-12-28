import io
import json
import os
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from unittest import mock

from numwords.cli import main


class Terminal(io.StringIO):
    def isatty(self):
        return True


def run(*argv, stdin="", tty=False):
    source = (Terminal if tty else io.StringIO)(stdin)
    out, err = io.StringIO(), io.StringIO()
    with mock.patch("sys.stdin", source), redirect_stdout(out), redirect_stderr(err):
        code = main(list(argv))
    return code, out.getvalue(), err.getvalue()


class Cli(unittest.TestCase):
    def test_report(self):
        code, out, _ = run("12,34,567")
        self.assertEqual(code, 0)
        self.assertEqual(
            out,
            "number: 1234567\ngrouped: 12,34,567\nsystem: indian\n"
            "words: twelve lakh thirty-four thousand five hundred sixty-seven\n",
        )

    def test_negative_grouped_argument(self):
        for argv in (("-1,000",), ("-1,000", "-s", "indian"), ("--", "-1,000")):
            with self.subTest(argv=argv):
                code, out, _ = run(*argv)
                self.assertEqual(code, 0)
                self.assertIn("words: minus one thousand", out)

    def test_invalid(self):
        code, out, err = run("1e9")
        self.assertEqual((code, out), (1, ""))
        self.assertIn("Scientific notation", err)

    def test_ambiguous_without_terminal(self):
        code, out, err = run("1234567")
        self.assertEqual((code, out), (2, ""))
        self.assertIn("--system", err)

    def test_prompts_in_terminal(self):
        code, out, err = run("1234567", stdin="maybe\n1\n", tty=True)
        self.assertEqual(code, 0)
        self.assertIn("system: indian", out)
        self.assertEqual(err.count("Choose 1 or 2"), 2)

    def test_prompt_accepts_i_and_f(self):
        for answer, system in (("i", "indian"), ("f", "international")):
            with self.subTest(answer=answer):
                _, out, _ = run("987654321", stdin=f"{answer}\n", tty=True)
                self.assertIn(f"system: {system}", out)

    def test_prompt_cancelled(self):
        self.assertEqual(run("1234567", tty=True)[0], 2)

    def test_interactive_session(self):
        code, out, _ = run(stdin="5\n\n100000\n2\nq\n", tty=True)
        self.assertEqual(code, 0)
        self.assertIn("words: five", out)
        self.assertIn("words: one hundred thousand", out)

    def test_batch_continues_after_errors(self):
        code, out, _ = run("--json", stdin="1\nbad\n2\n")
        self.assertEqual(code, 1)
        self.assertEqual(
            [json.loads(line)["words"] for line in out.splitlines()], ["one", "two"]
        )

    def test_output_file(self):
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "out.txt")
            _, out, _ = run("42", "-o", path)
            with open(path, encoding="utf-8") as handle:
                self.assertEqual(handle.read(), out)

    def test_unwritable_output(self):
        code, _, err = run("42", "-o", "/no/such/dir/out.txt")
        self.assertEqual(code, 1)
        self.assertIn("cannot write", err)


if __name__ == "__main__":
    unittest.main()
