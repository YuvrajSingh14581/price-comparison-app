from sqlalchemy.orm import Session

from app.models.price import Price
from app.models.product import Product
from app.models.store import Store
from app.schemas.deal import Deal


def search_deals(query: str, db: Session) -> list[Deal]:
    query = query.strip()

    if not query:
        return []

    listings = (
        db.query(Product, Price, Store)
        .join(Price, Price.product_id == Product.id)
        .join(Store, Store.id == Price.store_id)
        .filter(Product.name.ilike(f"%{query}%"))
        .order_by(Product.id, Store.id, Price.fetched_at.desc(), Price.id.desc())
        .all()
    )

    latest_prices: dict[tuple[int, int], Deal] = {}
    for product, price, store in listings:
        key = (product.id, store.id)
        if key in latest_prices:
            continue

        latest_prices[key] = Deal(
            store_name=store.name,
            product_name=product.name,
            price=float(price.price),
            original_price=(
                float(price.original_price)
                if price.original_price is not None
                else None
            ),
            currency=price.currency,
            product_url=price.product_url,
            availability=price.availability,
        )

    deals = sorted(latest_prices.values(), key=lambda deal: deal.price)

    if deals:
        deals[0].is_cheapest = True

    return deals
