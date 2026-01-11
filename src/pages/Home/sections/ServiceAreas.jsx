import React from 'react';
import { MapPin, Truck, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import './ServiceAreas.css';

const ServiceAreas = () => {
  return (
    <section className="service-areas-section section bg-cream">
      <div className="container">
        <div className="service-areas-grid">
          {/* Content Side */}
          <div className="service-areas-content">
            <span className="section-subtitle">Where We Serve</span>
            <h2 className="section-title">
              Delivering Freshness Across <span className="text-golden">Madhya Pradesh</span>
            </h2>
            <p className="service-description">
              From our processing center in Bainganiya, we deliver farm-fresh grains to
              homes and businesses across Madhya Pradesh. Whether you're
              a household, retailer, or restaurant, we ensure timely delivery of quality
              products.
            </p>

            <div className="service-features">
              <div className="service-feature">
                <div className="service-feature-icon">
                  <Truck size={24} />
                </div>
                <div className="service-feature-text">
                  <h4>Fast Delivery</h4>
                  <p>Timely delivery across Madhya Pradesh</p>
                </div>
              </div>
              <div className="service-feature">
                <div className="service-feature-icon">
                  <MapPin size={24} />
                </div>
                <div className="service-feature-text">
                  <h4>Growing Network</h4>
                  <p>Expanding to serve you better</p>
                </div>
              </div>
            </div>

            <div className="service-cta">
              <Link to="/contact" className="btn btn-primary">
                Contact Us
              </Link>
              <a href="tel:+917489254540" className="btn btn-outline">
                <Phone size={18} />
                Call for Bulk Orders
              </a>
            </div>
          </div>

          {/* Map Side */}
          <div className="service-areas-map">
            <div className="map-container">
              {/* SVG Map Placeholder */}
              <div className="map-visual">
                <svg viewBox="0 0 400 350" fill="none" xmlns="http://www.w3.org/2000/svg">
                  {/* MP State Outline (simplified) */}
                  <path
                    d="M50 150 Q100 80 200 100 Q300 80 350 150 Q380 220 300 280 Q200 330 100 280 Q20 220 50 150Z"
                    fill="var(--color-primary-green)"
                    fillOpacity="0.1"
                    stroke="var(--color-primary-green)"
                    strokeWidth="2"
                  />

                  {/* Bainganiya - Center Hub */}
                  <circle cx="200" cy="180" r="15" fill="var(--color-golden-wheat)" />
                  <circle cx="200" cy="180" r="20" fill="var(--color-golden-wheat)" fillOpacity="0.3">
                    <animate attributeName="r" values="20;30;20" dur="2s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.3;0;0.3" dur="2s" repeatCount="indefinite" />
                  </circle>
                  <text x="200" y="210" textAnchor="middle" fill="var(--color-gray-700)" fontSize="12" fontWeight="600">Bainganiya</text>

                  {/* Delivery radius circles */}
                  <circle cx="200" cy="180" r="60" fill="none" stroke="var(--color-primary-green)" strokeWidth="1" strokeDasharray="4" opacity="0.3" />
                  <circle cx="200" cy="180" r="100" fill="none" stroke="var(--color-primary-green)" strokeWidth="1" strokeDasharray="4" opacity="0.2" />
                </svg>
              </div>

              {/* Info Card */}
              <div className="areas-list">
                <div className="area-item area-item-highlight">
                  <MapPin size={16} />
                  <div className="area-info">
                    <span className="area-city">Bainganiya, MP</span>
                    <span className="area-status">Our Hub</span>
                  </div>
                </div>
                <div className="area-item">
                  <Truck size={16} />
                  <div className="area-info">
                    <span className="area-city">Pan MP Delivery</span>
                    <span className="area-status">Available</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ServiceAreas;
