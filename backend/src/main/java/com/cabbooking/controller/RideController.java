package com.cabbooking.controller;

import com.cabbooking.entity.Ride;
import com.cabbooking.repository.UserRepository;
import com.cabbooking.service.RideService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Map;

@RestController
@RequestMapping("/rides")
@RequiredArgsConstructor
public class RideController {

    private final RideService rideService;
    private final UserRepository userRepository;

    @PostMapping("/book")
    @PreAuthorize("hasRole('RIDER')")
    public ResponseEntity<Ride> bookRide(@Valid @RequestBody BookRideBody body, Authentication auth) {
        Long riderId = getUserId(auth);
        Ride ride = rideService.bookRide(
                riderId,
                body.pickupAddress(), new BigDecimal(String.valueOf(body.pickupLatitude())), new BigDecimal(String.valueOf(body.pickupLongitude())),
                body.dropoffAddress(), new BigDecimal(String.valueOf(body.dropoffLatitude())), new BigDecimal(String.valueOf(body.dropoffLongitude())),
                body.promoCode()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(ride);
    }

    @PostMapping("/{rideId}/accept")
    @PreAuthorize("hasRole('DRIVER')")
    public ResponseEntity<Ride> acceptRide(@PathVariable Long rideId, Authentication auth) {
        Long driverId = getDriverId(auth);
        return ResponseEntity.ok(rideService.acceptRide(driverId, rideId));
    }

    @PostMapping("/{rideId}/start")
    @PreAuthorize("hasRole('DRIVER')")
    public ResponseEntity<Ride> startRide(@PathVariable Long rideId, Authentication auth) {
        Long driverId = getDriverId(auth);
        return ResponseEntity.ok(rideService.startRide(driverId, rideId));
    }

    @PostMapping("/{rideId}/complete")
    @PreAuthorize("hasRole('DRIVER')")
    public ResponseEntity<Ride> completeRide(@PathVariable Long rideId, Authentication auth) {
        Long driverId = getDriverId(auth);
        return ResponseEntity.ok(rideService.completeRide(driverId, rideId));
    }

    @PostMapping("/{rideId}/cancel")
    public ResponseEntity<Ride> cancelRide(@PathVariable Long rideId,
                                            @RequestBody Map<String, String> body,
                                            Authentication auth) {
        Long userId = getUserId(auth);
        return ResponseEntity.ok(rideService.cancelRide(userId, rideId, body.get("reason")));
    }

    @GetMapping("/history/rider")
    @PreAuthorize("hasRole('RIDER')")
    public ResponseEntity<Page<Ride>> getRiderHistory(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Authentication auth) {
        Long riderId = getUserId(auth);
        return ResponseEntity.ok(rideService.getRiderHistory(riderId,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))));
    }

    @GetMapping("/history/driver")
    @PreAuthorize("hasRole('DRIVER')")
    public ResponseEntity<Page<Ride>> getDriverHistory(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Authentication auth) {
        Long driverId = getDriverId(auth);
        return ResponseEntity.ok(rideService.getDriverHistory(driverId,
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))));
    }

    private Long getUserId(Authentication auth) {
        return userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new RuntimeException("User not found"))
                .getId();
    }

    private Long getDriverId(Authentication auth) {
        return userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new RuntimeException("User not found"))
                .getDriverProfile().getId();
    }

    record BookRideBody(
            @NotBlank String pickupAddress,
            @NotNull Double pickupLatitude,
            @NotNull Double pickupLongitude,
            @NotBlank String dropoffAddress,
            @NotNull Double dropoffLatitude,
            @NotNull Double dropoffLongitude,
            String promoCode
    ) {}
}
