from flask import Flask, render_template, jsonify, request, session, redirect, url_for, flash
import requests
import json
from datetime import datetime
import statistics
import sqlite3
import hashlib
import os
from functools import wraps

app = Flask(__name__)
app.secret_key = 'microburbs_dashboard_secret_key_2025'

# Database configuration
DATABASE = 'microburbs.db'

# API configuration
API_URL = "https://www.microburbs.com.au/report_generator/api/suburb/properties"
API_HEADERS = {
    "Authorization": "Bearer test",
    "Content-Type": "application/json"
}

def init_db():
    """Initialize the database with users table"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Check if admin user exists, if not create it
    cursor.execute('SELECT id FROM users WHERE username = ?', ('admin',))
    if not cursor.fetchone():
        # Create default admin user
        password_hash = hashlib.sha256('microburbs'.encode()).hexdigest()
        cursor.execute('INSERT INTO users (username, password_hash) VALUES (?, ?)', 
                      ('admin', password_hash))
        print("Created default admin user: admin/microburbs")
    
    conn.commit()
    conn.close()

def login_required(f):
    """Decorator to require login for protected routes"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return redirect(url_for('login'))
        return f(*args, **kwargs)
    return decorated_function

def verify_password(username, password):
    """Verify user credentials"""
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    
    password_hash = hashlib.sha256(password.encode()).hexdigest()
    cursor.execute('SELECT id, username FROM users WHERE username = ? AND password_hash = ?', 
                  (username, password_hash))
    user = cursor.fetchone()
    
    conn.close()
    return user

def fetch_property_data(suburb="Belmont North"):
    """Fetch property data from the API"""
    try:
        params = {"suburb": suburb}
        response = requests.get(API_URL, params=params, headers=API_HEADERS)
        response.raise_for_status()
        return response.json()
    except requests.RequestException as e:
        print(f"Error fetching data: {e}")
        return {"results": []}

def analyze_property_data(properties):
    """Analyze property data and return insights"""
    if not properties:
        return {}
    
    prices = [p.get('price', 0) for p in properties if p.get('price') and p.get('price') is not None]
    bedrooms = [p.get('attributes', {}).get('bedrooms', 0) for p in properties if p.get('attributes', {}).get('bedrooms') is not None]
    bathrooms = [p.get('attributes', {}).get('bathrooms', 0) for p in properties if p.get('attributes', {}).get('bathrooms') is not None]
    
    # Calculate land sizes (handle different formats)
    land_sizes = []
    for prop in properties:
        land_size = prop.get('attributes', {}).get('land_size', '0')
        if land_size and land_size not in ['None', 'nan', None]:
            try:
                # Handle different formats: "973 m²", "556.4", "768.0"
                if isinstance(land_size, str):
                    # Remove 'm²' and extract numbers
                    clean_size = land_size.replace('m²', '').replace(' ', '')
                    # Extract number (including decimal point)
                    import re
                    match = re.search(r'(\d+\.?\d*)', clean_size)
                    if match:
                        size_num = float(match.group(1))
                        land_sizes.append(size_num)
                elif isinstance(land_size, (int, float)):
                    land_sizes.append(float(land_size))
            except:
                pass
    

    def safe_mean(values):
        if not values:
            return 0
        try:
            result = statistics.mean(values)
            return round(result, 2) if not (result != result) else 0  
        except:
            return 0
    
    def safe_median(values):
        if not values:
            return 0
        try:
            result = statistics.median(values)
            return round(result, 2) if not (result != result) else 0  
        except:
            return 0
    
    analysis = {
        'total_properties': len(properties),
        'price_stats': {
            'min': min(prices) if prices else 0,
            'max': max(prices) if prices else 0,
            'avg': safe_mean(prices),
            'median': safe_median(prices)
        },
        'bedroom_stats': {
            'avg': safe_mean(bedrooms),
            'distribution': {}
        },
        'bathroom_stats': {
            'avg': safe_mean(bathrooms)
        },
        'land_stats': {
            'avg': safe_mean(land_sizes),
            'min': min(land_sizes) if land_sizes else 0,
            'max': max(land_sizes) if land_sizes else 0
        },
        'property_types': {},
        'price_ranges': {
            'under_800k': len([p for p in prices if p < 800000]),
            '800k_to_1m': len([p for p in prices if 800000 <= p < 1000000]),
            '1m_to_1.5m': len([p for p in prices if 1000000 <= p < 1500000]),
            'over_1.5m': len([p for p in prices if p >= 1500000])
        }
    }
    

    for beds in bedrooms:
        if beds is not None:
            analysis['bedroom_stats']['distribution'][str(beds)] = analysis['bedroom_stats']['distribution'].get(str(beds), 0) + 1
    

    for prop in properties:
        prop_type = prop.get('property_type', 'Unknown')
        analysis['property_types'][prop_type] = analysis['property_types'].get(prop_type, 0) + 1
    
    return analysis

@app.route('/login', methods=['GET', 'POST'])
def login():
    """Login page"""
    if request.method == 'POST':
        username = request.form['username']
        password = request.form['password']
        
        user = verify_password(username, password)
        if user:
            session['user_id'] = user[0]
            session['username'] = user[1]
            flash('Login successful!', 'success')
            return redirect(url_for('dashboard'))
        else:
            flash('Invalid username or password!', 'error')
    
    return render_template('login.html')

@app.route('/logout')
def logout():
    """Logout user"""
    session.clear()
    flash('You have been logged out.', 'info')
    return redirect(url_for('login'))

@app.route('/')
@login_required
def dashboard():
    """Main dashboard page"""
    return render_template('dashboard.html')

@app.route('/favicon.ico')
def favicon():
    """Return a simple favicon response"""
    return '', 204

def clean_property_data(prop):
    """Clean property data by replacing NaN values with None"""
    import math
    

    if 'attributes' in prop:
        for key, value in prop['attributes'].items():
            if isinstance(value, float) and math.isnan(value):
                prop['attributes'][key] = None
            elif value == 'nan' or value == 'None':
                prop['attributes'][key] = None
    

    for key, value in prop.items():
        if isinstance(value, float) and math.isnan(value):
            prop[key] = None
        elif value == 'nan' or value == 'None':
            prop[key] = None
    
    return prop

@app.route('/api/properties')
@login_required
def get_properties():
    """API endpoint to fetch and return property data"""
    suburb = request.args.get('suburb', 'Belmont North')
    data = fetch_property_data(suburb)
    
    if 'results' in data:

        for prop in data['results']:
            prop = clean_property_data(prop)
            

            price = prop.get('price', 0)
            prop['formatted_price'] = f"${price:,}" if price else "Price on request"
            
            land_size = prop.get('attributes', {}).get('land_size', 'N/A')
            if land_size and land_size not in ['None', 'nan', None]:
                prop['formatted_land_size'] = land_size
            else:
                prop['formatted_land_size'] = 'N/A'
            
            listing_date = prop.get('listing_date', '')
            if listing_date:
                try:
                    date_obj = datetime.strptime(listing_date, '%Y-%m-%d')
                    prop['formatted_date'] = date_obj.strftime('%d %b %Y')
                except:
                    prop['formatted_date'] = listing_date
            else:
                prop['formatted_date'] = 'N/A'
        
        analysis = analyze_property_data(data['results'])
        data['analysis'] = analysis
        
        return jsonify(data)
    else:
        return jsonify({'results': [], 'analysis': {}})

@app.route('/api/analytics')
@login_required
def get_analytics():
    """API endpoint to get property analytics"""
    suburb = request.args.get('suburb', 'Belmont North')
    data = fetch_property_data(suburb)
    
    if 'results' in data:
        analysis = analyze_property_data(data['results'])
        return jsonify(analysis)
    else:
        return jsonify({})

if __name__ == '__main__':
    init_db()
    app.run(debug=True, host='0.0.0.0', port=5000)
