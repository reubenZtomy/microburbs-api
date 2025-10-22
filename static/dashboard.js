// Global variables
let properties = [];
let filteredProperties = [];
let map;
let markers = [];
let modalMap;
let modalMarkers = [];
let currentView = 'grid';
let currentSection = 'dashboard';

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
        grid.innerHTML = `
            <div class="col-12">
                <div class="card text-center py-5">
                    <div class="card-body">
                        <i class="fas fa-home fa-3x text-muted mb-3"></i>
                        <h5 class="text-muted">No properties found</h5>
                        <p class="text-muted">Try adjusting your search criteria</p>
                    </div>
                </div>
            </div>
        `;
        return;
    }
    
    const columns = currentView === 'grid' ? 'col-md-6 col-lg-4' : 'col-12';
    grid.innerHTML = filteredProperties.map(property => createPropertyCard(property, columns)).join('');
    
    // Add click event listeners to property cards
    document.querySelectorAll('.property-card').forEach(card => {
        card.addEventListener('click', () => openPropertyModal(card.dataset.propertyId));
    });
}

// Create property card HTML
function createPropertyCard(property, columns) {
    const propertyId = property.gnaf_pid || Math.random().toString(36).substr(2, 9);
    property.id = propertyId;
    
    const bedrooms = property.attributes?.bedrooms || 0;
    const bathrooms = property.attributes?.bathrooms || 0;
    const garageSpaces = property.attributes?.garage_spaces || 0;
    const landSize = property.formatted_land_size || 'N/A';
    const description = property.attributes?.description || 'No description available';
    const shortDescription = description.length > 100 ? description.substring(0, 100) + '...' : description;
    
    return `
        <div class="${columns} mb-4">
            <div class="property-card" data-property-id="${propertyId}">
                <div class="property-image">
                    <i class="fas fa-home"></i>
                </div>
                <div class="card-body">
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
                    <p class="card-text text-muted small">${shortDescription}</p>
                    <div class="d-flex justify-content-between align-items-center">
                        <small class="text-muted">${property.formatted_date || 'N/A'}</small>
                        <span class="badge bg-primary">${property.property_type || 'Property'}</span>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Render analytics dashboard
function renderAnalytics(analysis) {
    const container = document.getElementById('analyticsCards');
    if (!container || !analysis) return;
    
    const priceStats = analysis.price_stats || {};
    const bedroomStats = analysis.bedroom_stats || {};
    const propertyTypes = analysis.property_types || {};
    
    container.innerHTML = `
        <div class="col-md-3 mb-3">
            <div class="stats-card">
                <div class="stats-icon" style="background: linear-gradient(135deg, #667eea, #764ba2);">
                    <i class="fas fa-home"></i>
                </div>
                <div class="stats-number">${analysis.total_properties || 0}</div>
                <div class="stats-label">Total Properties</div>
            </div>
        </div>
        <div class="col-md-3 mb-3">
            <div class="stats-card">
                <div class="stats-icon" style="background: linear-gradient(135deg, #28a745, #20c997);">
                    <i class="fas fa-dollar-sign"></i>
                </div>
                <div class="stats-number">$${formatNumber(priceStats.avg || 0)}</div>
                <div class="stats-label">Average Price</div>
            </div>
        </div>
        <div class="col-md-3 mb-3">
            <div class="stats-card">
                <div class="stats-icon" style="background: linear-gradient(135deg, #fd7e14, #ffc107);">
                    <i class="fas fa-bed"></i>
                </div>
                <div class="stats-number">${bedroomStats.avg || 0}</div>
                <div class="stats-label">Avg Bedrooms</div>
            </div>
        </div>
        <div class="col-md-3 mb-3">
            <div class="stats-card">
                <div class="stats-icon" style="background: linear-gradient(135deg, #dc3545, #e83e8c);">
                    <i class="fas fa-chart-pie"></i>
                </div>
                <div class="stats-number">${Object.keys(propertyTypes).length || 0}</div>
                <div class="stats-label">Property Types</div>
            </div>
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
                        <h6>${property.formatted_price || 'Price on request'}</h6>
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
    // Sidebar toggle
    document.getElementById('sidebarToggle').addEventListener('click', toggleSidebar);
    
    // Sidebar navigation
    document.querySelectorAll('.sidebar-menu .nav-link').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const section = this.dataset.section;
            showSection(section);
            
            // Update active state
            document.querySelectorAll('.sidebar-menu .nav-link').forEach(l => l.classList.remove('active'));
            this.classList.add('active');
        });
    });
    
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
    
    // Close mobile sidebar when clicking outside
    document.addEventListener('click', function(e) {
        const sidebar = document.getElementById('sidebar');
        const sidebarToggle = document.getElementById('sidebarToggle');
        
        if (window.innerWidth <= 768 && 
            sidebar.classList.contains('show') && 
            !sidebar.contains(e.target) && 
            !sidebarToggle.contains(e.target)) {
            sidebar.classList.remove('show');
        }
    });
}

// Toggle sidebar
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.getElementById('mainContent');
    
    // Check if we're on mobile
    if (window.innerWidth <= 768) {
        sidebar.classList.toggle('show');
    } else {
        sidebar.classList.toggle('collapsed');
        mainContent.classList.toggle('expanded');
    }
}

// Show specific section
function showSection(section) {
    // Hide all sections
    document.querySelectorAll('.content-section').forEach(s => s.style.display = 'none');
    
    // Show selected section
    const targetSection = document.getElementById(section + '-section');
    if (targetSection) {
        targetSection.style.display = 'block';
        currentSection = section;
        
        // Update map when switching sections
        setTimeout(() => {
            if (map) {
                map.invalidateSize();
                updateMap();
            }
        }, 100);
    }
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
    const gridBtn = document.getElementById('gridViewBtn');
    const listBtn = document.getElementById('listViewBtn');
    
    if (view === 'grid') {
        gridBtn.classList.add('active');
        listBtn.classList.remove('active');
    } else {
        listBtn.classList.add('active');
        gridBtn.classList.remove('active');
    }
    
    renderProperties();
}

// Open property modal with detailed information and map
function openPropertyModal(propertyId) {
    const property = properties.find(p => p.id === propertyId);
    if (!property) return;
    
    // Populate modal with property data
    document.getElementById('modalPrice').textContent = property.formatted_price || 'Price on request';
    document.getElementById('modalAddress').textContent = property.area_name || 'Address not available';
    document.getElementById('modalBedrooms').textContent = property.attributes?.bedrooms || 0;
    document.getElementById('modalBathrooms').textContent = property.attributes?.bathrooms || 0;
    document.getElementById('modalGarage').textContent = property.attributes?.garage_spaces || 0;
    document.getElementById('modalDescription').textContent = property.attributes?.description || 'No description available';
    document.getElementById('modalPropertyType').textContent = property.property_type || 'N/A';
    document.getElementById('modalLandSize').textContent = property.formatted_land_size || 'N/A';
    document.getElementById('modalListedDate').textContent = property.formatted_date || 'N/A';
    document.getElementById('modalSA1').textContent = property.address?.sa1 || 'N/A';
    document.getElementById('modalGNAF').textContent = property.gnaf_pid || 'N/A';
    
    // Set coordinates
    const coords = property.coordinates;
    if (coords && coords.latitude && coords.longitude) {
        document.getElementById('modalCoordinates').textContent = 
            `${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)}`;
    } else {
        document.getElementById('modalCoordinates').textContent = 'N/A';
    }
    
    // Initialize modal map
    initializeModalMap(property);
    
    // Show the modal
    const modal = new bootstrap.Modal(document.getElementById('propertyModal'));
    modal.show();
    
    // Clean up modal map when modal is hidden
    document.getElementById('propertyModal').addEventListener('hidden.bs.modal', function() {
        if (modalMap) {
            modalMap.remove();
            modalMap = null;
        }
        modalMarkers = [];
    });
}

// Initialize map in modal
function initializeModalMap(property) {
    // Clear existing modal map
    if (modalMap) {
        modalMap.remove();
    }
    
    // Clear existing markers
    modalMarkers.forEach(marker => {
        if (modalMap) modalMap.removeLayer(marker);
    });
    modalMarkers = [];
    
    const coords = property.coordinates;
    if (!coords || !coords.latitude || !coords.longitude) {
        // Show message if no coordinates
        document.getElementById('modalMap').innerHTML = 
            '<div class="d-flex align-items-center justify-content-center h-100 text-muted"><i class="fas fa-map-marker-alt fa-2x me-2"></i>Location not available</div>';
        return;
    }
    
    // Create new map
    modalMap = L.map('modalMap').setView([coords.latitude, coords.longitude], 15);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(modalMap);
    
    // Add marker for this property
    const marker = L.marker([coords.latitude, coords.longitude])
        .addTo(modalMap)
        .bindPopup(`
            <div style="min-width: 200px;">
                <h6>${property.formatted_price || 'Price on request'}</h6>
                <p><strong>${property.area_name || 'Address not available'}</strong></p>
                <p>${property.attributes?.bedrooms || 0} bed, ${property.attributes?.bathrooms || 0} bath</p>
                <p>${property.property_type || 'Property'}</p>
            </div>
        `);
    
    modalMarkers.push(marker);
    
    // Open popup by default
    marker.openPopup();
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
        grid.style.display = 'flex';
    }
}

// Show error message
function showError(message) {
    const grid = document.getElementById('propertiesGrid');
    grid.innerHTML = `
        <div class="col-12">
            <div class="alert alert-danger" role="alert">
                <i class="fas fa-exclamation-triangle me-2"></i>
                ${message}
            </div>
        </div>
    `;
}

// Format number with commas
function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
