# Microburbs Property Dashboard

**Login Credentials:** Username: `admin` | Password: `microburbs`

A modern, responsive property dashboard built with Flask and Bootstrap that integrates with the Microburbs API to display property data, analytics, and interactive maps.

## Features

- 🔐 **Secure Authentication** - SQLite-based user authentication system
- 📊 **Real-time Analytics** - Market statistics and property insights
- 🗺️ **Interactive Maps** - Property locations with Leaflet.js integration
- 📱 **Fully Responsive** - Optimized for desktop, tablet, and mobile devices
- 🎨 **Modern UI** - Clean, professional design with Bootstrap 5
- 🔍 **Property Search** - Filter and sort properties by various criteria
- 📋 **Detailed Property Views** - Modal popups with comprehensive property information

## Screenshots

### Login Page
![Login Page](images/login%20page.png)
*Secure login interface with modern design and user authentication*

### Main Dashboard
![Main Dashboard](images/main%20dashboard%20page.png)
*Comprehensive dashboard showing property analytics, listings, and interactive map*

### Responsive Design
![Responsive View](images/responsive%20view%20of%20the%20site.png)
*Mobile-optimized layout that adapts seamlessly across all device sizes*

### Property Details Modal
![Property Modal](images/view%20when%20clicked%20on%20card.png)
*Detailed property information popup with map integration and comprehensive data*

## Quick Start

### Prerequisites
- Python 3.7+
- pip (Python package installer)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd microburbs
   ```

2. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

3. **Run the application**
   ```bash
   python app.py
   ```

4. **Access the dashboard**
   - Open your browser and navigate to `http://localhost:5000`
   - Use the provided credentials to log in

## Technology Stack

- **Backend:** Flask (Python)
- **Frontend:** HTML5, CSS3, JavaScript (ES6+)
- **UI Framework:** Bootstrap 5
- **Database:** SQLite
- **Maps:** Leaflet.js
- **API Integration:** Microburbs Property API

## Project Structure

```
microburbs/
├── app.py                 # Flask application
├── requirements.txt       # Python dependencies
├── microburbs.db         # SQLite database
├── templates/
│   ├── dashboard.html    # Main dashboard template
│   └── login.html        # Login page template
├── static/
│   └── dashboard.js      # Frontend JavaScript
├── images/               # Screenshots and assets
└── README.md            # This file
```

## Key Features Explained

### Authentication System
- Secure password hashing using SHA256
- Session-based authentication
- Protected routes with decorators
- Default admin account included

### Property Management
- Real-time data fetching from Microburbs API
- Advanced filtering and sorting capabilities
- Property cards with essential information
- Detailed modal views with maps

### Analytics Dashboard
- Market statistics and trends
- Property type distribution
- Price range analysis
- Bedroom and bathroom statistics

### Interactive Maps
- Property location visualization
- Clickable markers with property details
- Responsive map containers
- Integration with OpenStreetMap

### Responsive Design
- Mobile-first approach
- Collapsible sidebar navigation
- Touch-friendly interface
- Optimized for all screen sizes

## API Integration

The dashboard integrates with the Microburbs API to fetch real-time property data:

```python
# API Configuration
url = "https://www.microburbs.com.au/report_generator/api/suburb/properties"
params = {"suburb": "Belmont North"}
headers = {
    "Authorization": "Bearer test",
    "Content-Type": "application/json"
}
```

## Customization

### Adding New Property Filters
1. Update the filter section in `dashboard.html`
2. Add corresponding JavaScript logic in `dashboard.js`
3. Modify the backend filtering logic in `app.py`

### Styling Modifications
- Main styles are in the `<style>` section of `dashboard.html`
- Bootstrap classes can be customized
- CSS variables are defined for easy theme changes

### Database Modifications
- User management functions are in `app.py`
- Database schema can be extended in the `init_db()` function

## Browser Support

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support or questions, please contact the development team or create an issue in the repository.

---

*Built with ❤️ for property market analysis and visualization*