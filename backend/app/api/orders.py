from fastapi import APIRouter, Query

from app.services.order_provider import get_order_provider

router = APIRouter()


@router.get("/orders/search")
def search_orders(q: str = Query(..., min_length=3)):
    return get_order_provider().lookup(q).to_dict()
