from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os
from dotenv import load_dotenv

from app.routes.products import router as products_router
from app.routes.stores import router as stores_router
from app.routes.prices import router as prices_router
from app.routes.auth import router as auth_router
from app.routes.deals import router as deals_router
from app.routes.comparisons import router as comparisons_router

load_dotenv()
frontend_origin = os.environ["FRONTEND_ORIGIN"].rstrip("/")

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_origin],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(products_router)
app.include_router(stores_router)
app.include_router(prices_router)
app.include_router(auth_router)
app.include_router(deals_router)
app.include_router(comparisons_router)

@app.get("/")
def root():
    return {
        "message": "Price Comparison API is running"
    }