package com.ravikiran.caresphere_backend.Model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDate;

@Entity
@Data
public class Prescription {

    @Id
    private Integer prescription_id;

    @ManyToOne(fetch= FetchType.LAZY)
    @JoinColumn(name="record_id")
    private Medical_Record medical_record;

    private LocalDate prescribed_at;
    private LocalDate valid_until;
    private String instructions;
}
