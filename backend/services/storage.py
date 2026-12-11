import os
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen


class StorageError(RuntimeError):
    """Raised when configured Supabase Storage cannot persist an object."""


def _storage_config():
    url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")

    if not url and not key:
        if os.environ.get("RYDEX_REQUIRE_REMOTE_STORAGE", "").lower() == "true":
            raise StorageError(
                "Supabase Storage is required but its URL and secret key are not configured."
            )
        return None

    if not url or not key:
        raise StorageError(
            "Configure both SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
        )

    return url, key


def upload_object(bucket, object_name, file_path, content_type, public=False):
    """Upload a local file to Supabase Storage, or return None for local development."""
    config = _storage_config()

    if config is None:
        return None

    url, key = config
    encoded_bucket = quote(bucket, safe="")
    encoded_name = quote(object_name, safe="/")

    endpoint = (
        f"{url}/storage/v1/object/{encoded_bucket}/{encoded_name}"
    )

    # Supabase's newer sb_secret_ keys must be sent using apikey.
    # They are not JWTs, so do not send them as Bearer tokens.
    headers = {
        "apikey": key,
        "Content-Type": content_type,
        "x-upsert": "true",
    }

    try:
        with open(file_path, "rb") as source:
            request = Request(
                endpoint,
                data=source.read(),
                headers=headers,
                method="POST",
            )

        with urlopen(request, timeout=60):
            pass

    except HTTPError as exc:
        raise StorageError(
            f"Supabase Storage rejected an upload (HTTP {exc.code}). "
            "Check the bucket, secret key, and file size limit."
        ) from exc

    except (OSError, URLError) as exc:
        raise StorageError(
            "Could not reach Supabase Storage. "
            "Check the project URL and network configuration."
        ) from exc

    if public:
        return (
            f"{url}/storage/v1/object/public/"
            f"{encoded_bucket}/{encoded_name}"
        )

    return object_name