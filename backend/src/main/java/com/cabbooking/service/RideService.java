package com.cabbooking.service;

import com.cabbooking.entity.*;
import com.cabbooking.enums.DriverStatus;
import com.cabbooking.enums.RideStatus;
import com.cabbooking.exception.ResourceNotFoundException;
import com.cabbooking.exception.RideException;
import com.cabbooking.repository.*;
import com.cabbooking.websocket.RideWebSocketController;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class RideService {

    private final RideRepository rideRepository;
    private final UserRepository userRepository;
    private final DriverRepository driverRepository;
    private final PromoCodeRepository promoCodeRepository;
    private final RideWebSocketController webSocketController;
    private final FareCalculationService fareCalculationService;

    private static final double SEARCH_RADIUS_KM = 5.0;

    @Transactional
    public Ride bookRide(Long riderId, String pickupAddress, BigDecimal pickupLat, BigDecimal pickupLng,
                         String dropoffAddress, BigDecimal dropoffLat, BigDecimal dropoffLng,
                         String promoCode) {

        User rider = userRepository.findById(riderId)
                .orElseThrow(() -> new ResourceNotFoundException("Rider not found"));

        // Check if rider already has active ride
        rideRepository.findByRiderIdAndStatus(riderId, RideStatus.REQUESTED)
                .ifPresent(r -> { throw new RideException("You already have an active ride request"); });

        double distance = fareCalculationService.calculateDistance(
                pickupLat.doubleValue(), pickupLng.doubleValue(),
                dropoffLat.doubleValue(), dropoffLng.doubleValue()
        );

        BigDecimal estimatedFare = fareCalculationService.calculateFare(distance);
        BigDecimal discount = BigDecimal.ZERO;

        // Apply promo code
        if (promoCode != null && !promoCode.isBlank()) {
            PromoCode code = promoCodeRepository.findByCodeAndIsActive(promoCode, true)
                    .orElseThrow(() -> new RideException("Invalid or expired promo code"));

            if (code.getUsedCount() < code.getUsageLimit() && code.getExpiryDate().isAfter(LocalDateTime.now())) {
                discount = estimatedFare.multiply(code.getDiscountPercentage().divide(BigDecimal.valueOf(100)));
                discount = discount.min(code.getMaxDiscountAmount());
                code.setUsedCount(code.getUsedCount() + 1);
                promoCodeRepository.save(code);
            }
        }

        Ride ride = Ride.builder()
                .rider(rider)
                .pickupAddress(pickupAddress)
                .pickupLatitude(pickupLat)
                .pickupLongitude(pickupLng)
                .dropoffAddress(dropoffAddress)
                .dropoffLatitude(dropoffLat)
                .dropoffLongitude(dropoffLng)
                .status(RideStatus.REQUESTED)
                .estimatedFare(estimatedFare.subtract(discount))
                .distanceKm(distance)
                .estimatedDurationMinutes((int) (distance * 3))
                .requestedAt(LocalDateTime.now())
                .promoCode(promoCode)
                .discountAmount(discount)
                .build();

        ride = rideRepository.save(ride);

        // Notify nearby drivers via WebSocket
        List<Driver> nearbyDrivers = driverRepository.findNearbyAvailableDrivers(pickupLat, pickupLng, SEARCH_RADIUS_KM);
        webSocketController.notifyNearbyDrivers(nearbyDrivers, ride);

        log.info("Ride {} booked by rider {}", ride.getId(), riderId);
        return ride;
    }

    @Transactional
    public Ride acceptRide(Long driverId, Long rideId) {
        Driver driver = driverRepository.findById(driverId)
                .orElseThrow(() -> new ResourceNotFoundException("Driver not found"));

        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new ResourceNotFoundException("Ride not found"));

        if (ride.getStatus() != RideStatus.REQUESTED) {
            throw new RideException("Ride is no longer available");
        }

        if (driver.getStatus() != DriverStatus.AVAILABLE) {
            throw new RideException("Driver is not available");
        }

        ride.setDriver(driver);
        ride.setStatus(RideStatus.DRIVER_ASSIGNED);
        ride.setAcceptedAt(LocalDateTime.now());

        driver.setStatus(DriverStatus.ON_TRIP);
        driverRepository.save(driver);

        ride = rideRepository.save(ride);

        // Notify rider
        webSocketController.notifyRider(ride.getRider().getId(), "DRIVER_ASSIGNED", ride);

        log.info("Ride {} accepted by driver {}", rideId, driverId);
        return ride;
    }

    @Transactional
    public Ride startRide(Long driverId, Long rideId) {
        Ride ride = validateDriverRide(driverId, rideId);
        ride.setStatus(RideStatus.RIDE_STARTED);
        ride.setStartedAt(LocalDateTime.now());
        ride = rideRepository.save(ride);
        webSocketController.notifyRider(ride.getRider().getId(), "RIDE_STARTED", ride);
        return ride;
    }

    @Transactional
    public Ride completeRide(Long driverId, Long rideId) {
        Ride ride = validateDriverRide(driverId, rideId);
        ride.setStatus(RideStatus.RIDE_COMPLETED);
        ride.setCompletedAt(LocalDateTime.now());
        ride.setFinalFare(ride.getEstimatedFare());

        Driver driver = ride.getDriver();
        driver.setStatus(DriverStatus.AVAILABLE);
        driver.setTotalRides(driver.getTotalRides() + 1);
        driver.setTotalEarnings(driver.getTotalEarnings().add(ride.getFinalFare()));
        driverRepository.save(driver);

        ride = rideRepository.save(ride);
        webSocketController.notifyRider(ride.getRider().getId(), "RIDE_COMPLETED", ride);
        return ride;
    }

    @Transactional
    public Ride cancelRide(Long userId, Long rideId, String reason) {
        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new ResourceNotFoundException("Ride not found"));

        if (ride.getStatus() == RideStatus.RIDE_STARTED || ride.getStatus() == RideStatus.RIDE_COMPLETED) {
            throw new RideException("Cannot cancel a ride that has started or completed");
        }

        ride.setStatus(RideStatus.CANCELLED);
        ride.setCancellationReason(reason);

        if (ride.getDriver() != null) {
            Driver driver = ride.getDriver();
            driver.setStatus(DriverStatus.AVAILABLE);
            driverRepository.save(driver);
        }

        return rideRepository.save(ride);
    }

    public Page<Ride> getRiderHistory(Long riderId, Pageable pageable) {
        return rideRepository.findByRiderId(riderId, pageable);
    }

    public Page<Ride> getDriverHistory(Long driverId, Pageable pageable) {
        return rideRepository.findByDriverId(driverId, pageable);
    }

    private Ride validateDriverRide(Long driverId, Long rideId) {
        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new ResourceNotFoundException("Ride not found"));
        if (!ride.getDriver().getId().equals(driverId)) {
            throw new RideException("Unauthorized: You are not the assigned driver");
        }
        return ride;
    }
}
