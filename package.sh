#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
MC_VERSION=1.20.1
FORGE_VERSION=47.4.29
FORGE_COORD="$MC_VERSION-$FORGE_VERSION"
fail() { printf 'package failed: %s\n' "$*" >&2; exit 1; }

reject_test_support() {
  python3 - "$ROOT/mods" <<'PY'
import pathlib, sys, zipfile
for artifact in pathlib.Path(sys.argv[1]).glob('*.jar'):
    with zipfile.ZipFile(artifact) as archive:
        if 'META-INF/bc-playtest-support.json' in archive.namelist():
            raise SystemExit(f'nonshipping playtest support must not enter a distribution: {artifact}')
PY
}

copy_content() {
  local target="$1" path
  mkdir -p "$target"
  for path in config defaultconfigs datapacks defaultresources globalresources kubejs mods resourcepacks shaderpacks tacz trees options.txt; do
    [ ! -e "$ROOT/$path" ] || cp -a "$ROOT/$path" "$target/"
  done
}

resolve_artifacts() {
  local cache_root="${BC_PACKAGE_ARTIFACT_CACHE:-$HOME/.cache/bc/packwiz-downloads}"
  local manifest_root="${3:-$ROOT}"
  python3 - "$manifest_root" "$1" "$2" "$cache_root" <<'PY'
import fcntl, fnmatch, hashlib, os, pathlib, shutil, sys, tempfile, tomllib, urllib.request
root, target, side, cache_root = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]), sys.argv[3], pathlib.Path(sys.argv[4]).expanduser()
client_only = ('ambientsounds*','bettergrassify*','configured*','controlling*','embeddium*','entityculling*','hold-my-items*','mouse-tweaks*','no-more-popups*','no-recipe-book*','oculus*','presence-footsteps*','shoulder-surfing*','sound-physics*','the-one-probe*','true-darkness*','darkness*')
stats = {'hits': 0, 'downloads': 0, 'uncached': 0}

def new_hasher(algorithm, manifest):
    try:
        return hashlib.new(algorithm)
    except ValueError as error:
        raise SystemExit(f"unsupported hash algorithm for {manifest}: {algorithm}") from error

def file_digest(path, algorithm, manifest):
    digest = new_hasher(algorithm, manifest)
    with path.open('rb') as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b''):
            digest.update(chunk)
    return digest.hexdigest()

def download(url, destination, algorithm=None, manifest=None):
    digest = new_hasher(algorithm, manifest) if algorithm else None
    request = urllib.request.Request(url, headers={'User-Agent':'better-content-packager/1.0'})
    with urllib.request.urlopen(request, timeout=120) as response, destination.open('wb') as output:
        while chunk := response.read(1024 * 1024):
            output.write(chunk)
            if digest:
                digest.update(chunk)
    return digest.hexdigest() if digest else None

def materialize(source, destination):
    if destination.exists() or destination.is_symlink():
        destination.unlink()
    try:
        os.link(source, destination)
    except OSError:
        if destination.exists() or destination.is_symlink():
            destination.unlink()
        shutil.copy2(source, destination)

manifest_files = []
for folder in ('mods','resourcepacks','shaderpacks','tacz'):
    manifest_files.extend((folder, manifest) for manifest in sorted((root / folder).glob('*.pw.toml')))
classified_paths = {manifest for _, manifest in manifest_files}
ignored_roots = tuple(root / folder for folder in ('build', 'dist', 'generated', '.gradle', '.git'))
unclassified = sorted(
    path for path in root.rglob('*.pw.toml')
    if path not in classified_paths and not any(ignored in path.parents for ignored in ignored_roots)
)
if unclassified:
    raise SystemExit("unclassified Packwiz manifests: " + ', '.join(str(path) for path in unclassified))

for folder, manifest in manifest_files:
        data = tomllib.loads(manifest.read_text())
        if data.get('side', 'both') not in ('both', side):
            continue
        name = data.get('filename', '')
        if not name or pathlib.PurePath(name).name != name:
            raise SystemExit(f"invalid artifact filename for {manifest}: {name!r}")
        if side == 'server' and any(fnmatch.fnmatch(name.lower(), pattern.lower()) for pattern in client_only):
            continue
        download_data = data.get('download', {})
        url = download_data.get('url')
        if not url and download_data.get('mode') == 'metadata:curseforge':
            cf = data.get('update', {}).get('curseforge', {})
            url = f"https://www.curseforge.com/api/v1/mods/{cf['project-id']}/files/{cf['file-id']}/download"
        if not url:
            raise SystemExit(f"manifest has no resolvable download URL: {manifest}")
        destination = target / folder / name
        destination.parent.mkdir(parents=True, exist_ok=True)
        algorithm = download_data.get('hash-format', '').replace('-', '').lower()
        expected = download_data.get('hash', '').lower()
        if algorithm and expected:
            cache = cache_root / folder / name
            cache.parent.mkdir(parents=True, exist_ok=True)
            lock_path = cache.with_name(f'.{cache.name}.lock')
            with lock_path.open('a+b') as lock:
                fcntl.flock(lock, fcntl.LOCK_EX)
                if cache.is_file() and file_digest(cache, algorithm, manifest) == expected:
                    stats['hits'] += 1
                else:
                    descriptor, temporary_name = tempfile.mkstemp(prefix=f'.{cache.name}.', suffix='.tmp', dir=cache.parent)
                    os.close(descriptor)
                    temporary = pathlib.Path(temporary_name)
                    try:
                        actual = download(url, temporary, algorithm, manifest)
                        if actual != expected:
                            raise SystemExit(f"hash mismatch for {manifest}: expected {expected}, got {actual}")
                        os.replace(temporary, cache)
                        stats['downloads'] += 1
                    finally:
                        temporary.unlink(missing_ok=True)
            materialize(cache, destination)
        else:
            temporary = destination.with_name(f'.{destination.name}.tmp')
            temporary.unlink(missing_ok=True)
            download(url, temporary)
            os.replace(temporary, destination)
            stats['uncached'] += 1
        if not destination.is_file():
            raise SystemExit(f"resolved artifact is missing beside manifest {manifest}: {destination}")
        if not algorithm or not expected:
            raise SystemExit(f"manifest must declare a digest: {manifest}")
        actual = file_digest(destination, algorithm, manifest)
        if actual != expected:
            raise SystemExit(f"resolved artifact hash mismatch for {manifest}: expected {expected}, got {actual}")

print(f"artifact cache: side={side} hits={stats['hits']} downloads={stats['downloads']} uncached={stats['uncached']}")
PY
}

stage_side() {
  local side="$1" target="$2"
  copy_content "$target"
  if [ "$side" = server ] && [ -d "$ROOT/server-config/config-overrides" ]; then
    mkdir -p "$target/config"
    cp -a "$ROOT/server-config/config-overrides/." "$target/config/"
  fi
  resolve_artifacts "$target" "$side"
}

# Native ParCool and stock VS must resolve on BOTH sides, without Epic ParCool.
# Better Compat Fixes owns the VS Mixin cancellation, never a third-party JAR edit.
verify_upstream_interfaces() {
  python3 -B - "$ROOT" "$1" "$2" <<'PY'
import hashlib, json, pathlib, sys, tomllib, zipfile
root, client, server = map(pathlib.Path, sys.argv[1:])
def require(condition, reason):
    if not condition:
        raise SystemExit('original interface mods contract: ' + reason)
rows = (
    ('parcool.pw.toml', 'ParCool-1.20.1-4.0.2.0.jar',
     '41c6c1942042076368661fdae8aa6a64641563f5',
     'b7bea183d472a36d8a99a55574240a0179f168fb01eb0cf4cb75b28078ecb5cd', 482378, 9415747),
    ('valkyrien-skies.pw.toml', 'valkyrienskies-120-2.4.11.jar',
     'bd3478fcd43d4168950dfa7e77188d7bb12fd43e',
     'f99f24de62015451a047f90484cf9d25970cac350105b581c22b2d5247ebfd53', 258371, 7906689),
)
require(not list((root / 'mods').glob('*-bc-interface.*.jar')), 'derived upstream JAR remains in source mods')
require(not list((server / 'mods').glob('*-bc-interface.*.jar')), 'derived upstream JAR remains on server')
require(not (root / 'mods/epic-parcool.pw.toml').exists(), 'obsolete Epic ParCool descriptor')
for folder in (root / 'mods', server / 'mods'):
    for jar in folder.glob('*.jar'):
        with zipfile.ZipFile(jar) as binary:
            require('mixins.epicparcool.json' not in binary.namelist(), f'Epic ParCool in {folder}: {jar.name}')
provider = root / 'mods/better-compat-fixes-0.1.9.jar'
require(provider.is_file(), 'source-owned compatibility provider missing')
with zipfile.ZipFile(provider) as archive:
    service = 'META-INF/services/com.bawnorton.mixinsquared.api.MixinCanceller'
    require(service in archive.namelist(), 'provider lacks upstream Mixin canceller service')
    require(b'UpstreamMixinCanceller' in archive.read(service), 'provider lacks registered canceller')
    require(any('mixinsquared-forge' in name and name.endswith('.jar') for name in archive.namelist()),
            'provider lacks the MixinSquared Forge JarJar dependency')
with zipfile.ZipFile(client) as archive:
    manifest = json.loads(archive.read('manifest.json'))
    lock = json.loads(archive.read('better-content-artifacts.json'))
    require(not any(entry.get('projectID') == 1259252 for entry in manifest['files']), 'Epic ParCool in manifest')
    require(not any(entry.get('project_id') == 1259252 for entry in lock['artifacts']), 'Epic ParCool in lock')
    for descriptor, name, sha1, sha256, project, file in rows:
        original = tomllib.loads((root / 'mods' / descriptor).read_text())
        require(original['side'] == 'both' and original['filename'] == name, f'not both sides: {name}')
        require(original['download']['hash-format'] == 'sha1' and original['download']['hash'] == sha1,
                f'changed upstream pin: {name}')
        require(original['update']['curseforge'] == {'file-id': file, 'project-id': project},
                f'changed upstream file: {name}')
        upstream = server / 'mods' / name
        require(upstream.is_file() and hashlib.sha256(upstream.read_bytes()).hexdigest() == sha256,
                f'server does not contain the original upstream JAR: {name}')
        require(sum((entry.get('projectID'), entry.get('fileID')) == (project, file)
                    for entry in manifest['files']) == 1, f'client manifest lost upstream file: {name}')
        require(sum(entry.get('path') == 'mods/' + name and entry.get('hash') == sha1
                    for entry in lock['artifacts']) == 1, f'client lock lost upstream digest: {name}')
        require(not any(pathlib.PurePosixPath(item.filename).name == name or
                        (item.filename.endswith('.jar') and '-bc-interface.' in item.filename)
                        for item in archive.infolist()), 'client must resolve original JARs without bundled derivatives')
PY
}

install_server() {
  local server="$1" accept_eula="$2" profile="$3" port="${4:-25565}" properties
  local installer="${BC_PACKAGE_FORGE_INSTALLER:-$HOME/.cache/bc/forge/forge-$FORGE_COORD-installer.jar}"
  if [ ! -f "$installer" ]; then
    mkdir -p "$(dirname "$installer")"
    curl --fail --location --retry 3 --output "$installer.part" \
      "https://maven.minecraftforge.net/net/minecraftforge/forge/$FORGE_COORD/forge-$FORGE_COORD-installer.jar"
    mv -- "$installer.part" "$installer"
  fi
  case "$profile" in
    production) properties="$ROOT/server-config/production.properties" ;;
    *) fail "unknown server profile: $profile" ;;
  esac
  local server_cache="${BC_PACKAGE_SERVER_CACHE:-$HOME/.cache/bc/smoke/server}"
  if [ -f "$server_cache/libraries/net/minecraftforge/forge/$FORGE_COORD/unix_args.txt" ]; then
    cp -al "$server_cache/libraries" "$server/"
  else
    cp "$installer" "$server/"
    (cd "$server" && java -jar "$(basename "$installer")" --installServer)
  fi
  printf 'eula=%s\n' "$accept_eula" > "$server/eula.txt"
  cp "$properties" "$server/server.properties"
  sed -i -E "s/^server-port=.*/server-port=$port/" "$server/server.properties"
  if [ "$profile" = production ]; then
    cp "$ROOT/user_jvm_args.txt" "$server/user_jvm_args.txt"
  else
    printf '%s\n' '-Xms2G' '-Xmx8G' '-XX:+UseG1GC' '-Dfile.encoding=UTF-8' > "$server/user_jvm_args.txt"
  fi
  [ -f "$server/mods/better-world-management-0.1.0.jar" ] || fail 'missing staged Better World Management runtime JAR'
  [ -f "$ROOT/world-axioms.py" ] && [ ! -L "$ROOT/world-axioms.py" ] || fail 'missing regular World Axiom projector'
  cp "$ROOT/run.sh" "$ROOT/run-forge.sh" "$ROOT/better-world-management-server.sh" "$ROOT/world-axioms.py" "$server/"
  chmod 0755 "$server/run.sh" "$server/run-forge.sh" "$server/better-world-management-server.sh"
  chmod 0644 "$server/world-axioms.py"
  cmp -s "$ROOT/world-axioms.py" "$server/world-axioms.py" || fail 'World Axiom server projector copy differs'
}

archive_server_tree() {
  local server_dir="$1" tree="$1/server-tree"
  (cd "$tree" && zip -q -r "$server_dir/better-content.zip" better-content-server)
  rm -rf -- "$tree"
}

package_dist() {
  (($# == 0)) || fail 'distribution output is fixed at the repository dist/ directory'
  for command in java packwiz python3 zip curl; do command -v "$command" >/dev/null || fail "$command is required"; done
  reject_test_support
  local out_root="$ROOT/dist"
  local current_version current_build next_build version version_dir_name release_dir client_dir server_dir stage
  current_version="$(awk -F ' *= *' '$1 == "version" { value=$2; gsub(/^"|"$/, "", value); print value; exit }' "$ROOT/pack.toml")"
  current_build="$(printf '%s' "$current_version" | sed -nE 's/^.*[^0-9]([0-9]+)$/\1/p')"
  [ -n "$current_build" ] || fail 'pack version must end in a numeric build number'
  next_build=$((10#$current_build + 1))
  version="$(printf '%s' "$current_version" | sed -E "s/[0-9]+$/$next_build/")"
  version_dir_name="$(printf '%s' "$version" | tr '[:upper:] ' '[:lower:]-' | tr -cd 'a-z0-9._-')"
  # Previous accepted/failed candidates are evidence, not scratch space.
  mkdir -p "$out_root"
  out_root="$(cd "$out_root" && pwd)"
  release_dir="$out_root/$version_dir_name"
  [ ! -e "$release_dir" ] || fail "version directory already exists: $release_dir"
  client_dir="$release_dir/client"
  server_dir="$release_dir/server"
  stage="$server_dir/server-tree/better-content-server"
  local escaped_version
  escaped_version="$(printf '%s' "$version" | sed 's/[&|\\]/\\&/g')"
  mkdir -p "$client_dir" "$stage"
  sed -i -E "0,/^version *=/{s|^version *=.*$|version = \"$escaped_version\"|}" "$ROOT/pack.toml"
  (cd "$ROOT" && packwiz curseforge export -o "$client_dir/better-content.zip" -s client -y)
  # Record exact filenames, URLs and digests while packaging. Standalone sessions
  # materialize this lock instead of importing from or resolving the live checkout.
  python3 - "$ROOT" "$client_dir/better-content.zip" <<'PY'
import json, pathlib, sys, tomllib, zipfile
root, output = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
artifacts = []
with zipfile.ZipFile(output) as archive:
    members = set(archive.namelist())
    manifest = {(row['projectID'], row['fileID']) for row in json.loads(archive.read('manifest.json'))['files']}
for folder in ('mods', 'resourcepacks', 'shaderpacks', 'tacz'):
    for path in sorted((root / folder).glob('*.pw.toml')):
        item = tomllib.loads(path.read_text())
        download = item['download']
        cf = item.get('update', {}).get('curseforge', {})
        if not (cf.get('project-id') and cf.get('file-id') and download.get('mode') == 'metadata:curseforge' and 'url' not in download):
            sys.exit(f'{path}: expected a pinned CurseForge download')
        if item.get('side', 'both') not in ('both', 'client'):
            continue
        if (cf['project-id'], cf['file-id']) not in manifest or f"overrides/{folder}/{item['filename']}" in members:
            sys.exit(f'{path}: expected a client manifest reference, not a bundled override')
        url = f"https://www.curseforge.com/api/v1/mods/{cf['project-id']}/files/{cf['file-id']}/download"
        record = {'path': f"{folder}/{item['filename']}", 'url': url,
                  'hash_format': download['hash-format'], 'hash': download['hash']}
        if cf:
            record.update(project_id=cf['project-id'], file_id=cf['file-id'])
        artifacts.append(record)
with zipfile.ZipFile(output, 'a', compression=zipfile.ZIP_DEFLATED) as archive:
    archive.writestr('better-content-artifacts.json', json.dumps({'schema': 'bc.client_artifacts.v1', 'artifacts': artifacts}, indent=2))
PY
  stage_side server "$stage"
  verify_upstream_interfaces "$client_dir/better-content.zip" "$stage" || fail 'native ParCool / VS compatibility contract failed'
  install_server "$stage" false production 25565
  cat > "$stage/SERVER_README.txt" <<'TXT'
Better Content server distribution

This archive ships the production server profile: authenticated online mode, normal
terrain for new worlds, the standard port on all network interfaces, a 20-player cap,
10-chunk view and simulation distances, command blocks disabled, and 16-block spawn
protection. Edit server.properties after extraction for deployment-specific settings.
No player identity state is preloaded: the archive contains no user cache, operator,
allowlist, ban-list, world, player-data, advancement, statistics, or UUID-mapping files.
Authenticated accounts establish their own profiles when they first join.

The packaged JVM baseline reserves 4 GiB and permits up to 16 GiB. Adjust
user_jvm_args.txt for the host's available memory. Set eula=true only after accepting
Mojang's EULA. This archive is packaging output and carries no validation,
verification, compatibility, or runtime-health claim.
TXT
  archive_server_tree "$server_dir"
  printf 'version: %s\nclient: %s\nserver: %s\n' "$version" "$client_dir/better-content.zip" "$server_dir/better-content.zip"
}

if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
  case "${1:-}" in
    resolve)
      shift
      (($# == 3)) || fail 'usage: package.sh resolve MANIFEST_ROOT TARGET SIDE'
      resolve_artifacts "$2" "$3" "$1"
      ;;
    dist) shift; package_dist "$@" ;;
    *) fail 'usage: package.sh <resolve MANIFEST_ROOT TARGET SIDE|dist>' ;;
  esac
fi
