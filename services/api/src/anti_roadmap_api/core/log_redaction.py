"""Keep draft ids out of the access log.

Until accounts exist, a strategic context's id is the only thing that grants access to
it, so it must not be written to logs in full. Uvicorn's access log records each request
path; this filter shortens any UUID in it to its first eight characters, which is still
enough to correlate log lines while being useless as a key.
"""

import logging
import re

ACCESS_LOGGER = "uvicorn.access"

_UUID = re.compile(r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}")


def redact_ids(text: str) -> str:
    """Replace every UUID in ``text`` with its first eight characters and a marker."""
    return _UUID.sub(lambda match: f"{match.group(0)[:8]}-[redacted]", text)


class RedactIdsFilter(logging.Filter):
    """Rewrite a log record's message and arguments so no full UUID is emitted."""

    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            record.msg = redact_ids(record.msg)
        if isinstance(record.args, tuple):
            record.args = tuple(
                redact_ids(arg) if isinstance(arg, str) else arg for arg in record.args
            )
        return True


def install_access_log_redaction() -> None:
    """Attach the filter to Uvicorn's access logger once (safe to call repeatedly)."""
    logger = logging.getLogger(ACCESS_LOGGER)
    if not any(isinstance(existing, RedactIdsFilter) for existing in logger.filters):
        logger.addFilter(RedactIdsFilter())
