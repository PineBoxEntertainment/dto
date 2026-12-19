#!/usr/bin/python3
"""Install a tested DTO archive on the upgraded dev Droplet."""

import argparse
import fcntl
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import signal
import subprocess
import sys
import tarfile
import tempfile
import time


ROOT = Path('/opt/dto-dev')
RELEASES = ROOT / 'releases'
CURRENT = ROOT / 'current'
NODE = ROOT / 'runtime/node-v24.23.0-linux-x64/bin/node'
STATE = Path('/var/lib/dto-dev/deployments')
MEDIA = Path('/townsquare-dev/townsquare/public/img')
UNITS = ('townsquare.service', 'townsquare-gamenode.service')
DROP_INS = tuple(Path('/etc/systemd/system', unit + '.d/50-dto-dev-release.conf') for unit in UNITS)
PUBLIC_HOST = 'dev.doomtown.online'
MAX_ARCHIVE_BYTES = 128 * 1024**2
MAX_UNPACKED_BYTES = 512 * 1024**2


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def command(*args, timeout=30):
    result = subprocess.run(args, stdin=subprocess.DEVNULL, capture_output=True, timeout=timeout, text=True)
    if result.returncode:
        raise RuntimeError(f'{Path(args[0]).name} failed ({result.returncode}): {result.stderr.strip()[-450:]}')
    return result.stdout.strip()


def verify_host():
    os_release = Path('/etc/os-release').read_text()
    require(os.geteuid() == 0 and os.uname().nodename == 'dev-dto', 'Run as root on dev-dto only')
    require('VERSION_ID="24.04"' in os_release, 'Dev deployment requires Ubuntu 24.04')
    require(os.uname().machine == 'x86_64', 'The release archive targets Linux x86_64')
    require(command(NODE, '--version') == 'v24.23.0', 'The pinned Dev Node 24 runtime is missing')
    mongo_version = command('/usr/bin/mongosh', '--norc', '--quiet', '--host', '127.0.0.1', '--eval',
                            'print(db.version() + " " + db.adminCommand({getParameter: 1, '
                            'featureCompatibilityVersion: 1}).featureCompatibilityVersion.version)')
    require(re.fullmatch(r'8\.0\.\d+ 8\.0', mongo_version), 'Dev deployment requires MongoDB 8.0 with FCV 8.0')
    require(command('systemctl', 'is-active', *UNITS, 'mongod.service', 'nginx.service').splitlines()
            == ['active'] * 4, 'The existing DTO, nginx and MongoDB services must be active')
    require(shutil.disk_usage(ROOT).free > MAX_UNPACKED_BYTES * 2, 'Insufficient space for staging and rollback')


def live_workers():
    pids = [command('systemctl', 'show', '-p', 'MainPID', '--value', unit) for unit in UNITS]
    require(all(int(pid) > 0 and Path('/proc', pid, 'exe').resolve() == NODE for pid in pids),
            'Both active DTO services must use the pinned Node runtime')
    directories = {Path('/proc', pid, 'cwd').resolve() for pid in pids}
    require(len(directories) == 1, 'The active DTO services are using different releases')
    previous = directories.pop()
    require(previous.parent == RELEASES and re.fullmatch(r'[0-9a-f]{40}(?:-[0-9a-f]{12})?', previous.name),
            'The active DTO release is outside the managed release directory')
    return previous, pids


def receive(archive, stream):
    header = re.fullmatch(rb'([0-9a-f]{40}) ([0-9a-f]{64})\n', stream.readline(110))
    require(header, 'Expected a commit SHA and archive SHA-256 followed by the release archive')
    commit, expected = (value.decode('ascii') for value in header.groups())
    digest = hashlib.sha256()
    size = 0
    with archive.open('xb') as output:
        while chunk := stream.read(1024**2):
            size += len(chunk)
            require(size <= MAX_ARCHIVE_BYTES, 'Release archive exceeds the download size limit')
            digest.update(chunk)
            output.write(chunk)
    require(digest.hexdigest() == expected, 'Release archive checksum mismatch')
    return {'commit': commit, 'archiveSHA256': expected}


def extract(archive, target, metadata):
    roots = {'config', 'dist', 'dtdb-data', 'ecosystem.config.cjs', 'index.ts', 'node_modules',
             'package-lock.json', 'package.json', 'public', 'server', 'source-commit', 'version.json', 'version.ts'}
    with tarfile.open(archive, 'r:gz') as package:
        total = 0
        for item in package:
            relative = PurePosixPath(item.name)
            require(not relative.is_absolute() and '..' not in relative.parts, 'Unsafe release path')
            require(not relative.parts or relative.parts[0] in roots, 'Unexpected release archive root')
            require(item.isfile() or item.isdir() or (item.issym() and relative.parts[:1] == ('node_modules',)),
                    'Unsupported file type in release archive')
            total += item.size
            require(total <= MAX_UNPACKED_BYTES, 'Release archive exceeds the extraction size limit')
            package.extract(item, target, filter='data')
    require((target / 'source-commit').read_text().strip() == metadata['commit'], 'Release commit mismatch')
    require(sorted(path.name for path in (target / 'config').iterdir()) == ['default.json5'],
            'The archive should contain only the default configuration')
    versions = [json.loads((target / name).read_text()) for name in
                ('version.json', 'dist/version.json', 'public/server-version.json')]
    require(versions[0] == versions[1] == versions[2], 'Client and server versions do not match')
    for name in ('dist/index.js', 'dist/server/gamenode/index.js', 'public/index.html', 'node_modules/mongodb/package.json'):
        require((target / name).is_file(), f'Missing release file {name}')
    for name in ('dist/index.js', 'dist/server/gamenode/index.js'):
        command(NODE, '--check', target / name)
    command(NODE, '-e', 'require(process.argv[1]);require(process.argv[2]);',
            target / 'node_modules/bcrypt', target / 'node_modules/zeromq')


def preserve_media(release):
    avatars = release / 'public/img/avatar'
    require((MEDIA / 'avatar').is_dir() and (MEDIA / 'cards').is_dir(), 'Missing dev media directories')
    if avatars.is_dir():
        shutil.rmtree(avatars)
    avatars.symlink_to(MEDIA / 'avatar', target_is_directory=True)
    for source in (MEDIA / 'cards').rglob('*'):
        if source.is_file() and not source.is_symlink():
            destination = release / 'public/img/cards' / source.relative_to(MEDIA / 'cards')
            if not destination.exists():
                destination.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(source, destination)


def atomic_write(path, data, mode):
    fd, temporary = tempfile.mkstemp(prefix='.' + path.name + '-', dir=path.parent)
    try:
        with os.fdopen(fd, 'wb') as stream:
            os.fchmod(stream.fileno(), mode)
            stream.write(data)
        os.replace(temporary, path)
    finally:
        Path(temporary).unlink(missing_ok=True)


def point_current(release):
    # The parent directory is writable only by root and deployment holds a host lock.
    temporary = ROOT / '.current-new'
    require(not temporary.exists() or temporary.is_symlink(), 'Unexpected release pointer staging file')
    temporary.unlink(missing_ok=True)
    temporary.symlink_to(release, target_is_directory=True)
    temporary.replace(CURRENT)


def request(route, port=443):
    return command('curl', '--noproxy', '*', '--silent', '--show-error', '--fail', '--max-time', '6',
                   '--resolve', f'{PUBLIC_HOST}:{port}:127.0.0.1', f'https://{PUBLIC_HOST}:{port}{route}', timeout=8)


def verify_release(target, metadata):
    expected_version = json.loads((target / 'version.json').read_text())
    for attempt in range(12):
        try:
            installed, pids = live_workers()
            require(installed == target, 'Systemd has not started the candidate release')
            require(json.loads(request('/dto-deployment.json')) == metadata, 'The public deployment marker did not change')
            require(json.loads(request('/server-version.json')) == expected_version, 'Public client release does not match')
            require(json.loads(request('/api/cards'))['cards'], 'The cards API returned no data')
            for route in ('/socket.io/', '/node1/socket.io/'):
                require(request(route + '?EIO=4&transport=polling').startswith('0{'), f'{route} did not accept a connection')
            require(request('/socket.io/?EIO=4&transport=polling', port=5000).startswith('0{'),
                    'The direct game worker TLS endpoint did not accept a connection')
            sockets = command('ss', '-H', '-tnp', '( sport = :6000 or dport = :6000 )')
            require(all(f'pid={pid},' in sockets for pid in pids), 'The game worker is not connected to the lobby')
            return
        except (RuntimeError, ValueError, KeyError, subprocess.TimeoutExpired):
            if attempt == 11:
                raise
            time.sleep(2)


def activate(target, metadata, previous):
    has_pointer = CURRENT.is_symlink()
    require(CURRENT.resolve(strict=True) == previous if has_pointer else not CURRENT.exists(),
            'The current pointer does not match the live release')
    original = {path: (path.read_bytes(), path.stat().st_mode & 0o777) for path in DROP_INS}
    updated = {}
    for path, (data, _) in original.items():
        require(path.resolve() == path and path.stat().st_uid == os.geteuid(), 'Invalid systemd drop-in')
        direct = f'WorkingDirectory={previous}\n'.encode() in data
        require(direct or has_pointer and f'WorkingDirectory={CURRENT}\n'.encode() in data,
                'Unexpected working directory in systemd drop-in')
        if direct:
            updated[path] = data.replace(str(previous).encode(), str(CURRENT).encode())

    if updated:
        try:
            if not has_pointer:
                point_current(previous)
            for path, data in updated.items():
                atomic_write(path, data, original[path][1])
            command('systemctl', 'daemon-reload')
        except BaseException:
            for path, (data, mode) in original.items():
                atomic_write(path, data, mode)
            if not has_pointer:
                CURRENT.unlink(missing_ok=True)
            command('systemctl', 'daemon-reload')
            raise

    backup = STATE / f'{target.name}-{time.time_ns()}.archive.gz'
    try:
        command('systemctl', 'stop', *UNITS, timeout=120)
        command('mongodump', '--host', '127.0.0.1', '--port', '27017', '--gzip', '--archive=' + str(backup), timeout=120)
        command('gzip', '-t', backup)
        point_current(target)
        command('systemctl', 'start', *UNITS, timeout=120)
        verify_release(target, metadata)
    except BaseException:
        try:
            command('systemctl', 'stop', *UNITS, timeout=120)
        finally:
            point_current(previous)
            command('systemctl', 'start', *UNITS, timeout=120)
        print(f'Restored previous dev release {previous.name}', file=sys.stderr, flush=True)
        raise
    print(json.dumps({**metadata, 'backup': str(backup), 'previous': previous.name}), flush=True)


def interrupt(signum, _frame):
    raise InterruptedError(f'Deployment interrupted by signal {signum}')


def main(check_only):
    os.umask(0o077)
    verify_host()
    for sig in (signal.SIGTERM, signal.SIGHUP, signal.SIGINT):
        signal.signal(sig, interrupt)
    with open('/run/lock/dto-dev-cutover.lock', 'a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        previous, _ = live_workers()
        with tempfile.TemporaryDirectory(prefix='.incoming-', dir=RELEASES) as directory:
            incoming = Path(directory)
            archive = incoming / 'dto-dev.tar.gz'
            metadata = receive(archive, sys.stdin.buffer)
            release = incoming / 'release'
            release.mkdir()
            extract(archive, release, metadata)
            if check_only:
                print(json.dumps({**metadata, 'verified': True, 'activeRelease': previous.name}))
                return
            STATE.mkdir(parents=True, exist_ok=True)
            target = RELEASES / f"{metadata['commit']}-{metadata['archiveSHA256'][:12]}"
            marker = Path('public/dto-deployment.json')
            if not target.exists():
                preserve_media(release)
                (release / marker).write_text(json.dumps(metadata) + '\n')
                release.rename(target)
            else:
                require(json.loads((target / marker).read_text()) == metadata, 'Release directory checksum conflict')
            if target == previous:
                verify_release(target, metadata)
                print(json.dumps({**metadata, 'alreadyActive': True}))
                return
            activate(target, metadata, previous)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Validate a streamed archive without activating it')
    try:
        main(parser.parse_args().check)
    except (RuntimeError, OSError, ValueError, tarfile.TarError, subprocess.TimeoutExpired) as error:
        print(error, file=sys.stderr)
        sys.exit(1)
