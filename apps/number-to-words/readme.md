# number-to-words

write numbers out in english words, in the indian system (lakh, crore) or the
international one (million, billion). a command line tool and a local web page
share the same python code. no dependencies, python 3.9 or newer.

## install

from a clone of this repository:

```bash
python3 -m venv .venv && . .venv/bin/activate && pip install .
```

or skip installing and use `python3 -m numwords` and `python3 -m numwords.web`.

## command line

```bash
numwords 12,34,567
```

```text
number: 1234567
grouped: 12,34,567
system: indian
words: twelve lakh thirty-four thousand five hundred sixty-seven
```

```bash
numwords -1,234,567.50
```

```text
number: -1234567.50
grouped: -1,234,567.50
system: international
words: minus one million two hundred thirty-four thousand five hundred sixty-seven point five zero
```

`1234567` has no commas and reads differently in each system, so you are asked
to choose. in a script, pass `--system indian` or `--system international`.

```bash
numwords --system indian --json 1000000000000
```

```text
{"normalized": "1000000000000", "grouped": "10,00,00,00,00,000", "system": "indian", "detected": null, "words": "one lakh crore", "system_label": "indian"}
```

run `numwords` with no number to type several, or pipe one per line:

```bash
printf '100,000\n1,00,000\n' | numwords --output words.txt
```

exit status: `0` success, `1` invalid input or unwritable file, `2` usage error
or a system is needed.

## web page

```bash
numwords-web
```

then open <http://127.0.0.1:8000>. it converts as you type, with copy buttons
and a text download. `--port` changes the port. it is meant for your own
machine: it has no authentication or rate limiting.

## what is accepted

| input                              | result                        |
| ---------------------------------- | ----------------------------- |
| `1234`, `-1234`, `+1234`           | accepted                      |
| `12,34,567`                        | indian grouping               |
| `1,234,567`                        | international grouping        |
| `12,345`                           | valid in both, same words     |
| `0.10`, `-0.5`                     | decimals, every digit kept    |
| `007`, `-0`                        | normalized to `7`, `0`        |
| `1,00`, `1,23,456,789`             | rejected: malformed grouping  |
| `1e6`                              | rejected: scientific notation |
| `.5`, `5.`, `1 000`, `$5`, `1_000` | rejected                      |

- `auto` follows the commas. without them, numbers under 100,000 need no choice
  and larger ones do.
- choosing a system overrides the grouping you typed, after it has been checked.
- words have no "and". decimals are read digit by digit after "point".
- there is no size limit on the command line. the web page accepts requests up
  to 100 kb.
- above a crore, the indian system repeats itself: `one lakh crore`,
  `one crore crore`.
- international names use the short scale: dictionary names up to vigintillion,
  then the
  [conway–wechsler system](https://en.wikipedia.org/wiki/Names_of_large_numbers#Extensions_of_the_standard_dictionary_numbers).

## as a library

```python
from numwords import convert

convert("100,000").words  # 'one hundred thousand'
```

invalid input raises `ConversionError`. an ungrouped number that needs a system
raises its subclass `AmbiguousSystemError`.

## tests

```bash
python3 -m unittest
```

## license

mit
