import unittest
from unittest.mock import AsyncMock
from fastapi import HTTPException
import httpx
from app.services.google_places import GooglePlacesService


class PlacesSearch(unittest.IsolatedAsyncioTestCase):
    async def test_business_search(self):
        async with GooglePlacesService() as places:
            places.serp = None
            for status, reason, expected, message in [
                ("REQUEST_DENIED", "Enable billing for project private-project", 503, "billing"),
                ("REQUEST_DENIED", "invalid key", 503, "API key"),
                ("OVER_QUERY_LIMIT", "", 503, "quota"),
                ("UNKNOWN_ERROR", "", 502, "unavailable")
            ]:
                places.client.get = AsyncMock(return_value=httpx.Response(200,json={
                    "status":status, "error_message":reason}))
                with self.assertRaises(HTTPException) as error:
                    await places.search_places("coffee")
                self.assertEqual(error.exception.status_code, expected)
                self.assertIn(message,error.exception.detail)
                self.assertNotIn("private-project",error.exception.detail)
            places.client.get = AsyncMock(side_effect=httpx.ReadTimeout("private-url"))
            with self.assertRaises(HTTPException) as error:
                await places.search_places("coffee")
            self.assertEqual(error.exception.status_code,504)
            for status, results in [("ZERO_RESULTS",[]),("OK",[{"place_id":"abc"}])]:
                places.client.get = AsyncMock(return_value=httpx.Response(200,json={"status":status,"results":results}))
                self.assertEqual(await places.search_places("coffee"), results)

    async def test_serp_maps(self):
        from app.services.serp_maps import SerpMaps
        from app.services.rank_tracker import lookup
        from app.services.competitor_service import compare
        from types import SimpleNamespace
        from datetime import datetime
        item = dict(title="Cafe",place_id="target",gps_coordinates=dict(latitude=27.0,longitude=85.0),
                    rating=4.2,reviews=35,type=["cafe","restaurant"],position=2)
        rival = dict(item,place_id="rival",position=1)
        async with GooglePlacesService() as places:
            places.serp = SerpMaps(places.client,"fake")
            places.client.get = AsyncMock(side_effect=[
                httpx.Response(200,json={"local_results":[rival,item]}),
                httpx.Response(200,json={"place_results":item}),
                httpx.Response(200,json={"local_results":[rival,item]}),
                httpx.Response(429,json={"error":"private"}),
                httpx.Response(200,json={"error":"Google hasn't returned any results for this query."}),
            ])
            results = await places.search_places("cafe")
            self.assertEqual(results[1]["user_ratings_total"],35)
            details = await places.get_place_details("target")
            self.assertEqual(details["types"],["cafe","restaurant"])
            self.assertEqual(details["geometry"]["location"]["lat"],27)
            self.assertEqual(places.client.get.call_args.kwargs["params"]["place_id"],"target")
            business = SimpleNamespace(id=1,place_id="target",rating=4,total_reviews=30,
                                       categories=["cafe"],lat=27,lng=85)
            scan = SimpleNamespace(id=1,created_at=datetime.now())
            rows, rank = await lookup(places,business,scan,[1,"coffee"],dict(lat=27,lng=85))
            self.assertEqual(rank.rank,2)
            self.assertEqual(places.client.get.call_args.kwargs["params"]["ll"],"@27,85,10000m")
            self.assertEqual(compare(business,rows,5000,1)[0]["id"],"rival")
            with self.assertRaises(HTTPException) as exc:
                await places.search_places("cafe")
            self.assertEqual(exc.exception.status_code,429)
            self.assertNotIn("private",exc.exception.detail)
            self.assertEqual(await places.search_places("missing"),[])
