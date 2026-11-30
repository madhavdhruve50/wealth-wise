from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
from routers import portfolio, family, will, advisor, live_portfolio, afterlife

Base.metadata.create_all(bind=engine)

app = FastAPI(title="WealthWise API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(portfolio.router, prefix="/api")
app.include_router(family.router, prefix="/api")
app.include_router(will.router, prefix="/api")
app.include_router(advisor.router, prefix="/api")
app.include_router(live_portfolio.router, prefix="/api")
app.include_router(afterlife.router, prefix="/api")


@app.get("/")
def root():
    return {"message": "WealthWise API is running"}
