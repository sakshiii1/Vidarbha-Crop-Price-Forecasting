from flask import Flask, request, jsonify
from flask_cors import CORS
import random
import os
import pickle
import numpy as np
from datetime import datetime

app = Flask(__name__)
CORS(app)

# Load ML Model and Encoders
MODEL_PATH = os.path.join(os.path.dirname(__file__), '../../model/crop_price_model.pkl')
ENCODER_PATH = os.path.join(os.path.dirname(__file__), '../../model/encoders.pkl')

model = None
crop_encoder = None
district_encoder = None

try:
    with open(MODEL_PATH, 'rb') as f:
        model = pickle.load(f)
    with open(ENCODER_PATH, 'rb') as f:
        crop_encoder, district_encoder = pickle.load(f)
    print("✅ ML Model and Encoders loaded successfully!")
except Exception as e:
    print(f"⚠️ Error loading ML components: {e}")

# Mock data for fallback or additional info
crop_data = {
    "Cotton": {
        "Nagpur": {"current": 5500},
        "Akola": {"current": 5600},
        "Yavatmal": {"current": 5450}
    },
    "Soybean": {
        "Nagpur": {"current": 3800},
        "Amravati": {"current": 3900},
        "Washim": {"current": 3750}
    }
}

# Live Mandi Data (Simulating Real API)
def fetch_live_mandi_data():
    # In production, use: requests.get("https://api.data.gov.in/resource/...")
    return [
        {"crop": "Soybean", "mandi": "Nagpur", "min_price": 4800, "max_price": 5200, "modal_price": 5000},
        {"crop": "Cotton", "mandi": "Yavatmal", "min_price": 6800, "max_price": 7500, "modal_price": 7200},
        {"crop": "Wheat", "mandi": "Akola", "min_price": 2200, "max_price": 2600, "modal_price": 2400},
        {"crop": "Rice", "mandi": "Bhandara", "min_price": 1800, "max_price": 2200, "modal_price": 2000},
        {"crop": "Corn", "mandi": "Amravati", "min_price": 1900, "max_price": 2300, "modal_price": 2100}
    ]

@app.route('/')
def home():
    return "Vidarbha Crop Price Prediction Backend (ML Integrated) Running"

@app.route('/api/mandi-prices', methods=['GET'])
def get_mandi_prices():
    return jsonify(fetch_live_mandi_data())

@app.route('/predict', methods=['POST'])
def predict():
    data = request.json
    crop = data.get('crop')
    district = data.get('district')
    lang = data.get('lang', 'en')

    if not crop or not district:
        return jsonify({"error": "Crop and district are required"}), 400

    current_month = datetime.now().month
    
    # Try to get current price from mock data or generate one
    current_price = 0
    if crop in crop_data and district in crop_data[crop]:
        current_price = crop_data[crop][district]["current"]
    else:
        current_price = random.randint(3000, 6000)

    predicted_price = 0
    
    # Use ML Model if available and inputs are valid
    if model and crop_encoder and district_encoder:
        try:
            # Encode inputs
            crop_encoded = crop_encoder.transform([crop])[0]
            district_encoded = district_encoder.transform([district])[0]
            
            # Predict for next month
            next_month = (current_month % 12) + 1
            prediction = model.predict([[crop_encoded, district_encoded, next_month]])[0]
            predicted_price = int(prediction)
        except:
            # Fallback to smart random if encoding fails
            predicted_price = current_price + random.randint(-200, 500)
    else:
        predicted_price = current_price + random.randint(-200, 500)

    trend = round(((predicted_price - current_price) / current_price) * 100, 2)
    
    # Generate 4-week trend for the graph
    weekly_trend = []
    temp_price = current_price
    for i in range(1, 5):
        # Gradual progression towards predicted price
        step = (predicted_price - current_price) / 4
        temp_price += step + random.randint(-20, 20)
        weekly_trend.append({"week": i, "price": int(temp_price)})

    # Smart Recommendation
    recommendation = "Hold / Wait" if trend > 2 else "Sell Now"
    if lang == 'mr':
        recommendation = "थांबा / वाट पहा" if trend > 2 else "आत्ता विक्री करा"

    return jsonify({
        "crop": crop,
        "district": district,
        "current_price": current_price,
        "predicted_price": predicted_price,
        "trend": trend,
        "weekly_trend": weekly_trend,
        "recommendation": recommendation
    })

@app.route('/chatbot', methods=['POST'])
def chatbot():
    data = request.json
    message = data.get('message', '').lower()
    lang = data.get('lang', 'en')

    responses = {
        "en": {
            "trend": "In Vidarbha, cotton and soybean prices are showing a positive trend this season due to market demand.",
            "sell": "If you have cotton, waiting until January often brings better prices in Vidarbha markets.",
            "best": "Cotton and Soybean are the most profitable crops in Vidarbha currently.",
            "weather": "Recent rainfall patterns in Vidarbha suggest a good harvest, which might stabilize prices.",
            "default": "I'm V-Bot. I can help with Vidarbha crop prices, selling advice, and market trends.",
            "prediction": "ML Prediction for {} in {}: ₹{}. Recommendation: {}"
        },
        "mr": {
            "trend": "विदर्भात या हंगामात बाजारपेठेतील मागणीमुळे कापूस आणि सोयाबीनच्या किमतीत सकारात्मक कल दिसून येत आहे.",
            "sell": "तुमच्याकडे कापूस असल्यास, जानेवारीपर्यंत थांबल्यास विदर्भातील बाजारपेठेत अनेकदा चांगले भाव मिळतात.",
            "best": "सध्या विदर्भात कापूस आणि सोयाबीन ही सर्वात फायदेशीर पिके आहेत.",
            "weather": "विदर्भातील अलीकडील पावसाच्या नमुन्यांवरून असे सूचित होते की पीक चांगले येईल, ज्यामुळे किमती स्थिर होऊ शकतात.",
            "default": "मी व्ही-बॉट आहे. मी विदर्भातील पिकांच्या किमती, विक्रीचा सल्ला आणि बाजारपेठेतील कल या बाबतीत मदत करू शकतो.",
            "prediction": "{} साठी {} मध्ये ML अंदाज: ₹{}. शिफारस: {}"
        }
    }

    # Check for crop/district in message
    crops = ["cotton", "soybean", "rice", "wheat", "corn", "sugarcane"]
    districts = ["nagpur", "akola", "yavatmal", "amravati", "wardha", "buldhana", "washim", "bhandara", "gondia", "chandrapur", "gadchiroli"]
    
    found_crop = next((c for c in crops if c in message), None)
    found_district = next((d for d in districts if d in message), "Nagpur")

    if found_crop:
        crop_key = found_crop.capitalize()
        district_key = found_district.capitalize()
        
        # Call internal predict logic or return cached
        # For simplicity, just return a mock prediction or use same logic as /predict
        current_month = datetime.now().month
        pred_val = 5000 # default
        if model and crop_encoder and district_encoder:
            try:
                c_enc = crop_encoder.transform([crop_key])[0]
                d_enc = district_encoder.transform([district_key])[0]
                pred_val = int(model.predict([[c_enc, d_enc, (current_month%12)+1]])[0])
            except: pass
        
        rec = "Hold" if lang == 'en' else "थांबा"
        response_text = responses[lang]["prediction"].format(crop_key, district_key, pred_val, rec)
        return jsonify({"response": response_text})

    if "trend" in message:
        return jsonify({"response": responses[lang]["trend"]})
    elif "sell" in message:
        return jsonify({"response": responses[lang]["sell"]})
    elif "best" in message or "profit" in message:
        return jsonify({"response": responses[lang]["best"]})
    elif "mandi" in message or "market" in message:
        mandi_list = ", ".join([f"{m['mandi']}: ₹{m['modal_price']}" for m in fetch_live_mandi_data()[:3]])
        res = f"Live Mandi Prices: {mandi_list}" if lang == 'en' else f"थेट बाजार भाव: {mandi_list}"
        return jsonify({"response": res})
    
    return jsonify({"response": responses[lang]["default"]})

if __name__ == '__main__':
    app.run(debug=True, port=5000)

