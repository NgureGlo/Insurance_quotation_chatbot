import os
import sys
import unittest
from decimal import Decimal

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "actions"))

import rating  # noqa: E402


class ProfessionTests(unittest.TestCase):
    def test_covered_professions_and_factors(self):
        cases = {
            "Accountants": ("Accountant", Decimal("1.00")),
            "auditor": ("Auditor", Decimal("1.00")),
            "Architects": ("Architect", Decimal("1.35")),
            "Civil Engineer": ("Civil Engineer", Decimal("1.35")),
            "Doctor": ("Doctor", Decimal("1.75")),
            "Veterinary Surgeons": ("Veterinary Surgeon", Decimal("1.75")),
            "Tax & Audit Consultant": ("Auditor", Decimal("1.00")),
        }
        for raw, (name, factor) in cases.items():
            self.assertEqual(
                rating.classify_profession(raw), (name, "covered", factor), raw
            )

    def test_excluded_professions(self):
        for raw in ["Insurance Brokers", "Project Managers", "Contractor",
                    "Directors and Officers Liability",
                    "Hospital Administrators"]:
            self.assertEqual(rating.classify_profession(raw)[1], "excluded", raw)

    def test_unknown_profession(self):
        self.assertEqual(rating.classify_profession("Astronaut")[1], "unknown")
        self.assertEqual(rating.classify_profession("  ")[1], "unknown")


class ParsingTests(unittest.TestCase):
    def test_counts(self):
        self.assertEqual(rating.parse_count("none"), 0)
        self.assertEqual(rating.parse_count("No"), 0)
        self.assertEqual(rating.parse_count("5"), 5)
        self.assertEqual(rating.parse_count("five"), 5)
        self.assertEqual(rating.parse_count("3 staff"), 3)
        self.assertEqual(rating.parse_count(7.0), 7)
        for bad in ["-1", "2.5", "abc", "", None, True]:
            self.assertIsNone(rating.parse_count(bad), bad)

    def test_amounts(self):
        self.assertEqual(rating.parse_amount("KES 1,500,000"), Decimal(1500000))
        self.assertEqual(rating.parse_amount("2.5 million"), Decimal(2500000))
        self.assertEqual(rating.parse_amount("5m"), Decimal(5000000))
        self.assertEqual(rating.parse_amount(750000.0), Decimal(750000))
        for bad in ["0", "abc", "", None, "-5"]:
            self.assertIsNone(rating.parse_amount(bad), bad)


class TableTests(unittest.TestCase):
    def test_annual_fee_band_boundaries(self):
        self.assertEqual(rating.annual_fee_rate(Decimal(1000000)), Decimal("0.0105"))
        self.assertEqual(rating.annual_fee_rate(Decimal(1000001)), Decimal("0.0075"))
        self.assertEqual(rating.annual_fee_rate(Decimal(50000000)), Decimal("0.00125"))
        self.assertEqual(rating.annual_fee_rate(Decimal(90000000)), Decimal("0.00125"))

    def test_limit_loading_boundaries(self):
        self.assertEqual(rating.limit_loading(Decimal(500000)), Decimal("1.00"))
        self.assertEqual(rating.limit_loading(Decimal(1000000)), Decimal("1.00"))
        self.assertEqual(rating.limit_loading(Decimal(1000001)), Decimal("1.50"))
        self.assertEqual(rating.limit_loading(Decimal(60000000)), Decimal("3.65"))
        self.assertIsNone(rating.limit_loading(Decimal(60000001)))


class QuoteTests(unittest.TestCase):
    def test_worksheet_inputs(self):
        # Inputs from datasets/Template.xlsx; A (146,400) matches the worksheet.
        quote = rating.calculate_quote(
            "Actuary", 9, 10, 12, 25, Decimal(28000000), Decimal(28000000)
        )
        b = quote["breakdown"]
        self.assertEqual(quote["status"], "Quoted")
        self.assertEqual(b["staff_fee"], "111400.00")
        self.assertEqual(b["annual_fee"], "35000.00")
        self.assertEqual(b["A"], "146400.00")
        self.assertEqual(b["B"], "475800.00")
        self.assertEqual(b["C"], "475800.00")
        self.assertEqual(b["basic_premium"], "1098000.00")
        self.assertEqual(b["levies"], "4941.00")
        self.assertEqual(b["total_premium"], "1102981.00")

    def test_profession_factor_applies_to_b(self):
        quote = rating.calculate_quote(
            "Architect", 1, 0, 0, 0, Decimal(1000000), Decimal(1000000)
        )
        b = quote["breakdown"]
        # A = 3600 + 1,000,000 x 1.05% = 14,100; B = A x 100%; C = B x 135%.
        self.assertEqual(b["A"], "14100.00")
        self.assertEqual(b["B"], "14100.00")
        self.assertEqual(b["C"], "19035.00")

    def test_minimum_excess(self):
        quote = rating.calculate_quote(
            "Accountant", 1, 0, 0, 0, Decimal(500000), Decimal(500000)
        )
        self.assertEqual(quote["conditions"]["excess"], "12000.00")

    def test_excluded_is_declined_without_premium(self):
        quote = rating.calculate_quote(
            "Project Managers", 1, 0, 0, 0, Decimal(1000000), Decimal(1000000)
        )
        self.assertEqual(quote["status"], "Declined")
        self.assertIsNone(quote["breakdown"])

    def test_unknown_profession_and_high_limit_are_referred(self):
        unknown = rating.calculate_quote(
            "Astronaut", 1, 0, 0, 0, Decimal(1000000), Decimal(1000000)
        )
        high = rating.calculate_quote(
            "Accountant", 1, 0, 0, 0, Decimal(100000000), Decimal(100000000)
        )
        self.assertEqual(unknown["status"], "Referred")
        self.assertEqual(high["status"], "Referred")
        self.assertIsNone(high["breakdown"])


if __name__ == "__main__":
    unittest.main()
