from app.db.database import SessionLocal
from app.models.price import Price
from app.models.product import Product
from app.models.store import Store

SAMPLE_AVAILABILITY = "Sample only - not a verified live price"

STORES = {
    "Amazon": "https://www.amazon.in/",
    "Flipkart": "https://www.flipkart.com/",
    "Croma": "https://www.croma.com/",
}

PRODUCTS = {
    "Samsung Galaxy A56 5G 8GB/256GB": {
        "prices": {"Amazon": 41999, "Flipkart": 42499, "Croma": 44999},
    },
    "Nothing Phone (3a) 8GB/128GB": {
        "prices": {"Amazon": 24999, "Flipkart": 25499, "Croma": 26499},
    },
    "OnePlus Nord CE5 8GB/128GB": {
        "prices": {"Amazon": 24999, "Flipkart": 25499, "Croma": 26999},
    },
    "LG 55-inch UHD Smart TV": {
        "prices": {"Amazon": 49990, "Flipkart": 51990, "Croma": 54990},
    },
    "Philips 3000 Series Hair Dryer": {
        "prices": {"Amazon": 1599, "Flipkart": 1699, "Croma": 1899},
    },
}


def seed_demo_catalog() -> tuple[int, int]:
    added_products = 0
    added_prices = 0

    with SessionLocal() as db:
        stores: dict[str, Store] = {}
        for name, website_url in STORES.items():
            store = db.query(Store).filter(Store.name == name).first()
            if store is None:
                store = Store(name=name, website_url=website_url)
                db.add(store)
                db.flush()
            stores[name] = store

        for name, data in PRODUCTS.items():
            product = db.query(Product).filter(Product.name == name).first()
            if product is None:
                product = Product(
                    name=name,
                    description=(
                        "Illustrative demo catalog item. Listed prices are "
                        "sample data, not verified retailer prices."
                    ),
                )
                db.add(product)
                db.flush()
                added_products += 1
            elif not (
                product.description
                and "Illustrative demo catalog item" in product.description
            ):
                continue

            for store_name, amount in data["prices"].items():
                store = stores[store_name]
                existing_price = (
                    db.query(Price)
                    .filter(
                        Price.product_id == product.id,
                        Price.store_id == store.id,
                    )
                    .first()
                )
                if existing_price is not None:
                    continue

                db.add(
                    Price(
                        product_id=product.id,
                        store_id=store.id,
                        price=amount,
                        original_price=None,
                        currency="INR",
                        product_url=store.website_url,
                        availability=SAMPLE_AVAILABILITY,
                    )
                )
                added_prices += 1

        db.commit()

    return added_products, added_prices


if __name__ == "__main__":
    product_count, price_count = seed_demo_catalog()
    print(
        f"Added {product_count} sample products and {price_count} sample prices. "
        "Existing products and prices were left unchanged."
    )
