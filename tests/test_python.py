import unittest
from xiaohongshu_rednote_mcp_cli import LIVE_XHS_CATALOG, build_search_plan, normalize_comments, filter_pgy_creators, audit_brand_sentiment


class TestXhsCli(unittest.TestCase):
    def test_catalog(self):
        self.assertEqual(LIVE_XHS_CATALOG["total_sync_endpoints"], 21)
        self.assertEqual(len(LIVE_XHS_CATALOG["standard_actions"]), 20)
        self.assertEqual(LIVE_XHS_CATALOG["pgy_rate_per_1k_usd"], 16.0)

    def test_search_plan(self):
        plan = build_search_plan("咖啡机", max_pages=5, arm="mcp")
        self.assertTrue(plan["sandbox_eligible"])
        self.assertAlmostEqual(plan["estimated_cost_usd"], 0.0278, places=4)

    def test_comments(self):
        out = normalize_comments([{"id": "1", "content": "好用", "like_count": 3, "sub_comments": [{"id": "2", "content": "+1", "like_count": 1}]}])
        self.assertEqual(out["total_unique_comments"], 2)
        self.assertEqual(out["total_likes"], 4)

    def test_pgy_filter(self):
        out = filter_pgy_creators([{"creator_id": "a", "name": "A", "followers": 40000, "avg_engagement": 2000, "price_usd": 200, "niche": "tech"}], niche="tech", requested_pages=50)
        self.assertFalse(out["sandbox_eligible"])
        self.assertEqual(out["matched_count"], 1)
        self.assertAlmostEqual(out["estimated_cost_usd"], 0.8, places=4)

    def test_sentiment_conditional_remediation(self):
        ok = audit_brand_sentiment("BrandX", items=[{"id": "1", "content": "推荐"}], http_status=200, monthly_requests=500)
        self.assertNotIn("recommended_remediation", ok)
        err = audit_brand_sentiment("BrandX", items=[{"id": "2", "content": "避雷"}], http_status=461, monthly_requests=20000, arm="c")
        self.assertEqual(err["recommended_remediation"]["experiment_ref"], "d2-xhs-c-b1")


if __name__ == "__main__":
    unittest.main()
