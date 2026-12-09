"""Professional Indemnity rating, based on the Munich Re rating guide
(datasets/rating_guide) and the Fekan quotation worksheet.

Premium structure:
    A = staff fees + (annual fees x annual fee rate)
    B = A x increased limit of indemnity loading
    C = B x profession category factor
    Basic premium = A + B + C
    Total premium = basic premium + levies + stamp duty

Assumptions the guide leaves open (each is a named constant below so an
underwriter can change it in one place):
    * The guide gives a range per annual-fee band (e.g. 1.50% - 1.05%); the
      lower end is used, as in the worksheets.
    * The guide lists loadings at fixed limits; a limit between two listed
      limits takes the loading of the next higher limit.
    * Limits above the highest listed limit are referred to an underwriter.
"""

import re
from decimal import Decimal, ROUND_HALF_UP

CURRENCY = "KSh"

STAFF_RATES = {
    "partners_principal": Decimal("3600"),
    "qualified_assistants": Decimal("3000"),
    "unqualified_assistants": Decimal("2000"),
    "other_staff": Decimal("1000"),
}

# (upper bound of annual fees inclusive, rate); the last band is open-ended.
ANNUAL_FEE_BANDS = [
    (Decimal("1000000"), Decimal("0.0105")),
    (Decimal("2000000"), Decimal("0.0075")),
    (Decimal("5000000"), Decimal("0.0045")),
    (Decimal("10000000"), Decimal("0.0035")),
    (Decimal("20000000"), Decimal("0.00225")),
    (Decimal("50000000"), Decimal("0.00125")),
]
ANNUAL_FEE_TOP_RATE = Decimal("0.00125")

# (limit of indemnity, loading applied to A)
LIMIT_LOADINGS = [
    (Decimal("1000000"), Decimal("1.00")),
    (Decimal("2500000"), Decimal("1.50")),
    (Decimal("5000000"), Decimal("1.90")),
    (Decimal("10000000"), Decimal("2.30")),
    (Decimal("20000000"), Decimal("2.75")),
    (Decimal("40000000"), Decimal("3.25")),
    (Decimal("60000000"), Decimal("3.65")),
]
MAX_LIMIT = LIMIT_LOADINGS[-1][0]

LEVIES_RATE = Decimal("0.0045")
STAMP_DUTY = Decimal("40")

EXCESS_RATE = Decimal("0.01")
EXCESS_MINIMUM = Decimal("12000")

PROFESSION_FACTORS = {
    Decimal("1.00"): [
        "Auditor", "Accountant", "Tax Advisor", "Actuary", "Attorney",
        "Advocate", "Notary", "Optician", "Chemist", "Estate Agent",
        "Valuer", "Property Consultant",
    ],
    Decimal("1.35"): [
        "Architect", "Civil Engineer", "Construction Engineer",
        "Quantity Surveyor", "Land Surveyor",
    ],
    Decimal("1.75"): [
        "Doctor", "Physician", "Surgeon", "Dentist",
        "Veterinary Surgeon", "Hospital",
    ],
}

EXCLUDED_PROFESSIONS = [
    "Directors and Officers Liability", "Insurance Broker",
    "Reinsurance Broker", "Investment Advisor", "Computer Bureau",
    "Consultant", "Advertising Agent", "Shipping and Forwarding Custom Agent",
    "Foreign activities of Multi-National Accountants", "Project Manager",
    "Contractor", "Plastic Surgery and Blood Banks",
    "F & O in respect of Hospital Administrators",
    "Medical and Biological Research Facilities",
    "Genetic damage connected with X-ray and other radiation equipment",
]

STATUS_QUOTED = "Quoted"
STATUS_DECLINED = "Declined"
STATUS_REFERRED = "Referred"

_NUMBER_WORDS = {
    "no": 0, "none": 0, "nil": 0, "zero": 0, "nobody": 0, "nothing": 0,
    "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6,
    "seven": 7, "eight": 8, "nine": 9, "ten": 10,
}


def _normalize(text):
    text = str(text).lower().replace("&", " and ")
    text = re.sub(r"[^a-z0-9 ]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def _singular(text):
    words = []
    for word in _normalize(text).split():
        if word.endswith("ies") and len(word) > 4:
            word = word[:-3] + "y"
        elif word.endswith("s") and not word.endswith("ss") and len(word) > 3:
            word = word[:-1]
        words.append(word)
    return " ".join(words)


_ALIASES = {
    "tax advisor": "Tax Advisor",
    "tax adviser": "Tax Advisor",
    "advocate": "Advocate",
    "doctor": "Doctor",
    "medical doctor": "Doctor",
    "vet": "Veterinary Surgeon",
    "veterinarian": "Veterinary Surgeon",
    "veterinary": "Veterinary Surgeon",
    "lawyer": "Attorney",
    "pharmacist": "Chemist",
    "engineer": "Civil Engineer",
    "surveyor": "Quantity Surveyor",
    "insurance broker": "Insurance Broker",
    "reinsurance broker": "Reinsurance Broker",
    "investment adviser": "Investment Advisor",
    "directors and officer liability": "Directors and Officers Liability",
    "director and officer liability": "Directors and Officers Liability",
    "d and o": "Directors and Officers Liability",
    "consultancy": "Consultant",
    "hospital administrator": "F & O in respect of Hospital Administrators",
    "tax and audit consultant": "Auditor",
    "audit and tax consultant": "Auditor",
}


def _build_lookup():
    lookup = {}
    for factor, names in PROFESSION_FACTORS.items():
        for name in names:
            lookup[_singular(name)] = (name, factor)
    excluded = {}
    for name in EXCLUDED_PROFESSIONS:
        excluded[_singular(name)] = name
    return lookup, excluded


_COVERED, _EXCLUDED = _build_lookup()


def classify_profession(raw):
    """Return (canonical_name, kind, factor) where kind is
    'covered', 'excluded' or 'unknown'."""
    if raw is None or not str(raw).strip():
        return None, "unknown", None

    key = _singular(raw)
    key = _ALIASES.get(key, key)
    if key in _ALIASES.values():
        key = _singular(key)

    if key in _EXCLUDED:
        return _EXCLUDED[key], "excluded", None
    if key in _COVERED:
        name, factor = _COVERED[key]
        return name, "covered", factor

    # Fall back to a phrase match such as "Chartered Accountant firm".
    for known, (name, factor) in _COVERED.items():
        if re.search(r"\b" + re.escape(known) + r"\b", key):
            return name, "covered", factor
    for known, name in _EXCLUDED.items():
        if re.search(r"\b" + re.escape(known) + r"\b", key):
            return name, "excluded", None
    return str(raw).strip(), "unknown", None


def parse_count(raw):
    """Parse a head count such as '5', 'five', 'none' or '3 staff'.
    Returns a non-negative int, or None if it cannot be understood."""
    if raw is None:
        return None
    if isinstance(raw, bool):
        return None
    if isinstance(raw, (int, float)):
        value = Decimal(str(raw))
    else:
        if re.search(r"-\s*\d", str(raw)):
            return None
        text = _normalize(raw)
        if text in _NUMBER_WORDS:
            return _NUMBER_WORDS[text]
        match = re.fullmatch(r"(?:about |around |approximately )?(\d+(?:\.\d+)?)"
                             r"(?: [a-z ]+)?", text)
        if not match:
            return None
        value = Decimal(match.group(1))
    if value < 0 or value != value.to_integral_value() or value > 100000:
        return None
    return int(value)


def parse_amount(raw):
    """Parse a money amount such as '5000000', 'KES 5,000,000', '5m' or
    '2.5 million'. Returns a positive Decimal, or None."""
    if raw is None or isinstance(raw, bool):
        return None
    if isinstance(raw, (int, float)):
        value = Decimal(str(raw))
    else:
        if re.search(r"-\s*\d", str(raw)):
            return None
        text = str(raw).lower().replace(",", "").strip()
        match = re.search(r"(\d+(?:\.\d+)?)\s*(million|mil|m|billion|bn|b|"
                          r"thousand|k)?\b", text)
        if not match:
            return None
        value = Decimal(match.group(1))
        multiplier = {
            "million": 10 ** 6, "mil": 10 ** 6, "m": 10 ** 6,
            "billion": 10 ** 9, "bn": 10 ** 9, "b": 10 ** 9,
            "thousand": 10 ** 3, "k": 10 ** 3,
        }.get(match.group(2), 1)
        value *= multiplier
    if value <= 0 or value > Decimal("100000000000"):
        return None
    return value


def money(value):
    return Decimal(value).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def annual_fee_rate(annual_fees):
    for upper, rate in ANNUAL_FEE_BANDS:
        if annual_fees <= upper:
            return rate
    return ANNUAL_FEE_TOP_RATE


def limit_loading(limit_of_indemnity):
    """Loading for a limit, or None if above the highest listed limit."""
    for limit, loading in LIMIT_LOADINGS:
        if limit_of_indemnity <= limit:
            return loading
    return None


def calculate_quote(profession, partners, qualified, unqualified, other,
                    annual_fees, limit_of_indemnity):
    """Return a JSON-serializable quote. Money values are strings with two
    decimals so no precision is lost in transit."""
    name, kind, factor = classify_profession(profession)
    result = {
        "currency": CURRENCY,
        "profession": name,
        "status": STATUS_QUOTED,
        "reason": None,
        "breakdown": None,
        "conditions": None,
    }

    if kind == "excluded":
        result["status"] = STATUS_DECLINED
        result["reason"] = (
            f"{name} is excluded under the underwriting guidelines."
        )
        return result
    if kind == "unknown":
        result["status"] = STATUS_REFERRED
        result["reason"] = (
            f"'{name}' is not a profession in the rating guide; "
            "an underwriter must review it."
        )
        return result

    annual_fees = Decimal(annual_fees)
    limit_of_indemnity = Decimal(limit_of_indemnity)
    loading = limit_loading(limit_of_indemnity)
    if loading is None:
        result["status"] = STATUS_REFERRED
        result["reason"] = (
            f"A limit of indemnity above {CURRENCY} {MAX_LIMIT:,.0f} is not "
            "covered by the rating guide; an underwriter must review it."
        )
        return result

    staff_fee = (
        partners * STAFF_RATES["partners_principal"]
        + qualified * STAFF_RATES["qualified_assistants"]
        + unqualified * STAFF_RATES["unqualified_assistants"]
        + other * STAFF_RATES["other_staff"]
    )
    rate = annual_fee_rate(annual_fees)
    annual_fee = annual_fees * rate
    a = staff_fee + annual_fee
    b = a * loading
    c = b * factor
    basic = a + b + c
    levies = basic * LEVIES_RATE
    total = basic + levies + STAMP_DUTY
    excess = max(limit_of_indemnity * EXCESS_RATE, EXCESS_MINIMUM)

    result["breakdown"] = {
        "staff_fee": str(money(staff_fee)),
        "annual_fee_rate": str(rate * 100),
        "annual_fee": str(money(annual_fee)),
        "A": str(money(a)),
        "limit_loading": str(loading * 100),
        "B": str(money(b)),
        "profession_factor": str(factor * 100),
        "C": str(money(c)),
        "basic_premium": str(money(basic)),
        "levies": str(money(levies)),
        "stamp_duty": str(money(STAMP_DUTY)),
        "total_premium": str(money(total)),
    }
    result["conditions"] = {
        "excess": str(money(excess)),
        "basis": "Claims made",
        "policy_period": "12 months",
    }
    return result
