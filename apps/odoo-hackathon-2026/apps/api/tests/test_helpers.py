import pytest

from app.utils.helpers import normalize_email
from app.utils.pagination import MAX_LIMIT, clamp_limit


def test_normalize_email():
    assert normalize_email("  Foo@Bar.COM ") == "foo@bar.com"


@pytest.mark.parametrize("raw,expected", [(0, 1), (-5, 1), (10, 10), (10_000, MAX_LIMIT)])
def test_clamp_limit(raw, expected):
    assert clamp_limit(raw) == expected
