"""
Seed the local SQLite database with a sample profile so a freshly cloned
WealthWise install has something to look at.

Run once after first install:  python seed_sample_data.py
"""
from datetime import datetime
from database import SessionLocal, engine, Base
from models import Asset, FamilyMember, WillEntry

Base.metadata.create_all(bind=engine)
db = SessionLocal()

# Only seed if portfolio is empty
if db.query(Asset).count() == 0:
    sample_assets = [
        ("HDFC Savings Account",     "bank",         850000, "Primary savings"),
        ("Equity Portfolio (Zerodha)", "stocks",     650000, "19 NSE stocks"),
        ("Direct MF Portfolio",       "mutual_funds",1200000,"8 funds via IndMoney"),
        ("Home — Mumbai",             "real_estate", 8500000,"2BHK apartment"),
        ("Gold Jewellery",            "gold",         450000,"Family heirlooms"),
    ]
    for name, t, v, desc in sample_assets:
        db.add(Asset(name=name, asset_type=t, value=v, description=desc))
    db.commit()
    print(f"Seeded {len(sample_assets)} sample assets.")
else:
    print("Assets already present — skipping.")

if db.query(FamilyMember).count() == 0:
    members = [
        ("Priya Dhruve",   "spouse", "priya@example.com"),
        ("Arjun Dhruve",   "child",  None),
        ("Ramesh Dhruve",  "parent", None),
    ]
    inserted = []
    for name, rel, email in members:
        m = FamilyMember(name=name, relationship=rel, email=email)
        db.add(m)
        inserted.append(m)
    db.commit()
    for m in inserted:
        db.refresh(m)
    print(f"Seeded {len(inserted)} sample family members.")

    # Will: 50 / 40 / 10 split
    shares = {"Priya Dhruve": 50.0, "Arjun Dhruve": 40.0, "Ramesh Dhruve": 10.0}
    for m in inserted:
        db.add(WillEntry(family_member_id=m.id, percentage=shares[m.name]))
    db.commit()
    print(f"Seeded will entries (50/40/10 split).")
else:
    print("Family members already present — skipping.")

db.close()
print("\nDone. Start the app and visit the Dashboard.")
