package com.cabbooking.service;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Service
public class FareCalculationService {

    private static final double BASE_FARE = 2.50;
    private static final double PRICE_PER_KM = 1.20;
    private static final double PRICE_PER_MINUTE = 0.25;
    private static final double MINIMUM_FARE = 5.0;
    private static final double EARTH_RADIUS_KM = 6371.0;

    public BigDecimal calculateFare(double distanceKm) {
        double estimatedMinutes = distanceKm * 3; // avg 20km/h in city
        double fare = BASE_FARE + (distanceKm * PRICE_PER_KM) + (estimatedMinutes * PRICE_PER_MINUTE);
        fare = Math.max(fare, MINIMUM_FARE);
        return BigDecimal.valueOf(fare).setScale(2, RoundingMode.HALF_UP);
    }

    /**
     * Haversine formula to calculate distance between two GPS coordinates
     */
    public double calculateDistance(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);

        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);

        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return EARTH_RADIUS_KM * c;
    }

    public BigDecimal applyPeakHourSurcharge(BigDecimal baseFare, int hour) {
        // Peak hours: 8-10 AM and 5-8 PM
        if ((hour >= 8 && hour <= 10) || (hour >= 17 && hour <= 20)) {
            return baseFare.multiply(BigDecimal.valueOf(1.3)).setScale(2, RoundingMode.HALF_UP);
        }
        return baseFare;
    }
}
