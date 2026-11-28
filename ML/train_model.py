import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import LabelEncoder
import pickle
import os

# Load dataset
df = pd.read_csv("ML/crop_prices.csv")

# Encode categorical data
crop_encoder = LabelEncoder()
district_encoder = LabelEncoder()

df["crop"] = crop_encoder.fit_transform(df["crop"])
df["district"] = district_encoder.fit_transform(df["district"])

# Features and target
X = df[["crop", "district", "month"]]
y = df["price"]

# Train model
model = LinearRegression()
model.fit(X, y)

# Create model folder if not exists
os.makedirs("model", exist_ok=True)

# Save model
with open("model/crop_price_model.pkl", "wb") as f:
    pickle.dump(model, f)

# Save encoders
with open("model/encoders.pkl", "wb") as f:
    pickle.dump((crop_encoder, district_encoder), f)

print("✅ ML model and encoders saved successfully!")
