package com.cabbooking.service;

import com.cabbooking.entity.Payment;
import com.cabbooking.entity.Ride;
import com.cabbooking.entity.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;

    @Async
    public void sendWelcomeEmail(User user) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setTo(user.getEmail());
            message.setSubject("Welcome to CabBooking! 🚖");
            message.setText(String.format("""
                    Dear %s,
                    
                    Welcome to CabBooking! Your account has been successfully created.
                    
                    You can now book rides, track your driver in real-time, and make secure payments.
                    
                    Thank you for joining us!
                    
                    Best regards,
                    The CabBooking Team
                    """, user.getFullName()));
            mailSender.send(message);
            log.info("Welcome email sent to {}", user.getEmail());
        } catch (Exception e) {
            log.error("Failed to send welcome email: {}", e.getMessage());
        }
    }

    @Async
    public void sendPaymentReceiptEmail(Ride ride, Payment payment) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setTo(ride.getRider().getEmail());
            message.setSubject("CabBooking - Payment Receipt #" + payment.getId());
            message.setText(String.format("""
                    Dear %s,
                    
                    Your payment has been successfully processed!
                    
                    Ride Details:
                    ─────────────────────────
                    Ride ID: #%d
                    From: %s
                    To: %s
                    Distance: %.2f km
                    
                    Payment Details:
                    ─────────────────────────
                    Amount Paid: $%.2f
                    Payment ID: %s
                    Date: %s
                    
                    Thank you for riding with us!
                    
                    Best regards,
                    The CabBooking Team
                    """,
                    ride.getRider().getFullName(),
                    ride.getId(),
                    ride.getPickupAddress(),
                    ride.getDropoffAddress(),
                    ride.getDistanceKm(),
                    payment.getAmount(),
                    payment.getStripePaymentIntentId(),
                    payment.getPaidAt().toString()
            ));
            mailSender.send(message);
        } catch (Exception e) {
            log.error("Failed to send receipt email: {}", e.getMessage());
        }
    }

    @Async
    public void sendRideConfirmationEmail(Ride ride) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setTo(ride.getRider().getEmail());
            message.setSubject("Ride Confirmed - Driver is on the way! 🚖");
            message.setText(String.format("""
                    Hi %s,
                    
                    Your ride has been confirmed! Your driver is on the way.
                    
                    Driver: %s
                    Vehicle: %s %s (%s)
                    Estimated Fare: $%.2f
                    
                    Thank you for choosing CabBooking!
                    """,
                    ride.getRider().getFullName(),
                    ride.getDriver().getUser().getFullName(),
                    ride.getDriver().getVehicleColor(),
                    ride.getDriver().getVehicleModel(),
                    ride.getDriver().getVehiclePlateNumber(),
                    ride.getEstimatedFare()
            ));
            mailSender.send(message);
        } catch (Exception e) {
            log.error("Failed to send confirmation email: {}", e.getMessage());
        }
    }
}
