package com.cabbooking.websocket;

import com.cabbooking.entity.Driver;
import com.cabbooking.entity.Ride;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Controller
@RequiredArgsConstructor
@Slf4j
public class RideWebSocketController {

    private final SimpMessagingTemplate messagingTemplate;

    @MessageMapping("/driver/location")
    @SendTo("/topic/driver-location")
    public Map<String, Object> updateDriverLocation(Map<String, Object> locationData) {
        log.debug("Driver location update received: {}", locationData);
        return locationData;
    }

    @MessageMapping("/ride/status")
    @SendTo("/topic/ride-status")
    public Map<String, Object> broadcastRideStatus(Map<String, Object> statusData) {
        return statusData;
    }

    public void notifyNearbyDrivers(List<Driver> drivers, Ride ride) {
        Map<String, Object> rideData = buildRideNotification(ride);
        rideData.put("type", "NEW_RIDE_REQUEST");

        for (Driver driver : drivers) {
            messagingTemplate.convertAndSendToUser(
                    driver.getUser().getEmail(),
                    "/queue/ride-request",
                    rideData
            );
        }
        log.info("Notified {} nearby drivers about ride {}", drivers.size(), ride.getId());
    }

    public void notifyRider(Long riderId, String eventType, Ride ride) {
        Map<String, Object> notification = buildRideNotification(ride);
        notification.put("type", eventType);

        messagingTemplate.convertAndSendToUser(
                ride.getRider().getEmail(),
                "/queue/ride-update",
                notification
        );
        log.debug("Notified rider {} about event {}", riderId, eventType);
    }

    public void sendDriverLocationUpdate(String riderEmail, Long driverId,
                                          BigDecimal lat, BigDecimal lng) {
        Map<String, Object> location = new HashMap<>();
        location.put("driverId", driverId);
        location.put("latitude", lat);
        location.put("longitude", lng);
        location.put("timestamp", System.currentTimeMillis());

        messagingTemplate.convertAndSendToUser(riderEmail, "/queue/driver-location", location);
    }

    public void broadcastSOSAlert(Long rideId, Long userId, BigDecimal lat, BigDecimal lng) {
        Map<String, Object> alert = new HashMap<>();
        alert.put("type", "SOS_ALERT");
        alert.put("rideId", rideId);
        alert.put("userId", userId);
        alert.put("latitude", lat);
        alert.put("longitude", lng);
        alert.put("timestamp", System.currentTimeMillis());

        messagingTemplate.convertAndSend("/topic/sos-alerts", alert);
        log.warn("SOS Alert broadcast for ride {} by user {}", rideId, userId);
    }

    private Map<String, Object> buildRideNotification(Ride ride) {
        Map<String, Object> data = new HashMap<>();
        data.put("rideId", ride.getId());
        data.put("status", ride.getStatus());
        data.put("pickupAddress", ride.getPickupAddress());
        data.put("dropoffAddress", ride.getDropoffAddress());
        data.put("estimatedFare", ride.getEstimatedFare());
        data.put("distanceKm", ride.getDistanceKm());

        if (ride.getDriver() != null) {
            Map<String, Object> driverInfo = new HashMap<>();
            driverInfo.put("id", ride.getDriver().getId());
            driverInfo.put("name", ride.getDriver().getUser().getFullName());
            driverInfo.put("phone", ride.getDriver().getUser().getPhoneNumber());
            driverInfo.put("vehicleModel", ride.getDriver().getVehicleModel());
            driverInfo.put("vehiclePlate", ride.getDriver().getVehiclePlateNumber());
            driverInfo.put("rating", ride.getDriver().getAverageRating());
            data.put("driver", driverInfo);
        }
        return data;
    }
}
