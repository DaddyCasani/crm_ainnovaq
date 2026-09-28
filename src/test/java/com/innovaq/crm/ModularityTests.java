package com.innovaq.crm;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;

/**
 * Verifica que la estructura de paquetes respete las reglas de Spring Modulith:
 * cada subpaquete directo de com.innovaq.crm es un módulo independiente,
 * y no debe haber ciclos ni accesos indebidos entre módulos.
 */
class ModularityTests {

    static final ApplicationModules modules = ApplicationModules.of(CrmApplication.class);

    @Test
    void verifiesModularStructure() {
        modules.verify();
    }

    @Test
    void printsModuleStructure() {
        modules.forEach(System.out::println);
    }
}
