from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from database import get_db
from models import LiveHolding
from services.price_service import (
    get_stock_price, get_exchange_rate, get_mf_nav,
    search_mf_scheme, clear_price_cache
)

router = APIRouter(prefix="/live-portfolio", tags=["live-portfolio"])

# --- Holdings seed data ---
SEED_HOLDINGS = [
    # Zerodha — NSE stocks (INR)
    {"display_name": "Reliance Industries", "symbol": "RELIANCE.NS", "holding_type": "stock", "broker": "zerodha", "quantity": 10, "currency": "INR"},
    {"display_name": "HDFC Bank", "symbol": "HDFCBANK.NS", "holding_type": "stock", "broker": "zerodha", "quantity": 15, "currency": "INR"},
    {"display_name": "Infosys", "symbol": "INFY.NS", "holding_type": "stock", "broker": "zerodha", "quantity": 20, "currency": "INR"},
    {"display_name": "TCS", "symbol": "TCS.NS", "holding_type": "stock", "broker": "zerodha", "quantity": 5, "currency": "INR"},
    {"display_name": "ICICI Bank", "symbol": "ICICIBANK.NS", "holding_type": "stock", "broker": "zerodha", "quantity": 25, "currency": "INR"},
    {"display_name": "Kotak Mahindra Bank", "symbol": "KOTAKBANK.NS", "holding_type": "stock", "broker": "zerodha", "quantity": 8, "currency": "INR"},
    {"display_name": "Axis Bank", "symbol": "AXISBANK.NS", "holding_type": "stock", "broker": "zerodha", "quantity": 12, "currency": "INR"},
    {"display_name": "State Bank of India", "symbol": "SBIN.NS", "holding_type": "stock", "broker": "zerodha", "quantity": 50, "currency": "INR"},
    {"display_name": "Bharti Airtel", "symbol": "BHARTIARTL.NS", "holding_type": "stock", "broker": "zerodha", "quantity": 18, "currency": "INR"},
    {"display_name": "Wipro", "symbol": "WIPRO.NS", "holding_type": "stock", "broker": "zerodha", "quantity": 30, "currency": "INR"},
    {"display_name": "HCL Technologies", "symbol": "HCLTECH.NS", "holding_type": "stock", "broker": "zerodha", "quantity": 22, "currency": "INR"},
    {"display_name": "Maruti Suzuki", "symbol": "MARUTI.NS", "holding_type": "stock", "broker": "zerodha", "quantity": 3, "currency": "INR"},
    {"display_name": "Asian Paints", "symbol": "ASIANPAINT.NS", "holding_type": "stock", "broker": "zerodha", "quantity": 7, "currency": "INR"},
    {"display_name": "Titan Company", "symbol": "TITAN.NS", "holding_type": "stock", "broker": "zerodha", "quantity": 10, "currency": "INR"},
    {"display_name": "Bajaj Finance", "symbol": "BAJFINANCE.NS", "holding_type": "stock", "broker": "zerodha", "quantity": 4, "currency": "INR"},
    {"display_name": "Larsen & Toubro", "symbol": "LT.NS", "holding_type": "stock", "broker": "zerodha", "quantity": 6, "currency": "INR"},
    {"display_name": "ITC Ltd", "symbol": "ITC.NS", "holding_type": "stock", "broker": "zerodha", "quantity": 100, "currency": "INR"},
    {"display_name": "Sun Pharmaceutical", "symbol": "SUNPHARMA.NS", "holding_type": "stock", "broker": "zerodha", "quantity": 14, "currency": "INR"},
    {"display_name": "Tata Steel", "symbol": "TATASTEEL.NS", "holding_type": "stock", "broker": "zerodha", "quantity": 40, "currency": "INR"},
    # IndMoney — Indian Direct MFs (INR)
    {"display_name": "Parag Parikh Flexi Cap Fund", "symbol": "mf:Parag Parikh Flexi Cap", "holding_type": "mf", "broker": "indmoney", "quantity": 0, "currency": "INR", "mf_scheme_code": None},
    {"display_name": "Mirae Asset Large Cap Fund", "symbol": "mf:Mirae Asset Large Cap", "holding_type": "mf", "broker": "indmoney", "quantity": 0, "currency": "INR", "mf_scheme_code": None},
    {"display_name": "Axis Bluechip Fund", "symbol": "mf:Axis Bluechip Fund", "holding_type": "mf", "broker": "indmoney", "quantity": 0, "currency": "INR", "mf_scheme_code": None},
    {"display_name": "HDFC Mid-Cap Opportunities Fund", "symbol": "mf:HDFC Mid-Cap Opportunities", "holding_type": "mf", "broker": "indmoney", "quantity": 0, "currency": "INR", "mf_scheme_code": None},
    {"display_name": "SBI Small Cap Fund", "symbol": "mf:SBI Small Cap", "holding_type": "mf", "broker": "indmoney", "quantity": 0, "currency": "INR", "mf_scheme_code": None},
    {"display_name": "Kotak Emerging Equity Fund", "symbol": "mf:Kotak Emerging Equity", "holding_type": "mf", "broker": "indmoney", "quantity": 0, "currency": "INR", "mf_scheme_code": None},
    {"display_name": "Nippon India Small Cap Fund", "symbol": "mf:Nippon India Small Cap", "holding_type": "mf", "broker": "indmoney", "quantity": 0, "currency": "INR", "mf_scheme_code": None},
    {"display_name": "ICICI Prudential Balanced Advantage", "symbol": "mf:ICICI Prudential Balanced Advantage", "holding_type": "mf", "broker": "indmoney", "quantity": 0, "currency": "INR", "mf_scheme_code": None},
    # IndMoney — US ETF (USD)
    {"display_name": "Invesco QQQ ETF", "symbol": "QQQ", "holding_type": "etf", "broker": "indmoney", "quantity": 0, "currency": "USD"},
    # IBKR — London LSE ETF (GBP)
    {"display_name": "WisdomTree Global Quality Dividend Growth (VALU)", "symbol": "VALU.L", "holding_type": "etf", "broker": "ibkr", "quantity": 0, "currency": "GBP"},
]


def _seed_holdings(db: Session):
    """Seed holdings if table is empty."""
    if db.query(LiveHolding).count() > 0:
        return
    for h in SEED_HOLDINGS:
        holding = LiveHolding(
            display_name=h["display_name"],
            symbol=h["symbol"],
            holding_type=h["holding_type"],
            broker=h["broker"],
            quantity=h.get("quantity", 0),
            currency=h["currency"],
            mf_scheme_code=h.get("mf_scheme_code"),
        )
        db.add(holding)
    db.commit()


def _get_price_inr(holding: LiveHolding, usd_inr: float, gbp_inr: float) -> Optional[float]:
    """Return current price in INR for a holding, or None if unavailable."""
    if holding.holding_type == "mf":
        # MFs use scheme code or search
        scheme_code = holding.mf_scheme_code
        if not scheme_code:
            fund_name = holding.symbol.replace("mf:", "")
            scheme_code = search_mf_scheme(fund_name)
        if scheme_code:
            nav = get_mf_nav(scheme_code)
            return nav  # already in INR
        return None

    price = get_stock_price(holding.symbol)
    if price is None:
        return None

    if holding.currency == "INR":
        return price
    elif holding.currency == "USD":
        return price * usd_inr
    elif holding.currency == "GBP":
        return price * gbp_inr
    return None


# --- Pydantic response schemas ---

class HoldingDetail(BaseModel):
    id: int
    display_name: str
    symbol: str
    holding_type: str
    broker: str
    quantity: float
    currency: str
    mf_scheme_code: Optional[str]
    price_native: Optional[float]   # price in native currency
    price_inr: Optional[float]      # price converted to INR
    value_inr: Optional[float]      # quantity * price_inr
    value_usd: Optional[float]      # value_inr / usd_inr
    pct_of_portfolio: Optional[float]


class BrokerSummary(BaseModel):
    broker: str
    value_inr: float
    value_usd: float
    holding_count: int


class LivePortfolioResponse(BaseModel):
    total_inr: float
    total_usd: float
    usd_inr_rate: Optional[float]
    gbp_inr_rate: Optional[float]
    holdings: List[HoldingDetail]
    by_broker: List[BrokerSummary]


class UpdateQuantityRequest(BaseModel):
    quantity: float
    mf_scheme_code: Optional[str] = None


# --- Endpoints ---

@router.get("", response_model=LivePortfolioResponse)
def get_live_portfolio(db: Session = Depends(get_db)):
    _seed_holdings(db)

    usd_inr = get_exchange_rate("USDINR=X") or 84.0
    gbp_inr = get_exchange_rate("GBPINR=X") or 107.0

    holdings = db.query(LiveHolding).all()
    details: List[HoldingDetail] = []

    for h in holdings:
        price_inr = _get_price_inr(h, usd_inr, gbp_inr)

        # determine native price
        if price_inr is not None:
            if h.currency == "INR":
                price_native = price_inr
            elif h.currency == "USD":
                price_native = price_inr / usd_inr if usd_inr else None
            elif h.currency == "GBP":
                price_native = price_inr / gbp_inr if gbp_inr else None
            else:
                price_native = price_inr
        else:
            price_native = None

        value_inr = (price_inr * h.quantity) if (price_inr is not None and h.quantity > 0) else None
        value_usd = (value_inr / usd_inr) if (value_inr is not None and usd_inr) else None

        details.append(HoldingDetail(
            id=h.id,
            display_name=h.display_name,
            symbol=h.symbol,
            holding_type=h.holding_type,
            broker=h.broker,
            quantity=h.quantity,
            currency=h.currency,
            mf_scheme_code=h.mf_scheme_code,
            price_native=price_native,
            price_inr=price_inr,
            value_inr=value_inr,
            value_usd=value_usd,
            pct_of_portfolio=None,  # filled below
        ))

    # Total (only holdings with quantity > 0)
    total_inr = sum(d.value_inr for d in details if d.value_inr is not None)
    total_usd = total_inr / usd_inr if usd_inr else 0

    # Fill pct
    for d in details:
        if d.value_inr is not None and total_inr > 0:
            d.pct_of_portfolio = round(d.value_inr / total_inr * 100, 2)

    # By broker summary
    broker_map: dict = {}
    for d in details:
        b = d.broker
        if b not in broker_map:
            broker_map[b] = {"value_inr": 0.0, "count": 0}
        if d.value_inr:
            broker_map[b]["value_inr"] += d.value_inr
            broker_map[b]["count"] += 1

    by_broker = [
        BrokerSummary(
            broker=b,
            value_inr=v["value_inr"],
            value_usd=v["value_inr"] / usd_inr if usd_inr else 0,
            holding_count=v["count"],
        )
        for b, v in broker_map.items()
    ]

    return LivePortfolioResponse(
        total_inr=total_inr,
        total_usd=total_usd,
        usd_inr_rate=usd_inr,
        gbp_inr_rate=gbp_inr,
        holdings=details,
        by_broker=by_broker,
    )


@router.patch("/holdings/{holding_id}")
def update_holding(holding_id: int, body: UpdateQuantityRequest, db: Session = Depends(get_db)):
    h = db.query(LiveHolding).filter(LiveHolding.id == holding_id).first()
    if not h:
        raise HTTPException(status_code=404, detail="Holding not found")
    h.quantity = body.quantity
    if body.mf_scheme_code is not None:
        h.mf_scheme_code = body.mf_scheme_code
    db.commit()
    db.refresh(h)
    return {"id": h.id, "quantity": h.quantity, "mf_scheme_code": h.mf_scheme_code}


@router.post("/refresh")
def refresh_prices():
    clear_price_cache()
    return {"message": "Price cache cleared. Next fetch will pull fresh prices."}
