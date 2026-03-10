package com.cabbooking.service;

import com.cabbooking.entity.Payment;
import com.cabbooking.entity.Ride;
import com.cabbooking.enums.PaymentStatus;
import com.cabbooking.enums.RideStatus;
import com.cabbooking.exception.ResourceNotFoundException;
import com.cabbooking.repository.PaymentRepository;
import com.cabbooking.repository.RideRepository;
import com.stripe.Stripe;
import com.stripe.exception.StripeException;
import com.stripe.model.PaymentIntent;
import com.stripe.net.Webhook;
import com.stripe.param.PaymentIntentCreateParams;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final RideRepository rideRepository;
    private final EmailService emailService;

    @Value("${stripe.api.key}")
    private String stripeApiKey;

    @Value("${stripe.webhook.secret}")
    private String webhookSecret;

    @PostConstruct
    public void init() {
        Stripe.apiKey = stripeApiKey;
    }

    @Transactional
    public Map<String, Object> createPaymentIntent(Long rideId) throws StripeException {
        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new ResourceNotFoundException("Ride not found"));

        if (ride.getStatus() != RideStatus.RIDE_COMPLETED) {
            throw new RuntimeException("Ride must be completed before payment");
        }

        BigDecimal amount = ride.getFinalFare();
        long amountInCents = amount.multiply(BigDecimal.valueOf(100)).longValue();

        PaymentIntentCreateParams params = PaymentIntentCreateParams.builder()
                .setAmount(amountInCents)
                .setCurrency("usd")
                .putMetadata("rideId", String.valueOf(rideId))
                .putMetadata("riderId", String.valueOf(ride.getRider().getId()))
                .build();

        PaymentIntent intent = PaymentIntent.create(params);

        // Save payment record
        Payment payment = Payment.builder()
                .ride(ride)
                .amount(amount)
                .currency("USD")
                .status(PaymentStatus.PROCESSING)
                .stripePaymentIntentId(intent.getId())
                .build();
        paymentRepository.save(payment);

        ride.setStatus(RideStatus.PAYMENT_PENDING);
        rideRepository.save(ride);

        Map<String, Object> response = new HashMap<>();
        response.put("clientSecret", intent.getClientSecret());
        response.put("paymentIntentId", intent.getId());
        response.put("amount", amount);
        response.put("currency", "USD");
        return response;
    }

    @Transactional
    public void handleWebhook(String payload, String sigHeader) {
        try {
            com.stripe.model.Event event = Webhook.constructEvent(payload, sigHeader, webhookSecret);

            switch (event.getType()) {
                case "payment_intent.succeeded" -> {
                    PaymentIntent intent = (PaymentIntent) event.getDataObjectDeserializer()
                            .getObject().orElseThrow();
                    confirmPayment(intent.getId());
                }
                case "payment_intent.payment_failed" -> {
                    PaymentIntent intent = (PaymentIntent) event.getDataObjectDeserializer()
                            .getObject().orElseThrow();
                    failPayment(intent.getId());
                }
                default -> log.info("Unhandled Stripe event: {}", event.getType());
            }
        } catch (Exception e) {
            log.error("Webhook processing error: {}", e.getMessage());
            throw new RuntimeException("Webhook processing failed", e);
        }
    }

    private void confirmPayment(String paymentIntentId) {
        paymentRepository.findByStripePaymentIntentId(paymentIntentId).ifPresent(payment -> {
            payment.setStatus(PaymentStatus.COMPLETED);
            payment.setPaidAt(LocalDateTime.now());
            paymentRepository.save(payment);

            Ride ride = payment.getRide();
            ride.setStatus(RideStatus.PAYMENT_COMPLETED);
            rideRepository.save(ride);

            emailService.sendPaymentReceiptEmail(ride, payment);
            log.info("Payment confirmed for ride {}", ride.getId());
        });
    }

    private void failPayment(String paymentIntentId) {
        paymentRepository.findByStripePaymentIntentId(paymentIntentId).ifPresent(payment -> {
            payment.setStatus(PaymentStatus.FAILED);
            paymentRepository.save(payment);
            log.warn("Payment failed for intent {}", paymentIntentId);
        });
    }
}
