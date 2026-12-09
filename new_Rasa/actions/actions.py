from decimal import Decimal
from typing import Any, Dict, List, Text

from rasa_sdk import Action, FormValidationAction, Tracker
from rasa_sdk.events import AllSlotsReset, EventType
from rasa_sdk.executor import CollectingDispatcher

try:
    from . import rating
except ImportError:  # loaded as a top-level module (e.g. unit tests)
    import rating

SUPPORTED_PROFESSIONS = (
    "Accountants, Auditors, Tax Advisors, Actuaries, Attorneys/Advocates, "
    "Estate Agents, Valuers, Property Consultants, Architects, Civil or "
    "Construction Engineers, Quantity or Land Surveyors, Opticians, "
    "Chemists, Doctors, Surgeons, Dentists, Veterinary Surgeons or Hospitals"
)

COUNT_SLOTS = {
    "number_partners_principal": "partners or principals",
    "number_qualified_assistants": "qualified assistants",
    "number_unqualified_assistants": "unqualified assistants",
    "number_other_staff": "other staff",
}


def _money_text(value: Text) -> Text:
    return f"{rating.CURRENCY} {Decimal(value):,.2f}"


class ValidateInsuranceForm(FormValidationAction):
    def name(self) -> Text:
        return "validate_insurance_form"

    async def required_slots(
        self,
        domain_slots: List[Text],
        dispatcher: CollectingDispatcher,
        tracker: Tracker,
        domain: Dict[Text, Any],
    ) -> List[Text]:
        # An excluded profession is declined straight away rather than after
        # the user has answered every remaining question.
        _, kind, _ = rating.classify_profession(
            tracker.get_slot("business_profession")
        )
        if kind == "excluded":
            return ["business_profession"]
        return domain_slots

    def validate_business_profession(
        self, slot_value, dispatcher, tracker, domain,
    ) -> Dict[Text, Any]:
        name, kind, _ = rating.classify_profession(slot_value)
        if kind == "unknown":
            dispatcher.utter_message(
                text="I could not match that profession. I can quote for: "
                f"{SUPPORTED_PROFESSIONS}."
            )
            return {"business_profession": None}
        return {"business_profession": name}

    def _validate_name(self, slot, slot_value, dispatcher):
        value = " ".join(str(slot_value or "").split())
        if len(value) < 2 or len(value) > 120 or value.isdigit():
            dispatcher.utter_message(
                text="Please enter a valid name (2 to 120 characters)."
            )
            return {slot: None}
        return {slot: value}

    def validate_name_reinsured(self, slot_value, dispatcher, tracker, domain):
        return self._validate_name("name_reinsured", slot_value, dispatcher)

    def validate_name_broker(self, slot_value, dispatcher, tracker, domain):
        return self._validate_name("name_broker", slot_value, dispatcher)

    def validate_name_insured(self, slot_value, dispatcher, tracker, domain):
        return self._validate_name("name_insured", slot_value, dispatcher)

    def _validate_count(self, slot, slot_value, dispatcher, minimum=0):
        count = rating.parse_count(slot_value)
        if count is None:
            dispatcher.utter_message(
                text=f"Please enter the number of {COUNT_SLOTS[slot]} as a "
                "whole number, for example 3 (or 0 if there are none)."
            )
            return {slot: None}
        if count < minimum:
            dispatcher.utter_message(
                text="There must be at least one partner or principal."
            )
            return {slot: None}
        return {slot: float(count)}

    def validate_number_partners_principal(
        self, slot_value, dispatcher, tracker, domain
    ):
        return self._validate_count(
            "number_partners_principal", slot_value, dispatcher, minimum=1
        )

    def validate_number_qualified_assistants(
        self, slot_value, dispatcher, tracker, domain
    ):
        return self._validate_count(
            "number_qualified_assistants", slot_value, dispatcher
        )

    def validate_number_unqualified_assistants(
        self, slot_value, dispatcher, tracker, domain
    ):
        return self._validate_count(
            "number_unqualified_assistants", slot_value, dispatcher
        )

    def validate_number_other_staff(
        self, slot_value, dispatcher, tracker, domain
    ):
        return self._validate_count("number_other_staff", slot_value, dispatcher)

    def _validate_amount(self, slot, label, slot_value, dispatcher):
        amount = rating.parse_amount(slot_value)
        if amount is None:
            dispatcher.utter_message(
                text=f"Please enter the {label} as a positive amount in "
                "Kenya shillings, for example 5,000,000 or 5 million."
            )
            return {slot: None}
        return {slot: float(amount)}

    def validate_annual_fees(self, slot_value, dispatcher, tracker, domain):
        return self._validate_amount(
            "annual_fees", "annual fees", slot_value, dispatcher
        )

    def validate_indemnity_amount(
        self, slot_value, dispatcher, tracker, domain
    ):
        return self._validate_amount(
            "indemnity_amount", "limit of indemnity", slot_value, dispatcher
        )


class ActionResetQuote(Action):
    def name(self) -> Text:
        return "action_reset_quote"

    def run(self, dispatcher, tracker, domain) -> List[EventType]:
        return [AllSlotsReset()]


class ActionGenerateQuote(Action):
    def name(self) -> Text:
        return "action_generate_quote"

    def run(
        self, dispatcher: CollectingDispatcher, tracker: Tracker,
        domain: Dict[Text, Any],
    ) -> List[EventType]:
        slot = tracker.get_slot
        profession = slot("business_profession")
        _, kind, _ = rating.classify_profession(profession)

        counts = [rating.parse_count(slot(name)) for name in COUNT_SLOTS]
        annual_fees = rating.parse_amount(slot("annual_fees"))
        limit = rating.parse_amount(slot("indemnity_amount"))

        if kind == "excluded":
            counts = [0, 0, 0, 0]
            annual_fees = limit = Decimal(0)
        elif (
            any(count is None for count in counts)
            or annual_fees is None
            or limit is None
        ):
            dispatcher.utter_message(
                text="Some quotation details are missing or invalid, so I "
                "could not calculate a premium. Say 'new quotation' to "
                "start again."
            )
            return []

        quote = rating.calculate_quote(
            profession, *counts, annual_fees, limit
        )

        inputs = {
            "name_reinsured": slot("name_reinsured"),
            "name_broker": slot("name_broker"),
            "name_insured": slot("name_insured"),
            "business_profession": quote["profession"],
            "number_partners_principal": counts[0],
            "number_qualified_assistants": counts[1],
            "number_unqualified_assistants": counts[2],
            "number_other_staff": counts[3],
            "annual_fees": str(annual_fees),
            "indemnity_amount": str(limit),
        }

        if quote["status"] == rating.STATUS_QUOTED:
            breakdown = quote["breakdown"]
            text = (
                "Here is your draft quotation.\n"
                f"Insured: {inputs['name_insured']}\n"
                f"Reinsured: {inputs['name_reinsured']}\n"
                f"Broker: {inputs['name_broker']}\n"
                f"Basic premium: {_money_text(breakdown['basic_premium'])}\n"
                f"Levies: {_money_text(breakdown['levies'])}\n"
                f"Stamp duty: {_money_text(breakdown['stamp_duty'])}\n"
                f"Total premium payable: "
                f"{_money_text(breakdown['total_premium'])}\n"
                "This is not a binding offer of cover."
            )
        elif quote["status"] == rating.STATUS_DECLINED:
            text = (
                "Sorry, we do not offer insurance solutions for your "
                f"business profession. {quote['reason']}"
            )
        else:
            text = (
                f"{quote['reason']} I have recorded your details for "
                "underwriter review."
            )

        dispatcher.utter_message(text=text)
        dispatcher.utter_message(
            json_message={"type": "quote", "inputs": inputs, "quote": quote}
        )
        return []
