// Global variables
let properties = [];
let filteredProperties = [];
let map;
let markers = [];
let currentView = 'grid';

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

async function initializeApp() {
    try {
        showLoading(true);
        await loadProperties();
        initializeMap();
        setupEventListeners();
        showLoading(false);
    } catch (error) {
        console.error('Error initializing app:', error);
        showError('Failed to load property data. Please try again.');
    }
}

// Load properties from API
async function loadProperties() {
    try {
        const suburb = document.getElementById('suburbSearch').value;
        const response = await fetch(`/api/properties?suburb=${encodeURIComponent(suburb)}`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        properties = data.results || [];
        filteredProperties = [...properties];
        
        renderProperties();
        renderAnalytics(data.analysis || {});
        updateMap();
    } catch (error) {
        console.error('Error loading properties:', error);
        showError('Failed to load property data. Please try again.');
        throw error;
    }
}

// Render property cards
function renderProperties() {
    const grid = document.getElementById('propertiesGrid');
    if (!grid) return;
    
    if (filteredProperties.length === 0) {
        grid.innerHTML = '<div class="no-properties"><i class="fas fa-home"></i><p>No properties found matching your criteria</p></div>';
        return;
    }
    
    grid.innerHTML = filteredProperties.map(property => createPropertyCard(property)).join('');
    
    // Add click event listeners to property cards
    document.querySelectorAll('.property-card').forEach(card => {
        card.addEventListener('click', () => openPropertyModal(card.dataset.propertyId));
    });
}

// Create property card HTML
function createPropertyCard(property) {
    const propertyId = property.gnaf_pid || Math.random().toString(36).substr(2, 9);
    property.id = propertyId;
    
    const bedrooms = property.attributes?.bedrooms || 0;
    const bathrooms = property.attributes?.bathrooms || 0;
    const garageSpaces = property.attributes?.garage_spaces || 0;
    const landSize = property.formatted_land_size || 'N/A';
    const description = property.attributes?.description || 'No description available';
    const shortDescription = description.length > 150 ? description.substring(0, 150) + '...' : description;
    
    return `
        <div class="property-card" data-property-id="${propertyId}">
            <div class="property-image">
                <i class="fas fa-home"></i>
            </div>
            <div class="property-content">
                <div class="property-price">${property.formatted_price || 'Price on request'}</div>
                <div class="property-address">${property.area_name || 'Address not available'}</div>
                <div class="property-details">
                    <div class="detail-item">
                        <i class="fas fa-bed"></i>
                        <span>${bedrooms} bed${bedrooms !== 1 ? 's' : ''}</span>
                    </div>
                    <div class="detail-item">
                        <i class="fas fa-bath"></i>
                        <span>${bathrooms} bath${bathrooms !== 1 ? 's' : ''}</span>
                    </div>
                    <div class="detail-item">
                        <i class="fas fa-car"></i>
                        <span>${garageSpaces} car${garageSpaces !== 1 ? 's' : ''}</span>
                    </div>
                </div>
                <div class="property-description">${shortDescription}</div>
                <div class="property-footer">
                    <div class="property-date">Listed: ${property.formatted_date || 'N/A'}</div>
                    <div class="property-type">${property.property_type || 'Property'}</div>
                </div>
            </div>
        </div>
    `;
}

// Render analytics dashboard
function renderAnalytics(analysis) {
    const grid = document.getElementById('analyticsGrid');
    if (!grid || !analysis) return;
    
    const priceStats = analysis.price_stats || {};
    const bedroomStats = analysis.bedroom_stats || {};
    const propertyTypes = analysis.property_types || {};
    const priceRanges = analysis.price_ranges || {};
    
    grid.innerHTML = `
        <div class="analytics-card">
            <h3>${analysis.total_properties || 0}</h3>
            <p>Total Properties</p>
        </div>
        <div class="analytics-card">
            <h3>$${formatNumber(priceStats.avg || 0)}</h3>
            <p>Average Price</p>
        </div>
        <div class="analytics-card">
            <h3>$${formatNumber(priceStats.median || 0)}</h3>
            <p>Median Price</p>
        </div>
        <div class="analytics-card">
            <h3>${bedroomStats.avg || 0}</h3>
            <p>Avg Bedrooms</p>
        </div>
        <div class="analytics-card">
            <h3>${analysis.land_stats?.avg || 0}m²</h3>
            <p>Avg Land Size</p>
        </div>
        <div class="analytics-card">
            <h3>${Object.keys(propertyTypes).length || 0}</h3>
            <p>Property Types</p>
        </div>
    `;
}

// Initialize map
function initializeMap() {
    if (map) return;
    
    map = L.map('map').setView([-33.015, 151.67], 13);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);
}

// Update map with property markers
function updateMap() {
    if (!map) return;
    
    // Clear existing markers
    markers.forEach(marker => map.removeLayer(marker));
    markers = [];
    
    if (filteredProperties.length === 0) return;
    
    // Add markers for each property
    filteredProperties.forEach(property => {
        const coords = property.coordinates;
        if (coords && coords.latitude && coords.longitude) {
            const marker = L.marker([coords.latitude, coords.longitude])
                .addTo(map)
                .bindPopup(`
                    <div style="min-width: 200px;">
                        <h4>${property.formatted_price || 'Price on request'}</h4>
                        <p><strong>${property.area_name || 'Address not available'}</strong></p>
                        <p>${property.attributes?.bedrooms || 0} bed, ${property.attributes?.bathrooms || 0} bath</p>
                        <p>${property.property_type || 'Property'}</p>
                    </div>
                `);
            
            markers.push(marker);
        }
    });
    
    // Fit map to show all markers
    if (markers.length > 0) {
        const group = new L.featureGroup(markers);
        map.fitBounds(group.getBounds().pad(0.1));
    }
}

// Setup event listeners
function setupEventListeners() {
    // Search functionality
    document.getElementById('searchBtn').addEventListener('click', loadProperties);
    document.getElementById('suburbSearch').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            loadProperties();
        }
    });
    
    // Filter functionality
    document.getElementById('priceFilter').addEventListener('change', applyFilters);
    document.getElementById('bedroomFilter').addEventListener('change', applyFilters);
    document.getElementById('propertyTypeFilter').addEventListener('change', applyFilters);
    document.getElementById('sortBy').addEventListener('change', applyFilters);
    
    // View toggle
    document.getElementById('gridViewBtn').addEventListener('click', () => switchView('grid'));
    document.getElementById('listViewBtn').addEventListener('click', () => switchView('list'));
    
    // Modal functionality
    const modal = document.getElementById('propertyModal');
    const closeBtn = document.querySelector('.close');
    
    closeBtn.addEventListener('click', closePropertyModal);
    window.addEventListener('click', function(e) {
        if (e.target === modal) {
            closePropertyModal();
        }
    });
}

// Apply filters and sorting
function applyFilters() {
    const priceFilter = document.getElementById('priceFilter').value;
    const bedroomFilter = document.getElementById('bedroomFilter').value;
    const propertyTypeFilter = document.getElementById('propertyTypeFilter').value;
    const sortBy = document.getElementById('sortBy').value;
    
    filteredProperties = [...properties];
    
    // Apply price filter
    if (priceFilter !== 'all') {
        filteredProperties = filteredProperties.filter(property => {
            const price = property.price || 0;
            switch (priceFilter) {
                case 'under-800k':
                    return price < 800000;
                case '800k-1m':
                    return price >= 800000 && price < 1000000;
                case '1m-1.5m':
                    return price >= 1000000 && price < 1500000;
                case 'over-1.5m':
                    return price >= 1500000;
                default:
                    return true;
            }
        });
    }
    
    // Apply bedroom filter
    if (bedroomFilter !== 'all') {
        const minBedrooms = parseInt(bedroomFilter);
        filteredProperties = filteredProperties.filter(property => {
            const bedrooms = property.attributes?.bedrooms || 0;
            return bedrooms >= minBedrooms;
        });
    }
    
    // Apply property type filter
    if (propertyTypeFilter !== 'all') {
        filteredProperties = filteredProperties.filter(property => {
            return property.property_type === propertyTypeFilter;
        });
    }
    
    // Apply sorting
    filteredProperties.sort((a, b) => {
        switch (sortBy) {
            case 'price-asc':
                return (a.price || 0) - (b.price || 0);
            case 'price-desc':
                return (b.price || 0) - (a.price || 0);
            case 'date-desc':
                return new Date(b.listing_date || 0) - new Date(a.listing_date || 0);
            case 'bedrooms-desc':
                return (b.attributes?.bedrooms || 0) - (a.attributes?.bedrooms || 0);
            default:
                return 0;
        }
    });
    
    renderProperties();
    updateMap();
}

// Switch between grid and list view
function switchView(view) {
    currentView = view;
    const grid = document.getElementById('propertiesGrid');
    const gridBtn = document.getElementById('gridViewBtn');
    const listBtn = document.getElementById('listViewBtn');
    
    if (view === 'grid') {
        grid.classList.remove('list-view');
        gridBtn.classList.add('active');
        listBtn.classList.remove('active');
    } else {
        grid.classList.add('list-view');
        listBtn.classList.add('active');
        gridBtn.classList.remove('active');
    }
}

// Open property modal
function openPropertyModal(propertyId) {
    const property = properties.find(p => p.id === propertyId);
    if (!property) return;
    
    const modal = document.getElementById('propertyModal');
    const content = document.getElementById('modalContent');
    
    const bedrooms = property.attributes?.bedrooms || 0;
    const bathrooms = property.attributes?.bathrooms || 0;
    const garageSpaces = property.attributes?.garage_spaces || 0;
    const landSize = property.formatted_land_size || 'N/A';
    const description = property.attributes?.description || 'No description available';
    
    content.innerHTML = `
        <div class="modal-header">
            <h2>${property.formatted_price || 'Price on request'}</h2>
            <p class="property-address">${property.area_name || 'Address not available'}</p>
        </div>
        <div class="modal-body">
            <div class="property-details-grid">
                <div class="detail-item">
                    <i class="fas fa-bed"></i>
                    <span>${bedrooms} Bedroom${bedrooms !== 1 ? 's' : ''}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-bath"></i>
                    <span>${bathrooms} Bathroom${bathrooms !== 1 ? 's' : ''}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-car"></i>
                    <span>${garageSpaces} Car Space${garageSpaces !== 1 ? 's' : ''}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-expand-arrows-alt"></i>
                    <span>${landSize}</span>
                </div>
            </div>
            <div class="property-description-full">
                <h3>Description</h3>
                <p>${description}</p>
            </div>
            <div class="property-info">
                <div class="info-item">
                    <strong>Property Type:</strong> ${property.property_type || 'N/A'}
                </div>
                <div class="info-item">
                    <strong>Listed:</strong> ${property.formatted_date || 'N/A'}
                </div>
                <div class="info-item">
                    <strong>Coordinates:</strong> ${property.coordinates?.latitude?.toFixed(6)}, ${property.coordinates?.longitude?.toFixed(6)}
                </div>
            </div>
        </div>
    `;
    
    modal.style.display = 'block';
}

// Close property modal
function closePropertyModal() {
    document.getElementById('propertyModal').style.display = 'none';
}

// Show/hide loading state
function showLoading(show) {
    const loading = document.getElementById('loading');
    const grid = document.getElementById('propertiesGrid');
    
    if (show) {
        loading.style.display = 'block';
        grid.style.display = 'none';
    } else {
        loading.style.display = 'none';
        grid.style.display = 'grid';
    }
}

// Show error message
function showError(message) {
    const grid = document.getElementById('propertiesGrid');
    grid.innerHTML = `<div class="error-message"><i class="fas fa-exclamation-triangle"></i><p>${message}</p></div>`;
}

// Format number with commas
function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// Add some additional CSS for modal and error states
const additionalCSS = `
    .modal-header {
        margin-bottom: 20px;
        padding-bottom: 15px;
        border-bottom: 2px solid #e0e6ed;
    }
    
    .modal-header h2 {
        color: #2c3e50;
        margin-bottom: 10px;
    }
    
    .property-details-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 15px;
        margin-bottom: 25px;
    }
    
    .property-description-full h3 {
        color: #2c3e50;
        margin-bottom: 15px;
    }
    
    .property-description-full p {
        line-height: 1.6;
        color: #6c757d;
    }
    
    .property-info {
        margin-top: 25px;
        padding-top: 20px;
        border-top: 1px solid #e0e6ed;
    }
    
    .info-item {
        margin-bottom: 10px;
        color: #6c757d;
    }
    
    .no-properties, .error-message {
        text-align: center;
        padding: 50px;
        color: #7f8c8d;
    }
    
    .no-properties i, .error-message i {
        font-size: 3rem;
        margin-bottom: 20px;
        display: block;
    }
    
    .error-message i {
        color: #e74c3c;
    }
`;

// Inject additional CSS
const style = document.createElement('style');
style.textContent = additionalCSS;
document.head.appendChild(style);
