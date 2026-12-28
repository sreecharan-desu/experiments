"""Parsing, digit grouping and English words.

Numbers are handled as digit strings from start to finish. Nothing is ever
turned into a float, and only chunks of a few digits become ints, so there is
no precision loss and no size limit.
"""

from __future__ import annotations

import re
from dataclasses import asdict, dataclass

INDIAN = "indian"
INTERNATIONAL = "international"
AUTO = "auto"
EITHER = "either"
SYSTEMS = (AUTO, INDIAN, INTERNATIONAL)

# Below this many integer digits (i.e. under 100,000) both systems agree.
_DIFFERS_FROM_DIGITS = 6

_INDIAN_GROUPING = re.compile(r"[1-9][0-9]?(?:,[0-9]{2})*,[0-9]{3}")
_INTERNATIONAL_GROUPING = re.compile(r"[1-9][0-9]{0,2}(?:,[0-9]{3})+")
_SCIENTIFIC = re.compile(r"[+-]?[0-9][0-9,]*(?:\.[0-9]*)?[eE][+-]?[0-9]+")
_DIGITS = "0123456789"


class ConversionError(ValueError):
    """The input is not a number this converter accepts."""

    code = "invalid"


class AmbiguousSystemError(ConversionError):
    """An ungrouped number reads differently in each system."""

    code = "ambiguous"

    def __init__(self, choices: dict[str, str]):
        self.choices = choices  # system name -> grouped digits
        super().__init__(
            "This number reads differently in each system. "
            f"Choose Indian ({choices[INDIAN]}) "
            f"or international ({choices[INTERNATIONAL]})."
        )


@dataclass(frozen=True)
class Result:
    normalized: str
    grouped: str
    system: str  # "indian", "international" or "either"
    detected: str | None  # grouping found in the input, if it was conclusive
    words: str

    @property
    def system_label(self) -> str:
        if self.system == EITHER:
            return "either (identical below one lakh / 100,000)"
        return self.system

    def report(self) -> str:
        return (
            f"number: {self.normalized}\n"
            f"grouped: {self.grouped}\n"
            f"system: {self.system_label}\n"
            f"words: {self.words}\n"
        )

    def to_dict(self) -> dict:
        return {
            **asdict(self),
            "system_label": self.system_label,
            "report": self.report(),
        }


def convert(text: str, system: str = AUTO) -> Result:
    """Convert a number written as text.

    ``system`` is "auto", "indian" or "international". An explicit system
    decides the output even if the input was grouped the other way.
    """
    if system not in SYSTEMS:
        raise ConversionError(f"Unknown system {system!r}. Use {', '.join(SYSTEMS)}.")

    negative, integer, fraction, detected = _parse(text)

    if system == AUTO:
        if detected:
            system = detected
        elif len(integer) < _DIFFERS_FROM_DIGITS:
            system = EITHER
        else:
            raise AmbiguousSystemError(
                {
                    name: _render(negative, group_digits(integer, name), fraction)
                    for name in (INDIAN, INTERNATIONAL)
                }
            )

    grouping = INTERNATIONAL if system == EITHER else system
    words = integer_words(integer, grouping)
    if fraction is not None:
        words += " point " + " ".join(_ONES[int(d)] for d in fraction)
    if negative:
        words = "minus " + words

    return Result(
        normalized=_render(negative, integer, fraction),
        grouped=_render(negative, group_digits(integer, grouping), fraction),
        system=system,
        detected=detected,
        words=words,
    )


def _render(negative: bool, integer: str, fraction: str | None) -> str:
    sign = "-" if negative else ""
    tail = "" if fraction is None else f".{fraction}"
    return f"{sign}{integer}{tail}"


def _parse(text: str) -> tuple[bool, str, str | None, str | None]:
    """Return (negative, integer digits, fraction digits, detected system)."""
    value = text.strip()
    if not value:
        raise ConversionError("Enter a number.")
    if _SCIENTIFIC.fullmatch(value):
        raise ConversionError(
            "Scientific notation is not supported. Write the number out in full."
        )

    negative = value[0] == "-"
    body = value[1:] if value[0] in "+-" else value
    if not body:
        raise ConversionError("Add digits after the sign.")

    for position, char in enumerate(body, start=len(value) - len(body) + 1):
        if char in _DIGITS or char in ",.":
            continue
        if char in "+-":
            raise ConversionError("Only one sign is allowed, at the start.")
        if char.isspace():
            raise ConversionError("Remove the spaces inside the number.")
        raise ConversionError(f"Invalid character {char!r} at position {position}.")

    if body.count(".") > 1:
        raise ConversionError("Only one decimal point is allowed.")
    integer, point, fraction = body.partition(".")
    if not integer:
        raise ConversionError("Add a digit before the decimal point, such as 0.5.")
    if point and not fraction:
        raise ConversionError("Add digits after the decimal point, or remove it.")
    if "," in fraction:
        raise ConversionError("Commas are not allowed after the decimal point.")

    detected = None
    if "," in integer:
        indian = _INDIAN_GROUPING.fullmatch(integer)
        international = _INTERNATIONAL_GROUPING.fullmatch(integer)
        if not (indian or international):
            raise ConversionError(
                f"Malformed comma grouping in {integer!r}. Use Indian grouping "
                "(12,34,567), international grouping (1,234,567) or no commas."
            )
        integer = integer.replace(",", "")
        if indian and international:
            detected = None  # e.g. 12,345 is valid, and identical, in both
        else:
            detected = INDIAN if indian else INTERNATIONAL

    integer = integer.lstrip("0") or "0"
    fraction = fraction if point else None
    if integer == "0" and not (fraction or "").strip("0"):
        negative = False  # there is no negative zero
    return negative, integer, fraction, detected


def group_digits(digits: str, system: str) -> str:
    """Insert commas into a string of integer digits."""
    head, groups = digits[:-3], [digits[-3:]]
    size = 2 if system == INDIAN else 3
    for end in range(len(head), 0, -size):
        groups.append(head[max(0, end - size) : end])
    return ",".join(reversed(groups))


_ONES = (
    "zero one two three four five six seven eight nine ten eleven twelve "
    "thirteen fourteen fifteen sixteen seventeen eighteen nineteen"
).split()
_TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def _under_thousand(n: int) -> list[str]:
    words = []
    if n >= 100:
        words += [_ONES[n // 100], "hundred"]
        n %= 100
    if n >= 20:
        tens, ones = divmod(n, 10)
        words.append(_TENS[tens] + (f"-{_ONES[ones]}" if ones else ""))
    elif n:
        words.append(_ONES[n])
    return words


def _chunks(digits: str, size: int) -> list[str]:
    """Split from the right; the first chunk may be short."""
    first = len(digits) % size or size
    return [digits[:first]] + [
        digits[i : i + size] for i in range(first, len(digits), size)
    ]


def integer_words(digits: str, system: str) -> str:
    """Words for a string of digits with no leading zeros."""
    if digits == "0":
        return "zero"
    words = _indian_words(digits) if system == INDIAN else _international_words(digits)
    return " ".join(words)


def _international_words(digits: str) -> list[str]:
    chunks = _chunks(digits, 3)
    words = []
    for index, chunk in enumerate(chunks):
        n = int(chunk)
        if not n:
            continue
        words += _under_thousand(n)
        power = len(chunks) - 1 - index  # power of 1000
        if power:
            words.append("thousand" if power == 1 else illion_name(power - 1))
    return words


def _indian_words(digits: str) -> list[str]:
    # Above a crore the count of crores is itself read in the Indian system
    # ("one lakh crore", "one crore crore"), so every 7 digits add a "crore".
    chunks = _chunks(digits, 7)
    words = []
    for index, chunk in enumerate(chunks):
        lakhs, rest = divmod(int(chunk), 100_000)
        thousands, rest = divmod(rest, 1000)
        if lakhs:
            words += _under_thousand(lakhs) + ["lakh"]
        if thousands:
            words += _under_thousand(thousands) + ["thousand"]
        words += _under_thousand(rest)
        if index < len(chunks) - 1:
            words.append("crore")
    return words


# Conway-Wechsler naming of the short-scale "-illions".
_SMALL = "n m b tr quadr quint sext sept oct non".split()
_UNIT = ["", "un", "duo", "tre", "quattuor", "quin", "se", "septe", "octo", "nove"]
# (prefix, letters that trigger a linking consonant on the unit before it)
_TEN = [
    ("", ""), ("deci", "n"), ("viginti", "ms"), ("triginta", "ns"),
    ("quadraginta", "ns"), ("quinquaginta", "ns"), ("sexaginta", "n"),
    ("septuaginta", "n"), ("octoginta", "mx"), ("nonaginta", ""),
]  # fmt: skip
_HUNDRED = [
    ("", ""), ("centi", "nx"), ("ducenti", "n"), ("trecenti", "ns"),
    ("quadringenti", "ns"), ("quingenti", "ns"), ("sescenti", "n"),
    ("septingenti", "n"), ("octingenti", "mx"), ("nongenti", ""),
]  # fmt: skip
# Where English dictionaries differ from the systematic spelling.
_DICTIONARY = {16: "sexdecillion", 19: "novemdecillion"}


def _illion_stem(n: int) -> str:
    if n < 10:
        return _SMALL[n]
    hundreds, rest = divmod(n, 100)
    tens, units = divmod(rest, 10)
    unit = _UNIT[units]
    marks = _TEN[tens][1] if tens else _HUNDRED[hundreds][1]
    if units == 3 and ("s" in marks or "x" in marks):
        unit += "s"
    elif units == 6 and ("s" in marks or "x" in marks):
        unit += "s" if "s" in marks else "x"
    elif units in (7, 9) and ("m" in marks or "n" in marks):
        unit += "m" if "m" in marks else "n"
    return (unit + _TEN[tens][0] + _HUNDRED[hundreds][0])[:-1]  # drop final vowel


def illion_name(n: int) -> str:
    """Name of 1000 ** (n + 1): 1 is million, 2 is billion, and so on."""
    if n in _DICTIONARY:
        return _DICTIONARY[n]
    groups = _chunks(str(n), 3)
    return "".join(_illion_stem(int(g)) + "illi" for g in groups) + "on"
