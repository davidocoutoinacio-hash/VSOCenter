from __future__ import annotations

import hashlib
import logging
import os
import re
from abc import ABC, abstractmethod
from dataclasses import asdict, dataclass, field
from datetime import datetime, timedelta
from typing import Literal

logger = logging.getLogger("vsocenter.order_provider")

QueryType = Literal["cpf", "cnpj", "email", "order_number", "unknown"]


def detect_query_type(raw: str) -> QueryType:
    q = raw.strip()
    digits = re.sub(r"\D", "", q)
    if "@" in q:
        return "email"
    if len(digits) == 11:
        return "cpf"
    if len(digits) == 14:
        return "cnpj"
    if digits:
        return "order_number"
    return "unknown"


@dataclass
class OrderInfo:
    order_id: str
    order_type: str
    channel: str
    status: str
    purchased_at: str
    total: float


@dataclass
class CustomerInfo:
    name: str
    email: str | None = None
    cpf: str | None = None
    cnpj: str | None = None


@dataclass
class CustomerLookup:
    query: str
    query_type: QueryType
    customer: CustomerInfo | None
    orders: list[OrderInfo] = field(default_factory=list)

    def to_dict(self) -> dict:
        d = asdict(self)
        return d


class OrderProvider(ABC):
    @abstractmethod
    def lookup(self, query: str) -> CustomerLookup: ...


class MockOrderProvider(OrderProvider):

    _ORDER_TYPES = ["online", "loja", "site"]
    _STATUSES = ["Entregue", "Em transporte", "Separação", "Cancelado", "Aguardando pagamento"]
    _FIRST_NAMES = ["Maria", "João", "Ana", "Carlos", "Fernanda", "Lucas", "Juliana", "Pedro"]
    _LAST_NAMES = ["Silva", "Santos", "Oliveira", "Souza", "Costa", "Pereira", "Almeida"]

    @staticmethod
    def _seeded_int(seed: str, salt: str, mod: int) -> int:
        h = hashlib.sha256(f"{seed}:{salt}".encode()).hexdigest()
        return int(h, 16) % mod

    def lookup(self, query: str) -> CustomerLookup:
        q = query.strip()
        query_type = detect_query_type(q)

        first = self._FIRST_NAMES[self._seeded_int(q, "first", len(self._FIRST_NAMES))]
        last = self._LAST_NAMES[self._seeded_int(q, "last", len(self._LAST_NAMES))]
        name = f"{first} {last}"
        domain_i = self._seeded_int(q, "domain", 3)
        domain = ["gmail.com", "hotmail.com", "outlook.com"][domain_i]
        email = f"{first.lower()}.{last.lower()}{self._seeded_int(q, 'emailn', 99)}@{domain}"

        digits = re.sub(r"\D", "", q)
        cpf = digits if query_type == "cpf" else str(10000000000 + self._seeded_int(q, "cpf", 89999999999))
        cnpj = digits if query_type == "cnpj" else None

        customer = CustomerInfo(name=name, email=email, cpf=cpf, cnpj=cnpj)

        n_orders = 1 + self._seeded_int(q, "count", 3)
        orders = []
        for i in range(n_orders):
            order_seed = f"{q}-{i}"
            order_id = 1500000000000 + self._seeded_int(order_seed, "id", 900000000000)
            order_type = self._ORDER_TYPES[self._seeded_int(order_seed, "otype", len(self._ORDER_TYPES))]
            status = self._STATUSES[self._seeded_int(order_seed, "status", len(self._STATUSES))]
            days_ago = self._seeded_int(order_seed, "days", 30)
            value_cents = 5000 + self._seeded_int(order_seed, "value", 200000)
            orders.append(
                OrderInfo(
                    order_id=str(order_id),
                    order_type=order_type,
                    channel={"online": "Site", "loja": "Loja Física", "site": "Site"}[order_type],
                    status=status,
                    purchased_at=(datetime.utcnow() - timedelta(days=days_ago)).isoformat(),
                    total=round(value_cents / 100, 2),
                )
            )

        return CustomerLookup(query=q, query_type=query_type, customer=customer, orders=orders)


class HttpOrderProvider(OrderProvider):

    def __init__(self, base_url: str, api_key: str | None):
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key

    def lookup(self, query: str) -> CustomerLookup:
        import httpx

        headers = {"Authorization": f"Bearer {self.api_key}"} if self.api_key else {}
        try:
            resp = httpx.get(
                f"{self.base_url}/lookup",
                params={"q": query, "query_type": detect_query_type(query)},
                headers=headers,
                timeout=5.0,
            )
            if resp.status_code == 404:
                return CustomerLookup(query=query, query_type=detect_query_type(query), customer=None, orders=[])
            resp.raise_for_status()
            data = resp.json()
            customer = CustomerInfo(**data["customer"]) if data.get("customer") else None
            orders = [OrderInfo(**o) for o in data.get("orders", [])]
            return CustomerLookup(
                query=data.get("query", query),
                query_type=data.get("query_type", detect_query_type(query)),
                customer=customer,
                orders=orders,
            )
        except Exception:
            logger.exception("order provider lookup failed for query=%r", query)
            return CustomerLookup(query=query, query_type=detect_query_type(query), customer=None, orders=[])


def get_order_provider() -> OrderProvider:
    backend = os.environ.get("ORDER_PROVIDER_BACKEND", "mock").lower()
    if backend == "http":
        base_url = os.environ.get("ORDER_PROVIDER_BASE_URL")
        if not base_url:
            logger.warning("ORDER_PROVIDER_BACKEND=http but ORDER_PROVIDER_BASE_URL is unset - falling back to mock")
            return MockOrderProvider()
        return HttpOrderProvider(base_url, os.environ.get("ORDER_PROVIDER_API_KEY"))
    return MockOrderProvider()
