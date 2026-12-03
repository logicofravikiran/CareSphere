
package com.ravikiran.caresphere_backend.Model;

import jakarta.persistence.*;
import lombok.Data;

@Data
@Entity
@Table(name = "PRESCRIPTION_ITEM")
public class PrescriptionItem {

    @EmbeddedId
    private PrescriptionItemId id;

    @MapsId("prescription_id")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "PRESCRIPTION_ID", nullable = false)
    private Prescription prescription;

    @Column(name = "MEDICINE_NAME", nullable = false, length = 120)
    private String medicine_name;

    @Column(name = "DOSAGE", nullable = false, length = 80)
    private String dosage;

    @Column(name = "FREQUENCY", nullable = false, length = 80)
    private String frequency;

    @Column(name = "DURATION_DAYS")
    private Integer duration_days;

    @Column(name = "QUANTITY")
    private Integer quantity;
}
