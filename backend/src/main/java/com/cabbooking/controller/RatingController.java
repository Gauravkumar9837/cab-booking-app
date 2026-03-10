package com.cabbooking.controller;

import com.cabbooking.entity.Rating;
import com.cabbooking.repository.UserRepository;
import com.cabbooking.service.RatingService;
import jakarta.validation.constraints.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/ratings")
@RequiredArgsConstructor
public class RatingController {

    private final RatingService ratingService;
    private final UserRepository userRepository;

    @PostMapping
    @PreAuthorize("hasRole('RIDER')")
    public ResponseEntity<Rating> submitRating(@RequestBody RatingBody body, Authentication auth) {
        Long riderId = userRepository.findByEmail(auth.getName()).orElseThrow().getId();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ratingService.submitRating(riderId, body.rideId(), body.ratingValue(), body.comment()));
    }

    @GetMapping("/driver/{driverId}")
    public ResponseEntity<List<Rating>> getDriverRatings(@PathVariable Long driverId) {
        return ResponseEntity.ok(ratingService.getDriverRatings(driverId));
    }

    record RatingBody(
            @NotNull Long rideId,
            @NotNull @Min(1) @Max(5) Integer ratingValue,
            @Size(max = 500) String comment
    ) {}
}
