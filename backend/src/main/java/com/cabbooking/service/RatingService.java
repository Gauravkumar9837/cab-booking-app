package com.cabbooking.service;

import com.cabbooking.entity.Driver;
import com.cabbooking.entity.Rating;
import com.cabbooking.entity.Ride;
import com.cabbooking.entity.User;
import com.cabbooking.enums.RideStatus;
import com.cabbooking.exception.ResourceNotFoundException;
import com.cabbooking.exception.RideException;
import com.cabbooking.repository.DriverRepository;
import com.cabbooking.repository.RatingRepository;
import com.cabbooking.repository.RideRepository;
import com.cabbooking.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class RatingService {

    private final RatingRepository ratingRepository;
    private final RideRepository rideRepository;
    private final DriverRepository driverRepository;
    private final UserRepository userRepository;

    @Transactional
    public Rating submitRating(Long riderId, Long rideId, Integer ratingValue, String comment) {
        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new ResourceNotFoundException("Ride not found"));

        if (!ride.getRider().getId().equals(riderId)) {
            throw new RideException("You can only rate your own rides");
        }

        if (ride.getStatus() != RideStatus.PAYMENT_COMPLETED && ride.getStatus() != RideStatus.RIDE_COMPLETED) {
            throw new RideException("You can only rate completed rides");
        }

        if (ratingRepository.findByRideId(rideId).isPresent()) {
            throw new RideException("You have already rated this ride");
        }

        User rider = userRepository.findById(riderId)
                .orElseThrow(() -> new ResourceNotFoundException("Rider not found"));

        Rating rating = Rating.builder()
                .ride(ride)
                .driver(ride.getDriver())
                .rider(rider)
                .ratingValue(ratingValue)
                .comment(comment)
                .build();

        rating = ratingRepository.save(rating);

        // Update driver's average rating
        updateDriverRating(ride.getDriver().getId());

        return rating;
    }

    private void updateDriverRating(Long driverId) {
        Driver driver = driverRepository.findById(driverId)
                .orElseThrow(() -> new ResourceNotFoundException("Driver not found"));

        Double avgRating = ratingRepository.calculateAverageRating(driverId);
        driver.setAverageRating(avgRating != null ? avgRating : 0.0);
        driverRepository.save(driver);
    }

    public List<Rating> getDriverRatings(Long driverId) {
        return ratingRepository.findByDriverId(driverId);
    }
}
