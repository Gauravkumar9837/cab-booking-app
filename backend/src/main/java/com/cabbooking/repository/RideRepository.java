package com.cabbooking.repository;

import com.cabbooking.entity.Ride;
import com.cabbooking.enums.RideStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface RideRepository extends JpaRepository<Ride, Long> {
    List<Ride> findByRiderIdOrderByCreatedAtDesc(Long riderId);
    List<Ride> findByDriverIdOrderByCreatedAtDesc(Long driverId);
    Page<Ride> findByRiderId(Long riderId, Pageable pageable);
    Page<Ride> findByDriverId(Long driverId, Pageable pageable);
    List<Ride> findByStatus(RideStatus status);
    Optional<Ride> findByRiderIdAndStatus(Long riderId, RideStatus status);
    Optional<Ride> findByDriverIdAndStatus(Long driverId, RideStatus status);

    @Query("SELECT r FROM Ride r WHERE r.status IN :statuses ORDER BY r.createdAt DESC")
    List<Ride> findByStatusIn(@Param("statuses") List<RideStatus> statuses);

    @Query("SELECT COUNT(r) FROM Ride r WHERE r.driver.id = :driverId AND r.status = 'RIDE_COMPLETED'")
    Long countCompletedRidesByDriver(@Param("driverId") Long driverId);

    @Query("SELECT COUNT(r) FROM Ride r WHERE r.createdAt BETWEEN :start AND :end")
    Long countRidesInPeriod(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);
}
