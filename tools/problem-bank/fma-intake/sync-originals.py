"""Copy verified HaslaLab F=ma release assets into the private problem-library bucket."""

import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
import os
from pathlib import Path
import re
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener, urlopen


RELEASE = "https://github.com/HaslaEdu/haslalab.github.io/releases/download/pdf-fma"
ACCOUNT = "https://api.cloudflare.com/client/v4/accounts/3bcdf2f586d9d8486b3e473f27515f26"
BUCKET = ACCOUNT + "/r2/buckets/haslalab-problem-library"
REGISTRY = ACCOUNT + "/d1/database/c2aacdf3-d96a-42dc-8dab-7d4b150d743d"
LOCK = Path(__file__).with_name("release-assets.json")
TIMEOUT = 30


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def release_assets():
    data = json.loads(LOCK.read_text(encoding="utf-8"))
    assets = data["assets"]
    if data["version"] != 1 or len(assets) != 72:
        raise ValueError("Unexpected F=ma release manifest")
    filenames, hashes = set(), set()
    for asset in assets:
        name, digest, size = asset["filename"], asset["sha256"], asset["bytes"]
        if (not re.fullmatch(r"FMA_\d{4}_T[12]?(?:_EN|S)\.pdf", name)
                or not re.fullmatch(r"[a-f0-9]{64}", digest) or type(size) is not int
                or not 1 <= size <= 20_000_000 or name in filenames or digest in hashes):
            raise ValueError("Invalid or duplicate F=ma asset")
        filenames.add(name)
        hashes.add(digest)
    return assets


def verify_pdf(body, asset, storage):
    if (len(body) != asset["bytes"] or b"%PDF-" not in body[:1024]
            or hashlib.sha256(body).hexdigest() != asset["sha256"]):
        raise ValueError(f"{storage}: PDF size or SHA-256 mismatch for {asset['filename']}")


def download(directory, assets):
    directory.mkdir(mode=0o700, parents=True, exist_ok=True)

    def fetch(asset):
        name = asset["filename"]
        try:
            request = Request(f"{RELEASE}/{name}", headers={"User-Agent": "HaslaLab archive intake"})
            with urlopen(request, timeout=TIMEOUT) as response:
                body = response.read(asset["bytes"] + 1)
        except (OSError, URLError):
            raise RuntimeError(f"GitHub PDF download failed for {name}") from None
        verify_pdf(body, asset, "GitHub")
        target = directory / name
        pending = target.with_suffix(".pending")
        pending.write_bytes(body)
        pending.replace(target)

    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(fetch, assets))
    print(f"GitHub: verified {len(assets)} existing release PDFs.")


class Cloudflare:
    def __init__(self, token):
        self.token = token
        self.opener = build_opener(NoRedirect())

    def call(self, label, url, *, method="GET", body=None, headers=None, accepted=(200,),
             maximum_bytes=2_000_000):
        request = Request(
            url, data=body, method=method,
            headers={"Authorization": "Bearer " + self.token, **(headers or {})},
        )
        try:
            with self.opener.open(request, timeout=TIMEOUT) as response:
                status, data = response.status, response.read(maximum_bytes + 1)
        except HTTPError as error:
            status, data = error.code, b""
            error.close()
        except (OSError, URLError):
            raise RuntimeError(f"{label}: network request failed") from None
        if status not in accepted:
            raise RuntimeError(f"{label}: HTTP {status}")
        if len(data) > maximum_bytes:
            raise RuntimeError(f"{label}: response exceeded the expected size")
        return status, data

    def json_call(self, label, url, **options):
        _, raw = self.call(label, url, **options)
        data = json.loads(raw)
        if data.get("success") is not True:
            raise RuntimeError(f"{label}: API did not report success")
        return data["result"]


def upload(directory, assets):
    token = os.environ.get("CLOUDFLARE_API_TOKEN")
    if not token:
        raise RuntimeError("GitHub Actions has no Cloudflare import credential.")
    api = Cloudflare(token)
    managed = api.json_call("R2 managed domain", BUCKET + "/domains/managed")
    custom = api.json_call("R2 custom domains", BUCKET + "/domains/custom")
    if managed.get("enabled") is not False or not isinstance(custom.get("domains"), list) or any(
        domain.get("enabled") is not False for domain in custom["domains"]
    ):
        raise RuntimeError("Could not confirm that the R2 bucket has no public domain.")

    # Check all local inputs before writing the first object.
    for asset in assets:
        verify_pdf((directory / asset["filename"]).read_bytes(), asset, "Runner input")

    uploaded, existing = 0, 0
    try:
        for asset in assets:
            label = asset["filename"]
            url = f"{BUCKET}/objects/sources/{asset['sha256']}.pdf"
            status, body = api.call(f"R2 read {label}", url, accepted=(200, 404),
                                    maximum_bytes=asset["bytes"])
            if status == 200:
                verify_pdf(body, asset, "R2 existing")
                existing += 1
                continue
            body = (directory / label).read_bytes()
            status, _ = api.call(
                f"R2 upload {label}", url, method="PUT", body=body,
                accepted=(200, 201, 412),
                headers={"Content-Type": "application/pdf", "Cache-Control": "private, no-store",
                         "If-None-Match": "*"},
            )
            _, readback = api.call(f"R2 readback {label}", url, maximum_bytes=asset["bytes"])
            verify_pdf(readback, asset, "R2 readback")
            if status == 412:
                existing += 1
            else:
                uploaded += 1
    finally:
        print(f"R2: {uploaded} uploaded, {existing} already present, {uploaded + existing}/{len(assets)} verified.")

    try:
        api.json_call("Problem-bank D1 query", REGISTRY + "/query", method="POST",
                      body=b'{"sql":"SELECT 1 AS ok"}', headers={"Content-Type": "application/json"})
    except (RuntimeError, ValueError) as error:
        print(f"D1 access check: {error}. This run did not change the database.")
    else:
        print("D1 access check passed. This run handled original PDFs only.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("download", "upload"))
    parser.add_argument("directory", type=Path)
    args = parser.parse_args()
    try:
        assets = release_assets()
        if args.mode == "download":
            download(args.directory, assets)
        else:
            upload(args.directory, assets)
    except (OSError, RuntimeError, ValueError) as error:
        parser.exit(1, f"{error}\n")


if __name__ == "__main__":
    main()
