#!/usr/bin/env python3
"""Writes one Docker Compose project's logs into a file per day, each line timed.

    basmaflow-logs <project> <folder>     e.g. basmaflow /opt/basmaflow/logs

Run by systemd (basmaflow-logs@.service), one per stack. The stacks log
through Docker's journald driver, which labels each line with its compose
project and service, so this follows the journal rather than the containers
and loses nothing when a deploy replaces them. Each line becomes

    2026-12-12 20:15:03  clinic-api    <what the app printed>

in <folder>/2026-12-12.log, by the Beirut date and time. Days older than a
week are gzipped (read them with zless or zgrep) and older than 90 days
deleted. The last line written is remembered in <folder>/.cursor, so a
restart carries on where it stopped.
"""
import gzip
import json
import os
import re
import shutil
import subprocess
import sys
from datetime import date, datetime
from zoneinfo import ZoneInfo

ZONE = ZoneInfo('Asia/Beirut')
GZIP_AFTER_DAYS = 7
KEEP_DAYS = 90
COLOURS = re.compile(r'\x1b\[[0-9;?]*[A-Za-z]')
DAY_FILE = re.compile(r'(\d{4}-\d{2}-\d{2})\.log(\.gz)?')


def message(value):
    # journalctl gives a message holding control bytes (colours) as a list of byte values
    if isinstance(value, list):
        value = bytes(value).decode('utf-8', 'replace')
    return COLOURS.sub('', value or '').rstrip('\r\n')


def tidy(folder, today):
    for name in os.listdir(folder):
        found = DAY_FILE.fullmatch(name)
        if not found:
            continue
        age = (today - date.fromisoformat(found[1])).days
        path = os.path.join(folder, name)
        if age > KEEP_DAYS:
            os.remove(path)
        elif age > GZIP_AFTER_DAYS and not found[2]:
            with open(path, 'rb') as src, gzip.open(path + '.gz', 'wb') as dst:
                shutil.copyfileobj(src, dst)
            os.remove(path)


def main(project, folder):
    os.makedirs(folder, exist_ok=True)
    cursor_file = os.path.join(folder, '.cursor')
    command = ['journalctl', '--follow', '--all', '--output=json', '--no-pager',
               f'COM_DOCKER_COMPOSE_PROJECT={project}']
    if os.path.exists(cursor_file):
        with open(cursor_file) as f:
            command.append('--after-cursor=' + f.read().strip())
    else:
        command.append('--lines=all')

    journal = subprocess.Popen(command, stdout=subprocess.PIPE, encoding='utf-8')
    day, out, partial = None, None, {}
    for line in journal.stdout:
        entry = json.loads(line)
        when = datetime.fromtimestamp(int(entry['__REALTIME_TIMESTAMP']) / 1e6, ZONE)
        container = entry.get('CONTAINER_ID', '')
        text = partial.pop(container, '') + message(entry.get('MESSAGE'))
        if entry.get('CONTAINER_PARTIAL_MESSAGE') == 'true':  # Docker split a long line
            partial[container] = text
            continue
        if when.date() != day:
            if out:
                out.close()
            day = when.date()
            out = open(os.path.join(folder, f'{day}.log'), 'a', encoding='utf-8')
            tidy(folder, day)
        service = entry.get('COM_DOCKER_COMPOSE_SERVICE', '?')
        out.write(f'{when:%Y-%m-%d %H:%M:%S}  {service:<12}  {text}\n')
        out.flush()
        with open(cursor_file + '.new', 'w') as f:
            f.write(entry['__CURSOR'])
        os.replace(cursor_file + '.new', cursor_file)
    sys.exit(journal.wait() or 1)  # journalctl --follow never ends on its own; systemd restarts us


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit('usage: basmaflow-logs <compose project> <folder>')
    main(sys.argv[1], sys.argv[2])
