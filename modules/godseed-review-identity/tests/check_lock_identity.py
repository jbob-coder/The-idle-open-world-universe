"""Disposable local SQLite characterization; not Android or integrated bypass."""
import os
import pathlib
import sqlite3
import tempfile

with tempfile.TemporaryDirectory(prefix='gs-root-replacement-') as d:
    p = pathlib.Path(d)
    root = p / 'files'
    root.mkdir()
    lock = root / 'godseed-host-lock.db'
    a = sqlite3.connect(lock, isolation_level=None, timeout=0)
    b = None
    try:
        a.execute('CREATE TABLE gate (n INTEGER)')
        a.execute('BEGIN IMMEDIATE')
        orig = os.stat(lock)
        oldpath = a.execute('PRAGMA database_list').fetchone()[2]
        rival = sqlite3.connect(lock, isolation_level=None, timeout=0)
        try:
            rival.execute('BEGIN IMMEDIATE')
            raise AssertionError('same inode rival unexpectedly admitted')
        except sqlite3.OperationalError as error:
            assert 'locked' in str(error)
            print('PASS same root rival denied')
        finally:
            rival.close()
        root.rename(p / 'old-files')
        root.mkdir()
        b = sqlite3.connect(lock, isolation_level=None, timeout=0)
        b.execute('CREATE TABLE gate(n INTEGER)')
        b.execute('BEGIN IMMEDIATE')
        new = os.stat(lock)
        assert (orig.st_dev, orig.st_ino) != (new.st_dev, new.st_ino)
        assert oldpath == b.execute('PRAGMA database_list').fetchone()[2] == str(lock)
        assert a.in_transaction and b.in_transaction
        print('PASS same pathname and PRAGMA, distinct inode and simultaneous transactions')
        print('SQLite', sqlite3.sqlite_version, 'local disposable fixture; NOT Android or actual app bypass')
    finally:
        for connection in (b, a):
            if connection is not None:
                if connection.in_transaction:
                    connection.rollback()
                connection.close()
