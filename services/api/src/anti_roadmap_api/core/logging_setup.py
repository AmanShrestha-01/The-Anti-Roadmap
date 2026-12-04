"""Make the application's own log lines visible at the configured level.

Uvicorn configures only its own loggers. Without this, ``anti_roadmap_api`` INFO lines
(per-call and per-run AI metrics) fall through to Python's last-resort handler, which
prints WARNING and above only, so they were silently dropped.
"""

import logging

APP_LOGGER = "anti_roadmap_api"
_HANDLER_NAME = "anti_roadmap_api.stream"


def configure_logging(level: str) -> None:
    """Set the app logger's level and give it one stream handler. Safe to call again."""
    logger = logging.getLogger(APP_LOGGER)
    logger.setLevel(level)
    if not any(h.get_name() == _HANDLER_NAME for h in logger.handlers):
        handler = logging.StreamHandler()
        handler.set_name(_HANDLER_NAME)
        handler.setFormatter(logging.Formatter("%(levelname)s:     %(name)s %(message)s"))
        logger.addHandler(handler)
