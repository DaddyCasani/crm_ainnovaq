package com.ainnovaq.crm.dispatches;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Properties;

@Component
public class DispatchEmailSender {

    private static final Logger log = LoggerFactory.getLogger(DispatchEmailSender.class);

    private static final String SANEAMIENTO_ADDRESS = "saneamiento@ainnovaq.com";
    private static final String PROYECTOS_ADDRESS   = "proyectos@ainnovaq.com";

    private final String webhookUrl;
    private final String webhookSecret;
    private final HttpClient httpClient;

    private final String proyectosHost;
    private final int    proyectosPort;
    private final String proyectosUsername;
    private final String proyectosPassword;

    private final String saneamientoHost;
    private final int    saneamientoPort;
    private final String saneamientoUsername;
    private final String saneamientoPassword;

    public DispatchEmailSender(
            @Value("${app.mail.webhook-url:}")        String webhookUrl,
            @Value("${app.mail.webhook-secret:}")     String webhookSecret,
            @Value("${app.mail.proyectos.host:}")     String proyectosHost,
            @Value("${app.mail.proyectos.port:587}")  int    proyectosPort,
            @Value("${app.mail.proyectos.username:}") String proyectosUsername,
            @Value("${app.mail.proyectos.password:}") String proyectosPassword,
            @Value("${app.mail.saneamiento.host:}")     String saneamientoHost,
            @Value("${app.mail.saneamiento.port:587}")  int    saneamientoPort,
            @Value("${app.mail.saneamiento.username:}") String saneamientoUsername,
            @Value("${app.mail.saneamiento.password:}") String saneamientoPassword) {
        this.webhookUrl          = webhookUrl;
        this.webhookSecret       = webhookSecret;
        this.httpClient          = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .followRedirects(HttpClient.Redirect.NORMAL)
                .build();
        this.proyectosHost       = proyectosHost;
        this.proyectosPort       = proyectosPort;
        this.proyectosUsername   = proyectosUsername;
        this.proyectosPassword   = proyectosPassword;
        this.saneamientoHost     = saneamientoHost;
        this.saneamientoPort     = saneamientoPort;
        this.saneamientoUsername = saneamientoUsername;
        this.saneamientoPassword = saneamientoPassword;
    }

    public void send(String recipientEmail, String subject, String body) {
        send(recipientEmail, subject, body, null);
    }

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
        String htmlBody = buildHtmlTemplate(subject, body);

        if (webhookUrl != null && !webhookUrl.isBlank()) {
            if (sendViaWebhook(recipientEmail, subject, body, htmlBody, fromAddr)) {
                return;
            }
        }

        if (host != null && !host.isBlank() && username != null && !username.isBlank()) {
            try {
                JavaMailSender sender = buildSender(host, port, username, password);
                MimeMessage message = sender.createMimeMessage();
                MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

                helper.setFrom(fromAddr, "AINNOVAQ S.A.C.");
                helper.setTo(recipientEmail);
                helper.setSubject(subject);
                helper.setText(body, htmlBody);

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

    private boolean sendViaWebhook(String recipientEmail, String subject, String plainBody, String htmlBody, String replyTo) {
        try {
            String payload = "{\"secret\":\"" + escapeJson(webhookSecret)
                    + "\",\"to\":\"" + escapeJson(recipientEmail)
                    + "\",\"subject\":\"" + escapeJson(subject)
                    + "\",\"body\":\"" + escapeJson(plainBody)
                    + "\",\"htmlBody\":\"" + escapeJson(htmlBody)
                    + "\",\"fromName\":\"AINNOVAQ S.A.C.\""
                    + ",\"replyTo\":\"" + escapeJson(replyTo) + "\"}";

            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(webhookUrl.trim()))
                    .timeout(Duration.ofSeconds(15))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload, StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            String respBody = resp.body() != null ? resp.body() : "";
            if (resp.statusCode() >= 200 && resp.statusCode() < 300 && !respBody.contains("\"ok\":false")) {
                log.info("Correo enviado via HTTPS webhook a [{}] con asunto \"{}\" (HTTP {})",
                        recipientEmail, subject, resp.statusCode());
                return true;
            }
            log.error("Webhook de correo respondio HTTP {} para [{}]: {}", resp.statusCode(), recipientEmail, respBody);
        } catch (Exception e) {
            log.error("Error al enviar correo via HTTPS webhook a [{}]: {}", recipientEmail, e.getMessage(), e);
        }
        return false;
    }

    private static String escapeJson(String value) {
        if (value == null) return "";
        StringBuilder sb = new StringBuilder(value.length() + 16);
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            switch (c) {
                case '\\' -> sb.append("\\\\");
                case '"' -> sb.append("\\\"");
                case '\n' -> sb.append("\\n");
                case '\r' -> sb.append("\\r");
                case '\t' -> sb.append("\\t");
                default -> {
                    if (c < 0x20) {
                        sb.append(String.format("\\u%04x", (int) c));
                    } else {
                        sb.append(c);
                    }
                }
            }
        }
        return sb.toString();
    }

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
