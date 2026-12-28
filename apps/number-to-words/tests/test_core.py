import random
import unittest

from numwords import AmbiguousSystemError, ConversionError, convert
from numwords.core import group_digits, illion_name

ONES = (
    "zero one two three four five six seven eight nine ten eleven twelve "
    "thirteen fourteen fifteen sixteen seventeen eighteen nineteen"
).split()
VALUES = {word: n for n, word in enumerate(ONES)}
VALUES.update(
    zip(
        "twenty thirty forty fifty sixty seventy eighty ninety".split(),
        range(20, 100, 10),
    )
)
SCALES = {
    "thousand": 10**3, "lakh": 10**5, "crore": 10**7, "million": 10**6,
    "billion": 10**9, "trillion": 10**12, "quadrillion": 10**15,
    "quintillion": 10**18, "sextillion": 10**21, "septillion": 10**24,
}  # fmt: skip


def read_back(words):
    """An independent words-to-int reader, used to check the converter."""
    total = current = 0
    for word in words.split():
        if word == "hundred":
            current *= 100
        elif word == "crore":  # multiplies everything said so far
            total, current = (total + current) * SCALES[word], 0
        elif word in SCALES:
            total, current = total + current * SCALES[word], 0
        else:
            current += sum(VALUES[part] for part in word.split("-"))
    return total + current


class Words(unittest.TestCase):
    def check(self, system, cases):
        for number, words in cases.items():
            with self.subTest(number=number):
                self.assertEqual(convert(number, system).words, words)

    def test_small_numbers(self):
        self.check(
            "auto",
            {
                "0": "zero",
                "7": "seven",
                "13": "thirteen",
                "20": "twenty",
                "42": "forty-two",
                "100": "one hundred",
                "101": "one hundred one",
                "999": "nine hundred ninety-nine",
                "1000": "one thousand",
                "1001": "one thousand one",
                "99999": "ninety-nine thousand nine hundred ninety-nine",
            },
        )

    def test_international(self):
        self.check(
            "international",
            {
                "100000": "one hundred thousand",
                "1000000": "one million",
                "1000001": "one million one",
                "1234567": "one million two hundred thirty-four thousand "
                "five hundred sixty-seven",
                "2000000000": "two billion",
                "1000000000000": "one trillion",
            },
        )

    def test_indian(self):
        self.check(
            "indian",
            {
                "100000": "one lakh",
                "1234567": "twelve lakh thirty-four thousand five hundred sixty-seven",
                "10000000": "one crore",
                "1000000000": "one hundred crore",
                "1000000000000": "one lakh crore",
                "100000000000000": "one crore crore",
                "100000010000000": "one crore one crore",
                "100000000000005": "one crore crore five",
            },
        )

    def test_round_trip(self):
        rng = random.Random(42)
        numbers = [10**p + d for p in range(1, 27) for d in (-1, 0, 1)]
        numbers += [rng.randrange(10 ** rng.randrange(1, 27)) for _ in range(3000)]
        for n in numbers:
            for system in ("indian", "international"):
                with self.subTest(n=n, system=system):
                    self.assertEqual(read_back(convert(str(n), system).words), n)

    def test_illion_names(self):
        expected = {
            1: "million", 9: "nonillion", 10: "decillion", 11: "undecillion",
            13: "tredecillion", 15: "quindecillion", 16: "sexdecillion",
            17: "septendecillion", 19: "novemdecillion", 20: "vigintillion",
            23: "tresvigintillion", 29: "novemvigintillion", 30: "trigintillion",
            86: "sexoctogintillion", 100: "centillion", 103: "trescentillion",
            999: "novenonagintanongentillion", 1000: "millinillion",
            1000003: "millinillitrillion",
        }  # fmt: skip
        for n, name in expected.items():
            with self.subTest(n=n):
                self.assertEqual(illion_name(n), name)

    def test_names_are_unique(self):
        names = [illion_name(n) for n in range(1, 3000)]
        self.assertEqual(len(names), len(set(names)))

    def test_huge_numbers(self):
        # Well past float range and Python's 4300-digit int conversion limit.
        self.assertEqual(
            convert("1" + "0" * 303, "international").words, "one centillion"
        )
        self.assertEqual(
            convert("1" + "0" * 7000, "indian").words, "one" + " crore" * 1000
        )
        digits = "9" * 20000
        result = convert(digits, "international")
        self.assertEqual(result.normalized, digits)
        self.assertEqual(result.grouped.replace(",", ""), digits)


class DecimalsAndSigns(unittest.TestCase):
    def test_decimals_keep_every_digit(self):
        result = convert("0.1000000000000000000001")
        self.assertEqual(result.normalized, "0.1000000000000000000001")
        self.assertEqual(result.words, "zero point one" + " zero" * 20 + " one")

    def test_trailing_zeros_are_kept(self):
        self.assertEqual(convert("1.50").words, "one point five zero")
        self.assertEqual(convert("1.50").normalized, "1.50")

    def test_beyond_float_precision(self):
        self.assertEqual(
            convert("9007199254740993", "international").normalized,
            "9007199254740993",
        )

    def test_negative(self):
        self.assertEqual(convert("-5").words, "minus five")
        self.assertEqual(convert("-0.5").words, "minus zero point five")
        self.assertEqual(convert("-1,23,456.7").grouped, "-1,23,456.7")

    def test_negative_zero(self):
        for text in ("-0", "-000", "-0.00"):
            with self.subTest(text=text):
                self.assertFalse(convert(text).normalized.startswith("-"))

    def test_normalization(self):
        self.assertEqual(convert("  +007 ").normalized, "7")
        self.assertEqual(convert("000000123").system, "either")


class Grouping(unittest.TestCase):
    def test_detects_system(self):
        cases = {
            "1,00,000": "indian",
            "12,34,567": "indian",
            "1,00,00,000": "indian",
            "100,000": "international",
            "1,234,567": "international",
            "123,456.78": "international",
        }
        for text, system in cases.items():
            with self.subTest(text=text):
                result = convert(text)
                self.assertEqual((result.system, result.detected), (system, system))
                self.assertEqual(result.grouped, text)

    def test_shared_grouping_needs_no_choice(self):
        for text in ("1,000", "12,345"):
            with self.subTest(text=text):
                self.assertEqual(convert(text).system, "either")

    def test_explicit_system_regroups(self):
        result = convert("12,34,567", "international")
        self.assertEqual(result.grouped, "1,234,567")
        self.assertEqual(result.detected, "indian")

    def test_ambiguous(self):
        with self.assertRaises(AmbiguousSystemError) as caught:
            convert("-100000.5")
        self.assertEqual(
            caught.exception.choices,
            {"indian": "-1,00,000.5", "international": "-100,000.5"},
        )

    def test_group_digits(self):
        self.assertEqual(group_digits("1", "indian"), "1")
        self.assertEqual(group_digits("123456789", "indian"), "12,34,56,789")
        self.assertEqual(group_digits("123456789", "international"), "123,456,789")


class Rejections(unittest.TestCase):
    def test_errors(self):
        cases = {
            "": "Enter a number",
            "   ": "Enter a number",
            "-": "after the sign",
            "--5": "one sign",
            "5-": "one sign",
            "1 000": "spaces",
            "1e5": "Scientific",
            "-2.5E-3": "Scientific",
            "abc": "Invalid character 'a' at position 1",
            "-12x": "'x' at position 4",
            "$100": "Invalid character",
            "1_000": "Invalid character",
            "١٢": "Invalid character",  # non-ASCII digits
            "１２": "Invalid character",  # full-width digits
            "−5": "Invalid character",  # unicode minus
            "NaN": "Invalid character",
            "1.2.3": "one decimal point",
            ".5": "before the decimal",
            "5.": "after the decimal",
            "1.000,5": "after the decimal point",
        }
        for text, message in cases.items():
            with self.subTest(text=text):
                with self.assertRaisesRegex(ConversionError, message):
                    convert(text, "indian")

    def test_malformed_grouping(self):
        for text in (
            ",", "1,", ",100", "1,,000", "1,00", "1,0000", "10,00,00",
            "1,00,0000", "0,000", "01,000", "1234,567", "1,234,56,789",
            "1,23,456,789", "100,00,000",
        ):  # fmt: skip
            with self.subTest(text=text):
                with self.assertRaisesRegex(ConversionError, "Malformed|decimal"):
                    convert(text, "international")

    def test_unknown_system(self):
        with self.assertRaisesRegex(ConversionError, "Unknown system"):
            convert("1", "roman")


if __name__ == "__main__":
    unittest.main()
