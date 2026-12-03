package com.ravikiran.caresphere_backend.Model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.LocalDate;

@Entity
@Data
public class Bill {

    @Id
    private Integer bill_id;

    @ManyToOne(fetch= FetchType.LAZY)
    @JoinColumn(name="patient_id")
    private Patient patient;

    @ManyToOne(fetch= FetchType.LAZY)
    @JoinColumn(name="admission_id")
    private Admission admission;

    private LocalDate issued_at;
    private LocalDate due_at;
    private Integer total_amount;
    private String bill_status;
}
