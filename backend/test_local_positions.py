from types import SimpleNamespace
from unittest import TestCase
from app.services.local_positions import local_positions


class LocalPositionsTest(TestCase):
    def test_preserves_rank_and_filters_by_distance_and_id(self):
        business = SimpleNamespace(lat=27.67, lng=85.32, place_id="own")

        def place(key, lat=27.68, **extra):
            return dict(name=key, place_id=key, geometry={"location":{"lat":lat,"lng":85.32}}, **extra)

        rows = local_positions(business, [
            place("far", 27.75), place("own"), place("own"), place("other", position=20),
            place("outside", position=21), {"place_id":"missing","name":"Missing"}
        ])
        self.assertEqual([(p["rank"], p["own"]) for p in rows], [(2, True), (20, False)])
        self.assertAlmostEqual(rows[0]["distance"], 1.11)
