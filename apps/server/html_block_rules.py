"""Rules for HTML blocks: size, markup checks and the data each block declares it reads.

A block declares what it reads in one tag:

    <meta name="tessera-reads" content="samples,notes">

Only the sources in READABLE_SOURCES can be declared. A block without the tag reads nothing.
Errors carry a code (the text of the exception); the panel turns each code into a translated message.
"""

from html.parser import HTMLParser

MAX_BYTES = 64 * 1024
READABLE_SOURCES = ("samples", "notes")
READS_META = "tessera-reads"


class RuleError(ValueError):
    """The HTML block breaks a rule. The message is the rule's code."""


class _ReadsParser(HTMLParser):
    """Collects the content of every tessera-reads <meta> tag; comments are ignored by the parser."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.declarations: list[str] = []

    def handle_starttag(self, tag, attrs):
        if tag != "meta":
            return
        values = dict(attrs)
        if (values.get("name") or "").strip().lower() == READS_META:
            self.declarations.append(values.get("content") or "")


def parse_block(html: str) -> dict:
    """Checks `html` and returns {"reads": [...]}; raises RuleError with a code when a rule breaks."""
    if not html or not html.strip():
        raise RuleError("empty")
    if len(html.encode("utf-8")) > MAX_BYTES:
        raise RuleError("too_big")
    if "\x00" in html:
        raise RuleError("nul")
    parser = _ReadsParser()
    parser.feed(html)
    if len(parser.declarations) > 1:
        raise RuleError("reads_repeated_tag")
    tokens = (parser.declarations[0] if parser.declarations else "").replace(",", " ").split()
    reads: list[str] = []
    for token in tokens:
        if token not in READABLE_SOURCES:
            raise RuleError("reads_unknown_source")
        if token in reads:
            raise RuleError("reads_duplicate")
        reads.append(token)
    return {"reads": reads}
