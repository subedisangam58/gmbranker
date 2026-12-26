"""Create a local backup, rehearse migration in an isolated cluster, then upgrade on explicit request."""
import os
import secrets
import socket
import subprocess
import sys
import tempfile
from datetime import datetime
from pathlib import Path

from app.core.config import settings


def run(*args, env):
    if args[0]=="pg_ctl":
        subprocess.run(args,env=env,check=True)
        return ""
    result = subprocess.run(args, env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if result.returncode:
        # No database records, credentials or SQL parameters in CLI output.
        raise RuntimeError(f"{Path(args[0]).name} {args[1]} failed (status {result.returncode})")
    return result.stdout.decode("utf8",errors="replace").strip()


def sql(env, query):
    return run("psql","-XAt","-v","ON_ERROR_STOP=1","-c",query,env=env)


def counts(env):
    return sql(env,"SELECT "+",".join(f"(SELECT count(*) FROM {name})" for name in
                                        ("users","businesses","keywords","rankings","reports")))


def upgrade(env, before):
    run(sys.executable,"-B","-m","alembic","upgrade","20261226tracking",env=env)
    if sql(env,"SELECT version_num FROM alembic_version") != "20261226tracking" or counts(env)!=before:
        raise RuntimeError("Review schema or row counts before continuing")
    print("Archived keyword copies",sql(env,"SELECT count(*) FROM keywords WHERE archived"))
    print("Verified row counts for users, businesses, keywords, rankings and reports")


def rehearse(backup, before):
    with tempfile.TemporaryDirectory() as folder, socket.socket() as sock:
        sock.bind(("127.0.0.1",0))
        port = str(sock.getsockname()[1])
        sock.close()
        password = secrets.token_hex(24)
        env = dict(os.environ, DB_HOST="127.0.0.1", DB_PORT=port, DB_USER="tester",
                   DB_NAME="postgres", DB_PASSWORD=password, PGHOST="127.0.0.1", PGPORT=port,
                   PGUSER="tester", PGPASSWORD=password, PGDATABASE="postgres", DB_ECHO="false")
        pwd = Path(folder,"pass")
        pwd.write_text(password)
        data = str(Path(folder,"data"))
        run("initdb","-D",data,"-U","tester","-A","scram-sha-256","--pwfile="+str(pwd),
            "-E","UTF8","--locale=C",env=env)
        run("pg_ctl","-D",data,"-l",str(Path(folder,"log")),"-o","-h 127.0.0.1 -p "+port,"-w","start",env=env)
        try:
            run("pg_restore","--exit-on-error","--no-owner","--no-acl","-d","postgres",str(backup),env=env)
            if counts(env)!=before:
                raise RuntimeError("Backup verification failed")
            print("Test restore verified",flush=True)
            upgrade(env,before)
        finally:
            run("pg_ctl","-D",data,"-m","fast","-w","stop",env=env)


def main():
    if settings.DB_HOST not in ("127.0.0.1","localhost") or os.getenv("PGSERVICE") or os.getenv("PGHOSTADDR"):
        raise RuntimeError("Expected a local database")
    env = dict(os.environ,PGHOST=settings.DB_HOST,PGPORT=str(settings.DB_PORT),
               PGUSER=settings.DB_USER,PGDATABASE=settings.DB_NAME,PGPASSWORD=settings.DB_PASSWORD)
    if sql(env,"SELECT version_num FROM alembic_version")!="76bd4a55c6d1":
        raise RuntimeError("Unexpected initial revision")
    before = counts(env)
    backups = Path("backups")
    backups.mkdir(exist_ok=True)
    backup = backups / datetime.now().strftime("before-tracking-%Y%m%d-%H%M%S-%f.dump")
    run("pg_dump","--format=custom","--file",str(backup),env=env)
    print("Backup created",backup,flush=True)
    rehearse(backup,before)
    if sys.argv[1:]==["--apply"]:
        if before!=counts(env):
            raise RuntimeError("Records changed during rehearsal. Retry with writes paused")
        print("Updating local database",flush=True)
        upgrade(env,before)


if __name__=="__main__":
    main()
