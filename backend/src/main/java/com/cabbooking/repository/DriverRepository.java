package com.cabbooking.repository;

import com.cabbooking.entity.Driver;
import com.cabbooking.enums.DriverStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface DriverRepository extends JpaRepository<Driver, Long> {
    Optional<Driver> findByUserId(Long userId);
    Optional<Driver> findByLicenseNumber(String licenseNumber);
    Optional<Driver> findByVehiclePlateNumber(String plateNumber);
    List<Driver> findByStatus(DriverStatus status);
    List<Driver> findByIsApproved(Boolean isApproved);

    // Find nearby available drivers using Haversine formula
    @Query(value = """
    SELECT * FROM drivers d
    WHERE d.status = 'AVAILABLE'
    AND d.is_approved = 1
    AND (
        6371 * ACOS(
            COS((:lat * 3.14159265358979 / 180)) * COS((d.current_latitude * 3.14159265358979 / 180))
            * COS((d.current_longitude * 3.14159265358979 / 180) - (:lng * 3.14159265358979 / 180))
            + SIN((:lat * 3.14159265358979 / 180)) * SIN((d.current_latitude * 3.14159265358979 / 180))
        )
    ) < :radiusKm
    ORDER BY (
        6371 * ACOS(
            COS((:lat * 3.14159265358979 / 180)) * COS((d.current_latitude * 3.14159265358979 / 180))
            * COS((d.current_longitude * 3.14159265358979 / 180) - (:lng * 3.14159265358979 / 180))
            + SIN((:lat * 3.14159265358979 / 180)) * SIN((d.current_latitude * 3.14159265358979 / 180))
        )
    ) ASC
    FETCH FIRST 10 ROWS ONLY
    """, nativeQuery = true)
    List<Driver> findNearbyAvailableDrivers(
            @Param("lat") BigDecimal latitude,
            @Param("lng") BigDecimal longitude,
            @Param("radiusKm") Double radiusKm
    );
}
