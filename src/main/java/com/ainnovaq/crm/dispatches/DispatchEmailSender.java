package com.ainnovaq.crm.dispatches;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Properties;

/**
 * Handles deliverable email dispatching using dual SMTP credentials.
 * Supports two institutional senders: proyectos@ainnovaq.com and saneamiento@ainnovaq.com.
 * Each authenticates independently against Hostinger's SMTP server.
 * Falls back to console log when no SMTP is configured (dev mode).
 */
@Component
public class DispatchEmailSender {

    private static final Logger log = LoggerFactory.getLogger(DispatchEmailSender.class);

    private static final String SANEAMIENTO_ADDRESS = "saneamiento@ainnovaq.com";
    private static final String PROYECTOS_ADDRESS   = "proyectos@ainnovaq.com";

    // --- proyectos@ainnovaq.com credentials ---
    private final String proyectosHost;
    private final int    proyectosPort;
    private final String proyectosUsername;
    private final String proyectosPassword;

    // --- saneamiento@ainnovaq.com credentials ---
    private final String saneamientoHost;
    private final int    saneamientoPort;
    private final String saneamientoUsername;
    private final String saneamientoPassword;

    public DispatchEmailSender(
            @Value("${app.mail.proyectos.host:}")     String proyectosHost,
            @Value("${app.mail.proyectos.port:587}")  int    proyectosPort,
            @Value("${app.mail.proyectos.username:}") String proyectosUsername,
            @Value("${app.mail.proyectos.password:}") String proyectosPassword,
            @Value("${app.mail.saneamiento.host:}")     String saneamientoHost,
            @Value("${app.mail.saneamiento.port:587}")  int    saneamientoPort,
            @Value("${app.mail.saneamiento.username:}") String saneamientoUsername,
            @Value("${app.mail.saneamiento.password:}") String saneamientoPassword) {
        this.proyectosHost      = proyectosHost;
        this.proyectosPort      = proyectosPort;
        this.proyectosUsername  = proyectosUsername;
        this.proyectosPassword  = proyectosPassword;
        this.saneamientoHost     = saneamientoHost;
        this.saneamientoPort     = saneamientoPort;
        this.saneamientoUsername = saneamientoUsername;
        this.saneamientoPassword = saneamientoPassword;
    }

    /** Sends using proyectos@ainnovaq.com by default. */
    public void send(String recipientEmail, String subject, String body) {
        send(recipientEmail, subject, body, null);
    }

    /**
     * Sends the HTML dispatch email from the selected institutional address.
     * If senderOverride matches saneamiento@ainnovaq.com it uses those credentials;
     * otherwise it always falls back to proyectos@ainnovaq.com.
     */
    public void send(String recipientEmail, String subject, String body, String senderOverride) {
        boolean useSaneamiento = SANEAMIENTO_ADDRESS.equalsIgnoreCase(senderOverride);

        boolean hasSaneamientoCreds = saneamientoHost != null && !saneamientoHost.isBlank()
                && saneamientoUsername != null && !saneamientoUsername.isBlank()
                && saneamientoPassword != null && !saneamientoPassword.isBlank();

        String host     = (useSaneamiento && hasSaneamientoCreds) ? saneamientoHost     : proyectosHost;
        int    port     = (useSaneamiento && hasSaneamientoCreds) ? saneamientoPort     : proyectosPort;
        String username = (useSaneamiento && hasSaneamientoCreds) ? saneamientoUsername : proyectosUsername;
        String password = (useSaneamiento && hasSaneamientoCreds) ? saneamientoPassword : proyectosPassword;
        String fromAddr = useSaneamiento ? SANEAMIENTO_ADDRESS  : PROYECTOS_ADDRESS;

        if (host != null && !host.isBlank() && username != null && !username.isBlank()) {
            try {
                JavaMailSender sender = buildSender(host, port, username, password);
                MimeMessage message = sender.createMimeMessage();
                MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

                helper.setFrom(fromAddr, "AINNOVAQ S.A.C.");
                helper.setTo(recipientEmail);
                helper.setSubject(subject);
                helper.setText(body, buildHtmlTemplate(subject, body));

                sender.send(message);
                log.info("Correo enviado exitosamente a [{}] desde [{}] con asunto \"{}\"",
                        recipientEmail, fromAddr, subject);
                return;
            } catch (Exception e) {
                log.error("Error al enviar correo desde [{}] a [{}]: {}. Registrando en log.",
                        fromAddr, recipientEmail, e.getMessage(), e);
            }
        }

        log.info("[SIMULADO / LOG] Correo para {} | Desde: {} | Asunto: \"{}\" | Cuerpo:\n{}",
                recipientEmail, fromAddr, subject, body);
    }

    /** Builds a one-shot JavaMailSender with the given credentials (Hostinger STARTTLS). */
    private JavaMailSender buildSender(String host, int port, String username, String password) {
        JavaMailSenderImpl sender = new JavaMailSenderImpl();
        sender.setHost(host);
        sender.setPort(port);
        sender.setUsername(username);
        sender.setPassword(password);
        sender.setDefaultEncoding("UTF-8");

        Properties props = sender.getJavaMailProperties();
        props.put("mail.transport.protocol", "smtp");
        props.put("mail.smtp.auth", "true");
        props.put("mail.smtp.starttls.enable", "true");
        props.put("mail.smtp.ssl.enable", "false");
        props.put("mail.smtp.connectiontimeout", "8000");
        props.put("mail.smtp.timeout", "8000");
        props.put("mail.smtp.writetimeout", "8000");
        return sender;
    }

    private String buildHtmlTemplate(String subject, String plainBody) {
        List<String> docs = new ArrayList<>();
        String trackingUrl = null;

        String[] lines = plainBody.split("\n");
        for (String line : lines) {
            String trimmed = line.trim();
            if (trimmed.startsWith("- ")) {
                docs.add(trimmed.substring(2));
            } else if (trimmed.contains("http://") || trimmed.contains("https://")) {
                int httpIdx = trimmed.indexOf("http");
                trackingUrl = trimmed.substring(httpIdx).trim();
            }
        }

        StringBuilder docItemsHtml = new StringBuilder();
        if (!docs.isEmpty()) {
            for (String doc : docs) {
                docItemsHtml.append("<li style=\"margin-bottom: 8px; color: #1e293b; font-size: 14px;\">")
                        .append("<strong>").append(escapeHtml(doc)).append("</strong>")
                        .append("</li>");
            }
        } else {
            docItemsHtml.append("<li style=\"color: #64748b;\">Documentación adjunta del proyecto</li>");
        }

        String buttonHtml = "";
        if (trackingUrl != null && !trackingUrl.isBlank()) {
            buttonHtml = """
                <div style="text-align: center; margin: 32px 0;">
                    <a href="%s" target="_blank" style="background: linear-gradient(135deg, #0f172a 0%%, #1e293b 100%%); color: #ffffff; padding: 14px 28px; font-size: 15px; font-weight: 600; text-decoration: none; border-radius: 8px; display: inline-block; box-shadow: 0 4px 12px rgba(0,0,0,0.15);">
                        📁 Acceder a mi Expediente Digital
                    </a>
                    <p style="font-size: 12px; color: #64748b; margin-top: 10px;">
                        Haga clic para ver los planos y documentos oficiales en Google Drive.
                    </p>
                </div>
            """.formatted(trackingUrl);
        }

        return """
            <!DOCTYPE html>
            <html lang="es">
            <head>
                <meta charset="UTF-8">
                <title>%s</title>
            </head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 24px; color: #0f172a;">
                <table width="100%%" border="0" cellspacing="0" cellpadding="0">
                    <tr>
                        <td align="center">
                            <table width="600" border="0" cellspacing="0" cellpadding="0" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
                                <!-- HEADER -->
                                <tr>
                                    <td style="background-color: #0f172a; padding: 24px 32px; text-align: left;">
                                        <h1 style="color: #ffffff; margin: 0; font-size: 20px; font-weight: 700; letter-spacing: 0.5px;">
                                            AINNOVAQ S.A.C.
                                        </h1>
                                        <p style="color: #94a3b8; margin: 4px 0 0 0; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">
                                            Arquitectura · Construcción · Saneamiento Físico Legal
                                        </p>
                                    </td>
                                </tr>
                                
                                <!-- CONTENT -->
                                <tr>
                                    <td style="padding: 32px;">
                                        <h2 style="font-size: 18px; font-weight: 600; margin-top: 0; color: #0f172a;">
                                            %s
                                        </h2>
                                        <p style="font-size: 14px; line-height: 1.6; color: #334155;">
                                            Estimado(a) cliente / entidad institucional,
                                        </p>
                                        <p style="font-size: 14px; line-height: 1.6; color: #334155;">
                                            Le informamos que los entregables y documentación técnica correspondientes a su servicio han sido despachados y se encuentran disponibles para su consulta y descarga:
                                        </p>
                                        
                                        <!-- DOCUMENTS BOX -->
                                        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 18px 24px; margin: 20px 0;">
                                            <p style="font-size: 12px; font-weight: 700; text-transform: uppercase; color: #64748b; margin: 0 0 10px 0;">
                                                Documentos y Planos Adjuntos:
                                            </p>
                                            <ul style="margin: 0; padding-left: 20px;">
                                                %s
                                            </ul>
                                        </div>

                                        %s
                                        
                                        <p style="font-size: 13px; line-height: 1.5; color: #64748b; margin-top: 24px; border-top: 1px solid #f1f5f9; padding-top: 16px;">
                                            Si tiene alguna consulta técnica respecto al contenido de los documentos, puede comunicarse con el profesional responsable de su expediente.
                                        </p>
                                    </td>
                                </tr>

                                <!-- FOOTER -->
                                <tr>
                                    <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 32px; text-align: center;">
                                        <p style="font-size: 12px; font-weight: 600; color: #475569; margin: 0;">
                                            AINNOVAQ S.A.C.
                                        </p>
                                        <p style="font-size: 11px; color: #94a3b8; margin: 4px 0 0 0;">
                                            Sede Cercado, Arequipa, Perú · Teléfono / WhatsApp Corporativo
                                        </p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </body>
            </html>
        """.formatted(escapeHtml(subject), escapeHtml(subject), docItemsHtml.toString(), buttonHtml);
    }

    private static String escapeHtml(String text) {
        if (text == null) return "";
        return text.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}

