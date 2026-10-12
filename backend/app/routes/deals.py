from collections.abc import Generator

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.database import SessionLocal
from app.schemas.deal import DealSearchResponse
from app.services.deal_service import search_deals
from app.services.payment_service import get_best_payment_option

router = APIRouter(
    prefix="/deals",
    tags=["Deals"]
)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("/search", response_model=DealSearchResponse)
def search(
    q: str = Query(..., min_length=1, max_length=200),
    db: Session = Depends(get_db),
):
    query = q.strip()

    if not query:
        raise HTTPException(
            status_code=400,
            detail="Please enter what you want to buy."
        )

    deals = search_deals(query, db)
    best_payment = get_best_payment_option(deals)

    return DealSearchResponse(
        query=query,
        deals=deals,
        cheapest_deal=deals[0] if deals else None,
        best_payment=best_payment
    )