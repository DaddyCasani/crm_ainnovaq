package com.innovaq.crm.dispatches;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Conscious technical debt: no real SMTP integration yet (no credentials).
 * This just logs what WOULD be sent, so the rest of the dispatch flow
 * (saving the Dispatch record, updating ContractedService.status) can be
 * built and tested now, and swapped for a real mail client later without
 * touching DispatchService.
 */
@Component
public class DispatchEmailSender {

    private static final Logger log = LoggerFactory.getLogger(DispatchEmailSender.class);

    public void send(String recipientEmail, String subject, String body) {
        log.info("Correo enviado a {} | asunto: \"{}\" | cuerpo:\n{}", recipientEmail, subject, body);
    }
}
