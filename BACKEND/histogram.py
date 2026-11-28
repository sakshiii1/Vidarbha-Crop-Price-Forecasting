import pandas as pd
import matplotlib.pyplot as plt
import numpy as np
import os

# -----------------------------
# Load data safely
# -----------------------------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_PATH = os.path.join(BASE_DIR, "data.csv")

df = pd.read_csv(DATA_PATH)

# -----------------------------
# Vidarbha scope
# -----------------------------
vidarbha_districts = [
    "Nagpur", "Amravati", "Wardha", "Akola", "Yavatmal",
    "Buldhana", "Chandrapur", "Gadchiroli",
    "Washim", "Bhandara", "Gondia"
]

df = df[
    (df["district"].isin(vidarbha_districts)) &
    (df["crop"] == "Cotton")
]

prices = df["price"]

# -----------------------------
# Statistics
# -----------------------------
mean_price = prices.mean()
min_price = prices.min()
max_price = prices.max()

# -----------------------------
# Create innovative histogram
# -----------------------------
plt.figure(figsize=(10, 6))

# Histogram
plt.hist(
    prices,
    bins=7,
    color="#6A9C89",
    edgecolor="#1E3D59",
    linewidth=1.4,
    alpha=0.9
)

# Mean price line
plt.axvline(
    mean_price,
    color="#C0392B",
    linestyle="--",
    linewidth=2,
    label=f"Average Price ≈ ₹{int(mean_price)}"
)

# Titles & labels
plt.title(
    "Innovative Analysis of Cotton Price Distribution\nVidarbha Region",
    fontsize=14,
    fontweight="bold"
)

plt.xlabel("Cotton Price (₹ per quintal)", fontsize=11)
plt.ylabel("Number of Occurrences", fontsize=11)

# Annotation box
textstr = (
    f"Minimum Price : ₹{int(min_price)}\n"
    f"Maximum Price : ₹{int(max_price)}\n"
    f"Average Price : ₹{int(mean_price)}"
)

plt.text(
    0.97, 0.95,
    textstr,
    transform=plt.gca().transAxes,
    fontsize=10,
    verticalalignment="top",
    horizontalalignment="right",
    bbox=dict(boxstyle="round", facecolor="white", alpha=0.85)
)

# Grid & legend
plt.grid(axis="y", linestyle="--", alpha=0.4)
plt.legend()

plt.tight_layout()

# -----------------------------
# Save output
# -----------------------------
OUTPUT_PATH = os.path.join(BASE_DIR, "innovative_vidarbha_histogram.png")
plt.savefig(OUTPUT_PATH, dpi=300)
plt.close()

print("✅ Innovative histogram saved as:", OUTPUT_PATH)
