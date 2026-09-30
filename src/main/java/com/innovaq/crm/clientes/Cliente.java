package com.innovaq.crm.clientes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

/**
 * Ficha de cliente del CRM. Representa la fila de la tabla "clientes"
 * creada en V1__crear_tabla_clientes.sql.
 */
@Entity
@Table(name = "clientes")
public class Cliente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_documento", nullable = false, length = 10)
    private TipoDocumento tipoDocumento;

    @Column(name = "numero_documento", nullable = false, unique = true, length = 20)
    private String numeroDocumento;

    @Column(name = "nombre_o_razon_social", nullable = false, length = 150)
    private String nombreORazonSocial;

    @Column(name = "telefono", length = 20)
    private String telefono;

    @Column(name = "email_principal", length = 150)
    private String emailPrincipal;

    @Column(name = "direccion", length = 300)
    private String direccion;

    @Column(name = "distrito", length = 100)
    private String distrito;

    @Enumerated(EnumType.STRING)
    @Column(name = "canal_origen", nullable = false, length = 20)
    private CanalOrigen canalOrigen;

    @Column(name = "activo", nullable = false)
    private boolean activo = true;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "notas_comerciales", columnDefinition = "jsonb")
    private List<NotaComercial> notasComerciales;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "datos_contacto", columnDefinition = "jsonb")
    private Map<String, Object> datosContacto;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    /** Constructor vacío requerido por JPA/Hibernate (crea instancias por reflexión). */
    protected Cliente() {
    }

    /** Constructor para crear un cliente nuevo con los campos obligatorios. */
    public Cliente(TipoDocumento tipoDocumento, String numeroDocumento, String nombreORazonSocial,
                    CanalOrigen canalOrigen) {
        this.tipoDocumento = tipoDocumento;
        this.numeroDocumento = numeroDocumento;
        this.nombreORazonSocial = nombreORazonSocial;
        this.canalOrigen = canalOrigen;
        this.activo = true;
    }

    public Long getId() {
        return id;
    }

    public TipoDocumento getTipoDocumento() {
        return tipoDocumento;
    }

    public void setTipoDocumento(TipoDocumento tipoDocumento) {
        this.tipoDocumento = tipoDocumento;
    }

    public String getNumeroDocumento() {
        return numeroDocumento;
    }

    public void setNumeroDocumento(String numeroDocumento) {
        this.numeroDocumento = numeroDocumento;
    }

    public String getNombreORazonSocial() {
        return nombreORazonSocial;
    }

    public void setNombreORazonSocial(String nombreORazonSocial) {
        this.nombreORazonSocial = nombreORazonSocial;
    }

    public String getTelefono() {
        return telefono;
    }

    public void setTelefono(String telefono) {
        this.telefono = telefono;
    }

    public String getEmailPrincipal() {
        return emailPrincipal;
    }

    public void setEmailPrincipal(String emailPrincipal) {
        this.emailPrincipal = emailPrincipal;
    }

    public String getDireccion() {
        return direccion;
    }

    public void setDireccion(String direccion) {
        this.direccion = direccion;
    }

    public String getDistrito() {
        return distrito;
    }

    public void setDistrito(String distrito) {
        this.distrito = distrito;
    }

    public CanalOrigen getCanalOrigen() {
        return canalOrigen;
    }

    public void setCanalOrigen(CanalOrigen canalOrigen) {
        this.canalOrigen = canalOrigen;
    }

    public boolean isActivo() {
        return activo;
    }

    public void setActivo(boolean activo) {
        this.activo = activo;
    }

    public List<NotaComercial> getNotasComerciales() {
        return notasComerciales;
    }

    public void setNotasComerciales(List<NotaComercial> notasComerciales) {
        this.notasComerciales = notasComerciales;
    }

    public Map<String, Object> getDatosContacto() {
        return datosContacto;
    }

    public void setDatosContacto(Map<String, Object> datosContacto) {
        this.datosContacto = datosContacto;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public OffsetDateTime getUpdatedAt() {
        return updatedAt;
    }
}
