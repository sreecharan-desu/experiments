"""Exact number-to-words conversion for Indian and international English."""

from .core import (
    SYSTEMS,
    AmbiguousSystemError,
    ConversionError,
    Result,
    convert,
)

__all__ = ["SYSTEMS", "AmbiguousSystemError", "ConversionError", "Result", "convert"]
__version__ = "1.0.0"
