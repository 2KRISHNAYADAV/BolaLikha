"""SQLite session store and upload directory cleanup.

Simple JSON-column schema keeps data easy to inspect during the hackathon and
guarantees DELETE /api/sessions/{id} wipes both DB rows and uploaded files.
"""

from contextlib import contextmanager
from datetime import datetime, timezone
import json
from pathlib import Path
import shutil
import sqlite3
from typing import Any, Iterator
import uuid


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def validate_session_id(session_id: str) -> str:
    """Reject non-UUID IDs so session_id can never traverse directories."""
    try:
        parsed = uuid.UUID(session_id)
    except ValueError as exc:
        raise ValueError("Invalid session ID.") from exc
    return str(parsed)


class SessionStore:
    """Minimal SQLite-backed store for BolaLikha sessions."""

    def __init__(self, db_path: Path, uploads_dir: Path) -> None:
        self.db_path = db_path
        self.uploads_dir = uploads_dir
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self.uploads_dir.mkdir(parents=True, exist_ok=True)
        self._init_db()

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        conn = sqlite3.connect(str(self.db_path), timeout=15.0)
        conn.row_factory = sqlite3.Row
        try:
            conn.execute("PRAGMA journal_mode=WAL")
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def _init_db(self) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS sessions (
                    id TEXT PRIMARY KEY,
                    language TEXT NOT NULL DEFAULT 'hi',
                    permission_confirmed INTEGER NOT NULL DEFAULT 0,
                    audio_path TEXT,
                    audio_filename TEXT,
                    audio_source TEXT NOT NULL DEFAULT 'recording',
                    transcript_json TEXT,
                    doc_json TEXT,
                    doc_filenames_json TEXT,
                    claims_json TEXT,
                    report_json TEXT,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )
                """
            )

    def create_session(self, language: str = "hi", permission_confirmed: bool = False) -> dict[str, Any]:
        sid = str(uuid.uuid4())
        now = _utc_now()
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO sessions (id, language, permission_confirmed, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (sid, language, int(permission_confirmed), now, now),
            )
        return self.get_session(sid)  # type: ignore[return-value]

    def get_session(self, session_id: str) -> dict[str, Any] | None:
        sid = validate_session_id(session_id)
        with self._connect() as conn:
            row = conn.execute("SELECT * FROM sessions WHERE id = ?", (sid,)).fetchone()
        if not row:
            return None
        return self._row_to_dict(row)

    def update_session(self, session_id: str, **fields: Any) -> dict[str, Any]:
        sid = validate_session_id(session_id)
        allowed = {
            "language",
            "permission_confirmed",
            "audio_path",
            "audio_filename",
            "audio_source",
            "transcript",
            "document",
            "doc_filenames",
            "claims",
            "report",
        }
        updates: dict[str, Any] = {}
        for key, value in fields.items():
            if key not in allowed:
                raise ValueError(f"Unsupported session field: {key}")
            if key == "permission_confirmed":
                updates[key] = int(bool(value))
            elif key == "transcript":
                updates["transcript_json"] = json.dumps(value) if value is not None else None
            elif key == "document":
                updates["doc_json"] = json.dumps(value) if value is not None else None
            elif key == "doc_filenames":
                updates["doc_filenames_json"] = json.dumps(value) if value is not None else None
            elif key == "claims":
                updates["claims_json"] = json.dumps(value) if value is not None else None
            elif key == "report":
                updates["report_json"] = json.dumps(value) if value is not None else None
            else:
                updates[key] = value

        updates["updated_at"] = _utc_now()
        set_clause = ", ".join(f"{col} = ?" for col in updates)
        params = list(updates.values()) + [sid]
        with self._connect() as conn:
            conn.execute(f"UPDATE sessions SET {set_clause} WHERE id = ?", params)
        updated = self.get_session(sid)
        if updated is None:
            raise KeyError(f"Session not found: {sid}")
        return updated

    def session_upload_dir(self, session_id: str) -> Path:
        sid = validate_session_id(session_id)
        path = self.uploads_dir / sid
        path.mkdir(parents=True, exist_ok=True)
        return path

    def delete_session(self, session_id: str) -> bool:
        sid = validate_session_id(session_id)
        with self._connect() as conn:
            cur = conn.execute("DELETE FROM sessions WHERE id = ?", (sid,))
            deleted = cur.rowcount > 0
        folder = self.uploads_dir / sid
        if folder.exists():
            shutil.rmtree(folder, ignore_errors=True)
        return deleted

    @staticmethod
    def _row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
        return {
            "id": row["id"],
            "language": row["language"],
            "permission_confirmed": bool(row["permission_confirmed"]),
            "audio_path": row["audio_path"],
            "audio_filename": row["audio_filename"],
            "audio_source": row["audio_source"],
            "transcript": json.loads(row["transcript_json"]) if row["transcript_json"] else None,
            "document": json.loads(row["doc_json"]) if row["doc_json"] else None,
            "doc_filenames": json.loads(row["doc_filenames_json"]) if row["doc_filenames_json"] else [],
            "claims": json.loads(row["claims_json"]) if row["claims_json"] else [],
            "report": json.loads(row["report_json"]) if row["report_json"] else None,
            "created_at": row["created_at"],
            "updated_at": row["updated_at"],
        }
