package com.innovaq.crm.clientes;

import java.time.LocalDate;

/**
 * Nota comercial suelta dentro de la ficha del cliente (columna JSONB).
 * No es el historial de contacto comercial completo (eso será otra tabla).
 */
public record NotaComercial(LocalDate fecha, String texto) {
}
