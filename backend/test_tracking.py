"""Isolated tests. Integration mode starts a temporary local PostgreSQL cluster."""
import os
import secrets
import socket
import subprocess
import sys
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path
from types import SimpleNamespace as Row
from unittest.mock import AsyncMock, patch


def isolated():
    with tempfile.TemporaryDirectory() as folder, socket.socket() as sock:
        sock.bind(("127.0.0.1",0))
        port = str(sock.getsockname()[1])
        sock.close()
        password = secrets.token_hex(24)
        env = dict(os.environ, DB_HOST="127.0.0.1", DB_PORT=port, DB_USER="tester",
                   DB_NAME="postgres", DB_PASSWORD=password, GOOGLE_API_KEY="fake",
                   SECRET_KEY=secrets.token_hex(32), USE_CELERY="false", SMTP_HOST="",
                   INTEGRATION_CLUSTER="yes", DB_ECHO="false")
        pwd = Path(folder, "pass")
        pwd.write_text(password)
        db = str(Path(folder,"data"))
        def run(*args):
            subprocess.run(args, env=env, check=True)
        run("initdb","-D",db,"-U","tester","-A","scram-sha-256","--pwfile="+str(pwd),"-E","UTF8","--locale=C")
        run("pg_ctl","-D",db,"-l",str(Path(folder,"log")),"-o","-h 127.0.0.1 -p "+port,"-w","start")
        try:
            run(sys.executable,"-B","-m","alembic","upgrade","head")
            run(sys.executable,"-B","-m","unittest","test_tracking","test_places","-v")
        finally:
            run("pg_ctl","-D",db,"-m","fast","-w","stop")


if __name__ == "__main__" and "--integration" in sys.argv:
    isolated()
    sys.exit()

from app.services.report_service import summarize
from app.algorithms.geo_grid import generate_grid_points
from app.api.keyword import cluster
from app.algorithms.linear_regression import forecast
from app.services.google_places import GooglePlacesService


class Metrics(unittest.TestCase):
    def test_locations_are_not_days(self):
        rows = [Row(rank_date=date.today(), scan_id=scan, keyword_id=1, rank=r,
                    visibility_score=0 if r is None else 1) for scan,r in [(1,7),(2,1),(2,None),(2,3)]]
        data = summarize(rows)
        self.assertEqual(data["average_rank"],2)
        self.assertEqual(data["samples"],3)
        self.assertEqual(data["coverage"],0.6667)
        self.assertEqual(data["prediction"]["forecast"],[])

    def test_gaps(self):
        history = {date.today()+timedelta(days=d):10+d for d in [0,1,4,5]}
        result = forecast(history)
        self.assertEqual(result["forecast"][0],16)
        self.assertEqual(result["evaluation"]["mae"],0)

    def test_grid_and_clusters(self):
        self.assertEqual(len(generate_grid_points(27,85)),81)
        self.assertEqual(cluster(["local seo","seo agency","plumbing"]),[["local seo","seo agency"],["plumbing"]])


@unittest.skipUnless(os.getenv("INTEGRATION_CLUSTER") == "yes","use --integration")
class Tracking(unittest.TestCase):
    def test_end_to_end(self):
        from fastapi.testclient import TestClient
        from app.main import app, settings
        details = {"name":"Example","geometry":{"location":{"lat":27,"lng":85}},"types":["restaurant"]}
        with TestClient(app) as client, patch.object(GooglePlacesService,"get_place_details",AsyncMock(return_value=details)), \
                patch.object(GooglePlacesService,"nearby_search",AsyncMock(return_value=[])) as nearby:
            def call(method, path, status=200, **kwargs):
                response = client.request(method,path,**kwargs)
                self.assertEqual(response.status_code,status,(path,response.text[:240]))
                return response.json()
            def account(email):
                call("POST","/auth/register",json=dict(email=email,password="testing123"))
                auth = call("POST","/auth/login",data=dict(username=email,password="testing123"))
                client.headers["Authorization"]="Bearer "+auth["access_token"]
            account("one@example.com")
            call("GET","/ready")
            with patch.object(settings, "SMTP_HOST", "fake"), patch.object(settings, "SMTP_USER", "fake"), patch("app.api.auth.send") as sender:
                call("POST","/auth/verification")
                code = sender.call_args.args[2].split()[-1]
                self.assertTrue(call("POST","/auth/verify",json={"code":code})["verified"])
                call("POST","/auth/verify",400,json={"code":code})
            call("PUT","/auth/me",json=dict(email="one@example.com", full_name="Tester"))
            call("PUT","/settings",json=dict(radius=1,step=1))
            self.assertEqual(call("GET","/settings")["radius"],1)
            # Simulate the nested category shape previously stored for SerpApi profiles.
            details["types"] = [["Technical school", "Education center"]]
            saved = call("POST","/businesses/",json=dict(place_id="abc"))
            self.assertEqual(saved["categories"], ["Technical school", "Education center"])
            self.assertEqual(call("GET","/businesses/")[0]["categories"],saved["categories"])
            details["types"] = ["restaurant"]
            call("POST","/businesses/",409,json=dict(place_id="abc"))
            call("POST","/keywords/?business_id=1",json=dict(text="Pizza"))
            call("POST","/keywords/?business_id=1",409,json=dict(text=" pizza "))
            self.assertEqual(call("GET","/keywords/clusters?business_id=1")["clusters"],[["Pizza"]])
            call("PUT","/businesses/1",json=dict(name="Changed",website="https://example.com",grid={"radius":1,"step":1}))
            call("PUT","/keywords/1",json=dict(text="Pizza",monthly_volume=73))
            for i in range(2):
                call("POST","/rankings/scan/1",202)
                self.assertEqual(call("GET",f"/rankings/status/{i+1}")["status"],"completed")
            self.assertEqual(len(call("GET","/rankings/business/1")),10)
            nearby.return_value=[dict(place_id="abc")]
            call("POST","/rankings/scan/1",202)
            self.assertEqual(call("GET","/rankings/business/1")[0]["search_volume"],73)
            self.assertEqual(call("GET","/competitors/1/visibility")[0]["keywords"][0]["target"]["coverage"],1)
            result = call("POST","/reports/",json=dict(business_id=1))["data"]
            self.assertEqual((result["samples"],result["average_rank"]),(5,1))
            self.assertEqual(call("GET","/predictions/business/1/keyword/1")["forecast"],[])
            nearby.return_value=[dict(details,place_id="xyz",rating=4)]
            self.assertEqual(len(call("POST","/competitors/1/save?k=1")),1)
            call("GET","/dashboard/activities?business_id=1")
            nearby.side_effect=RuntimeError("quota")
            call("POST","/rankings/scan/1",202)
            self.assertEqual(call("GET","/rankings/status/4")["status"],"failed")
            with patch("app.api.business.GooglePlacesService") as provider:
                maps = provider.return_value.__aenter__.return_value
                maps.serp = True
                maps.search_places = AsyncMock(return_value=[dict(details, place_id="cached")])
                self.assertEqual(call("GET","/businesses/search?query=example")[0]["place_id"],"cached")
            with patch.object(GooglePlacesService, "get_place_details", side_effect=AssertionError("unexpected lookup")):
                cached = call("POST","/businesses/",json=dict(place_id="cached"))
                call("DELETE",f"/businesses/{cached['id']}")
            call("POST","/auth/logout")
            call("GET","/auth/me",401)
            account("two@example.com")
            call("GET","/predictions/business/1/keyword/1",404)
            call("DELETE","/keywords/1",404)
            call("DELETE","/reports/1",404)
            call("GET","/rankings/status/1",404)
            second_id = call("POST","/businesses/",json=dict(place_id="abc"))["id"]
            call("POST",f"/keywords/bulk?business_id={second_id}",json=[dict(text="A"),dict(text="B")])
            added = call("GET", f"/keywords/business/{second_id}")
            self.assertEqual(len(added),2)
            call("DELETE",f"/keywords/{added[0]['id']}")
            self.assertEqual(len(call("GET",f"/keywords/business/{second_id}")),1)
            call("PUT","/auth/change-password",json=dict(current_password="testing123",new_password="testagain123"))
            call("GET","/auth/me",401)
            auth = call("POST","/auth/login",data=dict(username="two@example.com",password="testagain123"))
            client.headers["Authorization"]="Bearer "+auth["access_token"]
            call("DELETE","/auth/me",json={"password":"testagain123"})
            call("GET","/auth/me",401)


if __name__ == "__main__":
    unittest.main()
