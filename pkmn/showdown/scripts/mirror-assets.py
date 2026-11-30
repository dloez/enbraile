# /// script
# requires-python = ">=3.12"
# dependencies = ["boto3==1.44.15"]
# ///
import html
import json
import mimetypes
import os
import re
import sys
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

import boto3
from botocore.config import Config

SOURCE = "https://play.pokemonshowdown.com/"
ROOTS = ["sprites/", "audio/"]
UNLISTED = {"sprites/trainers-custom/"}
MANIFEST = "manifest.json"
CACHE_CONTROL = "public, max-age=604800"
WORKERS = 16
TYPES = {".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav", ".gif": "image/gif", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp"}

ROW = re.compile(r'<a class="row" href="\./([^"]+)">\s*<i class="icon fa ([^"]+)">.*?<small class="filemtime">([^<]*)</small>', re.S)
PLAIN = re.compile(r'href="([^"/?:#]+\.[A-Za-z0-9]+)"')


def required(name: str) -> str:
    value = os.environ.get(name)
    if not value:
        sys.exit(f"{name} is not set")
    return value


def fetch(path: str) -> bytes:
    request = urllib.request.Request(SOURCE + urllib.parse.quote(path), headers={"User-Agent": "enbraile-showdown-mirror"})
    with urllib.request.urlopen(request, timeout=60) as response:
        return response.read()


def listing(path: str) -> tuple[dict[str, str], list[str]]:
    page = fetch(path).decode("utf-8", "replace")
    files: dict[str, str] = {}
    dirs: list[str] = []
    rows = ROW.findall(page)
    if len(rows) != page.count('class="row" href="./'):
        raise RuntimeError(f"{path}: the listing's markup changed")
    for name, icon, mtime in rows:
        name = urllib.parse.unquote(html.unescape(name))
        if "fa-folder-open" in icon.split():
            dirs.append(f"{path}{name}/")
        elif not name.endswith(".php"):
            files[path + name] = mtime.strip()
    if not rows:
        for name in PLAIN.findall(page):
            if not name.endswith(".php"):
                files[path + urllib.parse.unquote(html.unescape(name))] = ""
    return files, dirs


def crawl() -> dict[str, str]:
    found: dict[str, str] = {}
    todo = list(ROOTS)
    with ThreadPoolExecutor(WORKERS) as pool:
        while todo:
            todo = [path for path in todo if path not in UNLISTED]
            pages = list(pool.map(listing, todo))
            next_todo: list[str] = []
            for files, dirs in pages:
                found.update(files)
                next_todo += dirs
            todo = next_todo
    for root in ROOTS:
        if not any(key.startswith(root) for key in found):
            sys.exit(f"No files listed under {root}: the listing's markup changed")
    return found


def main() -> None:
    bucket = required("SHOWDOWN_ASSETS_BUCKET")
    s3 = boto3.client(
        "s3",
        endpoint_url=required("S3_ENDPOINT"),
        region_name=required("S3_REGION"),
        aws_access_key_id=required("S3_ACCESS_KEY_ID"),
        aws_secret_access_key=required("S3_SECRET_ACCESS_KEY"),
        config=Config(s3={"addressing_style": "path"}, request_checksum_calculation="when_required", response_checksum_validation="when_required", max_pool_connections=WORKERS),
    )
    try:
        stored: dict[str, str] = json.loads(s3.get_object(Bucket=bucket, Key=MANIFEST)["Body"].read())
    except s3.exceptions.NoSuchKey:
        stored = {}

    listed = crawl()
    wanted = [key for key, mtime in listed.items() if key not in stored or stored[key] != mtime]
    print(f"{len(listed)} files listed, {len(wanted)} to copy", flush=True)

    failed: list[str] = []

    def copy(key: str) -> int:
        try:
            body = fetch(key)
            kind = TYPES.get(os.path.splitext(key)[1].lower()) or mimetypes.guess_type(key)[0] or "application/octet-stream"
            s3.put_object(Bucket=bucket, Key=key, Body=body, ContentType=kind, CacheControl=CACHE_CONTROL)
            return len(body)
        except Exception as error:
            failed.append(f"{key}: {error}")
            return -1

    def save() -> None:
        s3.put_object(Bucket=bucket, Key=MANIFEST, Body=json.dumps(stored, sort_keys=True).encode(), ContentType="application/json")

    copied = 0
    with ThreadPoolExecutor(WORKERS) as pool:
        for done, (key, size) in enumerate(zip(wanted, pool.map(copy, wanted)), 1):
            if size >= 0:
                stored[key] = listed[key]
                copied += size
            if done % 2000 == 0:
                save()
                print(f"{done}/{len(wanted)} copied", flush=True)
    save()

    total = 0
    count = 0
    for page in s3.get_paginator("list_objects_v2").paginate(Bucket=bucket):
        for item in page.get("Contents", []):
            if item["Key"] != MANIFEST:
                total += item["Size"]
                count += 1
    print(f"Copied {len(wanted) - len(failed)} files ({copied / 1e6:.1f} MB); the mirror holds {count} files, {total / 1e6:.1f} MB")
    if failed:
        print("\n".join(failed[:50]), file=sys.stderr)
        sys.exit(f"{len(failed)} files failed; run it again to retry them")


main()
