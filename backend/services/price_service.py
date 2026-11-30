import yfinance as yf
import requests
import time
from typing import Optional

# Simple in-memory cache: {key: (value, timestamp)}
_cache: dict = {}
CACHE_TTL = 900  # 15 minutes


def _cached(key: str, ttl: int = CACHE_TTL):
    entry = _cache.get(key)
    if entry and (time.time() - entry[1]) < ttl:
        return entry[0]
    return None


def _set_cache(key: str, value):
    _cache[key] = (value, time.time())
    return value


def get_stock_price(symbol: str) -> Optional[float]:
    """Fetch latest price for a Yahoo Finance symbol (e.g. RELIANCE.NS, QQQ, VALU.L)."""
    cached = _cached(f"price:{symbol}")
    if cached is not None:
        return cached
    try:
        ticker = yf.Ticker(symbol)
        info = ticker.fast_info
        price = info.last_price or info.regular_market_price
        if price:
            return _set_cache(f"price:{symbol}", float(price))
    except Exception:
        pass
    return None


def get_exchange_rate(pair: str) -> Optional[float]:
    """Fetch exchange rate. pair examples: USDINR=X, GBPINR=X"""
    cached = _cached(f"fx:{pair}", ttl=300)
    if cached is not None:
        return cached
    try:
        ticker = yf.Ticker(pair)
        price = ticker.fast_info.last_price
        if price:
            return _set_cache(f"fx:{pair}", float(price))
    except Exception:
        pass
    return None


def search_mf_scheme(fund_name: str) -> Optional[str]:
    """Search mfapi.in for a fund name and return scheme code."""
    cached = _cached(f"mf_search:{fund_name}", ttl=86400)
    if cached is not None:
        return cached
    try:
        resp = requests.get(
            f"https://api.mfapi.in/mf/search",
            params={"q": fund_name},
            timeout=10
        )
        results = resp.json()
        if results:
            # Pick first result
            code = str(results[0]["schemeCode"])
            return _set_cache(f"mf_search:{fund_name}", code)
    except Exception:
        pass
    return None


def get_mf_nav(scheme_code: str) -> Optional[float]:
    """Fetch latest NAV for an AMFI mutual fund scheme code."""
    cached = _cached(f"mf_nav:{scheme_code}", ttl=3600)
    if cached is not None:
        return cached
    try:
        resp = requests.get(
            f"https://api.mfapi.in/mf/{scheme_code}",
            timeout=10
        )
        data = resp.json()
        nav = float(data["data"][0]["nav"])
        return _set_cache(f"mf_nav:{scheme_code}", nav)
    except Exception:
        pass
    return None


def clear_price_cache():
    _cache.clear()
