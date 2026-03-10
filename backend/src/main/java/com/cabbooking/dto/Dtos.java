package com.cabbooking.dto;

import com.cabbooking.enums.UserRole;
import jakarta.validation.constraints.*;
import lombok.*;

// ======================== AUTH DTOs ========================

@Data @Builder @NoArgsConstructor @AllArgsConstructor
class RegisterRequest {
    @NotBlank(message = "Full name is required")
    private String fullName;

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    private String email;

    @NotBlank(message = "Password is required")
    @Size(min = 8, message = "Password must be at least 8 characters")
    private String password;

    @Pattern(regexp = "^[+]?[0-9]{10,15}$", message = "Invalid phone number")
    private String phoneNumber;

    @NotNull(message = "Role is required")
    private UserRole role;
}

@Data @Builder @NoArgsConstructor @AllArgsConstructor
class LoginRequest {
    @NotBlank(message = "Email is required")
    @Email
    private String email;

    @NotBlank(message = "Password is required")
    private String password;
}

@Data @Builder @NoArgsConstructor @AllArgsConstructor
class AuthResponse {
    private String accessToken;
    private String refreshToken;
    private String tokenType = "Bearer";
    private UserResponse user;
}

@Data @Builder @NoArgsConstructor @AllArgsConstructor
class UserResponse {
    private Long id;
    private String fullName;
    private String email;
    private String phoneNumber;
    private UserRole role;
    private String profilePicture;
    private Boolean isActive;
}

// ======================== RIDE DTOs ========================

@Data @Builder @NoArgsConstructor @AllArgsConstructor
class RideRequest {
    @NotBlank
    private String pickupAddress;
    @NotNull
    private Double pickupLatitude;
    @NotNull
    private Double pickupLongitude;
    @NotBlank
    private String dropoffAddress;
    @NotNull
    private Double dropoffLatitude;
    @NotNull
    private Double dropoffLongitude;
    private String promoCode;
}

@Data @Builder @NoArgsConstructor @AllArgsConstructor
class RideResponse {
    private Long id;
    private String pickupAddress;
    private String dropoffAddress;
    private String status;
    private Double estimatedFare;
    private Double finalFare;
    private Double distanceKm;
    private Integer estimatedDurationMinutes;
    private DriverInfo driverInfo;
    private String requestedAt;
    private String completedAt;
}

@Data @Builder @NoArgsConstructor @AllArgsConstructor
class DriverInfo {
    private Long id;
    private String name;
    private String vehicleModel;
    private String vehiclePlateNumber;
    private String vehicleColor;
    private Double averageRating;
    private String phone;
}

// ======================== PAYMENT DTOs ========================

@Data @Builder @NoArgsConstructor @AllArgsConstructor
class PaymentIntentRequest {
    @NotNull
    private Long rideId;
}

@Data @Builder @NoArgsConstructor @AllArgsConstructor
class PaymentIntentResponse {
    private String clientSecret;
    private String paymentIntentId;
    private Double amount;
    private String currency;
}

// ======================== RATING DTOs ========================

@Data @Builder @NoArgsConstructor @AllArgsConstructor
class RatingRequest {
    @NotNull
    private Long rideId;
    @NotNull @Min(1) @Max(5)
    private Integer ratingValue;
    @Size(max = 500)
    private String comment;
}

// ======================== DRIVER DTOs ========================

@Data @Builder @NoArgsConstructor @AllArgsConstructor
class DriverRegistrationRequest {
    @NotBlank
    private String licenseNumber;
    @NotBlank
    private String vehicleModel;
    @NotBlank
    private String vehiclePlateNumber;
    @NotBlank
    private String vehicleColor;
    @NotNull
    private Integer vehicleYear;
}

@Data @Builder @NoArgsConstructor @AllArgsConstructor
class LocationUpdateRequest {
    @NotNull
    private Double latitude;
    @NotNull
    private Double longitude;
}

// ======================== ADMIN DTOs ========================

@Data @Builder @NoArgsConstructor @AllArgsConstructor
class AdminDashboardStats {
    private Long totalUsers;
    private Long totalDrivers;
    private Long totalRides;
    private Double totalRevenue;
    private Long activeRides;
    private Long pendingDriverApprovals;
}
